// Paid reservation guide. Stripe and Resend are faked. No live key, no network.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { reservationCopy } from "../src/components/reservation/copy.ts";
import { requestReservationCheckout } from "../src/components/reservation/client.ts";
import { WATCHDIVE_MAIL_LOGO_URL } from "../src/lib/mail/brutal.ts";
import { privacyPath, termsPath, type Locale } from "../src/lib/i18n/locale.ts";
import { handleDirectReservation } from "../src/lib/reservation/direct.ts";
import { DIRECT_FLOW, directHash } from "../src/lib/reservation/directIdentity.ts";
import { handleReservationWebhook, type ReservationDeps } from "../src/lib/reservation/handlers.ts";
import { issueReservationInvite } from "../src/lib/reservation/invite.ts";
import {
  contractMetadata,
  reservationEmailHash,
  reservationIdempotencyKey,
  reservationSessionParams,
  startReservationCheckout,
} from "../src/lib/reservation/checkout.ts";
import { createDirectNonce, readDirectNonce } from "../src/lib/reservation/directNonce.ts";
import { setHostedCheckoutLocale } from "../src/lib/reservation/hostedLocale.ts";
import { reservationCanonicalEmail } from "../src/lib/reservation/emailIdentity.ts";
import {
  deliverPaidReservationGuide,
  paidGuideIdempotencyKey,
  paidGuideShouldSend,
  publicHttpsOrigin,
  renderPaidGuide,
  sessionForPaidGuide,
  PAID_GUIDE_QA_INBOX,
} from "../src/lib/reservation/paidGuide.ts";
import {
  META_MAIL_LOCALE,
  META_PAID_GUIDE_CLAIMED_AT,
  META_PAID_GUIDE_ORIGIN,
  META_PAID_GUIDE_SENT,
  PAID_GUIDE_LOCALES,
  PAID_GUIDE_ORIGIN,
  paidGuideLocaleOf,
  parsePaidGuideLocale,
} from "../src/lib/reservation/paidGuideLocale.ts";
import { createStripeClient, StripeApiError } from "../src/lib/reservation/stripeApi.ts";
import { processReservationWebhook } from "../src/lib/reservation/webhook.ts";
import type { ReservationSnapshot, InspectedSession } from "../src/lib/reservation/state.ts";
import type {
  StripeApi,
  StripeCheckoutSession,
  StripePaymentIntent,
} from "../src/lib/reservation/stripeApi.ts";
import { FIXED_SENDER_MAILBOX } from "../src/lib/verification/resend.ts";
import {
  ENV_PUBLIC_ORIGIN,
  PRODUCT_NAME,
  RESERVATION_FEE_CENTS,
  TERMS_VERSION,
} from "../src/lib/reservation/constants.ts";
import type { EnabledReservationConfig } from "../src/lib/reservation/config.ts";

const NOW = Date.parse("2026-10-23T12:00:00.000Z");
const ORIGIN = "https://watchdive.diveroid.com";
const SECRET = "watchdive-reservation-token-secret-v1";
const WEBHOOK_SECRET = "whsec_test_watchdive_reservation_example";
const EMAIL = "Diver.Box@example.com";
const LEAD = "11111111-1111-4111-8111-111111111111";
const BANNED = /\$299|december|\bstock\b|invite=|whsec_|sk_/i;

function hashOf(email: string): string {
  return reservationEmailHash(reservationCanonicalEmail(email));
}

function snapshot(overrides: Partial<ReservationSnapshot> = {}): ReservationSnapshot {
  return {
    status: "paid",
    paid: true,
    sessionId: "cs_test_paidguide",
    url: null,
    amountTotal: RESERVATION_FEE_CENTS,
    currency: "usd",
    amountRefunded: 0,
    amountRefundPending: 0,
    duplicatePaid: false,
    leadId: null,
    source: "stripe",
    ...overrides,
  };
}

function assertClean(value: string): void {
  assert.equal(BANNED.test(value), false, value.slice(0, 180));
  assert.equal(/(?<!not )credited toward/i.test(value), false);
  assert.equal(value.includes(EMAIL), false);
  assert.equal(value.includes(PAID_GUIDE_QA_INBOX), false);
}

test("paid guide copy is the approved fee, in every shipped locale, with the official logo", () => {
  assert.equal(parsePaidGuideLocale("fr"), "fr");
  assert.equal(parsePaidGuideLocale("ko"), "ko");
  assert.equal(parsePaidGuideLocale("ja"), "ja");
  assert.equal(parsePaidGuideLocale("zh-TW"), "zh-TW");
  assert.equal(parsePaidGuideLocale("zh-tw"), null);
  assert.equal(parsePaidGuideLocale("zh-CN"), null);
  assert.equal(parsePaidGuideLocale("zh"), null);
  assert.equal(parsePaidGuideLocale("zh-HK"), null);
  assert.equal(parsePaidGuideLocale("es-MX"), null);
  assert.equal(paidGuideLocaleOf({ [META_MAIL_LOCALE]: "it" }), "it");
  assert.equal(paidGuideLocaleOf({ [META_MAIL_LOCALE]: "zh-TW" }), "zh-TW");
  assert.equal(paidGuideLocaleOf({ [META_MAIL_LOCALE]: "zh-CN" }), "en");
  assert.equal(paidGuideLocaleOf({ [META_MAIL_LOCALE]: "zh" }), "en");
  assert.equal(paidGuideLocaleOf({ [META_MAIL_LOCALE]: "de" }), "en");
  assert.equal(paidGuideLocaleOf(undefined), "en");
  assert.equal(publicHttpsOrigin("https://watchdive.diveroid.com/reservation"), ORIGIN);
  assert.equal(publicHttpsOrigin("http://watchdive.diveroid.com"), null);
  assert.equal(publicHttpsOrigin("https://user:pw@watchdive.diveroid.com"), null);

  const goal =
    "Our goal is to make WatchDive the world's most affordable dive computer solution. You use a compatible smartwatch you already own, the DIVEROID sensor housing, and the WatchDive app. The reservation fee does not include a smartwatch.";
  for (const locale of PAID_GUIDE_LOCALES) {
    const first = renderPaidGuide({ locale, origin: ORIGIN });
    const again = renderPaidGuide({ locale, origin: ORIGIN });
    assert.deepEqual(first, again);
    const copy = reservationCopy(locale);
    const combined = `${first.subject}\n${first.text}\n${first.html}`;
    assertClean(combined);
    assert.equal(first.subject.startsWith("[QA]"), false);
    assert.equal(first.html.includes(WATCHDIVE_MAIL_LOGO_URL), true);
    assert.equal(first.html.includes('lang="' + locale + '"'), true);
    assert.equal(first.text.includes("QA test"), false);
    assert.equal(first.html.includes("#ffe55c"), true);
    assert.equal(combined.includes("DIVEROID LTD"), true);
    assert.equal(combined.includes("16343651"), true);
    assert.equal(combined.includes("Companies House"), true);
    assert.equal(combined.includes("E6 2JA"), true);
    assert.equal(combined.includes("USD $3.00"), true);
    assert.equal(combined.includes("USD $149.00"), true);
    assert.equal(combined.includes("USD $152.00"), true);
    for (const term of copy.terms) assert.equal(first.text.includes(term), true, term);
    for (const row of copy.priceRows) {
      assert.equal(first.text.includes(row.label), true);
      assert.equal(first.text.includes(row.detail), true);
    }
    assert.equal(first.text.includes(`${ORIGIN}/reservation?lang=${locale}`), true);
    assert.equal(first.html.includes(new URL(privacyPath(locale as Locale), ORIGIN).toString()), true);
    assert.equal(first.html.includes(new URL(termsPath(locale as Locale), ORIGIN).toString()), true);
    assert.equal(/affordable|abordable|asequible|accessibile/i.test(combined), false);
    assert.equal(/₩|¥|円|NT\$|\bKRW\b|\bJPY\b|\bTWD\b|新台幣/.test(combined), false);
    if (locale === "en") {
      assert.equal(first.text.includes(goal), false);
      assert.equal(first.html.includes(goal), false);
      assert.equal(first.text.includes("not credited"), true);
      assert.equal(first.subject, "WatchDive reservation fee received");
      assert.equal(first.text.includes("Operator: DIVEROID LTD"), true);
    }
    if (locale === "fr") assert.equal(first.text.includes("Exploitant: DIVEROID LTD"), true);
    if (locale === "es") assert.equal(first.text.includes("Operador: DIVEROID LTD"), true);
    if (locale === "it") assert.equal(first.text.includes("Operatore: DIVEROID LTD"), true);
    if (locale === "ko") {
      assert.equal(first.subject, "WatchDive 예약금을 받았습니다");
      assert.equal(first.text.includes("운영자: DIVEROID LTD"), true);
      assert.equal(first.text.includes("출시를 취소하는 경우에만 환불됩니다"), true);
    }
    if (locale === "ja") {
      assert.equal(first.subject, "WatchDive の予約金を受領しました");
      assert.equal(first.text.includes("運営者: DIVEROID LTD"), true);
      assert.equal(first.text.includes("発売を中止した場合だけです"), true);
    }
    if (locale === "zh-TW") {
      assert.equal(first.subject, "已收到 WatchDive 預約金");
      assert.equal(first.text.includes("營運者: DIVEROID LTD"), true);
      assert.equal(first.text.includes("僅在我們取消上市時退還"), true);
      assert.equal(first.text.includes("预约"), false);
      assert.equal(first.text.includes("价格"), false);
      assert.equal(first.html.includes("预约"), false);
      assert.equal(first.text.includes(`${ORIGIN}/reservation?lang=zh-TW`), true);
    }
  }

  const qa = renderPaidGuide({ locale: "en", origin: null, qa: true });
  assert.equal(qa.subject, "[QA] WatchDive reservation fee received");
  assert.equal(qa.text.includes("QA test only. This is not a real purchase. No card was charged."), true);
  assert.equal(qa.html.includes("QA test only. This is not a real purchase. No card was charged."), true);
  assert.equal(qa.text.includes("/reservation"), false);
  const french = renderPaidGuide({ locale: "fr", origin: null, qa: true });
  assert.equal(
    french.text.includes("Test QA uniquement. Ceci n’est pas un achat réel. Aucune carte n’a été débitée."),
    true,
  );
  const spanish = renderPaidGuide({ locale: "es", origin: null, qa: true });
  assert.equal(
    spanish.text.includes("Solo una prueba de QA. Esto no es una compra real. No se cargó ninguna tarjeta."),
    true,
  );
  const italian = renderPaidGuide({ locale: "it", origin: null, qa: true });
  assert.equal(
    italian.text.includes("Solo un test QA. Questo non è un acquisto reale. Nessuna carta è stata addebitata."),
    true,
  );
  assert.equal(/obiettivo|abordable|asequible|accessibile/i.test(italian.text), false);
  const korean = renderPaidGuide({ locale: "ko", origin: null, qa: true });
  assert.equal(korean.subject, "[QA] WatchDive 예약금을 받았습니다");
  assert.equal(korean.text.includes("QA 테스트 전용입니다. 실제 구매가 아니며, 카드 결제는 없습니다."), true);
  const japanese = renderPaidGuide({ locale: "ja", origin: null, qa: true });
  assert.equal(japanese.text.includes("QA テスト専用です。実際の購入ではありません。カードへの請求はありません。"), true);
  const traditional = renderPaidGuide({ locale: "zh-TW", origin: null, qa: true });
  assert.equal(traditional.text.includes("僅供 QA 測試。這不是實際購買。沒有任何卡片被扣款。"), true);
  assert.equal(traditional.html.includes('lang="zh-TW"'), true);
});

test("only a clean USD 3 payment is a success mail", () => {
  assert.equal(paidGuideShouldSend(snapshot()), true);
  assert.equal(paidGuideShouldSend(snapshot({ duplicatePaid: true })), true);
  assert.equal(paidGuideIdempotencyKey("cs_test_paidguide"), "watchdive-paid-guide-v1-cs_test_paidguide");
  assert.equal(
    paidGuideIdempotencyKey("cs_test_paidguide", { locale: "es", day: "20261202" }),
    "watchdive-paid-guide-qa-20261202-es",
  );
  assert.throws(() => paidGuideIdempotencyKey("cs_test_paidguide", { locale: "es", day: "nope" }));
  assert.throws(() => paidGuideIdempotencyKey("sess_nope"));
  for (const broken of [
    snapshot({ status: "refunded", paid: false, amountRefunded: 300 }),
    snapshot({ status: "partially_refunded", paid: false, amountRefunded: 100 }),
    snapshot({ status: "refund_pending", paid: false, amountRefundPending: 300 }),
    snapshot({ status: "disputed", paid: false }),
    snapshot({ status: "open", paid: false }),
    snapshot({ status: "unpaid", paid: false, sessionId: null, amountTotal: null, currency: null }),
    snapshot({ amountTotal: 14900 }),
    snapshot({ currency: "eur" }),
    snapshot({ sessionId: "not-a-session" }),
  ]) {
    assert.equal(paidGuideShouldSend(broken), false, broken.status);
  }
});

test("the page posts shipped locales and omits simplified Chinese and every other tag", async () => {
  const token = issueReservationInvite({
    leadId: LEAD,
    email: "diver@example.com",
    emailVerified: true,
    expiresAtMs: NOW + 86_400_000,
    secret: SECRET,
    nowMs: NOW,
    jti: "paidguidejti000001",
  });
  const seen: unknown[] = [];
  const bridge = async (_input: string, init?: RequestInit) => {
    seen.push(JSON.parse(String(init?.body)));
    return new Response(JSON.stringify({ url: "https://checkout.stripe.com/c/pay/cs_test_page" }), {
      status: 200,
    });
  };
  for (const locale of ["fr", "ko", "ja", "zh-TW"] as const) {
    assert.equal((await requestReservationCheckout(token, bridge, locale)).ok, true);
  }
  for (const locale of ["zh-CN", "zh", "zh-HK", "de"]) {
    assert.equal((await requestReservationCheckout(token, bridge, locale)).ok, true);
  }
  assert.equal((await requestReservationCheckout(token, bridge)).ok, true);
  assert.deepEqual(seen[0], {
    inviteToken: token,
    acceptedTerms: true,
    termsVersion: TERMS_VERSION,
    measurementConsent: false,
    locale: "fr",
  });
  assert.equal((seen[1] as { locale?: string }).locale, "ko");
  assert.equal((seen[2] as { locale?: string }).locale, "ja");
  assert.equal((seen[3] as { locale?: string }).locale, "zh-TW");
  for (const body of seen.slice(4)) assert.equal("locale" in (body as object), false);
  const client = readFileSync(new URL("../src/components/reservation/client.ts", import.meta.url), "utf8");
  assert.equal(/email|amount|sms|phone/i.test(client), false);
  const page = readFileSync(new URL("../src/components/reservation/ReservationPage.tsx", import.meta.url), "utf8");
  assert.equal(page.includes("requestReservationCheckout(inviteToken, fetch, view.locale)"), true);
  const direct = readFileSync(new URL("../src/components/reservation/DirectCheckout.tsx", import.meta.url), "utf8");
  assert.equal(direct.includes("locale"), true);
});

test("hosted Stripe tags stay canonical, in USD, and old direct nonces stay locale-free", () => {
  const bytes = new Uint8Array(32).fill(0xab);
  for (const locale of ["ko", "ja", "zh-TW"] as const) {
    const params = reservationSessionParams({
      origin: ORIGIN,
      customerId: "cus_test_eastasia",
      emailSha256: "ab".repeat(32),
    });
    setHostedCheckoutLocale(params, locale);
    assert.equal(params.locale, locale);
    assert.equal(params.locale === "zh" || params.locale === "zh-HK" || params.locale === "zh-CN", false);
    assert.equal(params["line_items[0][price_data][currency]"], "usd");
    assert.equal(params["line_items[0][price_data][unit_amount]"], "300");
    const description = params["line_items[0][price_data][product_data][description]"] ?? "";
    assert.match(description, /3 USD/);
    assert.match(description, /149 USD/);
    assert.doesNotMatch(description, /₩|¥|円|NT\$|KRW|JPY|TWD|预约|价格/);
    const nonce = createDirectNonce(locale, bytes);
    assert.equal(readDirectNonce(nonce)?.locale, locale);
    assert.equal(readDirectNonce(nonce)?.value, nonce);
  }
  const traditional = reservationSessionParams({
    origin: ORIGIN,
    customerId: "cus_test_eastasia",
    emailSha256: "ab".repeat(32),
  });
  setHostedCheckoutLocale(traditional, "zh-TW");
  const description = traditional["line_items[0][price_data][product_data][description]"] ?? "";
  assert.match(description, /預約/);
  assert.match(description, /退還/);
  assert.equal(description.includes("预约"), false);

  const legacy = "cd".repeat(32);
  assert.equal(readDirectNonce(legacy)?.locale, null);
  assert.equal(readDirectNonce(`v2:it:${legacy}`)?.locale, "it");
  assert.equal(readDirectNonce(`v2:fr:${legacy}`)?.locale, "fr");
  assert.equal(createDirectNonce("zh-CN", bytes).includes("v2:"), false);
  assert.equal(createDirectNonce("zh", bytes).includes("v2:"), false);
  assert.equal(createDirectNonce("zh-HK", bytes).includes("v2:"), false);
  assert.equal(readDirectNonce(`v2:zh-TW:${legacy}`)?.locale, "zh-TW");
  assert.equal(readDirectNonce(`v2:zh-tw:${legacy}`), null);
  assert.equal(readDirectNonce(`v2:zh-CN:${legacy}`), null);
  assert.equal(readDirectNonce(`v2:zh-HK:${legacy}`), null);
  assert.equal(readDirectNonce(`v2:zh:${legacy}`), null);
});

function inviteStore(options?: { legacyConflict?: boolean }) {
  const customers: { id: string; email: string; metadata: Record<string, string> }[] = [];
  const sessions: StripeCheckoutSession[] = [];
  const created: { params: Record<string, string>; key: string }[] = [];
  const updates: { id: string; metadata: Record<string, string> }[] = [];
  let revealed = false;
  const inviteEmailHash = reservationEmailHash("diver@example.com");
  const legacy: StripeCheckoutSession = {
    id: "cs_test_invitelegacy",
    url: "https://checkout.stripe.com/c/pay/cs_test_invitelegacy",
    status: "open",
    paymentStatus: "unpaid",
    amountTotal: 300,
    currency: "usd",
    mode: "payment",
    metadata: contractMetadata({ emailSha256: inviteEmailHash }),
    clientReferenceId: inviteEmailHash,
    customerId: "cus_test_invitestamp",
    paymentIntentId: null,
    expiresAt: Math.floor(NOW / 1000) + 3600,
    created: Math.floor(NOW / 1000) - 60,
    livemode: false,
    successUrl: `${ORIGIN}/reservation?session_id={CHECKOUT_SESSION_ID}`,
  };
  const knownSessions = () => (options?.legacyConflict && revealed ? [legacy, ...sessions] : sessions);
  const line = [{ quantity: 1, currency: "usd", amountTotal: 300, unitAmount: 300, recurring: false }];
  const stripe: StripeApi = {
    async listCustomersByEmail(email) {
      return customers.filter((customer) => reservationCanonicalEmail(customer.email) === email);
    },
    async createCustomer(input) {
      const customer = { id: "cus_test_invitestamp", email: input.email, metadata: { ...input.metadata } };
      customers.push(customer);
      return customer;
    },
    async retrieveCustomer(id) {
      const customer = customers.find((item) => item.id === id);
      if (!customer) throw new Error("missing customer");
      return customer;
    },
    async createCheckoutSession(params, key) {
      created.push({ params: { ...params }, key });
      if (options?.legacyConflict) {
        revealed = true;
        throw new StripeApiError(409, "idempotency_key_in_use", "idempotency_error", null);
      }
      const metadata: Record<string, string> = {};
      for (const [name, value] of Object.entries(params)) {
        const match = name.match(/^metadata\[(.+)\]$/);
        if (match?.[1]) metadata[match[1]] = value;
      }
      const session: StripeCheckoutSession = {
        id: "cs_test_invitestamp",
        url: "https://checkout.stripe.com/c/pay/cs_test_invitestamp",
        status: "open",
        paymentStatus: "unpaid",
        amountTotal: 300,
        currency: "usd",
        mode: "payment",
        metadata,
        clientReferenceId: params.client_reference_id ?? null,
        customerId: params.customer ?? null,
        paymentIntentId: null,
        expiresAt: Math.floor(NOW / 1000) + 3600,
        created: Math.floor(NOW / 1000),
        livemode: false,
        successUrl: params.success_url ?? null,
      };
      sessions.push(session);
      return session;
    },
    async retrieveCheckoutSession(id) {
      const session = knownSessions().find((item) => item.id === id);
      if (!session) throw new Error("missing session");
      return session;
    },
    async listCheckoutSessions(filter) {
      return knownSessions().filter((session) => !filter.customerId || session.customerId === filter.customerId);
    },
    async expireCheckoutSession(id) {
      const session = knownSessions().find((item) => item.id === id);
      if (!session) throw new Error("missing session");
      session.status = "expired";
      return session;
    },
    async listLineItems() {
      return line;
    },
    async retrievePaymentIntent() {
      throw new Error("no intent on an open invite");
    },
    async retrieveCharge() {
      throw new Error("no charge");
    },
    async listRefunds() {
      return [];
    },
    async listDisputes() {
      return [];
    },
    async updateCheckoutSessionMetadata(id, metadata) {
      updates.push({ id, metadata: { ...metadata } });
      const session = knownSessions().find((item) => item.id === id);
      if (!session) throw new Error("missing session");
      session.metadata = { ...session.metadata, ...metadata };
      return session;
    },
  };
  return { stripe, created, updates };
}

test("invite checkout localizes a new hosted session and keeps the stable idempotency key", async () => {
  const token = issueReservationInvite({
    leadId: LEAD,
    email: "diver@example.com",
    emailVerified: true,
    expiresAtMs: NOW + 86_400_000,
    secret: SECRET,
    nowMs: NOW,
    jti: "paidguidejti000002",
  });
  const config: EnabledReservationConfig = {
    secretKey: "sk_test_paid_guide_fixture",
    webhookSecret: WEBHOOK_SECRET,
    tokenSecret: SECRET,
    origin: ORIGIN,
    livemode: false,
    mode: "test",
  };
  const stamped = inviteStore();
  const decision = await startReservationCheckout({
    inviteToken: token,
    config,
    stripe: stamped.stripe,
    nowMs: NOW,
    mailLocale: "fr",
  });
  assert.equal(decision.kind, "url");
  assert.equal(stamped.created.length, 1);
  const inviteHash = reservationEmailHash("diver@example.com");
  assert.equal(stamped.created[0]?.key, reservationIdempotencyKey(inviteHash, 1));
  assert.equal(stamped.created[0]?.params.locale, "fr");
  assert.equal(
    stamped.created[0]?.params["line_items[0][price_data][product_data][name]"],
    "Frais de réservation WatchDive",
  );
  assert.match(
    stamped.created[0]?.params["line_items[0][price_data][product_data][description]"] ?? "",
    /^Les frais de réservation de 3 USD/,
  );
  assert.equal(stamped.created[0]?.params["metadata[mail_locale]"], undefined);
  assert.equal(stamped.created[0]?.params["metadata[paid_guide_origin]"], undefined);
  assert.equal(stamped.created[0]?.params.success_url?.includes("lang="), false);
  assert.equal(stamped.created[0]?.params.cancel_url?.includes("lang="), false);
  assert.equal(stamped.created[0]?.params["line_items[0][price_data][unit_amount]"], "300");
  assert.equal(stamped.updates.length, 1);
  assert.deepEqual(stamped.updates[0], {
    id: "cs_test_invitestamp",
    metadata: { [META_PAID_GUIDE_ORIGIN]: PAID_GUIDE_ORIGIN, [META_MAIL_LOCALE]: "fr" },
  });

  const again = await startReservationCheckout({
    inviteToken: token,
    config,
    stripe: stamped.stripe,
    nowMs: NOW,
    mailLocale: "it",
  });
  assert.equal(again.kind, "url");
  assert.equal(stamped.created.length, 1);
  assert.equal(stamped.created[0]?.params.locale, "fr");
  assert.equal(stamped.updates.length, 1);
  assert.equal(stamped.updates[0]?.metadata[META_MAIL_LOCALE], "fr");

  const plain = inviteStore();
  const without = await startReservationCheckout({
    inviteToken: token,
    config,
    stripe: plain.stripe,
    nowMs: NOW,
    mailLocale: null,
  });
  assert.equal(without.kind, "url");
  assert.equal(plain.created[0]?.params.locale, undefined);
  assert.equal(plain.created[0]?.params["line_items[0][price_data][product_data][name]"], PRODUCT_NAME);
  assert.equal(plain.created[0]?.key, reservationIdempotencyKey(inviteHash, 1));
  assert.equal(plain.updates.length, 1);
  assert.deepEqual(plain.updates[0]?.metadata, { [META_PAID_GUIDE_ORIGIN]: PAID_GUIDE_ORIGIN });
  assert.equal(plain.created[0]?.params.success_url?.includes("lang="), false);
});

test("an idempotency conflict reuses the original hosted language", async () => {
  const token = issueReservationInvite({
    leadId: LEAD,
    email: "diver@example.com",
    emailVerified: true,
    expiresAtMs: NOW + 86_400_000,
    secret: SECRET,
    nowMs: NOW,
    jti: "paidguidejti000003",
  });
  const config: EnabledReservationConfig = {
    secretKey: "sk_test_paid_guide_fixture",
    webhookSecret: WEBHOOK_SECRET,
    tokenSecret: SECRET,
    origin: ORIGIN,
    livemode: false,
    mode: "test",
  };
  const conflicted = inviteStore({ legacyConflict: true });
  const decision = await startReservationCheckout({
    inviteToken: token,
    config,
    stripe: conflicted.stripe,
    nowMs: NOW,
    mailLocale: "fr",
  });
  assert.equal(decision.kind, "url");
  if (decision.kind === "url") {
    assert.equal(decision.url, "https://checkout.stripe.com/c/pay/cs_test_invitelegacy");
  }
  assert.equal(conflicted.created.length, 1);
  assert.equal(
    conflicted.created[0]?.key,
    reservationIdempotencyKey(reservationEmailHash("diver@example.com"), 1),
  );
  assert.equal(conflicted.created[0]?.params.locale, "fr");
  assert.equal(conflicted.updates.some((update) => Object.hasOwn(update.metadata, "locale")), false);
  assert.equal(conflicted.updates[0]?.id, "cs_test_invitelegacy");
  assert.equal(conflicted.updates[0]?.metadata[META_MAIL_LOCALE], "fr");
});

test("a new zh-TW invite uses Stripe zh-TW and an open session keeps its first body", async () => {
  const token = issueReservationInvite({
    leadId: LEAD,
    email: "diver@example.com",
    emailVerified: true,
    expiresAtMs: NOW + 86_400_000,
    secret: SECRET,
    nowMs: NOW,
    jti: "paidguidejti000004",
  });
  const config: EnabledReservationConfig = {
    secretKey: "sk_test_paid_guide_fixture",
    webhookSecret: WEBHOOK_SECRET,
    tokenSecret: SECRET,
    origin: ORIGIN,
    livemode: false,
    mode: "test",
  };
  const opened = inviteStore();
  const decision = await startReservationCheckout({
    inviteToken: token,
    config,
    stripe: opened.stripe,
    nowMs: NOW,
    mailLocale: "zh-TW",
  });
  assert.equal(decision.kind, "url");
  assert.equal(opened.created.length, 1);
  assert.equal(
    opened.created[0]?.key,
    reservationIdempotencyKey(reservationEmailHash("diver@example.com"), 1),
  );
  assert.equal(opened.created[0]?.params.locale, "zh-TW");
  assert.equal(opened.created[0]?.params["line_items[0][price_data][currency]"], "usd");
  assert.equal(opened.created[0]?.params["line_items[0][price_data][unit_amount]"], "300");
  assert.equal(
    opened.created[0]?.params["line_items[0][price_data][product_data][name]"],
    "WatchDive 預約金",
  );
  assert.match(
    opened.created[0]?.params["line_items[0][price_data][product_data][description]"] ?? "",
    /退還/,
  );
  assert.equal(
    (opened.created[0]?.params["line_items[0][price_data][product_data][description]"] ?? "").includes("预约"),
    false,
  );
  assert.equal(opened.created[0]?.params.success_url?.includes("lang="), false);
  const again = await startReservationCheckout({
    inviteToken: token,
    config,
    stripe: opened.stripe,
    nowMs: NOW,
    mailLocale: "ko",
  });
  assert.equal(again.kind, "url");
  assert.equal(opened.created.length, 1);
  assert.equal(opened.created[0]?.params.locale, "zh-TW");
  assert.equal(opened.updates.at(-1)?.metadata[META_MAIL_LOCALE], "zh-TW");
});

test("direct checkout stamps the page locale and does not put it in the create body", async () => {
  const origin = ORIGIN;
  const nonce = "a".repeat(64);
  const env = {
    WATCHDIVE_RESERVATION_ENABLED: "true",
    STRIPE_SECRET_KEY: "sk_test_fake_direct_reservation",
    STRIPE_WEBHOOK_SECRET: "whsec_fake_direct",
    [ENV_PUBLIC_ORIGIN]: origin,
  };
  const calls: { url: string; params: URLSearchParams; key: string | null }[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = String(input);
    const params = new URLSearchParams(String(init?.body ?? ""));
    calls.push({ url, params, key: new Headers(init?.headers).get("idempotency-key") });
    if (url.includes("/line_items")) {
      return Response.json({
        data: [{ quantity: 1, currency: "usd", amount_total: 300, price: { currency: "usd", unit_amount: 300, type: "one_time" } }],
        has_more: false,
      });
    }
    const metadata: Record<string, string> = {};
    for (const [key, value] of params) {
      if (/^metadata\[/.test(key)) metadata[key.slice(9, -1)] = value;
    }
    return Response.json({
      id: "cs_test_direct123",
      url: "https://checkout.stripe.com/c/pay/cs_test_direct123",
      status: "open",
      payment_status: "unpaid",
      amount_total: 300,
      currency: "usd",
      mode: "payment",
      metadata,
      client_reference_id: null,
      customer: null,
      payment_intent: null,
      expires_at: 2_000_000_000,
      created: 1_800_000_000,
      livemode: false,
      success_url: params.get("success_url"),
    });
  };
  const measurement = {
    captureDirect: async () => {},
  } as NonNullable<ReservationDeps["measurement"]>;
  const request = (locale?: string) =>
    new Request(`${origin}/api/reservation/direct`, {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({
        action: "checkout",
        nonce,
        acceptedTerms: true,
        termsVersion: TERMS_VERSION,
        ...(locale ? { locale } : {}),
      }),
    });
  const opened = await handleDirectReservation(request("fr"), {
    env,
    fetchImpl,
    nowMs: 1_800_000_000_000,
    measurement,
  });
  assert.equal(opened.status, 200);
  const creates = calls.filter((call) => call.url.endsWith("/sessions"));
  const updates = calls.filter((call) => call.url.endsWith("/cs_test_direct123"));
  assert.equal(creates.length, 1);
  assert.equal(creates[0]?.key, `wd_direct_v1_${directHash(nonce)}`);
  assert.equal(creates[0]?.params.get("metadata[mail_locale]"), null);
  assert.equal(creates[0]?.params.get("metadata[paid_guide_origin]"), null);
  assert.equal(creates[0]?.params.get("success_url")?.includes("lang="), false);
  assert.equal(creates[0]?.params.get("cancel_url")?.includes("lang="), false);
  assert.equal(creates[0]?.params.has("customer_email"), false);
  assert.equal(updates.length, 1);
  assert.equal(updates[0]?.params.get("metadata[mail_locale]"), "fr");
  assert.equal(updates[0]?.params.get("metadata[paid_guide_origin]"), PAID_GUIDE_ORIGIN);
  assert.equal(updates[0]?.key, null);

  calls.length = 0;
  const skipped = await handleDirectReservation(request("de"), {
    env,
    fetchImpl,
    nowMs: 1_800_000_000_000,
    measurement,
  });
  assert.equal(skipped.status, 200);
  const deUpdates = calls.filter((call) => call.url.endsWith("/cs_test_direct123"));
  assert.equal(deUpdates.length, 1);
  assert.equal(deUpdates[0]?.params.get("metadata[mail_locale]"), null);
  assert.equal(deUpdates[0]?.params.get("metadata[paid_guide_origin]"), PAID_GUIDE_ORIGIN);
  assert.equal(deUpdates[0]?.params.get("success_url"), null);
});

type ResendHit = { key: string | null; body: Record<string, unknown> };

function paidWorld(input: {
  locale: string;
  direct?: boolean;
  refunded?: boolean;
  expired?: boolean;
  origin?: boolean;
  chargeCreated?: number;
  claimedAt?: string;
  /** An older clean fee on the same address, with no paid-guide origin. */
  priorFee?: boolean;
}) {
  const emailHash = hashOf(EMAIL);
  const direct = input.direct === true;
  const metadata = contractMetadata({ emailSha256: direct ? "" : emailHash });
  if (direct) delete metadata.email_sha256;
  metadata[META_MAIL_LOCALE] = input.locale;
  if (input.origin !== false) metadata[META_PAID_GUIDE_ORIGIN] = PAID_GUIDE_ORIGIN;
  if (direct) {
    metadata.entry_flow = DIRECT_FLOW;
    metadata.browser_proof = "ab".repeat(32);
  }
  const sessionId = direct ? "cs_test_paidguidedirect" : "cs_test_paidguideinvite";
  const intentMeta: Record<string, string> = {};
  if (input.claimedAt) intentMeta[META_PAID_GUIDE_CLAIMED_AT] = input.claimedAt;
  const chargeCreated = input.chargeCreated ?? Math.floor(NOW / 1000);
  const hits: ResendHit[] = [];
  let resendStatus = 200;
  let resendBody: unknown = { id: "em_test_paidguide" };
  const session = {
    id: sessionId,
    url: null,
    status: input.expired ? "expired" : "complete",
    payment_status: input.expired ? "unpaid" : "paid",
    amount_total: 300,
    currency: "usd",
    mode: "payment",
    metadata,
    client_reference_id: direct ? null : emailHash,
    customer: "cus_test_paidguide",
    payment_intent: input.expired ? null : "pi_test_paidguide",
    expires_at: Math.floor(NOW / 1000) + 3600,
    created: Math.floor(NOW / 1000),
    livemode: false,
    success_url: `${ORIGIN}/reservation?session_id={CHECKOUT_SESSION_ID}`,
  };
  const piPosts: Record<string, string>[] = [];
  const oldPiPosts: Record<string, string>[] = [];
  const oldIntentMeta: Record<string, string> = {};
  const olderMetadata = contractMetadata({ emailSha256: emailHash });
  const older = input.priorFee
    ? {
        id: "cs_test_paidguideold",
        url: null,
        status: "complete",
        payment_status: "paid",
        amount_total: 300,
        currency: "usd",
        mode: "payment",
        metadata: olderMetadata,
        client_reference_id: emailHash,
        customer: "cus_test_paidguide",
        payment_intent: "pi_test_paidguideold",
        expires_at: Math.floor(NOW / 1000) + 3600,
        created: Math.floor(NOW / 1000) - 86_400,
        livemode: false,
        success_url: `${ORIGIN}/reservation?session_id={CHECKOUT_SESSION_ID}`,
      }
    : null;
  const lineItem = {
    id: "li_test_paidguide",
    quantity: 1,
    currency: "usd",
    amount_total: 300,
    price: { unit_amount: 300, currency: "usd", type: "one_time" },
  };

  const fetchImpl: typeof fetch = async (resource, init) => {
    const url = resource instanceof URL ? resource : new URL(typeof resource === "string" ? resource : resource.url);
    const method = init?.method ?? "GET";
    const body = typeof init?.body === "string" ? init.body : "";
    if (url.hostname === "api.resend.com") {
      hits.push({
        key: new Headers(init?.headers).get("idempotency-key"),
        body: JSON.parse(body) as Record<string, unknown>,
      });
      return Response.json(resendBody, { status: resendStatus });
    }
    if (url.hostname !== "api.stripe.com") throw new Error(`unexpected host ${url.hostname}`);
    const path = url.pathname;
    const list = (data: unknown[]) => Response.json({ data, has_more: false });
    if (path === "/v1/customers" && method === "GET") {
      return list([{ id: "cus_test_paidguide", email: EMAIL, metadata: {} }]);
    }
    if (path === "/v1/customers/cus_test_paidguide") {
      return Response.json({ id: "cus_test_paidguide", email: EMAIL, metadata: {} });
    }
    if (path === "/v1/checkout/sessions" && method === "GET") {
      const rows = older ? [older, session] : [session];
      const paymentIntent = url.searchParams.get("payment_intent");
      return list(paymentIntent ? rows.filter((row) => row.payment_intent === paymentIntent) : rows);
    }
    if (/^\/v1\/checkout\/sessions\/cs_test_paidguide\w+\/line_items$/.test(path)) {
      return list([lineItem]);
    }
    if (older && path === `/v1/checkout/sessions/${older.id}`) return Response.json(older);
    if (path === `/v1/checkout/sessions/${sessionId}`) return Response.json(session);
    if (path === "/v1/payment_intents/pi_test_paidguide" && method === "GET") {
      return Response.json({
        id: "pi_test_paidguide",
        amount: 300,
        currency: "usd",
        status: "succeeded",
        metadata: { ...intentMeta },
        latest_charge: "ch_test_paidguide",
      });
    }
    if (path === "/v1/payment_intents/pi_test_paidguide" && method === "POST") {
      const params = new URLSearchParams(body);
      const patch: Record<string, string> = {};
      for (const [key, value] of params) {
        const match = key.match(/^metadata\[(.+)\]$/);
        if (match?.[1]) {
          intentMeta[match[1]] = value;
          patch[match[1]] = value;
        }
      }
      piPosts.push(patch);
      return Response.json({
        id: "pi_test_paidguide",
        amount: 300,
        currency: "usd",
        status: "succeeded",
        metadata: { ...intentMeta },
        latest_charge: "ch_test_paidguide",
      });
    }
    if (path === "/v1/payment_intents/pi_test_paidguideold" && method === "GET") {
      return Response.json({
        id: "pi_test_paidguideold",
        amount: 300,
        currency: "usd",
        status: "succeeded",
        metadata: { ...oldIntentMeta },
        latest_charge: "ch_test_paidguideold",
      });
    }
    if (path === "/v1/payment_intents/pi_test_paidguideold" && method === "POST") {
      const params = new URLSearchParams(body);
      const patch: Record<string, string> = {};
      for (const [key, value] of params) {
        const match = key.match(/^metadata\[(.+)\]$/);
        if (match?.[1]) {
          oldIntentMeta[match[1]] = value;
          patch[match[1]] = value;
        }
      }
      oldPiPosts.push(patch);
      return Response.json({
        id: "pi_test_paidguideold",
        amount: 300,
        currency: "usd",
        status: "succeeded",
        metadata: { ...oldIntentMeta },
        latest_charge: "ch_test_paidguideold",
      });
    }
    if (path === "/v1/charges/ch_test_paidguideold") {
      return Response.json({
        id: "ch_test_paidguideold",
        amount: 300,
        amount_refunded: 0,
        currency: "usd",
        refunded: false,
        disputed: false,
        payment_intent: "pi_test_paidguideold",
        created: Math.floor(Date.parse("2026-10-01T00:00:00.000Z") / 1000),
      });
    }
    if (path === "/v1/charges/ch_test_paidguide") {
      return Response.json({
        id: "ch_test_paidguide",
        amount: 300,
        amount_refunded: input.refunded ? 300 : 0,
        currency: "usd",
        refunded: input.refunded === true,
        disputed: false,
        payment_intent: "pi_test_paidguide",
        created: chargeCreated,
      });
    }
    if (path === "/v1/refunds") {
      return list(
        input.refunded
          ? [{ id: "re_test_paidguide", amount: 300, currency: "usd", status: "succeeded" }]
          : [],
      );
    }
    if (path === "/v1/disputes") return list([]);
    return Response.json({ error: { type: "invalid_request_error", code: "missing" } }, { status: 404 });
  };

  return {
    fetchImpl,
    hits,
    piPosts,
    oldPiPosts,
    intentMeta,
    sessionId,
    olderSessionId: older?.id ?? null,
    setResend(status: number, body: unknown) {
      resendStatus = status;
      resendBody = body;
    },
  };
}

function sign(payload: string): string {
  const seconds = Math.floor(NOW / 1000);
  const mac = createHmac("sha256", WEBHOOK_SECRET).update(`${seconds}.${payload}`).digest("hex");
  return `t=${seconds},v1=${mac}`;
}

function webhookRequest(payload: string): Request {
  return new Request(`${ORIGIN}/api/reservation/webhook`, {
    method: "POST",
    headers: { "stripe-signature": sign(payload), "content-type": "application/json" },
    body: payload,
  });
}

function guideEnv(flag: boolean): Record<string, string> {
  return {
    WATCHDIVE_RESERVATION_ENABLED: "true",
    WATCHDIVE_RESERVATION_ALLOW_LIVE: "false",
    STRIPE_SECRET_KEY: "sk_test_paid_guide_fixture",
    STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
    [ENV_PUBLIC_ORIGIN]: ORIGIN,
    ...(flag
      ? { WATCHDIVE_PAID_GUIDE_ENABLED: "true", RESEND_API_KEY: "re_test_paid_guide_fixture" }
      : {}),
  };
}

async function postWebhook(
  world: ReturnType<typeof paidWorld>,
  payload: string,
  flag: boolean,
  measure?: (snapshot: ReservationSnapshot) => Promise<string> | string,
) {
  const measured: ReservationSnapshot[] = [];
  const previous = process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION;
  process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION = "disabled";
  try {
    const response = await handleReservationWebhook(webhookRequest(payload), {
      env: guideEnv(flag),
      fetchImpl: world.fetchImpl,
      nowMs: NOW,
      measurement: {
        completed: async (_email: string, snapshot: ReservationSnapshot) => {
          measured.push(snapshot);
          return measure ? await measure(snapshot) : "sent";
        },
      } as NonNullable<ReservationDeps["measurement"]>,
    });
    return {
      status: response.status,
      body: (await response.json()) as Record<string, unknown>,
      measured,
    };
  } finally {
    if (previous === undefined) delete process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION;
    else process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION = previous;
  }
}

test("a settled payment sends one guide and a replay does not send another", async () => {
  const world = paidWorld({ locale: "fr" });
  const payload = JSON.stringify({
    id: "evt_paid_guide_fr",
    type: "checkout.session.completed",
    livemode: false,
    data: { object: { id: world.sessionId } },
  });
  const first = await postWebhook(world, payload, true);
  assert.equal(first.status, 200);
  assert.equal(first.body.paid, true);
  assert.equal(world.hits.length, 1);
  assert.equal(world.hits[0]?.key, "watchdive-paid-guide-v1-cs_test_paidguideinvite");
  assert.equal(world.hits[0]?.body.subject, "Frais de réservation WatchDive reçus");
  assert.equal(world.hits[0]?.body.from, `WatchDive <${FIXED_SENDER_MAILBOX}>`);
  assert.equal(world.hits[0]?.body.reply_to, FIXED_SENDER_MAILBOX);
  assert.deepEqual(world.hits[0]?.body.to, [EMAIL]);
  assert.equal(String(world.hits[0]?.body.html).includes("[QA]"), false);
  assert.equal(String(world.hits[0]?.body.text).includes("USD $3.00"), true);
  assert.equal(String(world.hits[0]?.body.text).includes("affordable"), false);
  assert.equal(world.piPosts[0]?.[META_PAID_GUIDE_CLAIMED_AT], "2026-10-23T12:00:00.000Z");
  assert.equal(world.piPosts[1]?.[META_PAID_GUIDE_SENT], "1");
  assert.equal(world.piPosts.length, 2);

  const second = await postWebhook(world, payload, true);
  assert.equal(second.status, 200);
  assert.equal(second.body.paid, true);
  assert.equal(world.hits.length, 1);
  assert.equal(world.piPosts.length, 2);
});

test("a second clean fee is mailed, and Purchase dedup stays on the older session", async () => {
  const world = paidWorld({ locale: "fr", priorFee: true });
  const payload = JSON.stringify({
    id: "evt_paid_guide_second_fee",
    type: "checkout.session.completed",
    livemode: false,
    data: { object: { id: world.sessionId } },
  });
  const result = await postWebhook(world, payload, true);
  assert.equal(result.status, 200);
  assert.equal(result.body.paid, true);
  assert.equal(result.body.sessionId, world.olderSessionId);
  assert.equal(result.body.duplicatePaid, true);
  assert.equal(result.measured.length, 1);
  assert.equal(result.measured[0]?.sessionId, world.olderSessionId);
  assert.equal(result.measured[0]?.duplicatePaid, true);
  assert.equal(world.hits.length, 1);
  assert.equal(world.hits[0]?.key, `watchdive-paid-guide-v1-${world.sessionId}`);
  assert.equal(world.hits[0]?.body.subject, "Frais de réservation WatchDive reçus");
  assert.equal(world.piPosts.length, 2);
  assert.equal(world.oldPiPosts.length, 0);
});

test("a payment_intent for the new fee does not mail the older charge", async () => {
  const world = paidWorld({ locale: "fr", priorFee: true });
  const payload = JSON.stringify({
    id: "evt_paid_guide_second_pi",
    type: "payment_intent.succeeded",
    livemode: false,
    data: { object: { id: "pi_test_paidguide" } },
  });
  const result = await postWebhook(world, payload, true);
  assert.equal(result.status, 200);
  assert.equal(result.body.paid, true);
  assert.equal(result.body.sessionId, world.olderSessionId);
  assert.equal(result.body.duplicatePaid, true);
  assert.equal(result.measured[0]?.sessionId, world.olderSessionId);
  assert.equal(world.hits.length, 1);
  assert.equal(world.hits[0]?.key, `watchdive-paid-guide-v1-${world.sessionId}`);
  assert.equal(world.oldPiPosts.length, 0);
  assert.equal(world.piPosts.length, 2);
});

test("a measurement retry still delivers the paid guide once", async () => {
  const world = paidWorld({ locale: "fr" });
  const payload = JSON.stringify({
    id: "evt_paid_guide_measure",
    type: "checkout.session.completed",
    livemode: false,
    data: { object: { id: world.sessionId } },
  });
  let measureCalls = 0;
  const measure = () => {
    measureCalls += 1;
    assert.equal(world.hits.length, 1);
    return "retry";
  };
  const first = await postWebhook(world, payload, true, measure);
  assert.equal(first.status, 500);
  assert.equal(first.body.error, "measurement_unavailable");
  assert.equal(first.body.retryable, true);
  assert.equal(world.hits.length, 1);
  assert.equal(world.hits[0]?.key, `watchdive-paid-guide-v1-${world.sessionId}`);
  const second = await postWebhook(world, payload, true, measure);
  assert.equal(second.status, 500);
  assert.equal(second.body.error, "measurement_unavailable");
  assert.equal(world.hits.length, 1);
  assert.equal(measureCalls, 2);
  assert.equal(world.piPosts.filter((post) => post[META_PAID_GUIDE_SENT] === "1").length, 1);
});

test("a direct Checkout payment uses the stamped locale", async () => {
  const world = paidWorld({ locale: "es", direct: true });
  const payload = JSON.stringify({
    id: "evt_paid_guide_es",
    type: "checkout.session.completed",
    livemode: false,
    data: { object: { id: world.sessionId } },
  });
  const result = await postWebhook(world, payload, true);
  assert.equal(result.status, 200);
  assert.equal(result.body.paid, true);
  assert.equal(world.hits.length, 1);
  assert.equal(world.hits[0]?.body.subject, "Reserva de WatchDive recibida");
  assert.equal(String(world.hits[0]?.body.html).includes('lang="es"'), true);
  assert.deepEqual(world.hits[0]?.body.to, [EMAIL]);
});

test("ko, ja, and zh-TW receipts follow stamped metadata and keep the payment key", async () => {
  const expected = {
    ko: "WatchDive 예약금을 받았습니다",
    ja: "WatchDive の予約金を受領しました",
    "zh-TW": "已收到 WatchDive 預約金",
  } as const;
  for (const locale of ["ko", "ja", "zh-TW"] as const) {
    const world = paidWorld({ locale, direct: locale === "ja" });
    const result = await postWebhook(
      world,
      JSON.stringify({
        id: `evt_paid_guide_${locale === "zh-TW" ? "zhtw" : locale}`,
        type: "checkout.session.completed",
        livemode: false,
        data: { object: { id: world.sessionId } },
      }),
      true,
    );
    assert.equal(result.status, 200);
    assert.equal(result.body.paid, true);
    assert.equal(world.hits.length, 1);
    assert.equal(world.hits[0]?.key, `watchdive-paid-guide-v1-${world.sessionId}`);
    assert.equal(world.hits[0]?.body.subject, expected[locale]);
    const html = String(world.hits[0]?.body.html);
    const text = String(world.hits[0]?.body.text);
    assert.equal(html.includes(`lang="${locale}"`), true);
    assert.equal(text.includes("USD $3.00"), true);
    assert.equal(text.includes("USD $149.00"), true);
    assert.equal(text.includes("USD $152.00"), true);
    assert.equal(/₩|¥|円|NT\$|KRW|JPY|TWD/.test(`${text}\n${html}`), false);
    if (locale === "zh-TW") {
      assert.equal(text.includes("預約"), true);
      assert.equal(text.includes("僅在我們取消上市時退還"), true);
      assert.equal(text.includes("预约"), false);
      assert.equal(html.includes("预约"), false);
    }
    const replay = await postWebhook(
      world,
      JSON.stringify({
        id: `evt_paid_guide_${locale === "zh-TW" ? "zhtw" : locale}_replay`,
        type: "checkout.session.completed",
        livemode: false,
        data: { object: { id: world.sessionId } },
      }),
      true,
    );
    assert.equal(replay.status, 200);
    assert.equal(world.hits.length, 1);
  }
});

test("refund and expiry are not a new success, and the flag gates production", async () => {
  const refunded = paidWorld({ locale: "en", refunded: true });
  const refundPayload = JSON.stringify({
    id: "evt_paid_guide_refund",
    type: "charge.refunded",
    livemode: false,
    data: { object: { id: "ch_test_paidguide" } },
  });
  const refund = await postWebhook(refunded, refundPayload, true);
  assert.equal(refund.status, 200);
  assert.equal(refund.body.paid, false);
  assert.equal(refund.body.status, "refunded");
  assert.equal(refunded.hits.length, 0);
  assert.equal(refunded.piPosts.length, 0);

  const expired = paidWorld({ locale: "en", expired: true });
  const expiredPayload = JSON.stringify({
    id: "evt_paid_guide_expired",
    type: "checkout.session.expired",
    livemode: false,
    data: { object: { id: expired.sessionId } },
  });
  const cancel = await postWebhook(expired, expiredPayload, true);
  assert.equal(cancel.status, 200);
  assert.equal(cancel.body.paid, false);
  assert.equal(expired.hits.length, 0);

  const silent = paidWorld({ locale: "en" });
  const paidPayload = JSON.stringify({
    id: "evt_paid_guide_off",
    type: "checkout.session.completed",
    livemode: false,
    data: { object: { id: silent.sessionId } },
  });
  const off = await postWebhook(silent, paidPayload, false);
  assert.equal(off.status, 200);
  assert.equal(off.body.paid, true);
  assert.equal(silent.hits.length, 0);
  assert.equal(silent.piPosts.length, 0);
});

test("provider errors keep a receipt pending and QA stays on one inbox", async () => {
  const failing = paidWorld({ locale: "it" });
  failing.setResend(500, {});
  const payload = JSON.stringify({
    id: "evt_paid_guide_down",
    type: "checkout.session.completed",
    livemode: false,
    data: { object: { id: failing.sessionId } },
  });
  const down = await postWebhook(failing, payload, true);
  assert.equal(down.status, 500);
  assert.equal(down.body.error, "paid_guide_unavailable");
  assert.equal(failing.hits.length, 3);
  assert.equal(failing.piPosts.length, 1);
  assert.equal(typeof failing.intentMeta[META_PAID_GUIDE_CLAIMED_AT], "string");
  assert.equal(failing.intentMeta[META_PAID_GUIDE_SENT], undefined);

  const rejected = paidWorld({ locale: "en" });
  rejected.setResend(400, {});
  const bad = await postWebhook(
    rejected,
    JSON.stringify({
      id: "evt_paid_guide_bad",
      type: "checkout.session.completed",
      livemode: false,
      data: { object: { id: rejected.sessionId } },
    }),
    true,
  );
  assert.equal(bad.status, 500);
  assert.equal(bad.body.error, "paid_guide_unavailable");
  assert.equal(rejected.hits.length, 1);
  assert.equal(rejected.piPosts.length, 1);
  assert.equal(rejected.intentMeta[META_PAID_GUIDE_SENT], undefined);

  const malformed = paidWorld({ locale: "en" });
  malformed.setResend(200, {});
  const unread = await postWebhook(
    malformed,
    JSON.stringify({
      id: "evt_paid_guide_malformed",
      type: "checkout.session.completed",
      livemode: false,
      data: { object: { id: malformed.sessionId } },
    }),
    true,
  );
  assert.equal(unread.status, 500);
  assert.equal(malformed.piPosts.length, 1);
  assert.equal(malformed.intentMeta[META_PAID_GUIDE_SENT], undefined);

  let fetches = 0;
  const stored: Record<string, string> = {};
  let updates = 0;
  const stripe = {
    async retrievePaymentIntent(id: string): Promise<StripePaymentIntent> {
      return {
        id,
        amount: 300,
        currency: "usd",
        status: "succeeded",
        metadata: { ...stored },
        latestChargeId: "ch_test_paidguide",
      };
    },
    async updatePaymentIntentMetadata(_id: string, metadata: Record<string, string>) {
      updates += 1;
      if (updates > 1) throw new Error("stamp failed");
      Object.assign(stored, metadata);
      return {
        id: _id,
        amount: 300,
        currency: "usd",
        status: "succeeded",
        metadata: { ...stored },
        latestChargeId: "ch_test_paidguide",
      };
    },
  } as unknown as StripeApi;
  const env = {
    WATCHDIVE_PAID_GUIDE_ENABLED: "true",
    RESEND_API_KEY: "re_test_paid_guide_fixture",
  };
  const session = {
    id: "cs_test_paidguide",
    metadata: { [META_MAIL_LOCALE]: "en", [META_PAID_GUIDE_ORIGIN]: PAID_GUIDE_ORIGIN },
    paymentIntentId: "pi_test_paidguide",
  } as StripeCheckoutSession;
  const sent = await deliverPaidReservationGuide({
    env,
    fetchImpl: async () => {
      fetches += 1;
      return Response.json({ id: "em_test_1" });
    },
    sleep: async () => {},
    stripe,
    snapshot: snapshot(),
    session,
    to: "diver@example.com",
    origin: ORIGIN,
    nowMs: NOW,
    eventType: "checkout.session.completed",
    eventObjectId: "cs_test_paidguide",
  });
  assert.equal(sent, "retry");
  assert.equal(fetches, 1);
  assert.equal(stored[META_PAID_GUIDE_CLAIMED_AT], "2026-10-23T12:00:00.000Z");
  assert.equal(stored[META_PAID_GUIDE_SENT], undefined);

  await assert.rejects(
    () =>
      deliverPaidReservationGuide({
        env,
        fetchImpl: async () => {
          fetches += 1;
          return Response.json({ id: "em_test_2" });
        },
        sleep: async () => {},
        snapshot: snapshot({ sessionId: "cs_test_qalock" }),
        session: { ...session, id: "cs_test_qalock" },
        to: "person@example.com",
        origin: ORIGIN,
        qa: true,
      }),
    /Jay team inbox/,
  );
  assert.equal(fetches, 1);

  const qa = await deliverPaidReservationGuide({
    env: { RESEND_API_KEY: "re_test_paid_guide_qa_fixture" },
    fetchImpl: async () => {
      fetches += 1;
      return Response.json({ id: "em_test_qa" });
    },
    sleep: async () => {},
    stripe,
    snapshot: snapshot({ sessionId: "cs_test_qajay" }),
    session: { ...session, id: "cs_test_qajay", metadata: { [META_MAIL_LOCALE]: "it" } },
    to: `  ${PAID_GUIDE_QA_INBOX.toUpperCase()} `,
    origin: ORIGIN,
    qa: true,
    qaDay: "20261202",
  });
  assert.equal(qa, "sent");
  assert.equal(fetches, 2);
});

test("a guide retry refuses the webhook ack and a foreign session is ignored", async () => {
  const previous = process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION;
  process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION = "disabled";
  try {
    const world = paidWorld({ locale: "en" });
    const payload = JSON.stringify({
      id: "evt_paid_guide_retry",
      type: "checkout.session.completed",
      livemode: false,
      data: { object: { id: world.sessionId } },
    });
    const config: EnabledReservationConfig = {
      secretKey: "sk_test_paid_guide_fixture",
      webhookSecret: WEBHOOK_SECRET,
      tokenSecret: null,
      origin: ORIGIN,
      livemode: false,
      mode: "test",
    };
    let calls = 0;
    const result = await processReservationWebhook({
      rawBody: payload,
      signatureHeader: sign(payload),
      config,
      stripe: createStripeClient({
        secretKey: config.secretKey,
        fetchImpl: world.fetchImpl,
      }),
      nowMs: NOW,
      paidGuide: async () => {
        calls += 1;
        return "retry";
      },
    });
    assert.equal(calls, 1);
    assert.equal(result.httpStatus, 500);
    assert.equal(result.body.error, "paid_guide_unavailable");
    assert.equal(world.hits.length, 0);

    const inspected: InspectedSession[] = [
      { kind: "foreign" },
      {
        kind: "paid",
        session: {
          id: "cs_test_paidguide",
          url: null,
          status: "complete",
          paymentStatus: "paid",
          amountTotal: 300,
          currency: "usd",
          mode: "payment",
          metadata: { [META_MAIL_LOCALE]: "fr" },
          clientReferenceId: null,
          customerId: null,
          paymentIntentId: "pi_test_paidguide",
          expiresAt: 0,
          created: 0,
          livemode: false,
          successUrl: null,
        },
        chargeCreated: 0,
        amountRefunded: 0,
        amountRefundPending: 0,
        refundState: "none",
        dispute: "none",
      },
    ];
    assert.equal(sessionForPaidGuide(inspected, snapshot())?.metadata[META_MAIL_LOCALE], "fr");
    assert.equal(sessionForPaidGuide([{ kind: "foreign" }], snapshot()), null);
  } finally {
    if (previous === undefined) delete process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION;
    else process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION = previous;
  }
});

test("historical payments and unrelated events do not send", async () => {
  const historical = paidWorld({ locale: "en", origin: false });
  const paid = JSON.stringify({
    id: "evt_paid_guide_historical",
    type: "checkout.session.completed",
    livemode: false,
    data: { object: { id: historical.sessionId } },
  });
  const old = await postWebhook(historical, paid, true);
  assert.equal(old.status, 200);
  assert.equal(old.body.paid, true);
  assert.equal(historical.hits.length, 0);
  assert.equal(historical.piPosts.length, 0);

  const unrelated = paidWorld({ locale: "en" });
  const refundFailed = JSON.stringify({
    id: "evt_paid_guide_unrelated",
    type: "refund.failed",
    livemode: false,
    data: { object: { id: "re_test_unrelated", charge: "ch_test_paidguide" } },
  });
  const later = await postWebhook(unrelated, refundFailed, true);
  assert.equal(later.status, 200);
  assert.equal(later.body.paid, true);
  assert.equal(unrelated.hits.length, 0);
  assert.equal(unrelated.piPosts.length, 0);
});

test("a charge after the cutover can send without the origin stamp", async () => {
  const world = paidWorld({
    locale: "fr",
    origin: false,
    chargeCreated: Math.floor(Date.parse("2026-12-02T00:00:00.000Z") / 1000),
  });
  const payload = JSON.stringify({
    id: "evt_paid_guide_cutover",
    type: "payment_intent.succeeded",
    livemode: false,
    data: { object: { id: "pi_test_paidguide" } },
  });
  const result = await postWebhook(world, payload, true);
  assert.equal(result.status, 200);
  assert.equal(result.body.paid, true);
  assert.equal(world.hits.length, 1);
  assert.equal(world.hits[0]?.body.subject, "Frais de réservation WatchDive reçus");
});

test("a rejected sender credential can be repaired without losing or duplicating a paid receipt", async () => {
  for (const status of [401, 403]) {
    const world = paidWorld({ locale: "it" });
    const payload = JSON.stringify({
      id: "evt_paid_guide_credentials",
      type: "checkout.session.completed",
      livemode: false,
      data: { object: { id: world.sessionId } },
    });
    world.setResend(status, {});
    const failed = await postWebhook(world, payload, true);
    assert.equal(failed.status, 500);
    assert.equal(failed.body.error, "paid_guide_misconfigured");
    assert.equal(failed.body.retryable, true);
    assert.equal(world.intentMeta[META_PAID_GUIDE_SENT], undefined);

    world.setResend(200, { id: "em_paid_guide_repaired" });
    assert.equal((await postWebhook(world, payload, true)).status, 200);
    assert.equal(world.intentMeta[META_PAID_GUIDE_SENT], "1");
    assert.equal((await postWebhook(world, payload, true)).status, 200);
    assert.equal(world.hits.length, 2);
    assert.equal(world.hits[0]?.key, world.hits[1]?.key);
  }
});

test("a stale claim is not replayed and a missing sender key stays retryable", async () => {
  const stale = paidWorld({ locale: "en", claimedAt: "2026-10-22T12:00:00.000Z" });
  const payload = JSON.stringify({
    id: "evt_paid_guide_stale",
    type: "checkout.session.completed",
    livemode: false,
    data: { object: { id: stale.sessionId } },
  });
  const held = await postWebhook(stale, payload, true);
  assert.equal(held.status, 200);
  assert.equal(held.body.paid, true);
  assert.equal(stale.hits.length, 0);
  assert.equal(stale.piPosts.length, 0);
  assert.equal(stale.intentMeta[META_PAID_GUIDE_SENT], undefined);

  const bare = paidWorld({ locale: "en" });
  const env = guideEnv(true);
  delete env.RESEND_API_KEY;
  const previous = process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION;
  process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION = "disabled";
  try {
    const response = await handleReservationWebhook(
      webhookRequest(
        JSON.stringify({
          id: "evt_paid_guide_nokey",
          type: "checkout.session.completed",
          livemode: false,
          data: { object: { id: bare.sessionId } },
        }),
      ),
      {
        env,
        fetchImpl: bare.fetchImpl,
        nowMs: NOW,
        measurement: {
          completed: async () => "sent",
        } as NonNullable<ReservationDeps["measurement"]>,
      },
    );
    const body = (await response.json()) as Record<string, unknown>;
    assert.equal(response.status, 500);
    assert.equal(body.error, "paid_guide_misconfigured");
    assert.equal(body.retryable, true);
    assert.equal(bare.hits.length, 0);
    assert.equal(bare.piPosts.length, 0);
  } finally {
    if (previous === undefined) delete process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION;
    else process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION = previous;
  }
});
