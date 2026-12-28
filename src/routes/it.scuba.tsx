import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { grantAttemptMeasurement, joinWaitlist } from '@/lib/api/waitlist.functions';
import { getAttribution } from '@/lib/attribution';
import { rememberSignupHandle } from '@/lib/signupHandles';
import { HONEYPOT_FIELD_NAME, honeypotValue } from '@/lib/honeypotField';
import { privacyPath } from '@/lib/i18n/locale';
import { IT_FROZEN_LANDING_MESSAGES } from '@/lib/i18n/frozen-landing-it';
import { segmentHead } from '@/lib/segments/route';
import { LaunchNotice } from '@/components/launch-notice';
import {
  expectServerWithdrawal,
  MEASUREMENT_CHOICE_EVENT,
  type MeasurementChoiceDetail,
} from '@/components/measurement-ask';
import { HOLD_EARLY_SUBMIT_JS } from '@/routes/index';
import { withdrawEverySignup } from '@/lib/signupHandleWithdrawal';
import { getMetaCookies, initMetaPixel, measurementPermitted } from '@/lib/metaPixel';
import { googleClientId, initGoogleTag } from '@/lib/googleTag';
import { initClarity } from '@/lib/clarity';
import { startPageBehavior } from '@/lib/pageBehavior';
import hero from '@/assets/live/segment-heroes/scuba-1280.webp';

export const Route = createFileRoute('/it/scuba')({
  beforeLoad: () => ({ messages: IT_FROZEN_LANDING_MESSAGES }),
  head: () => segmentHead('it', 'scuba', IT_FROZEN_LANDING_MESSAGES),
  component: ItalianScuba,
});

function ItalianScuba() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const noticeRef = useRef<HTMLParagraphElement>(null);
  const [pending, setPending] = useState(false);
  const [handle, setHandle] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const [ready, setReady] = useState(false);
  const [queued, setQueued] = useState(false);

  // Same hand-over as EmailForm in routes/index.tsx: HOLD_EARLY_SUBMIT_JS holds
  // a submit made before this script runs, and it is sent once from here. The
  // fields are uncontrolled, so what was typed is still in them.
  useLayoutEffect(() => {
    const form = formRef.current;
    if (!form) return;
    setReady(true);
    if (form.hasAttribute('data-wd-queued')) {
      form.removeAttribute('data-wd-queued');
      setQueued(true);
    }
  }, []);
  useEffect(() => {
    if (!queued) return;
    setQueued(false);
    formRef.current?.requestSubmit();
  }, [queued]);

  useEffect(() => {
    if (!handle) return;
    const onChoice = (event: Event) => {
      const detail = (event as CustomEvent<MeasurementChoiceDetail>).detail;
      if (!detail || detail.origin !== 'banner') return;
      if (detail.choice === 'granted') {
        if (!measurementPermitted()) return;
        initMetaPixel();
        initGoogleTag();
        initClarity();
        startPageBehavior();
        const attribution = getAttribution();
        const cookies = getMetaCookies();
        const fbc =
          cookies.fbc ||
          (attribution.fbclid && attribution.capturedAt
            ? `fb.1.${attribution.capturedAt}.${attribution.fbclid}`
            : undefined);
        void (async () => {
          for (let attempt = 0; attempt < 3; attempt++) {
            try {
              await grantAttemptMeasurement({
                data: {
                  handle,
                  googleClientId: googleClientId(),
                  ...(cookies.fbp ? { fbp: cookies.fbp } : {}),
                  ...(fbc ? { fbc } : {}),
                },
              });
              return;
            } catch {
              if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
            }
          }
        })();
      } else {
        expectServerWithdrawal();
        void withdrawEverySignup([handle]);
      }
    };
    window.addEventListener(MEASUREMENT_CHOICE_EVENT, onChoice);
    return () => window.removeEventListener(MEASUREMENT_CHOICE_EVENT, onChoice);
  }, [handle]);

  // Keep the existing live region and focus. Reveal the email instructions
  // only if clipped by the visual viewport or covered by the cookie bar.
  useLayoutEffect(() => {
    const node = noticeRef.current;
    if (!pending || !node) return;
    const banner = document.querySelector('[aria-labelledby="wd-privacy-title"]');
    const reveal = (returning: boolean) => {
      const { top, bottom } = node.getBoundingClientRect();
      const viewport = window.visualViewport;
      const start = viewport?.offsetTop ?? 0;
      const end = start + (viewport?.height ?? window.innerHeight);
      const barTop = banner?.getAttribute('aria-hidden') === 'true'
        ? end : banner?.parentElement?.getBoundingClientRect().top ?? end;
      const limit = Math.min(end, barTop);
      if (top >= start && bottom <= limit) return;
      if (returning && (top >= end || bottom <= limit || limit >= end)) return;
      window.scrollBy({ top: (top + bottom - start - limit) / 2, behavior: 'instant' });
    };
    reveal(false);

    // The bar can reappear when focus leaves the form. Recheck once,
    // without pulling the reader back if they have scrolled away.
    if (banner?.getAttribute('aria-hidden') !== 'true') return;
    const position = window.scrollY;
    const observer = new MutationObserver(() => {
      if (banner.getAttribute('aria-hidden') === 'true') return;
      observer.disconnect();
      if (banner.isConnected && node.isConnected && window.scrollY === position) reveal(true);
    });
    observer.observe(banner, { attributes: true, attributeFilter: ['aria-hidden'] });
    return () => observer.disconnect();
  }, [pending]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setPending(false);
    setNotice('');
    try {
      const result = await joinWaitlist({ data: {
        email: String(data.get('email')).trim().toLowerCase(),
        source: 'hero',
        honeypot: honeypotValue(form, String(data.get(HONEYPOT_FIELD_NAME) || '')),
        attribution: getAttribution(),
        measurementConsent: measurementPermitted(),
        googleClientId: googleClientId(),
        locale: 'it',
        ...getMetaCookies(),
      } });
      if (result.status === 'pending') {
        setPending(true);
        rememberSignupHandle(result.handle);
        setHandle(result.handle);
        // Pressing the button again is this page's resend: it goes out clean.
        const trap = form.elements.namedItem(HONEYPOT_FIELD_NAME);
        if (trap instanceof HTMLInputElement) trap.value = '';
      }
      setNotice(result.status === 'closed' ? 'Le iscrizioni sono chiuse.' :
        result.status === 'already_verified' ? 'Il tuo indirizzo è già verificato.' :
        'Controlla la posta e apri il link per confermare il tuo indirizzo. Se non trovi il messaggio, controlla anche lo spam.');
    } catch {
      setNotice('Iscrizione non riuscita. Riprova tra poco.');
    } finally {
      setBusy(false);
    }
  }
  return <main lang="it" className="min-h-screen bg-slate-950 text-white"
    style={handle ? { paddingBottom: 'var(--wd-cookie-space, 0px)' } : undefined}>
    <script dangerouslySetInnerHTML={{ __html: HOLD_EARLY_SUBMIT_JS }} />
    <div className="mx-auto grid max-w-6xl items-center gap-8 px-6 py-12 md:grid-cols-2 md:py-24">
      <section>
        <img alt="WatchDive" src="/brand/mail/watchdive-primary.png" className="mb-8 w-40 rounded bg-white p-2" />
        <h1 className="text-4xl font-bold leading-tight">Il tuo smartwatch, anche sott’acqua.</h1>
        <p className="my-6 text-lg">Trasforma il tuo smartwatch compatibile in un computer subacqueo con la custodia con sensore DIVEROID e l’app WatchDive. Iscriviti per ricevere le novità sul lancio.</p>
        <LaunchNotice className="mb-6" />
        <form ref={formRef} data-wd-signup="" data-wd-ready={ready ? '' : undefined} onSubmit={submit} className="grid gap-3">
          <label htmlFor="wd-email">Indirizzo email</label>
          <input id="wd-email" type="email" autoComplete="email" name="email" required maxLength={320} className="rounded bg-white px-4 py-3 text-black" />
          <input hidden aria-hidden="true" tabIndex={-1} name={HONEYPOT_FIELD_NAME} autoComplete="off" data-1p-ignore="true" data-lpignore="true" data-bwignore="true" />
          <button disabled={busy} className="rounded bg-cyan-300 px-4 py-3 font-bold text-slate-950">{busy ? 'Invio in corso…' : 'Iscriviti alla lista'}</button>
          <p className="text-sm"><a className="underline" href={privacyPath('it')}>Informativa sulla privacy</a></p>
          <p role="status" className="wd-queued-note">{IT_FROZEN_LANDING_MESSAGES.form.queued}</p>
          <p ref={noticeRef} role="status">{notice}</p>
        </form>
      </section>
      <img src={hero} alt="Immersione subacquea con WatchDive" className="w-full rounded-xl" />
    </div>
  </main>;
}
