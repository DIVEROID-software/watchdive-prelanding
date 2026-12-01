// Signed confirmation tokens, poll handles, the deterministic Meta event id,
// and the keyed network key. All are HMACs over one server-only secret.
//
// The design goal is that Notion never holds anything replayable. It holds an
// opaque `Lead ID` and nothing else that matters; the token is that id plus a
// signature over it and the attempt's terms. Minting a new `Lead ID` therefore
// kills the previous link with no revocation list, and a leaked CRM export
// cannot be turned back into a working confirmation URL.
//
// Kept free of path-alias imports so `npm test` can load it directly.
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";

import { DEFAULT_LOCALE, isLocale, type Locale, verifyPath } from "../i18n/locale.ts";
import { isVerificationTokenShape, verificationTokenLocale } from "./tokenShape.ts";

export { isVerificationTokenShape, verificationTokenLocale } from "./tokenShape.ts";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAC_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export type TokenEnvironment = {
  WATCHDIVE_VERIFICATION_SECRET?: string;
  WATCHDIVE_PUBLIC_ORIGIN?: string;
};

export function requireSecret(env: TokenEnvironment): string {
  const value = (env.WATCHDIVE_VERIFICATION_SECRET ?? "").trim();
  if (Buffer.byteLength(value, "utf8") < 32) {
    throw new Error("WATCHDIVE_VERIFICATION_SECRET must be at least 32 bytes");
  }
  return value;
}

/**
 * The public origin is configuration, never a request header. Building a
 * confirmation link from Host or X-Forwarded-Host would let a spoofed header
 * mail somebody a link pointing at an attacker's site.
 */
export function requirePublicOrigin(env: TokenEnvironment): string {
  const raw = (env.WATCHDIVE_PUBLIC_ORIGIN ?? "").trim();
  if (!raw) throw new Error("WATCHDIVE_PUBLIC_ORIGIN is not set");
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("WATCHDIVE_PUBLIC_ORIGIN must be an absolute URL");
  }
  if (parsed.protocol !== "https:") throw new Error("WATCHDIVE_PUBLIC_ORIGIN must use https");
  if (
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    parsed.pathname !== "/"
  ) {
    throw new Error("WATCHDIVE_PUBLIC_ORIGIN must be a bare origin");
  }
  return parsed.origin;
}

export function isLeadId(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function newLeadId(): string {
  return randomUUID();
}

function sign(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

const CONSENT_GRANTED = "1";
const CONSENT_DENIED = "0";

function consentFlag(consent: boolean): string {
  return consent ? CONSENT_GRANTED : CONSENT_DENIED;
}

// --- confirmation token ----------------------------------------------------

export type ParsedToken = {
  leadId: string;
  expiresAtMs: number;
  measurementConsent: boolean;
  /** Signed UI/email locale. Legacy v1 links resolve to English. */
  locale: Locale;
  /**
   * Present only on a v3 link, which is minted when the submit named an
   * explicit marketing choice. v1 and v2 links omit the field.
   */
  emailMarketingConsent?: boolean;
};

/**
 * `v2.<leadId>.<expiry seconds>.<consent>.<locale>.<mac>`.
 *
 * The consent bit is the browser's measurement choice at submit time, carried
 * signed rather than stored: it is not CRM data, and the confirming click may
 * happen in a different browser whose own defaults must not be allowed to grant
 * something this person declined. The locale is carried alongside it so the
 * verification page and delayed welcome mail use the language chosen at
 * submit time without adding a new CRM column. Neither value is an address or
 * identifier.
 *
 * The preceding v1 shape (`<leadId>.<expiry>.<consent>.<mac>`) remains
 * parseable so links already delivered before localization keep working. They
 * deterministically resolve to English.
 *
 * A submit that names `emailMarketingConsent` mints v3 instead:
 * `v3.<leadId>.<expiry>.<measurement>.<locale>.<marketing 0|1>.<mac>`.
 * Omitting that argument keeps the v2 bytes exactly. A reminder repeats a
 * pending choice already stored for the attempt. A verified resend stays v2
 * unless it carries an explicit opt-out, or an explicit opt-in for an empty
 * historic cell or a grant that ownership has not committed yet. A stored
 * decline is not turned into a grant by this token.
 */
export function createVerificationToken(
  leadId: string,
  expiresAtMs: number,
  measurementConsent: boolean,
  secret: string,
  locale: Locale = DEFAULT_LOCALE,
  emailMarketingConsent?: boolean,
): string {
  if (!isLeadId(leadId)) throw new Error("Invalid lead id");
  const expiresAtSeconds = Math.floor(expiresAtMs / 1000);
  if (!Number.isSafeInteger(expiresAtSeconds) || expiresAtSeconds <= 0) {
    throw new Error("Invalid token expiry");
  }
  if (!isLocale(locale)) throw new Error("Invalid token locale");
  if (typeof emailMarketingConsent === "boolean") {
    const payload = `v3.${leadId.toLowerCase()}.${expiresAtSeconds}.${consentFlag(measurementConsent)}.${locale}.${consentFlag(emailMarketingConsent)}`;
    return `${payload}.${sign(secret, `verify:v3:${payload}`)}`;
  }
  const payload = `v2.${leadId.toLowerCase()}.${expiresAtSeconds}.${consentFlag(measurementConsent)}.${locale}`;
  return `${payload}.${sign(secret, `verify:v2:${payload}`)}`;
}

type SplitVerificationToken = {
  version: "v1" | "v2" | "v3";
  leadId: string;
  expiresAtSeconds: string;
  consent: string;
  locale: Locale;
  mac: string;
  marketing?: string;
};

function splitVerificationToken(token: string): SplitVerificationToken | undefined {
  if (!isVerificationTokenShape(token)) return undefined;
  const parts = token.split(".");
  if (parts.length === 4) {
    const [leadId, expiresAtSeconds, consent, mac] = parts;
    if (!leadId || !expiresAtSeconds || !consent || !mac) return undefined;
    return {
      version: "v1",
      leadId,
      expiresAtSeconds,
      consent,
      locale: DEFAULT_LOCALE,
      mac,
    };
  }
  if (parts[0] === "v3") {
    const [, leadId, expiresAtSeconds, consent, locale, marketing, mac] = parts;
    if (
      !leadId ||
      !expiresAtSeconds ||
      !consent ||
      !isLocale(locale) ||
      (marketing !== CONSENT_GRANTED && marketing !== CONSENT_DENIED) ||
      !mac
    ) {
      return undefined;
    }
    return { version: "v3", leadId, expiresAtSeconds, consent, locale, mac, marketing };
  }
  const [, leadId, expiresAtSeconds, consent, locale, mac] = parts;
  if (!leadId || !expiresAtSeconds || !consent || !isLocale(locale) || !mac) return undefined;
  return { version: "v2", leadId, expiresAtSeconds, consent, locale, mac };
}

export type VerificationTokenRejection = "malformed" | "bad_signature" | "expired";

/**
 * Why a token cannot be used. An authentic token past its signed instant is
 * `expired`, which is different from a bad signature or a replaced attempt.
 * Expiry is decided before any CRM read, so this does not reveal whether a
 * row exists.
 */
export function rejectVerificationToken(
  token: string,
  secret: string,
  nowMs: number,
): VerificationTokenRejection | undefined {
  const split = splitVerificationToken(token);
  if (!split) return "malformed";
  const payload =
    split.version === "v1"
      ? `${split.leadId.toLowerCase()}.${split.expiresAtSeconds}.${split.consent}`
      : split.version === "v2"
        ? `v2.${split.leadId.toLowerCase()}.${split.expiresAtSeconds}.${split.consent}.${split.locale}`
        : `v3.${split.leadId.toLowerCase()}.${split.expiresAtSeconds}.${split.consent}.${split.locale}.${split.marketing}`;
  if (!safeEqual(split.mac, sign(secret, `verify:${split.version}:${payload}`))) {
    return "bad_signature";
  }
  const expiresAtMs = Number(split.expiresAtSeconds) * 1000;
  if (!Number.isSafeInteger(expiresAtMs) || expiresAtMs <= 0) return "malformed";
  if (expiresAtMs <= nowMs) return "expired";
  return undefined;
}

export function parseVerificationToken(
  token: string,
  secret: string,
  nowMs: number,
): ParsedToken | undefined {
  if (rejectVerificationToken(token, secret, nowMs)) return undefined;
  const split = splitVerificationToken(token);
  if (!split) return undefined;
  return {
    leadId: split.leadId.toLowerCase(),
    expiresAtMs: Number(split.expiresAtSeconds) * 1000,
    measurementConsent: split.consent === CONSENT_GRANTED,
    locale: split.locale,
    ...(split.version === "v3"
      ? { emailMarketingConsent: split.marketing === CONSENT_GRANTED }
      : {}),
  };
}

// --- deterministic Meta event id -------------------------------------------

/**
 * Derived from the attempt, not from the moment of confirmation. Notion offers
 * no compare-and-set, so two racing confirmations can genuinely both reach the
 * dispatch. They compute the identical id, which is what makes that safe: Meta
 * collapses the pair into one conversion. The guarantee is dedupe, not
 * exactly-once, and the only downstream action is this idempotent one.
 *
 * Hex keeps it inside the pixel's accepted id alphabet.
 */
export function deterministicMetaEventId(leadId: string, secret: string): string {
  if (!isLeadId(leadId)) throw new Error("Invalid lead id");
  return createHmac("sha256", secret).update(`meta-event:v1:${leadId.toLowerCase()}`).digest("hex");
}

/**
 * The submit `Lead` sent late, after someone allows measurement post-submit.
 * Derived from the CRM row (never chosen by the caller), so however many
 * times a grant is replayed or retried, Meta sees one Lead.
 */
export function deterministicSubmitEventId(rowId: string, secret: string): string {
  // Keyed on the CRM row, not the attempt: a resend rotates the attempt, and a
  // retry of a Lead whose first send was not acknowledged must reuse the id.
  if (!rowId) throw new Error("Invalid row id");
  return createHmac("sha256", secret)
    .update(`meta-submit-event:v2:${rowId.toLowerCase()}`)
    .digest("hex");
}

// --- poll handle -----------------------------------------------------------

export type ParsedHandle = {
  leadId: string;
  issuedAtMs: number;
  measurementConsent: boolean;
  /**
   * The address the submit named, as stored on the row (trimmed, lower-case),
   * sealed inside the handle. (Field name kept from when it held the canonical.) Read
   * only to record a refusal when the attempt id names no row (a decoy handle
   * from a cooldown, send-ceiling or already-confirmed submit): the refusal
   * must reach the row the person's mail will confirm. Never used to grant.
   */
  refusalCanonical?: string;
};

// The address travels sealed (AES-256-GCM, key derived from the signing
// secret), so the handle still says nothing readable about the person.
const SEAL_PATTERN = /^[A-Za-z0-9_-]{40,700}$/;

function sealKey(secret: string): Buffer {
  return createHash("sha256").update(`poll-seal:v1:${secret}`).digest();
}

function sealCanonical(canonical: string, secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", sealKey(secret), iv);
  const body = Buffer.concat([cipher.update(canonical, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

function openCanonical(sealed: string, secret: string): string | undefined {
  try {
    const raw = Buffer.from(sealed, "base64url");
    if (raw.length < 29) return undefined;
    const decipher = createDecipheriv("aes-256-gcm", sealKey(secret), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const text = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString(
      "utf8",
    );
    return text && text.length <= 320 ? text : undefined;
  } catch {
    return undefined;
  }
}

/**
 * What the original tab holds while it waits. It names an attempt, not a
 * person: no readable address, no page id. A submit that deliberately started
 * no attempt still gets a well-formed handle, so polling cannot tell "already
 * confirmed" or "suppressed" from "waiting". Every handle a submit returns
 * also carries the address sealed (see `ParsedHandle.refusalCanonical`), used
 * only to land a refusal on the row when the attempt id names none.
 */
export function signPollHandle(
  leadId: string,
  issuedAtMs: number,
  measurementConsent: boolean,
  secret: string,
  canonical?: string,
): string {
  if (!isLeadId(leadId)) throw new Error("Invalid lead id");
  const base = `${leadId.toLowerCase()}.${issuedAtMs}.${consentFlag(measurementConsent)}`;
  if (!canonical) return `${base}.${sign(secret, `poll:v1:${base}`)}`;
  const payload = `${base}.${sealCanonical(canonical, secret)}`;
  return `${payload}.${sign(secret, `poll:v2:${payload}`)}`;
}

export function verifyPollHandle(
  handle: string,
  secret: string,
  nowMs: number,
  ttlMs: number,
): ParsedHandle | undefined {
  const parts = handle.split(".");
  // v1: four parts. v2 adds the sealed address before the MAC.
  if (parts.length !== 4 && parts.length !== 5) return undefined;
  const [leadId, issuedAt, consent] = parts;
  const mac = parts[parts.length - 1];
  const sealed = parts.length === 5 ? parts[3] : undefined;
  if (
    !UUID_PATTERN.test(leadId) ||
    !/^\d{1,15}$/.test(issuedAt) ||
    (consent !== CONSENT_GRANTED && consent !== CONSENT_DENIED) ||
    !MAC_PATTERN.test(mac) ||
    (sealed !== undefined && !SEAL_PATTERN.test(sealed))
  ) {
    return undefined;
  }
  const base = `${leadId.toLowerCase()}.${issuedAt}.${consent}`;
  const expected =
    sealed === undefined
      ? sign(secret, `poll:v1:${base}`)
      : sign(secret, `poll:v2:${base}.${sealed}`);
  if (!safeEqual(mac, expected)) return undefined;
  const issuedAtMs = Number(issuedAt);
  if (!Number.isSafeInteger(issuedAtMs)) return undefined;
  // A forged or clock-skewed issue time must not buy an unbounded window.
  if (issuedAtMs > nowMs + 60_000 || nowMs - issuedAtMs > ttlMs) return undefined;
  const parsedHandle: ParsedHandle = {
    leadId: leadId.toLowerCase(),
    issuedAtMs,
    measurementConsent: consent === CONSENT_GRANTED,
  };
  if (sealed !== undefined) {
    const canonical = openCanonical(sealed, secret);
    if (canonical) parsedHandle.refusalCanonical = canonical;
  }
  return parsedHandle;
}

// --- network key -----------------------------------------------------------

/**
 * A domain-separated keyed digest of the client address. This is what the
 * repeat-signup heuristic groups by, so the heuristic keeps working without the
 * database ever holding a network address. Not reversible, and useless in
 * another deployment because it is bound to this secret.
 */
export function networkKey(ip: string, secret: string): string | undefined {
  const normalized = ip.trim();
  if (!normalized) return undefined;
  return createHmac("sha256", secret).update(`network:v1:${normalized}`).digest("hex").slice(0, 32);
}

// --- confirmation URL ------------------------------------------------------

/**
 * The token rides in the fragment. A fragment is never sent to a server, never
 * lands in an access log, and is not forwarded in a Referer — so outside the
 * mail itself the raw token exists only in the confirming tab's memory.
 *
 * The fragment carries the bare token, not a `key=value` pair. A literal `=`
 * here does not survive mail: bodies are transferred as quoted-printable, where
 * `=` introduces an escape, so an unescaped `token=32ab…` is decoded as
 * `token` + byte 0x32 + `ab…` and the first two characters of the token are
 * silently destroyed. Every character the token can contain — hex, base64url,
 * `.`, `-` — passes quoted-printable untouched, so dropping the `=` makes the
 * link independent of the transfer encoding.
 */
export function verificationUrl(publicOrigin: string, token: string): string {
  if (!isVerificationTokenShape(token)) throw new Error("Invalid verification token");
  const locale = verificationTokenLocale(token);
  if (!locale) throw new Error("Invalid verification token locale");
  const url = new URL(verifyPath(locale), publicOrigin);
  url.hash = token;
  return url.toString();
}
