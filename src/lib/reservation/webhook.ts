import { hasDirectCheckoutProof, isDirectSession } from "./directIdentity.ts";
// Snapshot webhook verification. The signature covers the exact raw body
// bytes (HMAC-SHA256 of `${timestamp}.${payload}`, hex digest in v1), as
// documented at https://docs.stripe.com/webhooks.md. JSON is parsed only
// after that check. Payment state is then re-read from Stripe.
import { createHmac, timingSafeEqual } from "node:crypto";

import { paidGuideEventMatches } from "./paidGuide.ts";
import { reservationCanonicalEmail } from "./emailIdentity.ts";
import { META_EMAIL_SHA256, META_PRODUCT, PRODUCT_CODE } from "./constants.ts";
import type { EnabledReservationConfig } from "./config.ts";
import {
  collapseOpenSessions,
  expireOpenSessions,
  loadReservationState,
  reservationEmailHash,
  retirePastDueOpenSessions,
} from "./checkout.ts";
import {
  StripeApiError,
  type StripeApi,
  type StripeCheckoutSession,
} from "./stripeApi.ts";
import {
  NotionMirrorError,
  reservationMirrorRequiresLead,
  type ReservationMirrorInput,
  type ReservationPaymentMirror,
} from "./notionMirror.ts";
import {
  aggregateInspections,
  blockingError,
  cleanPaidSnapshot,
  inspectSession,
  isOurProduct,
  type InspectedSession,
  type ReservationSnapshot,
} from "./state.ts";
import { noteStagePayment } from "../stageScore/observe.ts";
import { refundsFromInspections, type PurchaseRefund } from "./measurement.server.ts";

export const STRIPE_SIGNATURE_TOLERANCE_SECONDS = 300;

const HANDLED_EVENTS = new Set([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "checkout.session.expired",
  "payment_intent.succeeded",
  "payment_intent.payment_failed",
  "charge.refunded",
  "charge.refund.updated",
  "charge.dispute.created",
  "charge.dispute.updated",
  "charge.dispute.closed",
  "refund.created",
  "refund.updated",
  "refund.failed",
]);

export type WebhookResult = {
  httpStatus: number;
  body: Record<string, unknown>;
};

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

/**
 * Verifies a Stripe-Signature header against the raw body. Returns false for
 * a missing header, a bad MAC, or a timestamp outside the tolerance window.
 */
export function verifyStripeSignature(
  payload: string,
  header: string | null,
  secret: string,
  nowMs: number,
  toleranceSeconds = STRIPE_SIGNATURE_TOLERANCE_SECONDS,
): boolean {
  if (!payload || !header || !secret) return false;
  let timestamp = "";
  const signatures: string[] = [];
  for (const part of header.split(",")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const key = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (key === "t") timestamp = value;
    else if (key === "v1" && value) signatures.push(value);
  }
  if (!/^[0-9]+$/.test(timestamp) || signatures.length === 0) return false;
  const timestampSeconds = Number(timestamp);
  if (!Number.isSafeInteger(timestampSeconds)) return false;
  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`)
    .digest("hex");
  if (!signatures.some((signature) => safeEqual(signature, expected))) return false;
  const age = Math.floor(nowMs / 1000) - timestampSeconds;
  return age <= toleranceSeconds && age >= -toleranceSeconds;
}

function objectId(event: Record<string, unknown>): string {
  const data = event.data;
  if (!data || typeof data !== "object") return "";
  const object = (data as { object?: unknown }).object;
  if (!object || typeof object !== "object") return "";
  const id = (object as { id?: unknown }).id;
  return typeof id === "string" ? id : "";
}

function expandedId(value: unknown): string {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const id = (value as { id?: unknown }).id;
  return typeof id === "string" ? id : "";
}

function objectString(event: Record<string, unknown>, key: string): string {
  const data = event.data;
  if (!data || typeof data !== "object") return "";
  const object = (data as { object?: unknown }).object;
  if (!object || typeof object !== "object") return "";
  return expandedId((object as Record<string, unknown>)[key]);
}

/** A charge id from a string or from an expanded charge object. */
function chargeIdFrom(value: string): string {
  if (!value.startsWith("ch_") || value.length < 4 || /\s/.test(value)) return "";
  return value;
}

function snapshotBody(
  eventId: string,
  snapshot: ReservationSnapshot,
  extra: Record<string, unknown> = {},
): WebhookResult {
  return {
    httpStatus: 200,
    body: {
      received: true,
      eventId,
      status: snapshot.status,
      paid: snapshot.paid,
      sessionId: snapshot.sessionId,
      amountRefunded: snapshot.amountRefunded,
      duplicatePaid: snapshot.duplicatePaid,
      source: "stripe",
      ...extra,
    },
  };
}

async function sessionForPaymentIntent(
  stripe: StripeApi,
  paymentIntentId: string,
): Promise<StripeCheckoutSession | null> {
  const sessions = await stripe.listCheckoutSessions({ paymentIntentId });
  return sessions.find((session) => isOurProduct(session)) ?? sessions[0] ?? null;
}

async function sessionForChargeId(
  stripe: StripeApi,
  chargeId: string,
): Promise<StripeCheckoutSession | null> {
  if (!chargeId) return null;
  const charge = await stripe.retrieveCharge(chargeId);
  if (!charge.paymentIntentId) return null;
  return sessionForPaymentIntent(stripe, charge.paymentIntentId);
}

/**
 * `charge.refund.updated` and `refund.*` deliver a Refund (`re_`), whose
 * `charge` is the charge id. Treating the refund id as a charge id drops the
 * event. A Charge-shaped payload still resolves from its own id.
 */
async function sessionForRefundEvent(
  stripe: StripeApi,
  event: Record<string, unknown>,
): Promise<StripeCheckoutSession | null> {
  const objectIdValue = objectId(event);
  const chargeId =
    chargeIdFrom(objectString(event, "charge")) ||
    (objectIdValue.startsWith("ch_") ? objectIdValue : "");
  if (chargeId) return sessionForChargeId(stripe, chargeId);
  const paymentIntentId = objectString(event, "payment_intent");
  if (paymentIntentId.startsWith("pi_")) return sessionForPaymentIntent(stripe, paymentIntentId);
  return null;
}

async function resolveSession(
  stripe: StripeApi,
  eventType: string,
  event: Record<string, unknown>,
): Promise<StripeCheckoutSession | null> {
  if (eventType.startsWith("checkout.session.")) {
    const id = objectId(event);
    if (!id.startsWith("cs_")) return null;
    return stripe.retrieveCheckoutSession(id);
  }

  if (eventType.startsWith("payment_intent.")) {
    const id = objectId(event);
    if (!id.startsWith("pi_")) return null;
    return sessionForPaymentIntent(stripe, id);
  }

  if (eventType === "charge.refund.updated" || eventType.startsWith("refund.")) {
    return sessionForRefundEvent(stripe, event);
  }

  if (eventType.startsWith("charge.dispute.")) {
    const chargeId = chargeIdFrom(objectString(event, "charge"));
    if (!chargeId) return null;
    return sessionForChargeId(stripe, chargeId);
  }

  if (eventType.startsWith("charge.")) {
    const id = objectId(event);
    if (!id.startsWith("ch_")) return null;
    return sessionForChargeId(stripe, id);
  }

  return null;
}

/**
 * Verifies the raw body, re-reads Stripe, and returns the derived state.
 * Calling this twice for the same Stripe objects returns the same paid and
 * refund amounts. It does not create a charge and it does not refund.
 * When a mirror is attached, the signup row is updated from that re-read.
 * A failed or missing mirror is a retryable 500 and is not acknowledged.
 */
export async function processReservationWebhook(input: {
  rawBody: string;
  signatureHeader: string | null;
  config: EnabledReservationConfig;
  stripe: StripeApi;
  nowMs: number;
  mirror?: ReservationPaymentMirror;
  /**
   * Optional legacy hook. Called only after a 200 acknowledgement,
   * and a throw here does not change that acknowledgement.
   * It must not post Purchase when the durable sender is enabled.
   */
  onPaidSnapshot?: (snapshot: ReservationSnapshot, email: string | null) => Promise<void>;
  /**
   * Transactional paid guide. Runs after the payment mirror and before
   * purchase measurement, for the clean fee this event settled. The
   * address-level snapshot stays on the mirror and on measurement.
   * `retry` and `misconfigured` refuse the ack so Stripe redelivers.
   * `uncertain` is logged and acknowledged; the claim stays.
   * Refunds, cancellations, historical payments, and unrelated events
   * return `skipped` without a new success mail.
   */
  paidGuide?: (input: {
    snapshot: ReservationSnapshot;
    rawEmail: string;
    inspected: InspectedSession[];
    eventType: string;
    eventObjectId: string;
    chargeCreated: number | null;
  }) => Promise<"sent" | "skipped" | "retry" | "uncertain" | "misconfigured">;
  /**
   * Durable purchase measurement. Runs after the paid guide.
   * `retry` refuses the ack so Stripe redelivers, and the guide receipt
   * is reused. `uncertain` is logged and still acknowledged; the claim stays.
   * A throw is treated as retry.
   */
  measure?: (
    email: string,
    snapshot: ReservationSnapshot,
    occurredAt: number | null,
    refunds?: PurchaseRefund[],
    directCheckout?: boolean,
  ) => Promise<string>;
}): Promise<WebhookResult> {
  const secret = input.config.webhookSecret;
  if (!secret) return { httpStatus: 503, body: { error: "reservation_misconfigured" } };
  if (!verifyStripeSignature(input.rawBody, input.signatureHeader, secret, input.nowMs)) {
    return { httpStatus: 400, body: { error: "invalid_signature" } };
  }

  let event: Record<string, unknown>;
  try {
    const parsed = JSON.parse(input.rawBody) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { httpStatus: 400, body: { error: "invalid_payload" } };
    }
    event = parsed as Record<string, unknown>;
  } catch {
    return { httpStatus: 400, body: { error: "invalid_payload" } };
  }

  const eventId = typeof event.id === "string" ? event.id : "";
  const eventType = typeof event.type === "string" ? event.type : "";
  if (!eventId || !eventType) return { httpStatus: 400, body: { error: "invalid_payload" } };
  if (event.livemode !== input.config.livemode) {
    return { httpStatus: 200, body: { received: true, eventId, ignored: "livemode_mismatch" } };
  }
  if (!HANDLED_EVENTS.has(eventType)) {
    return { httpStatus: 200, body: { received: true, eventId, ignored: "event_type" } };
  }

  let session: StripeCheckoutSession | null;
  try {
    session = await resolveSession(input.stripe, eventType, event);
  } catch (error) {
    if (error instanceof StripeApiError && error.status === 404) {
      return { httpStatus: 200, body: { received: true, eventId, ignored: "missing_object" } };
    }
    throw error;
  }
  if (!session || !isOurProduct(session)) {
    return { httpStatus: 200, body: { received: true, eventId, ignored: "not_reservation" } };
  }
  if (metaProduct(session) !== PRODUCT_CODE) {
    return { httpStatus: 200, body: { received: true, eventId, ignored: "not_reservation" } };
  }

  const sessionHash = session.metadata[META_EMAIL_SHA256] ?? "";
  if (!session.customerId) {
    const inspected = await inspectSession(
      input.stripe,
      session,
      input.config.livemode,
      input.nowMs,
      sessionHash,
    );
    return acknowledge(eventId, aggregateInspections([inspected]), [inspected], null, null);
  }

  const customer = await input.stripe.retrieveCustomer(session.customerId);
  if (!customer.email) {
    const inspected = await inspectSession(
      input.stripe,
      session,
      input.config.livemode,
      input.nowMs,
      sessionHash,
    );
    return acknowledge(eventId, aggregateInspections([inspected]), [inspected], null, null);
  }
  const email = reservationCanonicalEmail(customer.email);
  if (!isDirectSession(session) && sessionHash !== reservationEmailHash(email)) {
    return { httpStatus: 200, body: { received: true, eventId, ignored: "not_bound" } };
  }

  const initial = await loadReservationState(
    input.stripe,
    email,
    input.config.livemode,
    input.nowMs,
    customer,
  );
  const retired = await retirePastDueOpenSessions(
    input.stripe,
    email,
    input.config.livemode,
    input.nowMs,
    initial,
  );
  if (retired === "fail_closed") {
    throw new StripeApiError(502, "expire_not_observed", "api_error", null);
  }
  if (blockingError(retired.snapshot.status)) {
    await expireOpenSessions(input.stripe, retired.inspected, input.nowMs);
  } else if (retired.snapshot.status === "open") {
    await collapseOpenSessions(input.stripe, retired.inspected);
  }
  const after = await loadReservationState(
    input.stripe,
    email,
    input.config.livemode,
    input.nowMs,
    customer,
  );
  return acknowledge(eventId, after.snapshot, after.inspected, customer.email, email);

  async function acknowledge(
    id: string,
    snapshot: ReservationSnapshot,
    inspected: InspectedSession[],
    rawEmail: string | null,
    inbox: string | null,
  ): Promise<WebhookResult> {
    const chosen = inspected.find(
      (item) => "session" in item && item.session.id === snapshot.sessionId,
    );
    const finish = async (result: WebhookResult): Promise<WebhookResult> => {
      // The receipt follows the fee this event settled. An older clean fee on
      // the same address stays on the aggregate snapshot used for CRM and
      // Purchase dedup. Each delivery retries independently.
      let guideFailure: WebhookResult | undefined;
      const triggering = inspected.find(
        (item) => item.kind !== "foreign" && item.session.id === session?.id,
      );
      const guideSnapshot =
        triggering && triggering.kind === "paid" ? cleanPaidSnapshot(triggering) : null;
      const eventObjectId = objectId(event);
      if (
        result.httpStatus === 200 &&
        input.paidGuide &&
        rawEmail &&
        guideSnapshot &&
        triggering &&
        triggering.kind === "paid" &&
        paidGuideEventMatches({
          eventType,
          eventObjectId,
          sessionId: triggering.session.id,
          paymentIntentId: triggering.session.paymentIntentId,
        })
      ) {
        let guide: "sent" | "skipped" | "retry" | "uncertain" | "misconfigured" = "retry";
        try {
          guide = await input.paidGuide({
            snapshot: guideSnapshot,
            rawEmail,
            inspected,
            eventType,
            eventObjectId,
            chargeCreated: triggering.chargeCreated,
          });
        } catch {
          console.error("[reservation] paid guide failed");
        }
        if (guide === "uncertain") {
          console.warn("[reservation] paid guide claim uncertain; reconcile before retry");
        }
        if (guide === "misconfigured") {
          console.error("[reservation] paid guide misconfigured");
          guideFailure = { httpStatus: 500, body: { error: "paid_guide_misconfigured", retryable: true } };
        }
        if (guide === "retry") {
          guideFailure = { httpStatus: 500, body: { error: "paid_guide_unavailable", retryable: true } };
        }
      }
      if (
        result.httpStatus === 200 &&
        inbox &&
        process.env.WATCHDIVE_STAGE_SCORE_INTEGRATION === "enabled"
      ) {
        await noteStagePayment({
          email: rawEmail || inbox,
          at: new Date(input.nowMs).toISOString(),
          eventId: id,
          livemode: input.config.livemode,
          snapshot,
        });
      }
      // Persist payment/CRM state first. Analytics outages must not leave a
      // paid customer eligible for an unpaid-reservation email or audience.
      if (result.httpStatus === 200 && input.measure && inbox) {
        const delivery = await input
          .measure(
            inbox,
            snapshot,
            chosen?.kind === "paid" ? chosen.chargeCreated : null,
            refundsFromInspections(inspected),
            chosen && 'session' in chosen ? hasDirectCheckoutProof(chosen.session) : false,
          )
          .catch(() => "retry");
        if (delivery === "retry") {
          return guideFailure ?? { httpStatus: 500, body: { error: "measurement_unavailable", retryable: true } };
        }
        if (delivery === "uncertain") {
          console.warn("[reservation] measurement outcome uncertain; reconcile before retry");
        }
      }
      if (result.httpStatus === 200 && input.onPaidSnapshot) {
        try {
          await input.onPaidSnapshot(snapshot, inbox);
        } catch {
          // Measurement never turns a paid acknowledgement into a retry.
        }
      }
      return guideFailure ?? result;
    };
    if (!input.mirror) return finish(snapshotBody(id, snapshot));
    if (!rawEmail || !inbox) {
      if (reservationMirrorRequiresLead(snapshot)) {
        console.error("[reservation] webhook notion unaddressed");
        return { httpStatus: 500, body: { error: "notion_mirror_failed", reason: "unaddressed", retryable: true } };
      }
      return snapshotBody(id, snapshot);
    }

    const mirrorInput: ReservationMirrorInput = {
      rawEmail,
      directEntry: isDirectSession(session!),
      email: inbox,
      snapshot,
      session: chosen && "session" in chosen
        ? {
            id: chosen.session.id,
            paymentIntentId: chosen.session.paymentIntentId,
            chargeCreated: chosen.kind === "paid" ? chosen.chargeCreated : null,
            livemode: chosen.session.livemode,
          }
        : null,
      mode: input.config.mode,
    };
    try {
      const result = await input.mirror.apply(mirrorInput);
      if ("skipped" in result) return finish(snapshotBody(id, snapshot, { mirror: result.skipped }));
      return finish(snapshotBody(id, snapshot, { mirror: "updated", pages: result.updated }));
    } catch (error) {
      const reason = error instanceof NotionMirrorError ? error.reason : "delivery";
      console.error(`[reservation] webhook notion ${reason}`);
      return {
        httpStatus: 500,
        body: { error: "notion_mirror_failed", reason, retryable: true },
      };
    }
  }
}

function metaProduct(session: StripeCheckoutSession): string {
  return session.metadata[META_PRODUCT] ?? "";
}
