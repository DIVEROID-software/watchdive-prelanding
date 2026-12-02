// Isolated paid-guide QA.
// A signed fixture event walks the real webhook and the real Resend sender.
// It does not call Stripe, does not write Notion, and does not record a purchase.
// --dry-run is the default. --send delivers one QA message per locale to the
// Jay team inbox. A second run the same day reuses the Resend idempotency key.
//
//   node --experimental-strip-types scripts/paid-guide-qa.ts --dry-run
//   node --experimental-strip-types scripts/paid-guide-qa.ts --send \
//     --receipt /Users/macm4/.config/watchdive-autopilot/acquisition-qa-20261202/paid-guide-qa.json
import { createHmac } from "node:crypto";
import { writeFile } from "node:fs/promises";

import { DIRECT_FLOW, directHash } from "../src/lib/reservation/directIdentity.ts";
import { contractMetadata, reservationEmailHash } from "../src/lib/reservation/checkout.ts";
import { reservationCanonicalEmail } from "../src/lib/reservation/emailIdentity.ts";
import {
  deliverPaidReservationGuide,
  PAID_GUIDE_QA_INBOX,
  renderPaidGuide,
} from "../src/lib/reservation/paidGuide.ts";
import { META_MAIL_LOCALE, type PaidGuideLocale } from "../src/lib/reservation/paidGuideLocale.ts";
import { processReservationWebhook } from "../src/lib/reservation/webhook.ts";
import type { EnabledReservationConfig } from "../src/lib/reservation/config.ts";
import type { StripeApi, StripeCheckoutSession } from "../src/lib/reservation/stripeApi.ts";

const ORIGIN = "https://watchdive.diveroid.com";
const FIXTURE_SECRET = "whsec_paidguide_qa_fixture_local_only";
const QA_DAY = "20261202";
const OFFICE_RECEIPT =
  "/Users/macm4/.config/watchdive-autopilot/acquisition-qa-20261202/paid-guide-qa.json";
const QA_BANNER: Record<PaidGuideLocale, string> = {
  en: "QA test only. This is not a real purchase. No card was charged.",
  fr: "Test QA uniquement. Ceci n’est pas un achat réel. Aucune carte n’a été débitée.",
  es: "Solo una prueba de QA. Esto no es una compra real. No se cargó ninguna tarjeta.",
  it: "Solo un test QA. Questo non è un acquisto reale. Nessuna carta è stata addebitata.",
  ko: "QA 테스트 전용입니다. 실제 구매가 아니며, 카드 결제는 없습니다.",
  ja: "QA テスト専用です。実際の購入ではありません。カードへの請求はありません。",
  "zh-TW": "僅供 QA 測試。這不是實際購買。沒有任何卡片被扣款。",
};

const FLOWS: { locale: PaidGuideLocale; direct: boolean; sessionId: string }[] = [
  { locale: "en", direct: false, sessionId: "cs_test_wdpaidguideen" },
  { locale: "fr", direct: false, sessionId: "cs_test_wdpaidguidefr" },
  { locale: "it", direct: true, sessionId: "cs_test_wdpaidguideit" },
  { locale: "es", direct: true, sessionId: "cs_test_wdpaidguidees" },
  { locale: "ko", direct: false, sessionId: "cs_test_wdpaidguideko" },
  { locale: "ja", direct: true, sessionId: "cs_test_wdpaidguideja" },
  { locale: "zh-TW", direct: false, sessionId: "cs_test_wdpaidguidezhtw" },
];

/** Stripe object ids stay alphanumeric. zh-TW is the canonical mail locale. */
function stripeSlug(locale: PaidGuideLocale): string {
  return locale === "zh-TW" ? "zhtw" : locale;
}

type Outcome = { locale: PaidGuideLocale; flow: "invite" | "direct"; outcome: string; resendId: string };

function refuseLiveArgs(argv: string[]): void {
  if (argv.some((arg) => arg === "--live" || arg.startsWith("--live="))) {
    throw new Error("refusing --live");
  }
}

function keyClass(value: string | undefined): string {
  const key = value ?? "";
  if (!key) return "absent";
  if (key.startsWith("sk_live_") || key.startsWith("rk_live_")) return "live";
  if (key.startsWith("sk_test_") || key.startsWith("rk_test_")) return "test";
  return "other";
}

function sign(payload: string, nowMs: number): string {
  const seconds = Math.floor(nowMs / 1000);
  const mac = createHmac("sha256", FIXTURE_SECRET).update(`${seconds}.${payload}`).digest("hex");
  return `t=${seconds},v1=${mac}`;
}

function fixtureStripe(input: {
  locale: PaidGuideLocale;
  direct: boolean;
  sessionId: string;
  nowMs: number;
}): StripeApi {
  const email = PAID_GUIDE_QA_INBOX;
  const emailHash = reservationEmailHash(reservationCanonicalEmail(email));
  const metadata = contractMetadata({ emailSha256: input.direct ? "" : emailHash });
  if (input.direct) delete metadata.email_sha256;
  metadata[META_MAIL_LOCALE] = input.locale;
  if (input.direct) {
    metadata.entry_flow = DIRECT_FLOW;
    metadata.browser_proof = directHash("watchdive-paid-guide-qa-browser");
  }
  const slug = stripeSlug(input.locale);
  const customerId = `cus_test_wdpaidguide${slug}`;
  const intentId = `pi_test_wdpaidguide${slug}`;
  const chargeId = `ch_test_wdpaidguide${slug}`;
  const session: StripeCheckoutSession = {
    id: input.sessionId,
    url: null,
    status: "complete",
    paymentStatus: "paid",
    amountTotal: 300,
    currency: "usd",
    mode: "payment",
    metadata,
    clientReferenceId: input.direct ? null : emailHash,
    customerId,
    paymentIntentId: intentId,
    expiresAt: Math.floor(input.nowMs / 1000) + 3600,
    created: Math.floor(input.nowMs / 1000),
    livemode: false,
    successUrl: `${ORIGIN}/reservation?session_id={CHECKOUT_SESSION_ID}`,
  };
  const customer = { id: customerId, email, metadata: {} };
  const line = [{ quantity: 1, currency: "usd", amountTotal: 300, unitAmount: 300, recurring: false }];
  const intent = {
    id: intentId,
    amount: 300,
    currency: "usd",
    status: "succeeded",
    metadata: {},
    latestChargeId: chargeId,
  };
  const charge = {
    id: chargeId,
    amount: 300,
    amountRefunded: 0,
    currency: "usd",
    refunded: false,
    disputed: false,
    paymentIntentId: intentId,
    created: Math.floor(input.nowMs / 1000),
  };
  return {
    async listCustomersByEmail() {
      return [customer];
    },
    async createCustomer() {
      throw new Error("fixture does not create customers");
    },
    async retrieveCustomer(id) {
      if (id !== customerId) throw new Error("fixture customer mismatch");
      return customer;
    },
    async createCheckoutSession() {
      throw new Error("fixture does not create a checkout");
    },
    async retrieveCheckoutSession(id) {
      if (id !== session.id) throw new Error("fixture session mismatch");
      return session;
    },
    async listCheckoutSessions(filter) {
      if (filter.customerId && filter.customerId !== customerId) return [];
      if (filter.paymentIntentId && filter.paymentIntentId !== intentId) return [];
      return [session];
    },
    async expireCheckoutSession() {
      throw new Error("fixture does not expire sessions");
    },
    async listLineItems() {
      return line;
    },
    async retrievePaymentIntent(id) {
      if (id !== intentId) throw new Error("fixture intent mismatch");
      return intent;
    },
    async retrieveCharge(id) {
      if (id !== chargeId) throw new Error("fixture charge mismatch");
      return charge;
    },
    async listRefunds() {
      return [];
    },
    async listDisputes() {
      return [];
    },
    async updateCheckoutSessionMetadata() {
      throw new Error("fixture does not write checkout metadata");
    },
    async updatePaymentIntentMetadata() {
      throw new Error("fixture does not write payment metadata");
    },
  };
}

function assertRenderable(locale: PaidGuideLocale): void {
  const rendered = renderPaidGuide({ locale, origin: ORIGIN, qa: true });
  const combined = `${rendered.subject}\n${rendered.text}\n${rendered.html}`;
  if (!rendered.subject.startsWith("[QA] ")) throw new Error("QA subject missing");
  if (!combined.includes(QA_BANNER[locale])) throw new Error("QA banner missing");
  if (/invite=|whsec_|sk_/.test(combined)) throw new Error("QA body refused");
  if (combined.includes(PAID_GUIDE_QA_INBOX)) throw new Error("QA body names the inbox");
}

function resendFetch(dryRun: boolean, seen: Set<string>, last: { id: string }): typeof fetch {
  return async (input, init) => {
    const url = String(input instanceof URL ? input : input);
    if (url.includes("api.stripe.com")) throw new Error("fixture refused a Stripe host");
    if (url !== "https://api.resend.com/emails") throw new Error("fixture refused an unexpected host");
    const payload = JSON.parse(String(init?.body ?? "")) as {
      to?: unknown;
      subject?: unknown;
      html?: unknown;
      text?: unknown;
    };
    const to = Array.isArray(payload.to) ? payload.to.map((item) => String(item).trim().toLowerCase()) : [];
    if (to.length !== 1 || to[0] !== PAID_GUIDE_QA_INBOX) {
      throw new Error("QA paid guide refuses any inbox other than the Jay team inbox");
    }
    if (typeof payload.subject !== "string" || !payload.subject.startsWith("[QA] ")) {
      throw new Error("QA banner missing");
    }
    const blob = `${payload.subject}\n${payload.text ?? ""}\n${payload.html ?? ""}`;
    if (/invite=|whsec_|sk_/.test(blob)) throw new Error("QA body refused");
    const key = new Headers(init?.headers).get("idempotency-key") ?? "";
    if (!/^watchdive-paid-guide-qa-20261202-(en|fr|it|es|ko|ja|zh-TW)$/.test(key)) {
      throw new Error("QA idempotency key refused");
    }
    if (seen.has(key)) throw new Error("QA locale already sent in this run");
    seen.add(key);
    if (dryRun) {
      last.id = `em_dry_${key.slice(-2)}`;
      return Response.json({ id: last.id });
    }
    const response = await fetch(input, init);
    try {
      const parsed = (await response.clone().json()) as { id?: unknown };
      if (typeof parsed.id === "string") last.id = parsed.id;
    } catch {
      last.id = "";
    }
    return response;
  };
}

async function sendOne(
  flow: (typeof FLOWS)[number],
  dryRun: boolean,
  nowMs: number,
): Promise<Outcome> {
  assertRenderable(flow.locale);
  const seen = new Set<string>();
  const last = { id: "" };
  const payload = JSON.stringify({
    id: `evt_paid_guide_qa_${stripeSlug(flow.locale)}`,
    type: "checkout.session.completed",
    livemode: false,
    data: { object: { id: flow.sessionId } },
  });
  const config: EnabledReservationConfig = {
    secretKey: "sk_test_paid_guide_qa_fixture",
    webhookSecret: FIXTURE_SECRET,
    tokenSecret: null,
    origin: ORIGIN,
    livemode: false,
    mode: "test",
  };
  let outcome = "retry";
  const result = await processReservationWebhook({
    rawBody: payload,
    signatureHeader: sign(payload, nowMs),
    config,
    stripe: fixtureStripe({ ...flow, nowMs }),
    nowMs,
    paidGuide: async ({ snapshot, rawEmail, inspected }) => {
      const session = inspected.find(
        (item) => item.kind !== "foreign" && "session" in item && item.session.id === snapshot.sessionId,
      );
      const resendKey = dryRun ? "re_test_paid_guide_qa_fixture" : process.env.RESEND_API_KEY;
      outcome = await deliverPaidReservationGuide({
        env: { RESEND_API_KEY: resendKey },
        fetchImpl: resendFetch(dryRun, seen, last),
        sleep: async () => {},
        snapshot,
        session: session && "session" in session ? session.session : null,
        to: rawEmail,
        origin: ORIGIN,
        qa: true,
        qaDay: QA_DAY,
      });
      return outcome;
    },
  });
  if (result.httpStatus !== 200 || outcome !== "sent" || !last.id) {
    return { locale: flow.locale, flow: flow.direct ? "direct" : "invite", outcome: "failed", resendId: "" };
  }
  return {
    locale: flow.locale,
    flow: flow.direct ? "direct" : "invite",
    outcome: "sent",
    resendId: last.id,
  };
}

function safeError(error: unknown): string {
  const message = error instanceof Error ? error.message : "error";
  if (/@|sk_|rk_|whsec_|re_/.test(message)) return "failed";
  return message;
}

async function main(argv: string[]): Promise<number> {
  refuseLiveArgs(argv);
  const send = argv.includes("--send");
  const dry = argv.includes("--dry-run");
  if (send && dry) throw new Error("choose either --send or --dry-run");
  const dryRun = !send;
  const receiptFlag = argv.indexOf("--receipt");
  const receipt = receiptFlag >= 0 ? argv[receiptFlag + 1] : "";
  if (receipt && receipt !== OFFICE_RECEIPT) throw new Error("receipt path refused");
  if (receipt && dryRun) throw new Error("receipt is only written for --send");
  const stripeClass = keyClass(process.env.STRIPE_SECRET_KEY);
  if (!dryRun && stripeClass === "live") throw new Error("refusing to send while a live Stripe key is loaded");
  process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION = "disabled";
  const nowMs = Date.now();
  const rows: Outcome[] = [];
  for (const flow of FLOWS) rows.push(await sendOne(flow, dryRun, nowMs));
  console.log(`transport=fixture stripe_key=${stripeClass}`);
  for (const row of rows) {
    console.log(`locale=${row.locale} flow=${row.flow} outcome=${row.outcome} id=${row.resendId || "-"}`);
  }
  if (receipt) {
    await writeFile(
      receipt,
      `${JSON.stringify({ transport: "fixture", at: new Date(nowMs).toISOString(), rows }, null, 2)}\n`,
    );
  }
  return rows.every((row) => row.outcome === "sent" && row.resendId) ? 0 : 1;
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  console.error(safeError(error));
  process.exitCode = 1;
}
