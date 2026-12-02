// Transactional confirmation after a settled USD 3 reservation payment.
// This is not the unpaid invite, the delayed unpaid drip, or the welcome guide.
// Rendering is a pure function so a webhook replay keeps the same Resend body.
// No signed link, no recipient address, no Stripe secret.
import { reservationCopy } from "../../components/reservation/copy.ts";
import { PRODUCT_PRICE_USD, RESERVATION_FEE_USD } from "../../components/reservation/pricing.ts";
import { privacyPath, termsPath, type Locale } from "../i18n/locale.ts";
import { MAIL_FONT, watchdiveLogoImg } from "../mail/brutal.ts";
import {
  RESERVATION_COMPANY_NUMBER,
  RESERVATION_LEGAL_NAME,
  RESERVATION_REGISTERED_OFFICE,
} from "../reservation-mail/merchant.ts";
import { deliver, readResendConfig, ResendDeliveryError } from "../verification/resend.ts";
import { RESERVATION_CURRENCY, RESERVATION_FEE_CENTS } from "./constants.ts";
import {
  META_PAID_GUIDE_CLAIMED_AT,
  META_PAID_GUIDE_ORIGIN,
  META_PAID_GUIDE_SENT,
  PAID_GUIDE_ORIGIN,
  paidGuideLocaleOf,
  type PaidGuideLocale,
} from "./paidGuideLocale.ts";
import type { InspectedSession, ReservationSnapshot } from "./state.ts";
import type { StripeApi, StripeCheckoutSession } from "./stripeApi.ts";

export const PAID_GUIDE_QA_INBOX = "jay@diveroid.com";
export const ENV_PAID_GUIDE_ENABLED = "WATCHDIVE_PAID_GUIDE_ENABLED";

const SESSION_ID = /^cs_(?:test|live)_[A-Za-z0-9]+$/;

/** A charge strictly before this instant is a pre-feature payment. */
export const PAID_GUIDE_CUTOVER_MS = Date.parse("2026-12-01T18:05:00.000Z");
/**
 * Resend keeps an idempotency key for about 24 hours. Stop one hour earlier
 * so a replay cannot become a second send after the key expires.
 */
export const PAID_GUIDE_CLAIM_WINDOW_MS = 23 * 60 * 60 * 1000;

export type PaidGuideResult = "sent" | "skipped" | "retry" | "uncertain" | "misconfigured";

type GuideFrame = {
  subject: string;
  heading: string;
  received: string;
  next: string;
  pageLabel: string;
  operatorLabel: string;
  qa: string;
};

const FRAME: Record<PaidGuideLocale, GuideFrame> = {
  en: {
    subject: "WatchDive reservation fee received",
    heading: "Your reservation fee is paid",
    received: `We received your WatchDive reservation fee of ${RESERVATION_FEE_USD}.`,
    next: `We will write to this address when the launch is ready. The ${PRODUCT_PRICE_USD} product price is not charged now, and it is not charged automatically.`,
    pageLabel: "Reservation page",
    operatorLabel: "Operator",
    qa: "QA test only. This is not a real purchase. No card was charged.",
  },
  fr: {
    subject: "Frais de réservation WatchDive reçus",
    heading: "Vos frais de réservation sont payés",
    received: `Nous avons reçu vos frais de réservation WatchDive de ${RESERVATION_FEE_USD}.`,
    next: `Nous écrirons à cette adresse quand le lancement sera prêt. Le prix du produit de ${PRODUCT_PRICE_USD} n’est pas prélevé maintenant, et il n’est pas prélevé automatiquement.`,
    pageLabel: "Page de réservation",
    operatorLabel: "Exploitant",
    qa: "Test QA uniquement. Ceci n’est pas un achat réel. Aucune carte n’a été débitée.",
  },
  es: {
    subject: "Reserva de WatchDive recibida",
    heading: "Tu reserva está pagada",
    received: `Recibimos tu reserva de WatchDive de ${RESERVATION_FEE_USD}.`,
    next: `Escribiremos a esta dirección cuando el lanzamiento esté listo. El precio del producto de ${PRODUCT_PRICE_USD} no se cobra ahora, y no se cobra automáticamente.`,
    pageLabel: "Página de reserva",
    operatorLabel: "Operador",
    qa: "Solo una prueba de QA. Esto no es una compra real. No se cargó ninguna tarjeta.",
  },
  it: {
    subject: "Quota di prenotazione WatchDive ricevuta",
    heading: "La tua quota di prenotazione è pagata",
    received: `Abbiamo ricevuto la tua quota di prenotazione WatchDive di ${RESERVATION_FEE_USD}.`,
    next: `Scriveremo a questo indirizzo quando il lancio sarà pronto. Il prezzo del prodotto di ${PRODUCT_PRICE_USD} non viene addebitato ora, e non viene addebitato in automatico.`,
    pageLabel: "Pagina di prenotazione",
    operatorLabel: "Operatore",
    qa: "Solo un test QA. Questo non è un acquisto reale. Nessuna carta è stata addebitata.",
  },
  ko: {
    subject: "WatchDive 예약금을 받았습니다",
    heading: "예약금 결제가 완료되었습니다",
    received: `WatchDive 예약금 ${RESERVATION_FEE_USD}를 받았습니다.`,
    next: `출시가 준비되면 이 주소로 안내합니다. 제품 가격 ${PRODUCT_PRICE_USD}는 지금 청구되지 않으며, 자동으로 청구되지도 않습니다.`,
    pageLabel: "예약 페이지",
    operatorLabel: "운영자",
    qa: "QA 테스트 전용입니다. 실제 구매가 아니며, 카드 결제는 없습니다.",
  },
  ja: {
    subject: "WatchDive の予約金を受領しました",
    heading: "予約金のお支払いが完了しました",
    received: `WatchDive の予約金 ${RESERVATION_FEE_USD} を受領しました。`,
    next: `発売の準備ができたら、このアドレスにご連絡します。製品価格 ${PRODUCT_PRICE_USD} は今は請求されず、自動で請求されることもありません。`,
    pageLabel: "予約ページ",
    operatorLabel: "運営者",
    qa: "QA テスト専用です。実際の購入ではありません。カードへの請求はありません。",
  },
  "zh-TW": {
    subject: "已收到 WatchDive 預約金",
    heading: "您的預約金已付款",
    received: `我們已收到您的 WatchDive 預約金 ${RESERVATION_FEE_USD}。`,
    next: `上市準備完成後，我們會寫信到這個地址。產品價格 ${PRODUCT_PRICE_USD} 現在不會收取，也不會自動扣款。`,
    pageLabel: "預約頁面",
    operatorLabel: "營運者",
    qa: "僅供 QA 測試。這不是實際購買。沒有任何卡片被扣款。",
  },
};

export type RenderedPaidGuide = { subject: string; html: string; text: string };

export function paidGuideIdempotencyKey(
  sessionId: string,
  qa?: { locale: PaidGuideLocale; day: string },
): string {
  if (qa) {
    if (!/^[0-9]{8}$/.test(qa.day)) throw new Error("QA paid guide day is not set");
    return `watchdive-paid-guide-qa-${qa.day}-${qa.locale}`;
  }
  if (!SESSION_ID.test(sessionId)) throw new Error("Paid guide session id is not a Checkout session");
  return `watchdive-paid-guide-v1-${sessionId}`;
}

export function paidGuideRolloutAllows(input: {
  metadata: Readonly<Record<string, string>> | null | undefined;
  chargeCreatedSeconds: number | null;
}): boolean {
  if (input.metadata?.[META_PAID_GUIDE_ORIGIN] === PAID_GUIDE_ORIGIN) return true;
  if (input.chargeCreatedSeconds == null || !Number.isFinite(input.chargeCreatedSeconds)) return false;
  return input.chargeCreatedSeconds * 1000 >= PAID_GUIDE_CUTOVER_MS;
}

/** The signed event itself must be the settled payment, not a later inspection. */
export function paidGuideEventMatches(input: {
  eventType: string;
  eventObjectId: string;
  sessionId: string;
  paymentIntentId: string | null;
}): boolean {
  if (!input.eventObjectId) return false;
  if (
    (input.eventType === "checkout.session.completed" ||
      input.eventType === "checkout.session.async_payment_succeeded") &&
    input.eventObjectId === input.sessionId
  ) {
    return true;
  }
  return (
    input.eventType === "payment_intent.succeeded" &&
    input.paymentIntentId !== null &&
    input.eventObjectId === input.paymentIntentId
  );
}

function readClaim(metadata: Readonly<Record<string, string>>): number | null {
  const raw = metadata[META_PAID_GUIDE_CLAIMED_AT];
  if (!raw) return null;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
}

export function paidGuideShouldSend(snapshot: ReservationSnapshot): boolean {
  return (
    snapshot.status === "paid" &&
    snapshot.paid === true &&
    snapshot.amountTotal === RESERVATION_FEE_CENTS &&
    snapshot.currency === RESERVATION_CURRENCY &&
    snapshot.amountRefunded === 0 &&
    snapshot.amountRefundPending === 0 &&
    typeof snapshot.sessionId === "string" &&
    SESSION_ID.test(snapshot.sessionId)
  );
}

export function sessionForPaidGuide(
  inspected: readonly InspectedSession[],
  snapshot: ReservationSnapshot,
): StripeCheckoutSession | null {
  for (const item of inspected) {
    if (item.kind === "foreign") continue;
    if (item.session.id === snapshot.sessionId) return item.session;
  }
  return null;
}

export function publicHttpsOrigin(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.origin;
  } catch {
    return null;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function pageUrl(origin: string, locale: PaidGuideLocale): string {
  const url = new URL("/reservation", origin);
  url.searchParams.set("lang", locale);
  return url.toString();
}

export function renderPaidGuide(input: {
  locale: PaidGuideLocale;
  origin: string | null;
  qa?: boolean;
}): RenderedPaidGuide {
  const locale = input.locale;
  const frame = FRAME[locale];
  const copy = reservationCopy(locale);
  const origin = publicHttpsOrigin(input.origin);
  const reservationHref = origin ? pageUrl(origin, locale) : null;
  const privacyHref = origin ? new URL(privacyPath(locale as Locale), origin).toString() : null;
  const termsHref = origin ? new URL(termsPath(locale as Locale), origin).toString() : null;
  const subject = input.qa ? `[QA] ${frame.subject}` : frame.subject;
  const text = [
    input.qa ? frame.qa : "",
    frame.heading,
    frame.received,
    ...copy.priceRows.map((row) => `${row.label}: ${row.amount}. ${row.detail}`),
    ...copy.terms,
    frame.next,
    reservationHref ? `${frame.pageLabel}: ${reservationHref}` : "",
    privacyHref ? `${copy.privacy}: ${privacyHref}` : "",
    termsHref ? `${copy.siteTerms}: ${termsHref}` : "",
    copy.contact,
    `${frame.operatorLabel}: ${RESERVATION_LEGAL_NAME}. Companies House ${RESERVATION_COMPANY_NUMBER}. ${RESERVATION_REGISTERED_OFFICE}.`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const rows = copy.priceRows
    .map(
      (row) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #111111;font-family:${MAIL_FONT};font-size:15px;line-height:1.45;color:#1a1238;"><strong>${escapeHtml(row.label)}</strong> ${escapeHtml(row.amount)}<br><span style="color:#534e63;">${escapeHtml(row.detail)}</span></td></tr>`,
    )
    .join("");
  const terms = copy.terms
    .map(
      (term) =>
        `<p style="margin:0 0 12px;font-size:15px;line-height:1.55;color:#1a1238;">${escapeHtml(term)}</p>`,
    )
    .join("");
  const link = (href: string | null, label: string) =>
    href
      ? `<p style="margin:0 0 8px;font-size:14px;line-height:1.5;"><a href="${escapeHtml(href)}" style="color:#201748;font-weight:700;">${escapeHtml(label)}</a></p>`
      : "";
  const qaRow = input.qa
    ? `<tr><td bgcolor="#ffe55c" style="padding:12px 22px;background-color:#ffe55c;border-bottom:3px solid #111111;font-family:${MAIL_FONT};font-size:14px;line-height:1.45;font-weight:700;color:#111111;">${escapeHtml(frame.qa)}</td></tr>`
    : "";
  const html = [
    `<!DOCTYPE html><html lang="${locale}"><head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>`,
    `<body style="margin:0;padding:24px 12px;background:#f5f3ee;">`,
    `<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(frame.received)}</div>`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:separate;margin:0 auto;">`,
    `<tr><td bgcolor="#111111" style="padding:0 6px 6px 0;background-color:#111111;">`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border:3px solid #111111;border-collapse:separate;">`,
    `<tr><td bgcolor="#ffffff" style="padding:28px 22px;background-color:#ffffff;border-bottom:3px solid #111111;">${watchdiveLogoImg()}</td></tr>`,
    `<tr><td bgcolor="#ffe55c" height="8" style="height:8px;font-size:0;line-height:8px;background-color:#ffe55c;border-bottom:3px solid #111111;">&nbsp;</td></tr>`,
    qaRow,
    `<tr><td bgcolor="#ffffff" style="padding:24px 22px;background-color:#ffffff;font-family:${MAIL_FONT};color:#1a1238;">`,
    `<h1 style="margin:0 0 12px;font-size:26px;line-height:1.25;font-weight:700;">${escapeHtml(frame.heading)}</h1>`,
    `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;">${escapeHtml(frame.received)}</p>`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 16px;">${rows}</table>`,
    terms,
    `<p style="margin:0 0 16px;font-size:15px;line-height:1.55;">${escapeHtml(frame.next)}</p>`,
    link(reservationHref, frame.pageLabel),
    link(privacyHref, copy.privacy),
    link(termsHref, copy.siteTerms),
    `<p style="margin:16px 0 0;font-size:13px;line-height:1.5;color:#534e63;">${escapeHtml(copy.contact)}<br>${escapeHtml(`${frame.operatorLabel}: ${RESERVATION_LEGAL_NAME}. Companies House ${RESERVATION_COMPANY_NUMBER}. ${RESERVATION_REGISTERED_OFFICE}.`)}</p>`,
    `</td></tr></table></td></tr></table></body></html>`,
  ].join("");
  return { subject, html, text };
}

function deliveryAddress(raw: string): string | null {
  const value = raw.trim();
  if (value.length < 3 || value.length > 320 || /[\s<>]/.test(value) || value.split("@").length !== 2) {
    return null;
  }
  return value;
}

function guideFailure(error: unknown): "retry" | "misconfigured" {
  if (error instanceof ResendDeliveryError && (error.status === 401 || error.status === 403)) {
    return "misconfigured";
  }
  // Keep the same delivery key until the provider accepts the receipt or its claim expires.
  return "retry";
}

export async function deliverPaidReservationGuide(input: {
  env: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  stripe?: StripeApi;
  snapshot: ReservationSnapshot;
  session: StripeCheckoutSession | null;
  to: string;
  origin: string | null;
  qa?: boolean;
  /** Dated QA idempotency segment. Production omits it. The script owns the date. */
  qaDay?: string;
  nowMs?: number;
  eventType?: string;
  eventObjectId?: string;
  /** Stripe charge.created, in seconds. Null when this event is not a clean payment. */
  chargeCreated?: number | null;
  timeoutMs?: number;
}): Promise<PaidGuideResult> {
  const qa = input.qa === true;
  if (qa && input.to.trim().toLowerCase() !== PAID_GUIDE_QA_INBOX) {
    throw new Error("QA paid guide refuses any inbox other than the Jay team inbox");
  }
  if (!qa && input.env[ENV_PAID_GUIDE_ENABLED] !== "true") return "skipped";
  if (!paidGuideShouldSend(input.snapshot) || !input.snapshot.sessionId) return "skipped";
  const to = deliveryAddress(input.to);
  if (!to) return "skipped";
  const locale = paidGuideLocaleOf(input.session?.metadata);
  const nowMs = input.nowMs ?? Date.now();
  const intentId = input.session?.paymentIntentId ?? "";
  let claimedAtMs: number | null = null;
  if (!qa) {
    if (
      !paidGuideRolloutAllows({
        metadata: input.session?.metadata,
        chargeCreatedSeconds: input.chargeCreated ?? null,
      }) ||
      !paidGuideEventMatches({
        eventType: input.eventType ?? "",
        eventObjectId: input.eventObjectId ?? "",
        sessionId: input.snapshot.sessionId,
        paymentIntentId: intentId || null,
      })
    ) {
      return "skipped";
    }
    const update = input.stripe?.updatePaymentIntentMetadata;
    if (!input.stripe || !intentId || !update) return "retry";
    let intent;
    try {
      intent = await input.stripe.retrievePaymentIntent(intentId);
    } catch {
      return "retry";
    }
    if (intent.metadata[META_PAID_GUIDE_SENT] === "1") return "skipped";
    claimedAtMs = readClaim(intent.metadata);
    if (claimedAtMs !== null && nowMs - claimedAtMs >= PAID_GUIDE_CLAIM_WINDOW_MS) return "uncertain";
    if (!input.env.RESEND_API_KEY) return "misconfigured";
    if (claimedAtMs === null) {
      try {
        await update.call(input.stripe, intentId, {
          [META_PAID_GUIDE_CLAIMED_AT]: new Date(nowMs).toISOString(),
        });
      } catch {
        return "retry";
      }
      claimedAtMs = nowMs;
    }
  } else if (!input.env.RESEND_API_KEY) {
    return "skipped";
  }
  const rendered = renderPaidGuide({
    locale,
    origin: input.origin,
    qa,
  });
  const key = paidGuideIdempotencyKey(
    input.snapshot.sessionId,
    qa ? { locale, day: input.qaDay ?? "" } : undefined,
  );
  try {
    const config = readResendConfig(input.env);
    await deliver(
      config,
      input.fetchImpl ?? fetch,
      input.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms))),
      key,
      "paid_guide",
      {
        to: [to],
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        tags: [
          { name: "campaign", value: "paid_guide" },
          { name: "locale", value: locale },
          { name: "qa", value: qa ? "1" : "0" },
        ],
      },
      { requestTimeoutMs: input.timeoutMs ?? 8_000 },
    );
  } catch (error) {
    return guideFailure(error);
  }
  if (!qa && input.stripe?.updatePaymentIntentMetadata && intentId) {
    try {
      await input.stripe.updatePaymentIntentMetadata(intentId, { [META_PAID_GUIDE_SENT]: "1" });
    } catch {
      return claimedAtMs !== null && nowMs - claimedAtMs >= PAID_GUIDE_CLAIM_WINDOW_MS
        ? "uncertain"
        : "retry";
    }
  }
  return "sent";
}
