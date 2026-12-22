import type { InsheetFitLocale } from "../../lib/segments/insheetFit";

// Verdict sentences and model names come from RETARGETING_COPY and the catalog.
export const INSHEET_FIT_COPY: Record<
  InsheetFitLocale,
  { title: string; label: string; choose: string; body: string; free: string; list: string }
> = {
  ko: {
    title: "내 워치도 쓸 수 있나요?",
    label: "워치 기종 확인 (선택 사항)",
    choose: "내 워치 모델 고르기 (선택)",
    body: "하우징이 수심과 수온을 측정하고 워치 앱에서 보여줘요. 워치는 별도예요.",
    free: "무료 알림 신청 · 결제 없음",
    list: "전체 기종 목록",
  },
  "zh-TW": {
    title: "我的手錶也能用嗎？",
    label: "確認手錶型號（選填）",
    choose: "選擇我的手錶型號（選填）",
    body: "防水殼測量深度與水溫，並在手錶 App 上顯示。手錶需另購。",
    free: "免費報名 · 無需付款",
    list: "查看完整型號清單",
  },
};
