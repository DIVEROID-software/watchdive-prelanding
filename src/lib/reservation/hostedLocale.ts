import { PRODUCT_DESCRIPTION, PRODUCT_NAME } from "./constants.ts";
import type { PaidGuideLocale } from "./paidGuideLocale.ts";

const items: Record<PaidGuideLocale, { name: string; description: string }> = {
  en: { name: PRODUCT_NAME, description: PRODUCT_DESCRIPTION },
  fr: {
    name: "Frais de réservation WatchDive",
    description: "Les frais de réservation de 3 USD s’ajoutent au prix du produit de 149 USD et ne s’en déduisent pas. Le prix de 149 USD est garanti comme le plus bas. Les frais sont remboursés si nous annulons le lancement ou si la loi l’exige.",
  },
  it: {
    name: "Quota di prenotazione WatchDive",
    description: "La quota di prenotazione di 3 USD si aggiunge al prezzo del prodotto di 149 USD e non viene detratta. Garantiamo che 149 USD sia il prezzo più basso. La quota viene rimborsata se annulliamo il lancio o se la legge lo richiede.",
  },
  es: {
    name: "Cuota de reserva de WatchDive",
    description: "La cuota de reserva de 3 USD se suma al precio del producto de 149 USD y no se descuenta de él. Garantizamos que 149 USD será el precio más bajo. Reembolsamos la cuota si cancelamos el lanzamiento o si lo exige la ley.",
  },
};

/** Stripe localizes its form. The merchant supplies the displayed item and terms. */
export function setHostedCheckoutLocale(params: Record<string, string>, locale: PaidGuideLocale) {
  const item = items[locale];
  params.locale = locale;
  params["line_items[0][price_data][product_data][name]"] = item.name;
  params["line_items[0][price_data][product_data][description]"] = item.description;
}
