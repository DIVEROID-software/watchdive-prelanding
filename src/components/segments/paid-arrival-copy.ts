import type {
  PaidArrivalApproval,
  PaidArrivalLocale,
  PaidArrivalSegment,
} from "../../lib/segments/paidArrival";

// Statements already on the site only: product type (housing + app), watch sold
// separately, free launch alert, email confirmation. No price, depth, feature,
// compatibility promise, discount or gift. Model wording comes from the catalog.
// "page" has no wording here: its title is the page's own.
type Opening = Exclude<PaidArrivalApproval["opening"], "page">;
type Copy = {
  title: Record<Opening, string>;
  line: Record<Opening, string>;
  note: string;
  photoAlt: string;
};

const SCUBA: Record<PaidArrivalLocale, Copy> = {
  ko: {
    title: {
      question: "매일 쓰는 워치,\n다음 다이빙에도.",
      product: "스쿠버다이빙용\n스마트워치 하우징 + 앱",
    },
    line: {
      question: "WatchDive는 스쿠버다이빙용 스마트워치 하우징 + 앱이에요. 워치는 별도예요.",
      product: "가지고 있는 스마트워치를 하우징에 넣어 써요. 워치는 별도예요.",
    },
    note: "무료 · 결제 없음. 이메일 인증 후 출시 알림을 보내드려요.",
    photoAlt: "수중에서 손목에 착용한 WatchDive",
  },
  "zh-TW": {
    title: {
      question: "平常戴的智慧手錶，\n下次潛水也帶上。",
      product: "水肺潛水用的\n智慧手錶防水殼＋App",
    },
    line: {
      question: "WatchDive 是水肺潛水用的智慧手錶防水殼＋App。智慧手錶需另購。",
      product: "把你已有的智慧手錶裝進防水殼使用。智慧手錶需另購。",
    },
    note: "免費，無須付款。驗證電子郵件後寄送上線通知。",
    photoAlt: "水下戴在手腕上的 WatchDive",
  },
};

// The freediving page differs only in the activity named.
const freediving = (copy: Copy, from: string, to: string): Copy => ({
  ...copy,
  title: { question: copy.title.question, product: copy.title.product.replace(from, to) },
  line: { question: copy.line.question.replace(from, to), product: copy.line.product },
});

export const PAID_ARRIVAL_COPY: Record<PaidArrivalLocale, Record<PaidArrivalSegment, Copy>> = {
  ko: { scuba: SCUBA.ko, freediving: freediving(SCUBA.ko, "스쿠버다이빙", "프리다이빙") },
  "zh-TW": {
    scuba: SCUBA["zh-TW"],
    freediving: freediving(SCUBA["zh-TW"], "水肺潛水", "自由潛水"),
  },
};
