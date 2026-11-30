import { createFileRoute } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { joinWaitlist } from '@/lib/api/waitlist.functions';
import { getAttribution } from '@/lib/attribution';
import { rememberSignupHandle } from '@/lib/signupHandles';
import hero from '@/assets/live/segment-heroes/scuba-1280.webp';

export const Route = createFileRoute('/it/scuba')({
  head: () => ({
    meta: [{ title: 'WatchDive · Immersioni con il tuo smartwatch' }],
    links: [{ rel: 'canonical', href: 'https://watchdive.diveroid.com/it/scuba' }],
  }),
  component: ItalianScuba,
});

function ItalianScuba() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setNotice('');
    try {
      const result = await joinWaitlist({ data: {
        email: String(data.get('email')).trim().toLowerCase(), source: 'hero',
        honeypot: String(data.get('website') || ''), attribution: getAttribution(),
        measurementConsent: false, locale: 'en',
      } });
      if (result.status === 'pending') rememberSignupHandle(result.handle);
      setNotice(result.status === 'closed' ? 'Le iscrizioni sono chiuse.' :
        result.status === 'already_verified' ? 'Il tuo indirizzo è già verificato.' :
        'Controlla la posta e apri il link per confermare il tuo indirizzo. Se non trovi il messaggio, controlla anche lo spam.');
    } catch {
      setNotice('Iscrizione non riuscita. Riprova tra poco.');
    } finally {
      setBusy(false);
    }
  }
  return <main lang="it" className="min-h-screen bg-slate-950 text-white">
    <div className="mx-auto grid max-w-6xl items-center gap-8 px-6 py-12 md:grid-cols-2 md:py-24">
      <section>
        <img alt="WatchDive" src="/brand/mail/watchdive-primary.png" className="mb-8 w-40 rounded bg-white p-2" />
        <h1 className="text-4xl font-bold leading-tight">Il tuo smartwatch, anche sott’acqua.</h1>
        <p className="my-6 text-lg">Trasforma il tuo smartwatch compatibile in un computer subacqueo con la custodia con sensore DIVEROID e l’app WatchDive. Iscriviti per ricevere le novità sul lancio.</p>
        <form onSubmit={submit} className="grid gap-3">
          <label htmlFor="wd-email">Indirizzo email</label>
          <input id="wd-email" type="email" autoComplete="email" name="email" required maxLength={320} className="rounded bg-white px-4 py-3 text-black" />
          <input hidden aria-hidden="true" tabIndex={-1} name="website" autoComplete="off" />
          <button disabled={busy} className="rounded bg-cyan-300 px-4 py-3 font-bold text-slate-950">{busy ? 'Invio in corso…' : 'Iscriviti alla lista'}</button>
          <p className="text-sm">Riceverai un’email di verifica in inglese. <a className="underline" href="/privacy">Informativa sulla privacy</a></p>
          <p role="status">{notice}</p>
        </form>
      </section>
      <img src={hero} alt="Immersione subacquea con WatchDive" className="w-full rounded-xl" />
    </div>
  </main>;
}
