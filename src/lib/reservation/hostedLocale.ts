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
  ko: {
    name: "WatchDive 예약금",
    description:
      "예약금 3 USD는 이후 제품 가격 149 USD와 별도이며, 그 가격에서 차감되지 않습니다. 149 USD는 최저 가격으로 보장됩니다. 출시를 취소하거나 법이 요구하면 환불됩니다.",
  },
  ja: {
    name: "WatchDive 予約金",
    description:
      "予約金の 3 USD は、後の製品価格 149 USD とは別で、その価格から差し引かれません。149 USD は最低価格として保証されます。発売を中止した場合、または法律が求める場合に返金されます。",
  },
  "zh-TW": {
    name: "WatchDive 預約金",
    description:
      "3 USD 預約金與之後的 149 USD 產品價格分開，不會從該價格扣除。149 USD 保證為最低價格。若我們取消上市，或法律要求時，才退還這筆費用。",
  },
};

/** Stripe localizes its form. The merchant supplies the displayed item and terms. */
export function setHostedCheckoutLocale(params: Record<string, string>, locale: PaidGuideLocale) {
  const item = items[locale];
  params.locale = locale;
  params["line_items[0][price_data][product_data][name]"] = item.name;
  params["line_items[0][price_data][product_data][description]"] = item.description;
}
