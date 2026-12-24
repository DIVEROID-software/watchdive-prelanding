// Wording of the optional advertising consent on the Korean signup form.
//
// The two names are fixed terms and stay as they are: 광고성 정보 수신동의 and
// 개인정보 수집·이용 동의 are two separate consents. A stored grant means both
// boxes were ticked under the wording in force that day, so a change here
// needs a new version and date, with the old text left in history.

/** Wording in force since the first release that contains this file. */
export const KR_AD_CONSENT_VERSION = "ko-2026-12-24";

export const KR_AD_CONSENT_COPY = {
  receive: {
    title: "(선택) WatchDive 광고성 정보 수신동의",
    body: ["DIVEROID가 친구 초대 혜택, $3 예약, 출시·마감 안내를 이메일로 보내드려요."],
  },
  privacy: {
    title: "(선택) 홍보 목적 개인정보 수집·이용 동의",
    // Read as one paragraph. Every second part is emphasised on screen.
    body: [
      "이메일 주소를 ",
      "홍보 이메일을 보내는 데",
      " 이용해요. 이용 기간은 ",
      "WatchDive 런칭 캠페인이 끝나거나 동의를 철회하실 때까지",
      "예요. 동의하지 않아도 출시 알림은 보내드려요. 두 칸에 모두 체크해야 광고성 정보를 보내드립니다.",
    ],
  },
} as const;

/** Result notice for the confirmation page. `day` is `YYYY-MM-DD` in KST. */
export function krAdConsentReceipt(day: string | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day ?? "");
  if (!match) return "";
  return (
    `DIVEROID(WatchDive)의 광고성 정보 수신동의가 ${match[1]}년 ${Number(match[2])}월 ` +
    `${Number(match[3])}일 정상적으로 처리되었습니다.`
  );
}
