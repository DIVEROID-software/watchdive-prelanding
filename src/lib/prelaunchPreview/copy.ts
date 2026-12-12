import { formatKickstarterLaunchDate } from "../launch.ts";
import { eastAsianForms, isEastAsianLocale } from "./translations/eastAsia.ts";
import type { PreviewLocale } from "./locale.ts";

export type PreviewFeedbackKey =
  | "error"
  | "invalidEmail"
  | "verified"
  | "expired"
  | "already"
  | "pending"
  | "closed"
  | "saving";

type PreviewPage = "index" | "reservation" | "discussions" | "thank-you";

type Phrase = {
  en: string;
  fr: string;
  it: string;
  es: string;
  pages: readonly PreviewPage[];
};

/**
 * Visible signup, offer, price, fee and refund lines.
 * Product photos and the embedded editorial frames are not in this list.
 * Dollar amounts stay in USD.
 */
const PHRASES: readonly Phrase[] = [
  {
    en: ">Thank You</h1>",
    fr: ">Merci</h1>",
    it: ">Grazie</h1>",
    es: ">Gracias</h1>",
    pages: ["thank-you"],
  },
  {
    en: "Thanks for your interest in WatchDive: Turn Your Smartwatch Into a Dive Computer.",
    fr: "Merci de votre intérêt pour WatchDive, qui transforme votre montre connectée en ordinateur de plongée.",
    it: "Grazie per il tuo interesse per WatchDive, che trasforma il tuo smartwatch in un computer subacqueo.",
    es: "Gracias por tu interés en WatchDive, que convierte tu reloj inteligente en un ordenador de buceo.",
    pages: ["thank-you"],
  },
  {
    en: "Get the latest innovations straight to your inbox",
    fr: "Recevez les dernières nouveautés directement dans votre boîte mail",
    it: "Ricevi le ultime novità direttamente nella tua posta",
    es: "Recibe las últimas novedades directamente en tu bandeja",
    pages: ["index", "discussions"],
  },
  {
    en: "placeholder=\"Your Email\"",
    fr: "placeholder=\"Votre e-mail\"",
    it: "placeholder=\"La tua email\"",
    es: "placeholder=\"Tu correo\"",
    pages: ["index", "discussions"],
  },
  {
    en: "Claim Your Early Access",
    fr: "Demander mon accès anticipé",
    it: "Chiedi l’accesso anticipato",
    es: "Quiero el acceso anticipado",
    pages: ["index", "discussions"],
  },
  {
    en: "Be The First In Line",
    fr: "Soyez parmi les premiers",
    it: "Sii tra i primi",
    es: "Sé de los primeros",
    pages: ["index"],
  },
  {
    en: "Stay informed of <b>WatchDive</b> to discover the most impressive deals.",
    fr: "Restez informé de <b>WatchDive</b> pour découvrir les offres les plus intéressantes.",
    it: "Resta aggiornato su <b>WatchDive</b> per scoprire le offerte più interessanti.",
    es: "Mantente al tanto de <b>WatchDive</b> para conocer las ofertas más interesantes.",
    pages: ["index"],
  },
  {
    en: "Stay informed of WatchDive to discover the most impressive deals.",
    fr: "Restez informé de WatchDive pour découvrir les offres les plus intéressantes.",
    it: "Resta aggiornato su WatchDive per scoprire le offerte più interessanti.",
    es: "Mantente al tanto de WatchDive para conocer las ofertas más interesantes.",
    pages: ["index"],
  },
  {
    en: ">Subscribe<",
    fr: ">S’inscrire<",
    it: ">Iscriviti<",
    es: ">Suscribirme<",
    pages: ["index"],
  },
  {
    en: ">Discussions<",
    fr: ">Discussions<",
    it: ">Discussioni<",
    es: ">Conversaciones<",
    pages: ["index", "reservation", "discussions", "thank-you"],
  },
  {
    en: "Terms of Service",
    fr: "Conditions d’utilisation",
    it: "Termini di servizio",
    es: "Términos del servicio",
    pages: ["index", "reservation", "discussions", "thank-you"],
  },
  {
    en: "Privacy Policy",
    fr: "Politique de confidentialité",
    it: "Informativa sulla privacy",
    es: "Política de privacidad",
    pages: ["index", "reservation", "discussions", "thank-you"],
  },
  {
    en: "WatchDive is operated by DIVEROID LTD. Review our",
    fr: "WatchDive est exploité par DIVEROID LTD. Consultez nos",
    it: "WatchDive è gestito da DIVEROID LTD. Consulta le nostre",
    es: "DIVEROID LTD gestiona WatchDive. Consulta nuestros",
    pages: ["reservation"],
  },
  {
    en: "WatchDive is operated by DIVEROID LTD.",
    fr: "WatchDive est exploité par DIVEROID LTD.",
    it: "WatchDive è gestito da DIVEROID LTD.",
    es: "WatchDive está operado por DIVEROID LTD.",
    pages: ["index", "reservation", "discussions", "thank-you"],
  },
  {
    en: "Reserve Your Special Discount",
    fr: "Réservez votre tarif spécial",
    it: "Prenota la tua tariffa speciale",
    es: "Reserva tu precio especial",
    pages: ["reservation"],
  },
  {
    en: "Lowest launch price",
    fr: "Prix de lancement le plus bas",
    it: "Prezzo di lancio più basso",
    es: "Precio de lanzamiento más bajo",
    pages: ["reservation"],
  },
  {
    en: "Reserve for $3 to guarantee the $149 launch price, even after the first 100 orders.",
    fr: "Réservez pour $3 afin de garantir le prix de lancement de $149, même après les 100 premières commandes.",
    it: "Prenota con $3 per garantire il prezzo di lancio di $149, anche dopo i primi 100 ordini.",
    es: "Reserva por $3 para garantizar el precio de lanzamiento de $149, incluso después de los primeros 100 pedidos.",
    pages: ["reservation"],
  },
  {
    en: "Reservation fee refunds",
    fr: "Remboursement des frais de réservation",
    it: "Rimborso della quota di prenotazione",
    es: "Reembolsos de la tarifa de reserva",
    pages: ["reservation"],
  },
  {
    en: "We refund the $3 fee only if we cancel the launch. Your mandatory legal rights still apply.",
    fr: "Nous remboursons les frais de $3 seulement si nous annulons le lancement. Vos droits légaux obligatoires restent applicables.",
    it: "Rimborsiamo la quota di $3 solo se annulliamo il lancio. I tuoi diritti legali obbligatori restano validi.",
    es: "Reembolsamos la tarifa de $3 solo si cancelamos el lanzamiento. Tus derechos legales obligatorios siguen vigentes.",
    pages: ["reservation"],
  },
  {
    en: "What does the reservation fee cover?",
    fr: "Que couvrent les frais de réservation ?",
    it: "Che cosa copre la quota di prenotazione?",
    es: "¿Qué cubre la tarifa de reserva?",
    pages: ["reservation"],
  },
  {
    en: "The $3 fee guarantees the lowest $149 product price at launch. The fee is separate and does not reduce that price. If you buy, the total is $152 USD before any applicable shipping and tax.",
    fr: "Les frais de $3 garantissent le prix produit le plus bas de $149 au lancement. Ces frais sont distincts et ne réduisent pas ce prix. Si vous achetez, le total est de $152 USD avant les frais d’expédition et taxes éventuels.",
    it: "La quota di $3 garantisce il prezzo prodotto più basso di $149 al lancio. La quota è separata e non riduce quel prezzo. Se acquisti, il totale è $152 USD prima di spedizione e tasse applicabili.",
    es: "La tarifa de $3 garantiza el precio de producto más bajo, $149, en el lanzamiento. La tarifa es aparte y no reduce ese precio. Si compras, el total es $152 USD antes del envío y de los impuestos aplicables.",
    pages: ["reservation"],
  },
  {
    en: "When do I pay for WatchDive?",
    fr: "Quand est-ce que je paie WatchDive ?",
    it: "Quando pago WatchDive?",
    es: "¿Cuándo pago WatchDive?",
    pages: ["reservation"],
  },
  {
    en: "You choose whether to buy at launch. We do not charge the product price automatically.",
    fr: "Vous choisissez d’acheter ou non au lancement. Nous ne débitons pas le prix du produit automatiquement.",
    it: "Decidi tu se acquistare al lancio. Non addebitiamo il prezzo del prodotto in automatico.",
    es: "Tú decides si compras en el lanzamiento. No cobramos el precio del producto automáticamente.",
    pages: ["reservation"],
  },
  {
    en: "When is the fee refunded?",
    fr: "Quand les frais sont-ils remboursés ?",
    it: "Quando viene rimborsata la quota?",
    es: "¿Cuándo se reembolsa la tarifa?",
    pages: ["reservation"],
  },
  {
    en: "Where can I ask a question?",
    fr: "Où poser une question ?",
    it: "Dove posso fare una domanda?",
    es: "¿Dónde puedo hacer una pregunta?",
    pages: ["reservation"],
  },
  {
    en: "Email our team at",
    fr: "Écrivez à notre équipe à",
    it: "Scrivi al nostro team a",
    es: "Escribe a nuestro equipo a",
    pages: ["reservation"],
  },
  {
    en: "Reserve the lowest WatchDive launch price with a separate $3 USD reservation fee.",
    fr: "Réservez le prix de lancement WatchDive le plus bas avec des frais de réservation distincts de $3 USD.",
    it: "Prenota il prezzo di lancio WatchDive più basso con una quota di prenotazione separata di $3 USD.",
    es: "Reserva el precio de lanzamiento más bajo de WatchDive con una tarifa de reserva aparte de $3 USD.",
    pages: ["reservation"],
  },
  {
    en: "USD at launch",
    fr: "USD au lancement",
    it: "USD al lancio",
    es: "USD en el lanzamiento",
    pages: ["reservation"],
  },
  {
    en: "        Color\n        <!-- -->\n        :",
    fr: "        Couleur\n        <!-- -->\n        :",
    it: "        Colore\n        <!-- -->\n        :",
    es: "        Color\n        <!-- -->\n        :",
    pages: ["reservation"],
  },
  {
    en: "          Safe &amp; Secure\n         </strong>\n         checkout",
    fr: "          Paiement sécurisé\n         </strong>\n         ",
    it: "          Pagamento sicuro\n         </strong>\n         ",
    es: "          Pago seguro\n         </strong>\n         ",
    pages: ["reservation"],
  },
  {
    en: ">Email address<",
    fr: ">Adresse e-mail<",
    it: ">Indirizzo email<",
    es: ">Correo electrónico<",
    pages: ["reservation"],
  },
  {
    en: "placeholder=\"Your email address\"",
    fr: "placeholder=\"Votre adresse e-mail\"",
    it: "placeholder=\"Il tuo indirizzo email\"",
    es: "placeholder=\"Tu correo electrónico\"",
    pages: ["reservation"],
  },
  {
    en: "Email me WatchDive launch updates.",
    fr: "Envoyez-moi les actualités de lancement WatchDive.",
    it: "Inviami le novità sul lancio di WatchDive.",
    es: "Envíame las novedades del lanzamiento de WatchDive.",
    pages: ["index", "reservation", "discussions"],
  },
  {
    en: "Send confirmation email",
    fr: "Envoyer l’e-mail de confirmation",
    it: "Invia l’email di conferma",
    es: "Enviar correo de confirmación",
    pages: ["reservation"],
  },
  {
    en: "Enable JavaScript to request your confirmation email.",
    fr: "Activez JavaScript pour demander votre e-mail de confirmation.",
    it: "Attiva JavaScript per richiedere l’email di conferma.",
    es: "Activa JavaScript para pedir tu correo de confirmación.",
    pages: ["reservation"],
  },
  {
    en: "Reserve Now",
    fr: "Réserver maintenant",
    it: "Prenota ora",
    es: "Reservar ahora",
    pages: ["reservation"],
  },
  {
    en: "To reserve, review the terms on the next page and pay the $3 reservation fee through Stripe.",
    fr: "Pour réserver, lisez les conditions sur la page suivante et payez les frais de réservation de $3 via Stripe.",
    it: "Per prenotare, leggi le condizioni nella pagina successiva e paga la quota di prenotazione di $3 tramite Stripe.",
    es: "Para reservar, revisa las condiciones en la página siguiente y paga la tarifa de reserva de $3 con Stripe.",
    pages: ["reservation"],
  },
  {
    en: "No thanks, I don't want a discount",
    fr: "Non merci, je ne veux pas de réduction",
    it: "No grazie, non voglio uno sconto",
    es: "No, gracias, no quiero un descuento",
    pages: ["reservation"],
  },
  {
    en: "Pay securely",
    fr: "Paiement sécurisé",
    it: "Paga in modo sicuro",
    es: "Pago seguro",
    pages: ["reservation"],
  },
  {
    en: "terms and conditions",
    fr: "conditions générales",
    it: "termini e condizioni",
    es: "términos y condiciones",
    pages: ["reservation"],
  },
  {
    en: "Reserve WatchDive in Black",
    fr: "Réserver WatchDive en noir",
    it: "Prenota WatchDive in nero",
    es: "Reserva WatchDive en negro",
    pages: ["reservation"],
  },
  {
    en: "WatchDive sensor housing in black",
    fr: "Boîtier capteur WatchDive noir",
    it: "Scocca sensore WatchDive nera",
    es: "Carcasa del sensor WatchDive en negro",
    pages: ["reservation"],
  },
  {
    en: "alt=\"Black\"",
    fr: "alt=\"Noir\"",
    it: "alt=\"Nero\"",
    es: "alt=\"Negro\"",
    pages: ["reservation"],
  },
];

const FAQ: Record<PreviewLocale, string> = {
  "ko": eastAsianForms["ko"].labels.faq,
  "ja": eastAsianForms["ja"].labels.faq,
  "zh-TW": eastAsianForms["zh-TW"].labels.faq,
  en: "FAQ",
  fr: "FAQ",
  it: "Domande frequenti",
  es: "Preguntas frecuentes",
};

const FEEDBACK: Record<PreviewLocale, Record<PreviewFeedbackKey, string>> = {
  "ko": eastAsianForms["ko"].feedback,
  "ja": eastAsianForms["ja"].feedback,
  "zh-TW": eastAsianForms["zh-TW"].feedback,
  en: {
    error: "Something went wrong. Please try again.",
    invalidEmail: "Enter a valid email address.",
    verified: "Your email is confirmed.",
    expired: "This confirmation check expired. Submit the email again.",
    already: "Your email address is already confirmed.",
    pending: "If this address can receive email, a confirmation link is on its way. Open it to confirm.",
    closed: `The pre-launch list is full. WatchDive launches on Kickstarter on ${formatKickstarterLaunchDate("en")}.`,
    saving: "Saving…",
  },
  fr: {
    error: "Un problème est survenu. Veuillez réessayer.",
    invalidEmail: "Saisissez une adresse e-mail valide.",
    verified: "Votre adresse e-mail est confirmée.",
    expired: "Cette vérification a expiré. Envoyez à nouveau l’e-mail.",
    already: "Votre adresse e-mail est déjà confirmée.",
    pending: "Si cette adresse peut recevoir des e-mails, le lien de confirmation arrive sous peu. Ouvrez-le pour terminer.",
    closed: `La liste de prélancement est complète. WatchDive sera lancé sur Kickstarter le ${formatKickstarterLaunchDate("fr")}.`,
    saving: "Enregistrement…",
  },
  it: {
    error: "Qualcosa è andato storto. Riprova.",
    invalidEmail: "Inserisci un indirizzo email valido.",
    verified: "Il tuo indirizzo email è confermato.",
    expired: "Questo controllo di conferma è scaduto. Invia di nuovo l’email.",
    already: "Il tuo indirizzo email è già confermato.",
    pending: "Se questo indirizzo può ricevere email, un link di conferma è in arrivo. Aprilo per finire.",
    closed: `La lista di pre-lancio è piena. Lancio di WatchDive su Kickstarter il ${formatKickstarterLaunchDate("it")}.`,
    saving: "Salvataggio…",
  },
  es: {
    error: "Algo ha fallado. Inténtalo de nuevo.",
    invalidEmail: "Escribe un correo válido.",
    verified: "Tu correo está confirmado.",
    expired: "Esta comprobación ha caducado. Envía el correo otra vez.",
    already: "Tu dirección de correo ya está confirmada.",
    pending: "Si esta dirección puede recibir correo, el enlace de confirmación llegará enseguida. Ábrelo para terminar.",
    closed: `La lista de prelanzamiento está llena. WatchDive se lanza en Kickstarter el ${formatKickstarterLaunchDate("es")}.`,
    saving: "Guardando…",
  },
};

/** Same footer label as the localized cookie bar. */
const COOKIE_SETTINGS: Record<PreviewLocale, string> = {
  "ko": eastAsianForms["ko"].labels.cookieSettings,
  "ja": eastAsianForms["ja"].labels.cookieSettings,
  "zh-TW": eastAsianForms["zh-TW"].labels.cookieSettings,
  en: "Cookie settings",
  fr: "Cookies",
  it: "Impostazioni cookie",
  es: "Cookies",
};

export function previewFeedback(locale: PreviewLocale, key: PreviewFeedbackKey): string {
  return FEEDBACK[locale][key];
}

export function previewCookieSettingsLabel(locale: PreviewLocale): string {
  return COOKIE_SETTINGS[locale];
}

/** Known English service sentences become the visitor's language. Anything else is kept. */
export function localizeKnownFeedback(
  locale: PreviewLocale,
  key: PreviewFeedbackKey,
  message: string | undefined,
): string {
  const english = FEEDBACK.en[key];
  if (!message || message === english) return FEEDBACK[locale][key];
  return message;
}

/**
 * Replace the signup and offer copy for one preview document.
 */
export function applySignupCopy(html: string, locale: PreviewLocale, page: PreviewPage): string {
  let next = html.replace("<html lang=\"en\"", `<html lang="${locale}" data-wd-lang="${locale}"`);
  if (locale === "en") return next;
  const translationFor = (phrase: Phrase): string => {
    if (!isEastAsianLocale(locale)) return phrase[locale];
    const translations: Readonly<Record<string, string>> = eastAsianForms[locale].signupPhrases;
    return translations[phrase.en];
  };
  const phrases = [...PHRASES]
    .filter((phrase) => phrase.pages.includes(page))
    .sort((left, right) => right.en.length - left.en.length);
  for (const phrase of phrases) {
    const translated = translationFor(phrase);
    if (translated && translated !== phrase.en) next = next.replaceAll(phrase.en, () => translated);
  }
  if (page === "reservation" && FAQ[locale] !== "FAQ") {
    next = next.replace(/>(\s*)FAQ(\s*)</g, `>$1${FAQ[locale]}$2<`);
  }
  return next;
}
