import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handleDirectReservation} from '../src/lib/reservation/direct.ts';
import {directHash, bindDirectSession, DIRECT_FLOW} from '../src/lib/reservation/directIdentity.ts';
import {contractMetadata} from '../src/lib/reservation/checkout.ts';
import type {StripeApi,StripeCheckoutSession} from '../src/lib/reservation/stripeApi.ts';
const origin='https://watchdive.diveroid.com';
const nonce='a'.repeat(64);
const env={WATCHDIVE_RESERVATION_ENABLED:'true',STRIPE_SECRET_KEY:'sk_test_fake_direct_reservation',STRIPE_WEBHOOK_SECRET:'whsec_fake_direct',WATCHDIVE_PUBLIC_ORIGIN:origin};
const request=(body:unknown, from=origin)=>new Request(`${origin}/api/reservation/direct`,{method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify(body)});
const payload={action:'checkout',nonce,acceptedTerms:true,termsVersion:'2026-10-18'};
function fake() {
  const calls:{url:string;params:URLSearchParams;key:string|null}[]=[];
  const fetchImpl:typeof fetch=async(input,init)=>{
    const url=String(input);const params=new URLSearchParams(String(init?.body??''));calls.push({url,params,key:new Headers(init?.headers).get('idempotency-key')});
    if(url.includes('/line_items'))return Response.json({data:[{quantity:1,currency:'usd',amount_total:300,price:{currency:'usd',unit_amount:300,recurring:null}}],has_more:false});
    const metadata:Record<string,string>={};for(const [k,v] of params)if(/^metadata\[/.test(k))metadata[k.slice(9,-1)]=v;
    return Response.json({id:'cs_test_direct123',url:'https://checkout.stripe.com/c/pay/cs_test_direct123',status:'open',payment_status:'unpaid',amount_total:300,currency:'usd',mode:'payment',metadata,client_reference_id:null,customer:null,payment_intent:null,expires_at:2000000000,created:1800000000,livemode:false,success_url:params.get('success_url')});
  };return {calls,fetchImpl};
}
test('guest checkout collects email in Stripe, charges only $3, and repeats use one key',async()=>{
  const f=fake();
  for(let i=0;i<2;i++) {const res=await handleDirectReservation(request(payload),{env,fetchImpl:f.fetchImpl,nowMs:1800000000000});assert.equal(res.status,200,await res.text());}
  const creates=f.calls.filter(c=>c.url.endsWith('/sessions'));
  assert.equal(creates[0].key,creates[1].key);
  const p=creates[0].params;assert.equal(p.get('customer_creation'),'always');assert.equal(p.has('customer'),false);assert.equal(p.has('customer_email'),false);assert.equal(p.get('line_items[0][price_data][unit_amount]'),'300');assert.equal(p.has('metadata[email_sha256]'),false);
});
test('cross origin, unaccepted terms, and malformed bodies cannot create sessions',async()=>{
  const f=fake();for(const [body,from,status] of [[payload,'https://evil.test',403],[{...payload,acceptedTerms:false},origin,400],[null,origin,400]] as const){assert.equal((await handleDirectReservation(request(body,from),{env,fetchImpl:f.fetchImpl})).status,status);}assert.equal(f.calls.length,0);
});
test('binding uses Stripe customer email, does not mutate session or claim email verification',async()=>{
 const metadata=contractMetadata({emailSha256:''});delete metadata.email_sha256;
 const session={metadata:{...metadata,entry_flow:DIRECT_FLOW,browser_proof:directHash(nonce)},customerId:'cus_real',clientReferenceId:null} as StripeCheckoutSession;
 const stripe={retrieveCustomer:async()=>({id:'cus_real',email:'Owner@example.com',metadata:{}})} as unknown as StripeApi;
 const bound=await bindDirectSession(stripe,session);assert.equal(bound?.metadata.email_sha256,directHash('reservation-email:v1:owner@example.com'));assert.equal(session.metadata.email_sha256,undefined);assert.equal('emailVerified' in bound!,false);
});
test('session status requires browser proof and does not reveal payment to another browser',async()=>{
 const res=await handleDirectReservation(request({action:'status',nonce,sessionId:'cs_test_someoneelse'}),{env,fetchImpl:async()=>Response.json({id:'cs_test_someoneelse',status:'open',payment_status:'unpaid',amount_total:300,currency:'usd',mode:'payment',metadata:{entry_flow:DIRECT_FLOW,browser_proof:'b'.repeat(64)},expires_at:2000000000,created:1800000000,livemode:false})});assert.equal(res.status,404);
});

test('a localized guest retry preserves the first hosted language, fee, return URLs and idempotency key',async()=>{
  const f = fake();
  for (const locale of ['it','fr']) {
    const body = { ...payload, nonce: `v2:it:${nonce}`, locale };
    const result = await handleDirectReservation(request(body), { env, fetchImpl: f.fetchImpl });
    assert.equal(result.status, 200);
  }
  const creates = f.calls.filter(({url}) => url.endsWith('/checkout/sessions'));
  assert.equal(creates.length, 2);
  assert.equal(creates[0].params.toString(), creates[1].params.toString());
  assert.equal(creates[0].key, creates[1].key);
  assert.match(creates[0].key ?? '', /^wd_direct_v2_/);
  const params = creates[0].params;
  assert.equal(params.get('locale'), 'it');
  assert.equal(params.get('line_items[0][price_data][product_data][name]'), 'Quota di prenotazione WatchDive');
  assert.equal(params.get('metadata[mail_locale]'), 'it');
  assert.equal(params.get('line_items[0][price_data][unit_amount]'), '300');
  assert.match(params.get('success_url') ?? '', /lang=it&session_id=\{CHECKOUT_SESSION_ID\}/);
  assert.match(params.get('cancel_url') ?? '', /lang=it&canceled=1/);

  const legacy = fake();
  await handleDirectReservation(request({...payload,locale:'it'}),{env,fetchImpl:legacy.fetchImpl});
  const first = legacy.calls[0];
  assert.match(first.key ?? '', /^wd_direct_v1_/);
  assert.equal(first.params.has('locale'), false);
  assert.equal(first.params.get('success_url'), origin+'/reservation?direct=1&session_id={CHECKOUT_SESSION_ID}');
});

test('ko, ja, and zh-TW guest checkout keeps USD, the first language, and the v2 key', async () => {
  const expected = {
    ko: ['WatchDive 예약금', /환불/],
    ja: ['WatchDive 予約金', /返金/],
    'zh-TW': ['WatchDive 預約金', /退還/],
  } as const;
  for (const locale of ['ko', 'ja', 'zh-TW'] as const) {
    const f = fake();
    const nonceValue = `v2:${locale}:${nonce}`;
    for (const pageLocale of [locale, 'en']) {
      const result = await handleDirectReservation(
        request({ ...payload, nonce: nonceValue, locale: pageLocale }),
        { env, fetchImpl: f.fetchImpl },
      );
      assert.equal(result.status, 200);
    }
    const creates = f.calls.filter(({ url }) => url.endsWith('/checkout/sessions'));
    assert.equal(creates.length, 2);
    assert.equal(creates[0].params.toString(), creates[1].params.toString());
    assert.equal(creates[0].key, creates[1].key);
    assert.match(creates[0].key ?? '', /^wd_direct_v2_/);
    const params = creates[0].params;
    assert.equal(params.get('locale'), locale);
    assert.equal(params.get('locale') === 'zh' || params.get('locale') === 'zh-HK', false);
    assert.equal(params.get('line_items[0][price_data][currency]'), 'usd');
    assert.equal(params.get('line_items[0][price_data][unit_amount]'), '300');
    assert.equal(params.get('line_items[0][price_data][product_data][name]'), expected[locale][0]);
    assert.match(params.get('line_items[0][price_data][product_data][description]') ?? '', expected[locale][1]);
    assert.match(params.get('line_items[0][price_data][product_data][description]') ?? '', /149 USD/);
    assert.equal(params.get('metadata[mail_locale]'), locale);
    assert.match(params.get('success_url') ?? '', new RegExp(`lang=${locale.replace('-', '\\-')}&session_id=\\{CHECKOUT_SESSION_ID\\}`));
    assert.doesNotMatch(params.get('line_items[0][price_data][product_data][description]') ?? '', /预约|价格|₩|NT\$/);
  }
  const old = fake();
  await handleDirectReservation(request({ ...payload, locale: 'zh-TW' }), { env, fetchImpl: old.fetchImpl });
  const plain = old.calls[0];
  assert.match(plain.key ?? '', /^wd_direct_v1_/);
  assert.equal(plain.params.has('locale'), false);
  assert.equal(plain.params.get('line_items[0][price_data][product_data][name]'), 'WatchDive reservation fee');
  assert.equal(plain.params.get('line_items[0][price_data][currency]'), 'usd');
  assert.equal(plain.params.get('line_items[0][price_data][unit_amount]'), '300');
});
