/**
 * Frozen-landing message catalog — ten locales, including Dutch.
 *
 * Structural source of truth: the immutable production-design baseline at
 * commit 92e3855 ("Lead the compatibility section with the housing, not the
 * Ultra"). Customer-facing landing copy and locale typography received a
 * native-language review on 2026-08-01. On 2026-08-03, the value, operation,
 * function, and evidence copy was reorganized across all nine locales using
 * the founder-provided Notion archive as an information-architecture reference
 * only; the archive is not product evidence. DOM structure, classes, media,
 * forms, colors, spacing, and product behavior remain on the frozen baseline.
 * The landing route's existing sections were reordered in the same change to
 * create a clearer value → operation → compatibility → function → proof story.
 *
 * On 2026-09-25 every locale was rewritten in its own voice rather than
 * translated from one source: each language keeps the same sections, claims,
 * numbers and placeholders, but chooses its own headline, rhythm and diving
 * vocabulary (courbe de sécurité, Nullzeit, 무감압 시간, 無減圧時間, 免减压时间,
 * curva de seguridad, curva de segurança). Three changes go beyond wording:
 * headlines now lead with the product name instead of repeating "housing +
 * DIVEROID sensor" (the mechanism stays in the descriptions and the hero
 * sub-headline); the compatibility cards say which launch a path belongs to
 * instead of calling an unshipped product "available now"; and the lines that
 * compared WatchDive with the price of other dive gear were dropped, per the
 * DIVEROID brand rule against shaming a diver's equipment. French legal copy
 * was normalized to the typographic apostrophe; its wording is unchanged.
 * This catalog includes the visible strings plus relevant alt / aria / toast /
 * server-message text rendered by:
 *
 *   src/routes/index.tsx        (all landing sections and both forms)
 *   src/components/launch-notice.tsx
 *   src/components/waitlist-progress.tsx
 *   src/components/review-ticker.tsx
 *   src/routes/verify.tsx
 *   src/routes/privacy.tsx
 *   src/routes/terms.tsx
 *   src/routes/__root.tsx       (404 / error shell)
 *   src/lib/error-page.ts       (server-rendered error page)
 *   src/lib/verification/contracts.ts (server messages shown in the form UI)
 *   src/data/beta-reviews.ts    (review metadata and English rendering)
 *
 * This file is data only. Localized routes load it through an asynchronous
 * module boundary; it changes no DOM, className, CSS, layout, media, analytics,
 * or product logic.
 *
 * Conventions
 * - `{placeholder}` marks a runtime value interpolated by the page
 *   ({count}, {total}, {cap}, {remaining}, {published}, {year}, {days},
 *   {hours}, {minutes}, {seconds}, {title}). Keep tokens verbatim.
 * - Keys ending in `Highlight` hold the exact substring of the sibling string
 *   that the design renders with emphasis; the substring must appear verbatim
 *   inside its parent string in every locale.
 * - English preserves the source's punctuation conventions: em dash (—), en
 *   dash (–), right single quote (’) in reviews.sub, curly quotes (“”) in
 *   inbox.noteSubject, and non-breaking hyphen (‑) in the safety section.
 * - English keeps the source USD anchors ($149, $299, $1,000+). Dutch keeps
 *   those same USD amounts. The other locale catalogs use contextual,
 *   non-binding local-currency estimates; the amount shown on Kickstarter
 *   remains authoritative. Depth units use
 *   each audience's familiar notation. Brand names
 *   (WatchDive, DIVEROID, Kickstarter, Apple Watch, Galaxy Watch, GoPro,
 *   Insta360, Canon, NVIDIA, AWS, Samsung) and dates remain unchanged. No
 *   locale adds or strengthens any product claim.
 *
 * Deliberately NOT in this catalog (runtime or data-driven):
 * - The 122 beta-review bodies and reviewer names/cities in
 *   src/data/beta-reviews.ts. The user approved localized renderings on
 *   2026-08-01; each translated locale lives in its own beta-reviews.<locale>.ts
 *   module and is joined by immutable review id. Dutch has its own module for
 *   the eight approved impressions, translated from the English source, and does not add quotes or cities. The original rendering, attribution
 *   and rating remain unchanged; the Product Truth publication allowlist is
 *   authoritative. A visible translation notice explains that minor
 *   differences in nuance may remain.
 * - Numerals and glyphs rendered as-is: step numbers "01/02/03", "404",
 *   countdown digits/"--"/":", "★", "↓", "‹", "›", "+", "🎉", "📬", "🎁".
 * - formatCount() output — hard-coded toLocaleString("en-US") grouping
 *   ("26,321"); de/fr/pt would normally group differently. Runtime code, not
 *   a string; left as-is.
 * - Native browser validation on <input type="email" required> — supplied by
 *   the browser in the browser's own language, not by the page.
 * - webmail labels for Korean providers ("네이버 메일 열기", "다음 메일 열기")
 *   are already in the provider's native language and are kept identical in
 *   all locales on purpose.
 * - The navigator.share sheet title "WatchDive" — brand, identical everywhere.
 *
 * CLAIM-EVIDENCE FLAGS (translated faithfully, never strengthened):
 * - The product owner confirmed completion of a 60 m water-resistance test of
 *   the housing on 2026-08-03. This is not presented as independent laboratory
 *   certification, a universal safety guarantee, or a recommended operating depth.
 * - The product owner confirmed completion of product beta testing during
 *   real ocean dives on 2026-08-03. No dive count or quantified result is claimed.
 * - The implementation team did not review the underlying test evidence for
 *   either owner-confirmed completion statement.
 * - English "$149" / "$299" and localized price estimates / "50% off" —
 *   cost, quantity and conditions unconfirmed; local amounts are contextual
 *   references rather than exchange-rate or checkout guarantees. The early-bird
 *   price is for the first 100 backers at launch only, so since 2026-10-07 every
 *   surface that states it (search/social descriptions, share text, the CTA and
 *   sticky bar, the hero price line, the value headline, the offer lead) names
 *   that condition, and each bare price figure sits beside a label that does.
 * - Compatibility model lists — owner-approved FAQ matrix is mirrored in the
 *   compatibility cards; additional models remain under verification.
 * - NVIDIA Inception membership, Samsung campaign appearance, AWS usage —
 *   membership/rights evidence pending internal confirmation.
 * - The published Kickstarter launch date is formatted in UTC for every locale.
 * - Waitlist figures (26,321 baseline / 30,000 cap) — founder-stated constant
 *   recorded in docs/06-decision-log.md.
 * - "{count} beta testers shared their impressions" — beta-programme count;
 *   individual reviews use the Product Truth publication allowlist.
 * - FAQ compatibility, sensor/Bluetooth architecture and battery warranty /
 *   paid-replacement terms were approved by the product owner on 2026-08-01.
 * - Operator: Privacy/Terms name "DIVEROID LTD" (England, company no. 16343651),
 *   matching the landing footer, in every locale (2026-09-26).
 *
 * Legal pages (privacy/terms): the nine non-English versions, including Dutch,
 * are faithful, native-quality renderings for information only — they must be
 * reviewed by counsel before any of them is published as a binding text. The
 * Dutch legal text is informational until counsel reviews it.
 */

import { formatKickstarterLaunchDate } from "../launch.ts";
import { EN_FROZEN_LANDING_MESSAGES, type FrozenLandingMessages } from "./frozen-landing-en.ts";
import { IT_FROZEN_LANDING_MESSAGES } from "./frozen-landing-it.ts";
import { NL_FROZEN_LANDING_MESSAGES } from "./frozen-landing-nl.ts";

export const FROZEN_LANDING_LOCALES = [
  "en",
  "ko",
  "zh-CN",
  "zh-TW",
  "ja",
  "es",
  "fr",
  "de",
  "pt-BR",
  "nl",
  "it",
] as const;

export type FrozenLandingLocale = (typeof FROZEN_LANDING_LOCALES)[number];

const en = EN_FROZEN_LANDING_MESSAGES;

const koLaunchDate = formatKickstarterLaunchDate("ko");
const ko: FrozenLandingMessages = {
  meta: {
    title: "워치다이브 (WatchDive) — 쓰던 스마트워치 그대로, 바닷속으로",
    description:
      "워치다이브 (WatchDive): 수심과 수온은 하우징 안의 DIVEROID 센서가 읽고, 지원되는 Apple Watch·Galaxy Watch가 보여 줍니다. Kickstarter 선착순 100명 얼리버드 $149.",
    ogTitle: "워치다이브 (WatchDive) — 쓰던 스마트워치 그대로, 바닷속으로",
    ogDescription:
      "워치다이브 (WatchDive): 수심과 수온은 하우징 안의 DIVEROID 센서가 읽고, 지원되는 Apple Watch·Galaxy Watch가 보여 줍니다. Kickstarter 선착순 100명 얼리버드 $149.",
    twitterTitle: "워치다이브 (WatchDive) — 쓰던 스마트워치 그대로, 바닷속으로",
    twitterDescription:
      "워치다이브 (WatchDive): 쓰던 Apple Watch·Galaxy Watch에 끼우는 DIVEROID 센서 하우징. Kickstarter 선착순 100명 얼리버드 $149.",
  },
  banner: {
    kicker: "Kickstarter",
    offer: "얼리버드 · 50% 할인",
    joinCta: "알림 신청",
  },
  cta: {
    label: "선착순 100명 $149 알림 받기",
  },
  referral: {
    welcome: "친구가 초대했습니다. 이메일을 인증하면 같은 명단에 올라갑니다.",
    welcomeHighlight: "친구가 초대했습니다",
    successTitle: "WatchDive 출시 알림 신청이 완료되었습니다.",
    successBody: "Kickstarter가 열리는 순간 메일로 알려 드립니다.",
    buddyTitle: "버디에게도",
    buddyBody:
      "같이 물에 들어가는 다이버에게 링크를 보내세요. 링크로 들어온 사람은 모두 집계되고, 캠페인이 열리면 Kickstarter 링크를 메일로 보내 드립니다.",
    joinedOne: "내 링크로 {count}명이 참여했습니다",
    joinedOther: "내 링크로 {count}명이 참여했습니다",
    copied: "복사했습니다",
    shareButton: "다이빙 버디에게 보내기",
    shareText:
      "WatchDive는 쓰던 Apple Watch·Galaxy Watch에 끼우는 DIVEROID 센서 하우징입니다. Kickstarter 얼리버드는 선착순 100명까지 $149. 제 링크로 같이 신청하세요.",
  },
  gallery: {
    black: "블랙",
    white: "화이트",
    blackAlt: "블랙 WatchDive 하우징",
    whiteAlt: "화이트 WatchDive 하우징",
    label: "색상 선택",
  },
  inbox: {
    stepLabel: "2단계 중 2단계",
    action1: "이메일 앱을 열어주세요",
    action2: "메일 안의 버튼을 눌러주세요",
    requirement: "이메일을 인증해야 등록이 완료되고 출시 알림을 받을 수 있어요.",
    help: "메일이 없나요? 스팸함·프로모션함도 확인하세요. 링크는 24시간 동안 유효해요.",
    countdown: "{seconds}초 후 재전송",

    title: "이메일 인증으로 등록을 마무리하세요.",
    note: "“WatchDive 대기 명단 이메일을 인증해 주세요” 제목의 메일을 찾아 이메일 인증하기 버튼을 눌러 주세요. 1분 안에 오지 않으면 스팸함과 프로모션함을 확인하세요. 링크는 24시간 동안 유효하고, 이 페이지는 저절로 바뀝니다.",
    noteSubject: "“WatchDive 대기 명단 이메일을 인증해 주세요”",
    noteButton: "이메일 인증하기",
    resendIdle: "메일이 오지 않았나요? 다시 보내기",
    resendWait: "잠시 후 다시 보낼 수 있습니다",
    resendBusy: "보내는 중…",
    wrongAddress: "주소를 잘못 쓰셨나요?",
    inAppHint: "메일 앱에서 WatchDive를 검색해 보세요.",
    inAppHintHighlight: "WatchDive",
    openGmail: "Gmail 열기",
    openOutlook: "Outlook 열기",
    openYahoo: "Yahoo 메일 열기",
    openNaver: "네이버 메일 열기",
    openDaum: "다음 메일 열기",
    providerYahoo: "Yahoo·AOL 메일이라면 스팸함을 열고 ‘스팸 아님’을 눌러 주세요.",
    providerApple: "iCloud 메일이라면 정크 메일함을 확인하고 받은 편지함으로 옮겨 주세요.",
    providerOutlook:
      "Outlook·Hotmail이라면 정크 메일함을 확인하고 ‘정크 메일 아님’으로 표시해 주세요.",
  },
  closed: {
    title: "명단이 찼습니다",
  },
  server: {
    pending:
      "메일을 받을 수 있는 주소라면 인증 링크가 곧 도착합니다. 링크를 열어 인증을 마쳐 주세요.",
    closed: `프리런칭 명단이 찼습니다. WatchDive는 ${koLaunchDate}에 Kickstarter에서 런칭합니다.`,
  },
  toasts: {
    resent: "재전송을 요청했어요. 이메일을 확인해주세요.",
    error: "문제가 생겼습니다. 다시 시도해 주세요.",
  },
  form: {
    confirmRequired: "이메일을 인증해야 등록이 완료되고 출시 알림을 받을 수 있어요.",
    emailPlaceholder: "이메일 주소",
    phonePlaceholder: "휴대폰 번호 (선택) — 오픈 당일 문자용",
    saving: "저장 중…",
    smsConsent:
      "Kickstarter가 열리면 문자로도 알려 주세요. 선택 사항이며, 체크하지 않아도 이메일 신청은 그대로 됩니다.",
    step1: "이메일 입력",
    step2: "이메일 인증하기",
    step3: "하루 전, 한 시간 전 알림",
    queued: "아직 불러오는 중이에요. 잠시 후 신청이 자동으로 전송됩니다.",
  },
  heroProof: {
    readAll: "베타 후기 {count}개 모두 보기 · 일부는 번역 ↓",
  },
  usp: {
    label: "WatchDive 핵심",
    compatTitle: "지금 쓰는 스마트워치 그대로",
    compatBody: "Apple Watch(Ultra는 추후 지원) · Galaxy Watch4–9",
    compatLink: "내 모델 확인하기",
    priceTitle: "선착순 100명 {price}",
    priceBody: `정가 {was}. ${koLaunchDate}에 Kickstarter 런칭.`,
    wristTitle: "수심·시간·수온을 손목 위에서",
    wristBody:
      "하우징 60m 방수 테스트 완료. 스쿠버도 프리다이빙도. 다이빙 기록은 DIVEROID 앱에 남습니다.",
  },
  media: {
    play: "영상 재생",
  },
  hero: {
    badge: "Kickstarter",
    h1: "워치다이브 (WatchDive). 쓰던 스마트워치가 다이브 컴퓨터로, 그대로 바닷속으로.",
    h1Highlight: "다이브 컴퓨터",
    sub: "차고 있던 Apple Watch나 Galaxy Watch를 하우징에 끼우면, 안의 DIVEROID 센서가 수심과 수온을 잽니다. 다이브 컴퓨터를 따로 사고 익힐 필요가 없습니다.",
    priceLine: `Kickstarter 선착순 100명 얼리버드 $149. ${koLaunchDate}에 킥스타터 런칭.`,
    backgroundAlt: "화려한 산호초를 탐험하는 스쿠버 다이버",
    sideImageAlt: "산호초 위, 다이버 손목에 찬 WatchDive. 화면에 수심과 다이브 타임이 보입니다",
    stat1Label: "하우징 · 60m",
    stat1Desc: "방수 테스트 완료",
    stat2Label: "스쿠버 + 프리다이빙",
    stat2Desc: "두 가지 모드",
    stat3Label: "$149",
    stat3Desc: "선착순 100명 · 50% 할인",
    wasPrice: "$299",
    nowPrice: "$149",
    offBadge: "50% 할인",
    offNote: "오픈 선착순 100명",
    gift: "그리고 같이 물에 들어가는 사람에게 링크를 보내세요.",
    trust1: "이메일만 남기면 됩니다. 열리는 날 알려 드립니다.",
    trust2:
      "하루 전에 한 번, 한 시간 전에 다시 한 번. Kickstarter에서 처음 100명이 $149입니다.",
    backedBy: "NVIDIA Inception, AWS",
    featuredBy: "삼성 광고",
    nvidiaAlt: "NVIDIA Inception",
    awsAlt: "Amazon Web Services",
    samsungAlt: "Samsung",
    promiseKicker: "WatchDive",
    promiseText: "수심, 시간, 수온. 쓰던 스마트워치에서.",
    cardKicker: "Kickstarter",
    cardHeadline: "수심. 시간. 무감압.",
    cardFrom: "선착순 100명",
    cardPrice: "$149",
  },
  value: {
    kicker: "왜 WatchDive인가",
    h2: "선착순 100명, $149.",
    imageAlt: "물속에서 손목에 착용한 WatchDive",
    overlayKicker: "손목에서",
    overlayText: "쓰던 스마트워치 위에 하우징과 센서를 더했습니다.",
    lead: "스마트워치는 그대로 둡니다. 하우징을 끼우고, 기록은 앱에 남깁니다.",
    card1Title: "쓰던 스마트워치로.",
    card1Copy: "지원되는 Apple Watch나 Galaxy Watch면 됩니다. 새 기기를 배울 일이 없습니다.",
    card2Title: "짐이 하나 줍니다.",
    card2Copy: "하우징 하나, 손에 익은 스마트워치 하나, 앱 하나.",
    card3Title: "측정은 하우징이.",
    card3Copy: "수압 센서와 수온 센서가 측정값을 Bluetooth로 워치에 보냅니다.",
    card4Title: "로그는 저절로.",
    card4Copy: "수면에 올라오면 다이브 프로필이 앱으로 넘어가 로그북에 남습니다.",
  },
  functions: {
    kicker: "손목에서",
    h2: "물속에서 보는 숫자.",
    sub: "수심, 다이브 타임, 수온, 상승 속도, 안전정지, 무감압 시간. 한 화면에 있습니다.",
    videoAria: "작동 중인 WatchDive 기능",
    item1Title: "한 화면.",
    item1Body: "수심과 다이브 타임, 수온이 눈이 가는 자리에 있습니다.",
    item2Title: "무감압 시간.",
    item2Body: "다이빙하는 내내 손목에서 보입니다.",
    item3Title: "안전정지, 그리고 상승.",
    item3Body: "안전정지 시점을 알려 주고, 너무 빨리 올라오면 경고합니다.",
    item4Title: "스쿠버, 프리다이빙.",
    item4Body: "WatchDive 앱에서 모드를 바꿉니다.",
  },
  how: {
    kicker: "사용 방법",
    h2: "세 단계.",
    step1Title: "스마트워치를 끼웁니다.",
    step1Body: "입수 전에 지원되는 Apple Watch나 Galaxy Watch를 하우징에 넣습니다.",
    step1Alt: "스마트워치를 WatchDive 하우징에 넣는 손",
    step2Title: "하우징이 측정합니다.",
    step2Body: "다이빙하는 동안 수압 센서와 수온 센서가 측정값을 Bluetooth로 워치 앱에 보냅니다.",
    step2Alt: "수영장에서 다이버가 손목에 착용한 WatchDive",
    step3Title: "수면에서 동기화.",
    step3Body: "다이브 프로필이 앱으로 넘어갑니다. 로그북에서 확인하세요.",
    step3Alt: "수영장 옆에서 연동 앱으로 다이브 로그를 확인하는 다이버",
  },
  app: {
    kicker: "앱 · DIVEROID 3.0",
    h2: "올라오면, 이미 저장돼 있습니다.",
    lead: "WatchDive는 DIVEROID App 3.0으로 넘어갑니다. 로그는 저절로 쌓이고, 영상에는 다이빙 데이터가 얹히고, 주변 포인트도 같은 앱에 있습니다.",
    leadHighlight: "DIVEROID App 3.0",
    tab1: "자동",
    tab1Desc: "로그북 & 갤러리",
    screen1Title: "자동 로그북과 갤러리",
    screen1Body: "다이빙마다 수심 프로필과 사진이 함께 남습니다.",
    tab2: "공유",
    tab2Desc: "데이터 얹은 영상",
    screen2Title: "영상에 다이빙 데이터를",
    screen2Body: "수심, 시간, 위치가 영상 위에 올라갑니다.",
    tab3: "포인트",
    tab3Desc: "탐색 & 리뷰",
    screen3Title: "주변 다이빙 포인트",
    screen3Body: "가까운 포인트와 지금 컨디션을 봅니다.",
    showAria: "{title} 보기",
    gotoAria: "{title}(으)로 이동",
    prevAria: "이전",
    nextAria: "다음",
  },
  reviews: {
    kicker: "베타",
    h2: "베타 테스터 {count}명이 후기를 남겼습니다",
    sub: "번역 안내: 읽기 편하도록 옮긴 후기가 섞여 있어 원문과 어조나 뉘앙스가 다를 수 있습니다.",
    disclosure:
      "{total}개 중 {published}개를 보여 드립니다. 나머지는 아직 확인이 끝나지 않은 제품 내용을 언급해, 확인이 끝날 때까지 두었습니다.",
    countryUS: "미국",
    countryUK: "영국",
    countryKR: "대한민국",
    countrySG: "싱가포르",
  },
  compat: {
    kicker: "호환",
    h2: "이번 출시는 하우징 + 앱. 앱 전용은 나중에.",
    lead: "이번 출시는 하우징 안의 DIVEROID 수압·수온 센서를 씁니다. 앱 전용은 별개의 방식이고, 이번 출시에는 없습니다.",
    housingBadge: "이번 출시",
    housingTitle: "하우징 + 앱",
    housingLead: "이번 출시 대상 스마트워치를 위한 DIVEROID 센서.",
    housingBody:
      "스마트워치에 센서가 없어도 됩니다. 하우징에 넣으면 DIVEROID 센서가 수압과 수온을 재서 앱으로 보냅니다.",
    housingModel1: "그 외 모든 Apple Watch 모델",
    housingModel2: "Galaxy Watch4, Galaxy Watch4 Classic, Galaxy Watch5, Galaxy Watch5 Pro",
    housingModel3:
      "Galaxy Watch6, Galaxy Watch6 Classic, Galaxy Watch FE, Galaxy Watch7, Galaxy Watch Ultra",
    housingModel4: "Galaxy Watch8, Galaxy Watch8 Classic, Galaxy Watch9",
    housingAlt: "WatchDive 방수 하우징",
    appOnlyTitle: "앱 전용 · 추후 지원",
    appOnlyBody:
      "이번 출시에는 없습니다. 수심과 수온을 자체 측정하는 일부 스마트워치를 위해 준비 중입니다.",
    appOnlyModel1: "Apple Watch Ultra",
    appOnlyModel2: "Apple Watch Ultra 2, Apple Watch Ultra 3",
    appOnlyModel3: "Galaxy Watch Ultra2",
    watchScreenAlt: "스마트워치에서 실행 중인 WatchDive 앱",
    footnote:
      "하우징 + 앱 지원 모델을 계속 확인하고 있습니다. 명단에 이름을 올리면 오픈 때 최종 목록을 보내 드립니다.",
  },
  cameras: {
    kicker: "액션캠과 함께",
    h3: "쓰던 액션캠도.",
    lead: "GoPro, Insta360, Canon을 비롯한 액션캠. 영상과 다이브 로그가 한 앱에 모입니다.",
    chipMore: "외 다수",
    videoAria: "연동 앱의 액션캠 페어링과 자동 다이브 로그",
  },
  safety: {
    kicker: "물속에서",
    h2: "물에서 시험했고, 한계도 밝힙니다.",
    point1Title: "WatchDive 하우징 · 60m 방수 테스트 완료",
    point1Body: "WatchDive 하우징은 60m 방수 테스트를 완료했습니다.",
    point2Title: "해양 다이빙 베타 테스트 완료",
    point2Body: "실제 바다에서 제품 베타 테스트를 완료했습니다.",
    point3Title: "수압과 수온은 하우징에서",
    point3Body: "내장 수압 센서와 수온 센서가 측정값을 Bluetooth로 워치 앱에 보냅니다.",
    disclaimer:
      "WatchDive는 다이빙 보조 장비입니다. 교육을 대신하지 않습니다. 자격과 한계 안에서 다이빙하고, 표준 안전 절차를 지키세요.",
  },
  offer: {
    imageAlt: "수영장 가장자리에 놓인 WatchDive 하우징",
    kicker: "선착순 100명 · 50% 할인",
    headline: "$299 $149 — 50% 할인.",
    headlineStrike: "$299",
    headlineNew: "$149",
    lead: "WatchDive가 열리는 날 가장 먼저 알려 드립니다. 정가는 $299, 선착순 100명 얼리버드는 $149입니다. 가격은 미국 달러(USD) 기준이며, 실제 결제 금액은 Kickstarter 캠페인 페이지를 기준으로 합니다.",
    leadHighlight: "가장 먼저",
  },
  creds: {
    heading: "만드는 사람들",
    nvidiaAlt: "NVIDIA Inception 프로그램 멤버 배지",
    nvidiaTitle: "NVIDIA Inception 멤버",
    nvidiaBody: "AI와 가속 컴퓨팅으로 개발하는 스타트업을 위한 NVIDIA 프로그램입니다.",
    awsAlt: "Amazon Web Services 로고",
    awsTitle: "Powered by AWS",
    awsBody: "앱과 다이브 데이터는 Amazon Web Services에서 돌아갑니다.",
    samsungAlt: "삼성 캠페인에 등장한 DIVEROID 다이빙 장비",
    samsungFeatured: "삼성 광고에",
    samsungLogoAlt: "Samsung",
    samsungBody: "저희 다이빙 장비가 삼성 스마트폰 광고에 나왔습니다.",
  },
  faq: {
    kicker: "질문",
    h2: "묻고 답합니다.",
    q1: "WatchDive는 다이브 컴퓨터인가요?",
    a1: "네. WatchDive는 스마트워치를 다이브 컴퓨터로 바꿔줍니다. 감압(deco) 안내와 나침반을 제공하며, Bühlmann 기반 감압 알고리즘으로 작동합니다. 권장 사용 수심은 40m이며, 최대 방수 수심은 60m입니다.",
    q2: "WatchDive는 어느 수심까지 사용할 수 있나요?",
    a2: "WatchDive 하우징은 60m 방수 테스트를 완료했습니다. 독립기관 인증이 아니고, 모든 환경에서의 안전을 뜻하지도 않습니다. 교육받은 범위와 그날의 조건 안에서 다이빙하세요.",
    q3: "안전정지와 무감압 시간도 나오나요?",
    a3: "네. 안전정지, 상승 속도 경고, 수심, 다이브 타임, 수온, 무감압 시간을 보여 줍니다.",
    q4: "프리다이빙에도 쓸 수 있나요?",
    a4: "네. 스쿠버와 프리다이빙 모두 됩니다.",
    q5: "Kickstarter는 언제 열리나요?",
    a5: `${koLaunchDate}에 킥스타터 런칭 예정입니다. 이메일을 남겨 주시면 열리는 순간 링크를 보내 드립니다.`,
    q6: "제 스마트워치도 되나요?",
    a6: "이번 출시: 하우징 + 앱은 그 외 모든 Apple Watch 모델과 다음 삼성 스마트워치를 지원합니다. Galaxy Watch4, Galaxy Watch4 Classic, Galaxy Watch5, Galaxy Watch5 Pro, Galaxy Watch6, Galaxy Watch6 Classic, Galaxy Watch FE, Galaxy Watch7, Galaxy Watch Ultra, Galaxy Watch8, Galaxy Watch8 Classic, Galaxy Watch9. 하우징에 내장된 DIVEROID 수압·수온 센서를 앱과 함께 씁니다. 앱 전용은 추후 지원이며 이번 출시에는 없습니다. Apple Watch Ultra, Apple Watch Ultra 2, Apple Watch Ultra 3, Galaxy Watch Ultra2처럼 수심(수압) 센서와 수온 센서를 자체적으로 갖춘 모델을 위한 방식입니다.",
    q7: "어떻게 동작하나요?",
    a7: "하우징이 수압과 수온을 잽니다. 측정값은 Bluetooth로 워치 앱에 전달됩니다.",
    q8: "배터리는 얼마나 쓰고, 교체는 되나요?",
    a8: "배터리 보증은 2년 또는 다이빙 1,000회 중 먼저 오는 시점까지입니다. 그 뒤에는 WatchDive 공인 서비스 센터에서 유상으로 교체할 수 있습니다.",
  },
  footer: {
    brand: "WatchDive",
    legal:
      "© {year} WatchDive · 운영 DIVEROID LTD (영국 등록, 회사번호 16343651). Kickstarter 오픈 예정.",
    terms: "이용약관",
    privacy: "개인정보처리방침",
    nvidiaTrademark:
      "© {year} NVIDIA, NVIDIA 로고, NVIDIA Inception은 미국 및 기타 국가에서 NVIDIA Corporation의 상표 및/또는 등록상표입니다.",
  },
  countdown: {
    launched: "Kickstarter 캠페인이 지금 열리고 있습니다.",
    opens: `${koLaunchDate}에 킥스타터 런칭`,
    ariaPending: "Kickstarter 오픈까지 남은 시간",
    ariaLive: "Kickstarter 오픈까지 {days}일 {hours}시간 {minutes}분 {seconds}초",
    days: "일",
    hrs: "시간",
    min: "분",
    sec: "초",
  },
  progress: {
    countLine: "{total} / {cap} 다이버",
    closedLabel: "명단 마감",
    spotsLeft: "{remaining}자리 남음",
    capNote: "명단은 {cap}명에서 멈추고, 다 차면 닫힙니다.",
    aria: "프리런칭 명단 신청 현황",
  },
  verify: {
    metaTitle: "이메일 인증 — WatchDive",
    metaDescription: "WatchDive 명단 이메일을 인증하세요.",
    back: "← WatchDive",
    confirmingTitle: "이메일을 인증하는 중…",
    confirmingBody: "주소를 확인하는 동안 잠시만 기다려 주세요.",
    waitingTitle: "이메일을 인증해 주세요",
    waitingBody: "아직 인증되지 않았습니다. 버튼을 눌러 마무리하세요.",
    confirmButton: "이메일 인증하기",
    verifiedTitle: "WatchDive 출시 알림 신청이 완료되었습니다.",
    verifiedBody:
      `이메일 인증이 완료되었습니다. ${koLaunchDate}에 캠페인이 열리면 Kickstarter 링크를 이메일로 보내 드립니다.`,
    buddyTitle: "버디에게도",
    buddyBody: "같이 물에 들어가는 다이버에게 링크를 보내세요.",
    backHome: "WatchDive로 돌아가기",
    expiredTitle: "링크가 만료되었습니다",
    expiredBody:
      "인증 링크는 24시간 동안만 유효합니다. WatchDive 페이지로 돌아가 다시 신청하면 새 링크를 받습니다.",
    invalidTitle: "쓸 수 없는 링크입니다",
    invalidBody:
      "새 인증 메일이 왔다면 이전 링크는 쓸 수 없습니다. WatchDive 페이지로 돌아가 다시 신청해 주세요.",
    missingTitle: "확인 코드 없이 페이지가 열렸습니다",
    missingBody:
      "인증 메일을 다시 열고 버튼을 눌러 주세요. 코드는 그 링크에 있고, 이 페이지에는 아직 없습니다.",
    errorTitle: "지금은 인증할 수 없습니다",
    errorBody: "링크는 아직 유효합니다. 다시 시도해 주세요.",
    tryAgain: "다시 시도",
    footerPrivacy: "개인정보",
    footerTerms: "약관",
  },
  errors: {
    notFoundHeading: "페이지를 찾을 수 없습니다",
    notFoundBody: "찾으시는 페이지가 없거나 자리를 옮겼습니다.",
    goHome: "홈으로",
    errorTitle: "페이지를 불러오지 못했습니다",
    errorBody: "저희 쪽 문제입니다. 새로고침하거나 홈으로 돌아가 주세요.",
    tryAgain: "다시 시도",
  },
  privacy: {
    metaTitle: "개인정보처리방침 — WatchDive",
    metaDescription:
      "WatchDive 프리런칭 페이지에서 소식 신청, 선택적 USD $3 가격 예약, 선택적 페이지 측정을 DIVEROID LTD가 처리하는 방법.",
    back: "← 홈으로 돌아가기",
    h1: "개인정보처리방침 — WatchDive 프리런칭",
    effectiveLabel: "시행일:",
    effectiveDate: "2026년 12월 24일",
    intro1:
      '본 개인정보처리방침은 DIVEROID LTD("회사", "당사", "DIVEROID")가 WatchDive 프리런칭 페이지에서 예정된 Kickstarter 캠페인 소식을 받기 위해 신청하실 때 정보를 어떻게 처리하는지 설명합니다.',
    intro2:
      "이 페이지는 런칭 관심을 등록합니다. 무료 이메일 신청은 구매가 아니며 결제를 받지 않습니다. 선택적 가격 예약을 선택하면 Stripe hosted Checkout이 지금 정확히 USD $3을 청구합니다. 이 수수료는 제품 가격에 더해지며 제품 가격에서 공제되지 않습니다. 유료 가격 예약은 공개된 선착순 100명에 포함되는지와 관계없이 출시 시 제품을 USD $149에 구매할 수 있음을 보장합니다. USD $149는 나중에 구매를 선택할 때에만 청구하며 자동으로 청구하지 않습니다. 수수료와 제품 가격을 합하면 적용되는 제품 배송비와 세금 전 USD $152입니다. 제품 배송비나 세금이 적용되면 제품을 구매하기 전에 안내합니다. 수수료의 결제 조건은 이용약관에 있습니다.",
    s1Title: "1. 회사 소개",
    s1Company: "회사: DIVEROID LTD (브랜드: DIVEROID)",
    s1Rep: "대표: Jay Kim",
    s1Addr: "등록 주소: Office 12146, 182-184 High Street North, East Ham, London, United Kingdom, E6 2JA",
    s1Reg: "회사 번호: 16343651",
    s1Contact: "개인정보 문의: help@diveroid.com",
    s2Title: "2. 수집하는 정보",
    s2Email:
      "이메일 주소 (필수) — 요청하신 인증 메일과, 인증 후 WatchDive 런칭 소식을 보내기 위해 사용합니다.",
    s2Phone: "전화번호 (선택) — VIP SMS 런칭 알림 수신을 선택한 경우에만.",
    s2Security:
      "보안 신호 — 자동화되거나 반복적인 요청을 제한하기 위해 서버 메모리에서 사용하는 악용 플래그와 단기 키 기반 네트워크 버킷. 리드 기록에는 원본 IP 주소, 네트워크 버킷, 전체 브라우저 user-agent를 보존하지 않습니다.",
    s2Usage:
      "페이지 측정 — 기기 종류(휴대폰, 태블릿, 데스크톱), 브라우저 창 크기, 페이지 언어, 시간대, 호스팅 네트워크가 IP 주소에서 도출한 국가 단위 코드, 머문 시간, 스크롤한 깊이, 구역별로 화면에 보인 시간, 그리고 가입 버튼처럼 이름이 있는 클릭과 그 클릭의 대략적인 화면 위치. 들어온 사이트의 도메인과 링크에 붙은 캠페인 태그(source, medium, campaign)도 기록하며, 이 기록은 해당 브라우저 탭에서만 유지되는 무작위 세션 식별자로 묶입니다. EU/EEA, 영국, 스위스에서 접속했거나 국가를 알 수 없으면 허용을 선택한 경우에만 동작하고, 그 밖의 지역에서는 기본으로 동작하며 페이지 하단 쿠키 설정에서 끌 수 있습니다. 이 기록에는 이메일 주소, 전화번호, IP 주소, 브라우저의 전체 사용자 에이전트, 입력한 글, 정확한 위치, 추정한 나이와 성별이 들어가지 않습니다. 측정이 허용된 경우 재방문 시 같은 화면을 보여주기 위해 실험 버전을 최대 30일 보관하고, 무작위 세션 식별자와 실험 버전을 신규 가입 기록에 연결하여 실제 저장·인증된 이메일 수를 비교합니다. 집계 보고서에는 이메일 주소를 표시하지 않습니다. 식별자가 설정된 경우 Google Analytics 4, Google Ads, Meta 픽셀, Microsoft Clarity 히트맵도 같은 기준을 따릅니다. 지원 채팅과 Vercel Web Analytics는 페이지와 함께 로드될 수 있습니다. 가입과 함께 대략적인 국가 코드를 저장할 수 있으며, 이는 선택적 페이지 측정과 별개입니다. 그 코드는 호스팅 네트워크가 IP 주소에서 도출하며, 그 코드가 그 네트워크에서 왔다는 사실과 읽은 시각을 함께 저장합니다. 그 신호를 쓸 수 없으면 국가는 알 수 없음으로 저장됩니다. 그 국가 코드와 함께 원본 IP 주소는 보관하지 않습니다.",
    s2NoPayment: "선택적 가격 예약 — 선택한 경우에만. Stripe hosted Checkout이 카드 데이터를 처리하고 지금 정확히 USD $3을 청구합니다. 당사 서버는 결제 식별자, 결제 상태, 그 결제에 적용되는 예약 조건을 저장합니다. 전체 카드 번호, 카드 보안 코드, 그 밖의 전체 카드 정보는 저장하지 않습니다. 무료 이메일 신청에서는 결제 정보를 수집하지 않습니다. USD $3 수수료는 제품 가격에 더해지며 제품 가격에서 공제되지 않습니다. 유료 가격 예약은 공개된 선착순 100명에 포함되는지와 관계없이 출시 시 제품을 USD $149에 구매할 수 있음을 보장합니다. USD $149는 나중에 구매를 선택할 때에만 청구하며, 자동으로 청구하거나, 청구 일정을 잡거나, 결제를 승인하지 않습니다. 가입과 함께 저장하는 대략적인 국가 코드는 선택적 페이지 측정과 별개이며 원본 IP 주소가 아닙니다.",
    s3Title: "3. 이용 목적",
    s3Intro: "제공하신 정보는 다음 용도로 사용합니다:",
    s3Item1: "이메일 주소의 소유를 확인하는 1회용 링크 전송;",
    s3Item2: "WatchDive가 Kickstarter에 런칭될 때 알림 전송;",
    s3Item3: "얼리버드 가격과 런칭 관련 소식 공유, 그리고 따로 동의하신 분께 홍보 이메일 발송;",
    s3Item4: "폼과 이메일 발송 서비스를 악용으로부터 보호;",
    s3Item5: "페이지의 어느 부분이 쓰이는지 보고 개선(허용이 필요한 지역에서는 허용한 경우에만).",
    s3Outro: "선택적 가격 예약을 선택하면 결제 식별자, 결제 상태, 예약 조건을 그 예약을 처리하는 데 사용합니다. 무관한 목적으로 정보를 사용하지 않습니다.",
    s4Title: "4. 법적 근거",
    s4Body:
      "폼 제출은 운영상의 인증 메일을 요청하는 행위입니다. 대기명단 등록과 런칭 소식 수신 동의는 인증 링크를 사용하신 후에만 완료됩니다. 광고성 정보 수신동의와 홍보 목적 개인정보 수집·이용 동의는 신청 화면에서 따로 선택하신 경우에만 받으며, 같은 링크를 사용하신 후에 확정됩니다. 마케팅·페이지 측정 쿠키는 EU/EEA, 영국, 스위스에서 접속했거나 국가를 알 수 없으면 쿠키 창에서 허용을 선택한 뒤에만 동작합니다(동의). 그 밖의 지역에서는 광고 효과 측정이라는 정당한 이익에 근거해 기본으로 동작하며, 페이지 하단 쿠키 설정에서 언제든 끌 수 있습니다. 나중에를 선택하거나 브라우저의 Global Privacy Control이 켜져 있으면 어디서든 측정은 꺼집니다. 어떤 기준이 적용되는지 기록하는 단기 국가 쿠키를 저장합니다. 그 쿠키에는 호스팅 네트워크가 IP 주소에서 도출한 국가 단위 코드만 들어가며, 원본 IP 주소는 들어가지 않습니다. 언어 선택 쿠키는 고른 언어를 유지하기 위해 저장합니다. 동의는 언제든 철회할 수 있습니다(7항 참조).",
    s5Title: "5. 제3자 제공 및 국외 이전",
    s5Body:
      "이 페이지를 운영하기 위해 처리자를 사용합니다. 선택적 USD $3 가격 예약에서는 Stripe가 Stripe hosted Checkout을 제공합니다. Vercel은 호스팅과 Web Analytics, Resend는 인증·소식 메일, Notion은 대기명단과 이와 분리된 측정 요약, 지원 채팅은 문의 응답에 쓰입니다. Google과 Meta는 해당 태그가 설정되어 있고 측정이 켜져 있는 경우에만 사용합니다(4항 참조). 문자 알림을 선택한 경우에만 SMS 발송사를 사용합니다. 이 제공자는 미국을 포함해 한국 밖 서버에 데이터를 저장할 수 있습니다. 서비스에 필요한 것만 공유하며, 개인정보를 판매하지 않습니다.",
    s6Title: "6. 보유 기간",
    s6Body:
      "대기명단 정보는 WatchDive 런칭 캠페인이 끝날 때까지, 또는 삭제·수신거부를 요청하실 때까지 중 먼저 오는 시점까지 보관합니다. 페이지 측정 요약은 최대 12개월 보관 후 삭제합니다. 삭제 요청이 있으면 해당하는 기록을 지체 없이 삭제합니다. 선택적 예약 수수료를 결제하면, 그 결제의 결제 식별자, 결제 상태, 예약 조건은 그 예약을 처리하고 적용되는 법률 및 회계 요건을 충족하기 위해서만 보관합니다.",
    s7Title: "7. 이용자의 권리",
    s7Intro: "언제든 다음을 할 수 있습니다:",
    s7Item1: "보유 중인 본인 정보에 대한 열람 요청;",
    s7Item2: "정정 또는 삭제 요청;",
    s7Item3: "이메일(발송 메일 내 링크) 또는 SMS 수신거부;",
    s7Item4: "동의 철회.",
    s7Outro: "이 권리를 행사하려면 help@diveroid.com으로 이메일을 보내 주세요.",
    s8Title: "8. 아동",
    s8Body:
      "이 페이지는 만 14세 미만 아동을 대상으로 하지 않으며, 아동의 정보를 고의로 수집하지 않습니다.",
    s9Title: "9. 방침 변경",
    s9Body:
      "본 방침은 수시로 갱신될 수 있습니다. 최신 버전은 항상 이 페이지에서 확인할 수 있으며, 시행일은 상단에 표시됩니다.",
    s10Title: "10. 문의",
    s10Body: "개인정보 관련 문의는 help@diveroid.com으로 보내 주세요.",
    footerLine: "DIVEROID LTD · 영국(잉글랜드) 등록 · 회사 번호 16343651",
  },
  terms: {
    metaTitle: "이용약관 — WatchDive",
    metaDescription: "DIVEROID LTD가 운영하는 WatchDive 프리런칭 페이지의 이용약관. 선택적 USD $3 가격 예약을 포함합니다.",
    back: "← 홈으로 돌아가기",
    h1: "이용약관 — WatchDive 프리런칭",
    effectiveLabel: "시행일:",
    effectiveDate: "2026년 12월 24일",
    intro:
      'DIVEROID LTD("회사", "당사", "DIVEROID")가 운영하는 WatchDive 프리런칭 페이지에 오신 것을 환영합니다. 이 페이지를 이용하거나 신청하거나, 선택적 가격 예약 수수료를 결제하면 아래 약관에 동의하는 것입니다.',
    s1Title: "1. 이 페이지의 성격",
    s1Body:
      "이 페이지는 WatchDive에 대한 관심을 등록하고 예정된 Kickstarter 캠페인 소식을 받는 곳입니다. 무료 이메일 신청은 구매가 아니고, 결제를 받지 않으며, 제품을 예약하거나 특정 가격을 보장하지 않습니다. 이와 별도로 Stripe hosted Checkout에서 지금 정확히 USD $3을 한 번 내면 선택적 가격 예약을 할 수 있습니다. 이 수수료는 제품 가격에 더해지며 제품 가격에서 공제되지 않습니다. 유료 가격 예약은 공개된 선착순 100명에 포함되는지와 관계없이 출시 시 제품을 USD $149에 구매할 수 있음을 보장합니다. USD $149는 나중에 구매를 선택할 때에만 청구하며, 자동으로 청구하거나, 청구 일정을 잡거나, 결제를 승인하지 않습니다. USD $3 수수료와 USD $149 제품 가격을 합하면 적용되는 제품 배송비와 세금 전 USD $152입니다. 제품 배송비나 세금이 적용되면 제품을 구매하기 전에 안내합니다. USD $3 수수료는 환불되지 않습니다. 다만 당사가 제품 출시를 취소하면 그 수수료를 환불합니다. 본 약관은 적용 법률이 제한을 허용하지 않는 권리를 제한하지 않으며, 그러한 권리를 포기하라고 요구하지 않습니다.",
    s2Title: "2. 프리런칭 정보",
    s2Body:
      "WatchDive는 아직 개발 중입니다. 기능, 호환성, 사양, 공개된 얼리버드 가격, 런칭 일정 등 이 페이지의 공개 정보는 정보 제공 목적이며 Kickstarter 캠페인 전이나 진행 중에 변경될 수 있습니다. 무료 이메일 신청은 제품을 예약하거나 특정 가격을 보장하지 않습니다. 유료 가격 예약은 공개된 선착순 100명에 포함되는지와 관계없이 출시 시 제품을 USD $149에 구매할 수 있음을 보장합니다.",
    s3Title: "3. 이메일 및 SMS 안내",
    s3Body:
      "폼 제출은 인증 링크가 담긴 운영 메일 1통을 요청하는 행위입니다. 대기명단 등록과 런칭 소식 수신 동의는 그 링크를 사용하신 때에만 완료됩니다. 광고성 정보 수신동의는 신청 화면에서 따로 선택하신 경우에만 받으며, 같은 링크를 사용하신 때에 확정됩니다. 전화번호를 함께 제공하시면 해당 입력란 옆에 안내된 선택적 SMS 알림에 동의하는 것입니다. 마케팅 메일 내 링크나 문의를 통해 언제든 수신을 거부할 수 있습니다. 데이터 처리 방식은 개인정보처리방침에 설명되어 있습니다.",
    s3PrivacyLink: "개인정보처리방침",
    s4Title: "4. 지식재산권",
    s4Body:
      "이 페이지의 모든 콘텐츠 — WatchDive와 DIVEROID 명칭, 로고, 텍스트, 이미지, 영상 포함 — 는 DIVEROID LTD 또는 라이선서의 소유입니다. 허락 없이 복제하거나 재사용할 수 없습니다.",
    s5Title: "5. 면책",
    s5Body1:
      "WatchDive는 호환 스마트워치와 함께 사용하도록 설계된 다이빙 보조 도구입니다. 출시 후에도 정식 다이빙 교육과 자격을 대체하는 것이 아니라 보조하기 위한 것입니다. 항상 교육받은 범위 안에서 다이빙하고 안전 수칙을 따르세요.",
    s5Body2:
      '이 페이지는 어떤 종류의 보증도 없이 "있는 그대로" 제공됩니다. 페이지 이용으로 발생하는 손해에 대해 당사는 책임지지 않습니다. 이 제한은 적용 법률이 허용하지 않는 곳에는 미치지 않으며, 본 약관은 적용 법률이 인정하는 권리를 포기하라고 요구하지 않습니다.',
    s6Title: "6. 준거법",
    s6Body: "본 약관은 대한민국 법률의 적용을 받습니다.",
    s7Title: "7. 문의",
    s7Body: "궁금한 점은 help@diveroid.com으로 이메일 주세요.",
    footerLine: "DIVEROID LTD · 영국(잉글랜드) 등록 · 회사 번호 16343651",
  },
};

const zhCNLaunchDate = formatKickstarterLaunchDate("zh-CN");
const zhCN: FrozenLandingMessages = {
  meta: {
    title: "WatchDive — 手上那块智能手表，跟你一起下水",
    description:
      "水深和水温由外壳内置的 DIVEROID 传感器测量，数值显示在受支持的 Apple Watch 或 Galaxy Watch 上。Kickstarter 前 100 名支持者早鸟价约 1,000 元。",
    ogTitle: "WatchDive — 手上那块智能手表，跟你一起下水",
    ogDescription:
      "水深和水温由外壳内置的 DIVEROID 传感器测量，数值显示在受支持的 Apple Watch 或 Galaxy Watch 上。Kickstarter 前 100 名支持者早鸟价约 1,000 元。",
    twitterTitle: "WatchDive — 手上那块智能手表，跟你一起下水",
    twitterDescription:
      "给你已有的 Apple Watch 或 Galaxy Watch 配一个 DIVEROID 传感器外壳。Kickstarter 前 100 名支持者早鸟价约 1,000 元。",
  },
  banner: {
    kicker: "Kickstarter",
    offer: "早鸟 · 5 折",
    joinCta: "通知我",
  },
  cta: {
    label: "通知我 · 前 100 名约 1,000 元",
  },
  referral: {
    welcome: "朋友邀请了你。确认邮箱，就和他在同一份名单上。",
    welcomeHighlight: "朋友邀请了你",
    successTitle: "你已在名单上。",
    successBody: "WatchDive 在 Kickstarter 开启的那一刻，我们就发邮件给你。",
    buddyTitle: "带上潜伴",
    buddyBody:
      "把链接发给一起下水的潜伴。每一位通过链接加入的人都会被计入，众筹开启时，Kickstarter 链接会直接发到你邮箱。",
    joinedOne: "已有 {count} 位潜水员通过你的链接加入",
    joinedOther: "已有 {count} 位潜水员通过你的链接加入",
    copied: "已复制",
    shareButton: "发给你的潜伴",
    shareText:
      "WatchDive 是给我手上这块 Apple Watch / Galaxy Watch 配的 DIVEROID 传感器外壳。Kickstarter 前 100 名支持者早鸟价约 1,000 元，用我的链接一起加入名单吧。",
  },
  gallery: {
    black: "黑色",
    white: "白色",
    blackAlt: "黑色 WatchDive 外壳",
    whiteAlt: "白色 WatchDive 外壳",
    label: "选择颜色",
  },
  inbox: {
    stepLabel: "第 2 步，共 2 步",
    action1: "打开邮箱应用",
    action2: "点击邮件中的按钮",
    requirement: "验证邮箱后，才能完成注册并接收上线通知。",
    help: "没收到？请查看垃圾邮件或推广邮件。链接在 24 小时内有效。",
    countdown: "{seconds} 秒后重新发送",

    title: "请查看邮箱，完成注册。",
    note: "请找到主题为“请确认您的 WatchDive 候补名单邮箱”的邮件，点击确认邮箱。一分钟内没收到，就看看垃圾邮件和促销邮件。链接 24 小时内有效，本页会自动刷新。",
    noteSubject: "“请确认您的 WatchDive 候补名单邮箱”",
    noteButton: "确认邮箱",
    resendIdle: "没收到？重新发送",
    resendWait: "稍后可重新发送",
    resendBusy: "发送中…",
    wrongAddress: "地址填错了？",
    inAppHint: "打开邮件 App，搜索 WatchDive。",
    inAppHintHighlight: "WatchDive",
    openGmail: "打开 Gmail",
    openOutlook: "打开 Outlook",
    openYahoo: "打开 Yahoo 邮箱",
    openNaver: "네이버 메일 열기",
    openDaum: "다음 메일 열기",
    providerYahoo: "用 Yahoo 或 AOL 邮箱？请打开“垃圾邮件”文件夹，点“不是垃圾邮件”。",
    providerApple: "用 iCloud 邮箱？请查看“垃圾邮件”文件夹，再把邮件移到收件箱。",
    providerOutlook: "用 Outlook 或 Hotmail？请查看“垃圾邮件”文件夹，并标记为“非垃圾邮件”。",
  },
  closed: {
    title: "名单已满",
  },
  server: {
    pending: "如果这个地址能正常收信，确认链接很快就到。打开链接即可完成。",
    closed: `上线前的名单已满。WatchDive 将于 ${zhCNLaunchDate}在 Kickstarter 上线。`,
  },
  toasts: {
    resent: "已请求重新发送，请查看邮箱。",
    error: "出了点问题，请再试一次。",
  },
  form: {
    confirmRequired: "验证邮箱后，才能完成注册并接收上线通知。",
    emailPlaceholder: "you@email.com",
    phonePlaceholder: "手机号（选填）— 开启当天发短信",
    saving: "保存中…",
    smsConsent: "Kickstarter 开启时也用短信通知我。选填，不勾选也不影响邮箱报名。",
    step1: "填写邮箱",
    step2: "验证邮箱",
    step3: "开启前 1 天和 1 小时各提醒一次",
    queued: "页面还在加载，稍后会自动提交。",
  },
  heroProof: {
    readAll: "查看全部 {count} 条内测评价 · 部分为译文 ↓",
  },
  usp: {
    label: "WatchDive 要点",
    compatTitle: "就用你现在的智能手表",
    compatBody: "Apple Watch（Ultra 后续支持）· Galaxy Watch4–9",
    compatLink: "查看支持机型",
    priceTitle: "前 100 名{price}",
    priceBody: `公开价格{was}。${zhCNLaunchDate}在 Kickstarter 上线。`,
    wristTitle: "水深、时间、水温，戴在手腕上",
    wristBody: "外壳已完成 60 米防水测试。水肺、自由潜都能用。潜水记录同步到 DIVEROID App。",
  },
  media: {
    play: "播放视频",
  },
  hero: {
    badge: "Kickstarter",
    h1: "WatchDive，让手上的智能手表变身潜水电脑。",
    h1Highlight: "潜水电脑",
    sub: "把你现在戴的 Apple Watch 或 Galaxy Watch 装进外壳，里面的 DIVEROID 传感器测量水深和水温。不用再买一台潜水电脑，也不用从头学。",
    priceLine: `Kickstarter 前 100 名早鸟价约 1,000 元。${zhCNLaunchDate}上线。`,
    backgroundAlt: "在缤纷珊瑚礁间探索的水肺潜水员",
    sideImageAlt: "珊瑚礁上方，潜水员手腕上的 WatchDive，屏幕显示水深和潜水时间",
    stat1Label: "外壳 · 60 米",
    stat1Desc: "防水测试已完成",
    stat2Label: "水肺 + 自由潜",
    stat2Desc: "两种模式",
    stat3Label: "约 1,000 元",
    stat3Desc: "前 100 名 · 5 折",
    wasPrice: "约 2,000 元",
    nowPrice: "约 1,000 元",
    offBadge: "5 折",
    offNote: "开启后仅限前 100 名",
    gift: "然后，把链接发给真正和你一起下水的人。",
    trust1: "留个邮箱就好。开启那天我们通知你。",
    trust2: "前一天一次，前一小时再一次。在 Kickstarter 上，前 100 名是约 1,000 元。",
    backedBy: "NVIDIA Inception, AWS",
    featuredBy: "Samsung 广告",
    nvidiaAlt: "NVIDIA Inception",
    awsAlt: "Amazon Web Services",
    samsungAlt: "Samsung",
    promiseKicker: "WatchDive",
    promiseText: "深度、时间、水温。就在你戴着的那块智能手表上。",
    cardKicker: "Kickstarter",
    cardHeadline: "深度。时间。免减压。",
    cardFrom: "前 100 名",
    cardPrice: "约 1,000 元",
  },
  value: {
    kicker: "为什么选 WatchDive",
    h2: "前 100 名约 1,000 元。",
    imageAlt: "在水下佩戴于手腕的 WatchDive",
    overlayKicker: "戴在手上",
    overlayText: "外壳和传感器，装在你原本就戴的那块智能手表上。",
    lead: "智能手表不用换。装上外壳，记录留在 App 里。",
    card1Title: "就用手上这块智能手表",
    card1Copy: "一台受支持的 Apple Watch 或 Galaxy Watch 就够，不必再学一台新设备。",
    card2Title: "少带一件装备",
    card2Copy: "一个外壳，一块用惯的智能手表，一个 App。",
    card3Title: "测量交给外壳",
    card3Copy: "压力传感器和水温传感器，把每一次读数通过蓝牙发给智能手表。",
    card4Title: "日志自己会写",
    card4Copy: "出水后，潜水曲线同步到 App，落进你的潜水日志。",
  },
  functions: {
    kicker: "戴在手上",
    h2: "水下要看的那几个数字。",
    sub: "深度、潜水时间、水温、上升速度、安全停留、免减压时间。一屏看完。",
    videoAria: "WatchDive 功能实拍",
    item1Title: "一屏看完",
    item1Body: "深度、潜水时间和水温，就在你眼睛自然落到的位置。",
    item2Title: "免减压时间",
    item2Body: "整个下潜过程，一直显示在手腕上。",
    item3Title: "安全停留与上升",
    item3Body: "到了安全停留会提示你；上升太快，智能手表会报警。",
    item4Title: "水肺。自由潜。",
    item4Body: "在 WatchDive App 里切换模式。",
  },
  how: {
    kicker: "怎么用",
    h2: "三步。",
    step1Title: "把智能手表装进外壳",
    step1Body: "下水前，把受支持的 Apple Watch 或 Galaxy Watch 放进外壳。",
    step1Alt: "把智能手表放入 WatchDive 外壳的双手",
    step2Title: "外壳负责测量",
    step2Body: "下潜过程中，压力传感器和水温传感器通过蓝牙把读数发给手表 App。",
    step2Alt: "潜水员在泳池中佩戴的 WatchDive",
    step3Title: "出水就同步",
    step3Body: "潜水曲线进入 App，在潜水日志里回看。",
    step3Alt: "在泳池边用互联 App 查看潜水日志的潜水员",
  },
  app: {
    kicker: "App · DIVEROID 3.0",
    h2: "出水时，已经存好了。",
    lead: "WatchDive 同步到 DIVEROID App 3.0。日志自己会写，影像带着潜水数据，附近的潜点也在同一个 App 里。",
    leadHighlight: "DIVEROID App 3.0",
    tab1: "自动",
    tab1Desc: "日志与相册",
    screen1Title: "自动日志与相册",
    screen1Body: "每一潜，都带着深度曲线和你的照片。",
    tab2: "分享",
    tab2Desc: "带数据的短片",
    screen2Title: "把潜水数据放进画面",
    screen2Body: "深度、时间和位置，叠在你的影像上。",
    tab3: "潜点",
    tab3Desc: "发现与评价",
    screen3Title: "你附近的潜点",
    screen3Body: "附近有哪些潜点，现在海况如何。",
    showAria: "显示{title}",
    gotoAria: "前往{title}",
    prevAria: "上一个",
    nextAria: "下一个",
  },
  reviews: {
    kicker: "内测",
    h2: "{count} 位内测潜水员写下了他们的感受",
    sub: "翻译说明：部分评价为方便阅读而翻译，语气和细微含义可能与原文略有出入。",
    disclosure:
      "共 {total} 条，现展示 {published} 条。其余评价提到了我们尚未核实完的产品细节，核实完成前先不展示。",
    countryUS: "美国",
    countryUK: "英国",
    countryKR: "韩国",
    countrySG: "新加坡",
  },
  compat: {
    kicker: "兼容性",
    h2: "本次发售是外壳 + App，仅 App 后续再说。",
    lead: "本次发售使用外壳内置的 DIVEROID 压力与水温传感器。仅 App 是另一条路线，本次不提供。",
    housingBadge: "本次发售",
    housingTitle: "外壳 + App",
    housingLead: "为本次发售机型准备的 DIVEROID 传感器。",
    housingBody:
      "智能手表本身不需要传感器。放进外壳后，内置的 DIVEROID 传感器会测量水压和水温，再交给 App。",
    housingModel1: "其余所有 Apple Watch 型号",
    housingModel2: "Galaxy Watch4, Galaxy Watch4 Classic, Galaxy Watch5, Galaxy Watch5 Pro",
    housingModel3:
      "Galaxy Watch6, Galaxy Watch6 Classic, Galaxy Watch FE, Galaxy Watch7, Galaxy Watch Ultra",
    housingModel4: "Galaxy Watch8, Galaxy Watch8 Classic, Galaxy Watch9",
    housingAlt: "WatchDive 防水外壳",
    appOnlyTitle: "仅 App · 后续支持",
    appOnlyBody: "本次不提供。这条路线面向少数自带深度和水温传感器的智能手表。",
    appOnlyModel1: "Apple Watch Ultra",
    appOnlyModel2: "Apple Watch Ultra 2, Apple Watch Ultra 3",
    appOnlyModel3: "Galaxy Watch Ultra2",
    watchScreenAlt: "在智能手表上运行的 WatchDive App",
    footnote: "更多外壳 + App 机型还在核实。加入名单，开启时把最终清单发给你。",
  },
  cameras: {
    kicker: "也支持运动相机",
    h3: "你的运动相机也算上。",
    lead: "支持 GoPro、Insta360、Canon 等。素材和潜水日志，收在同一个 App 里。",
    chipMore: "以及更多",
    videoAria: "互联 App 中的运动相机配对与自动潜水日志",
  },
  safety: {
    kicker: "在水里",
    h2: "在水里测过，边界也写清楚。",
    point1Title: "WatchDive 外壳 · 60 米防水测试已完成",
    point1Body: "WatchDive 外壳的 60 米防水测试已完成。",
    point2Title: "海洋潜水 Beta 测试已完成",
    point2Body: "我们已在真实海域的潜水中完成产品 Beta 测试。",
    point3Title: "压力与水温，在外壳里测",
    point3Body: "内置压力传感器和水温传感器，通过蓝牙把读数发送到手表 App。",
    disclaimer:
      "WatchDive 是潜水辅助工具，不能替代正规训练。请在证书与能力范围内潜水，并遵守标准安全规程。",
  },
  offer: {
    imageAlt: "泳池边的 WatchDive 外壳",
    kicker: "前 100 名 · 5 折",
    headline: "约 2,000 元 约 1,000 元 — 5 折。",
    headlineStrike: "约 2,000 元",
    headlineNew: "约 1,000 元",
    lead: "WatchDive 开启时，第一时间通知你。公开价格约 2,000 元，前 100 名早鸟价约 1,000 元。以上人民币金额仅供参考，实际支付金额以 Kickstarter 页面显示为准。",
    leadHighlight: "第一时间",
  },
  creds: {
    heading: "做这件事的人",
    nvidiaAlt: "NVIDIA Inception 计划成员徽章",
    nvidiaTitle: "NVIDIA Inception 成员",
    nvidiaBody: "NVIDIA 面向以 AI 与加速计算做开发的初创公司的扶持计划。",
    awsAlt: "Amazon Web Services 标志",
    awsTitle: "由 AWS 提供支持",
    awsBody: "我们的 App 和潜水数据运行在 Amazon Web Services 上。",
    samsungAlt: "出现在 Samsung 广告中的 DIVEROID 潜水装备",
    samsungFeatured: "出现在 Samsung 广告",
    samsungLogoAlt: "Samsung",
    samsungBody: "我们的潜水装备曾出现在 Samsung 智能手机广告中。",
  },
  faq: {
    kicker: "问题",
    h2: "常见问题，简短作答。",
    q1: "WatchDive 是潜水电脑吗？",
    a1: "是的。WatchDive 可将您的智能手表变成潜水电脑。它提供减压（deco）指导和指南针，并运行基于 Bühlmann 的减压算法。建议工作深度为 40 m，最大防水深度为 60 m。",
    q2: "WatchDive 可以在多深的水下使用？",
    a2: "WatchDive 外壳已完成 60 米防水测试。这只是测试完成的事实，既不是独立机构认证，也不代表在任何环境下都安全。请按照自己的训练和当天条件潜水。",
    q3: "有安全停留和免减压时间吗？",
    a3: "有。安全停留、上升速度报警、深度、潜水时间、水温和免减压时间。",
    q4: "自由潜能用吗？",
    a4: "能。水肺和自由潜都可以。",
    q5: "Kickstarter 什么时候开启？",
    a5: `${zhCNLaunchDate}在 Kickstarter 上线。留下邮箱，上线那一刻我们把链接发给你。`,
    q6: "我的智能手表能用吗？",
    a6: "本次发售：外壳 + App 支持其余所有 Apple Watch 型号，以及以下 Samsung 智能手表：Galaxy Watch4、Galaxy Watch4 Classic、Galaxy Watch5、Galaxy Watch5 Pro、Galaxy Watch6、Galaxy Watch6 Classic、Galaxy Watch FE、Galaxy Watch7、Galaxy Watch Ultra、Galaxy Watch8、Galaxy Watch8 Classic、Galaxy Watch9。WatchDive 外壳内置的 DIVEROID 水压和水温传感器与 App 配合使用。仅 App 属于后续支持，本次不提供：这条路线面向 Apple Watch Ultra、Apple Watch Ultra 2、Apple Watch Ultra 3 和 Galaxy Watch Ultra2，这些智能手表自带深度（水压）和水温传感器。",
    q7: "它是怎么工作的？",
    a7: "外壳测量水压和水温，再通过 Bluetooth 把读数送到智能手表上的 App。",
    q8: "电池能用多久？可以更换吗？",
    a8: "电池保修为两年或 1,000 次潜水，以先到者为准。之后，WatchDive 授权服务中心可付费更换老化的电池。",
  },
  footer: {
    brand: "WatchDive",
    legal:
      "© {year} WatchDive · 由 DIVEROID LTD 运营（公司编号 16343651，注册于英格兰）。即将登陆 Kickstarter。",
    terms: "条款",
    privacy: "隐私政策",
    nvidiaTrademark:
      "© {year} NVIDIA、NVIDIA 标志与 NVIDIA Inception 是 NVIDIA Corporation 在美国及其他国家/地区的商标和/或注册商标。",
  },
  countdown: {
    launched: "Kickstarter 众筹正在开启。",
    opens: `${zhCNLaunchDate}在 Kickstarter 上线`,
    ariaPending: "距 Kickstarter 开启还有",
    ariaLive: "距 Kickstarter 开启还有 {days} 天 {hours} 小时 {minutes} 分 {seconds} 秒",
    days: "天",
    hrs: "时",
    min: "分",
    sec: "秒",
  },
  progress: {
    countLine: "{total} / {cap} 位潜水员",
    closedLabel: "名单已截止",
    spotsLeft: "剩 {remaining} 个名额",
    capNote: "名单满 {cap} 位潜水员即停止，满员就截止。",
    aria: "上线前名单已占名额",
  },
  verify: {
    metaTitle: "确认邮箱 — WatchDive",
    metaDescription: "确认你的 WatchDive 名单邮箱。",
    back: "← WatchDive",
    confirmingTitle: "正在确认你的邮箱…",
    confirmingBody: "正在确认这个地址，请稍候。",
    waitingTitle: "确认你的邮箱",
    waitingBody: "还没有完成确认。点一下按钮就好。",
    confirmButton: "确认我的邮箱",
    verifiedTitle: "名单邮箱已确认",
    verifiedBody: `你已在名单上。${zhCNLaunchDate}众筹开启的那一刻，我们把 Kickstarter 链接发到你邮箱。`,
    buddyTitle: "带上潜伴",
    buddyBody: "把链接发给一起下水的潜伴。",
    backHome: "返回 WatchDive",
    expiredTitle: "链接已过期",
    expiredBody: "确认链接 24 小时内有效。回到 WatchDive 页面重新提交，就能拿到新的。",
    invalidTitle: "链接无效",
    invalidBody: "它可能已被更新的确认邮件取代。回到 WatchDive 页面重新提交一次。",
    missingTitle: "这个页面打开时没有确认码",
    missingBody:
      "请重新打开确认邮件并点按钮。确认码在那条链接里，这个页面本身没有。",
    errorTitle: "现在没法确认",
    errorBody: "链接仍然有效，请再试一次。",
    tryAgain: "再试一次",
    footerPrivacy: "隐私",
    footerTerms: "条款",
  },
  errors: {
    notFoundHeading: "找不到页面",
    notFoundBody: "你要找的页面不存在，或者已经移走了。",
    goHome: "返回首页",
    errorTitle: "页面没能加载",
    errorBody: "是我们这边出了问题。可以刷新，或者回到首页。",
    tryAgain: "再试一次",
  },
  privacy: {
    metaTitle: "隐私政策 — WatchDive",
    metaDescription: "你报名接收 WatchDive 预启动消息、选择可选的 USD $3 价格预约，以及选择页面测量时，DIVEROID LTD 如何处理你的信息。",
    back: "← 返回首页",
    h1: "隐私政策 — WatchDive 预启动",
    effectiveLabel: "生效日期：",
    effectiveDate: "2026 年 10 月 18 日",
    intro1:
      "本隐私政策说明 DIVEROID LTD（“我们”，“DIVEROID”）在你于 WatchDive 预启动页面报名接收即将开启的 Kickstarter 众筹消息时，如何处理你的信息。",
    intro2: "本页面收集上线意向。免费的邮箱报名不是购买，也不收款。如果你选择可选的价格预约，Stripe hosted Checkout 现在收取正好 USD $3。该费用加在产品价格之上，不从产品价格中扣除。付费价格预约保证你能在发布时以 USD $149 购买该产品，无论你是否属于公开的前 100 名。USD $149 仅在你之后选择购买时收取，我们不会自动收取。费用与产品价格合计为适用的产品运费和税费之前的 USD $152。如果产品运费或税费适用，我们会在你购买产品之前告知。费用的付款条件见使用条款。",
    s1Title: "1. 我们是谁",
    s1Company: "公司：DIVEROID LTD（品牌：DIVEROID）",
    s1Rep: "代表人：Jay Kim",
    s1Addr: "注册地址：Office 12146, 182-184 High Street North, East Ham, London, United Kingdom, E6 2JA",
    s1Reg: "公司编号：16343651",
    s1Contact: "隐私联系邮箱：help@diveroid.com",
    s2Title: "2. 我们收集什么",
    s2Email: "邮箱地址（必填）— 用于发送你请求的确认邮件，以及确认后的 WatchDive 上线消息。",
    s2Phone: "手机号（可选）— 仅在你选择接收 VIP 短信上线提醒时。",
    s2Security:
      "安全信号 — 用于限制自动化或重复请求、在服务器内存中使用的滥用标记与短时效的加密网络分桶。潜在客户记录中不保留原始 IP 地址、网络分桶或完整的浏览器 user-agent。",
    s2Usage:
      "页面测量 — 设备类型（手机、平板或电脑）、浏览器窗口尺寸、页面语言、时区、由托管网络根据 IP 地址得出的粗略国家代码、停留时间、滚动深度、各区块在屏幕上停留的时间，以及报名按钮这类有名称的点击及其在屏幕上的大致位置。我们还会记录来源网站的域名和链接中的活动标记（source、medium、campaign），这些记录归在一个只在当前浏览器标签页中保留的随机会话标识下。在欧盟/欧洲经济区、英国和瑞士，或无法判断你所在的国家时，仅在你选择“允许”后运行；在其他地区默认运行，你可以通过页面底部的“Cookie 设置”关闭。该记录不包含你的电子邮箱、电话号码、IP 地址、完整的浏览器用户代理（User-Agent）、你输入的文字、精确位置，也不推断年龄或性别。允许测量时，我们将实验版本保存最多 30 天，以便回访时显示相同页面，并将随机会话标识和实验版本关联到新报名记录，以比较实际保存和确认的邮箱数量。汇总报告不包含邮箱地址。Google Analytics 4、Google Ads、Meta Pixel 和 Microsoft Clarity 热图在标识已配置时遵循同样的规则。支持聊天和 Vercel Web Analytics 可能随页面加载。报名时可能另行保存一个粗略国家代码，它不同于可选的页面测量。该代码由托管网络根据 IP 地址得出，并同时保存该代码来自该网络这一事实以及读取时间。如果无法使用该信号，国家会记为未知。我们不随该国家代码保留原始 IP 地址。",
    s2NoPayment: "可选的价格预约 — 仅在你选择时。Stripe hosted Checkout 处理银行卡数据并现在收取正好 USD $3。我们的服务器保存付款标识、付款状态，以及适用于该付款的预约条款。我们不保存完整卡号、卡片安全码或其他完整卡片信息。免费的邮箱报名不收集付款信息。USD $3 费用加在产品价格之上，不从产品价格中扣除。付费价格预约保证你能在发布时以 USD $149 购买该产品，无论你是否属于公开的前 100 名。USD $149 仅在你之后选择购买时收取，我们不会自动收取、安排收取或授权收取。与报名一起保存的粗略国家代码不同于可选的页面测量，也不是原始 IP 地址。",
    s3Title: "3. 使用目的",
    s3Intro: "你提供的信息用于：",
    s3Item1: "发送一次性链接，确认你掌控该邮箱地址；",
    s3Item2: "在 WatchDive 登陆 Kickstarter 时向你发送通知；",
    s3Item3: "分享早鸟价格与上线相关消息；",
    s3Item4: "保护表单与邮件发送服务免受滥用；",
    s3Item5: "了解页面的哪些部分被使用，以便改进（在需要“允许”的地区，仅在你允许之后）。",
    s3Outro: "如果你选择可选的价格预约，我们使用付款标识、付款状态和预约条款来管理该预约。我们不会将你的信息用于无关目的。",
    s4Title: "4. 法律依据",
    s4Body:
      "提交表单即请求一封运营性确认邮件。你的候补名单注册及接收上线消息的同意，仅在你使用确认链接后完成。营销和页面测量 Cookie：在欧盟/欧洲经济区、英国和瑞士，或无法判断你所在的国家时，仅在你选择“允许”后运行（同意）。在其他地区，基于我们衡量广告效果的正当利益默认运行，你可以随时通过页面底部的“Cookie 设置”关闭。选择“暂时不要”或浏览器发出 Global Privacy Control 信号时，在任何地区都保持关闭。我们会保存一个短期的国家 Cookie，记录适用哪条规则。该 Cookie 只保存由托管网络根据 IP 地址得出的粗略国家代码，不保存原始 IP 地址；还会保存语言偏好 Cookie，让页面保持你选择的语言。你可以随时撤回同意（见第 7 条）。",
    s5Title: "5. 共享与跨境传输",
    s5Body:
      "我们使用以下处理方来运营本页面：在你选择可选的 USD $3 价格预约时，Stripe 提供 Stripe hosted Checkout；Vercel 负责托管和 Web Analytics，Resend 负责确认邮件和消息邮件，Notion 保存候补名单记录以及与之分开的页面测量摘要，另有我们自己的支持聊天；Google 和 Meta 仅在相应标签已启用且你的测量处于开启状态时使用（见第 4 条）。只有在你选择短信提醒时才会使用短信服务商。这些提供商可能将数据存储在韩国境外，包括美国。我们只共享服务所必需的信息，绝不出售你的个人信息。",
    s6Title: "6. 保存期限",
    s6Body:
      "候补名单信息保存至 WatchDive 上线活动结束，或你要求删除或退订为止，以先到者为准。页面测量摘要最多保存 12 个月，之后删除。收到删除请求后，我们会不无故拖延地删除相应记录。如果你支付可选的预约费用，我们保留该付款的付款标识、付款状态和预约条款，仅用于管理该预约并满足适用的法律和会计要求。",
    s7Title: "7. 你的权利",
    s7Intro: "你可以随时：",
    s7Item1: "询问我们持有你的哪些信息；",
    s7Item2: "要求我们更正或删除；",
    s7Item3: "退订邮件（通过我们任何邮件中的链接）或短信；",
    s7Item4: "撤回同意。",
    s7Outro: "行使上述任一权利，请发邮件至 help@diveroid.com。",
    s8Title: "8. 儿童",
    s8Body: "本页面不面向 14 周岁以下儿童，我们也不会有意收集其信息。",
    s9Title: "9. 政策变更",
    s9Body: "我们可能不时更新本隐私政策。最新版本始终可在本页查看，顶部标注生效日期。",
    s10Title: "10. 联系我们",
    s10Body: "对隐私有疑问？请发邮件至 help@diveroid.com。",
    footerLine: "DIVEROID LTD · 英国（英格兰）注册 · 公司编号 16343651",
  },
  terms: {
    metaTitle: "使用条款 — WatchDive",
    metaDescription: "由 DIVEROID LTD 运营的 WatchDive 预启动页面使用条款，包括可选的 USD $3 价格预约。",
    back: "← 返回首页",
    h1: "使用条款 — WatchDive 预启动",
    effectiveLabel: "生效日期：",
    effectiveDate: "2026 年 10 月 18 日",
    intro:
      "欢迎来到由 DIVEROID LTD（“我们”，“DIVEROID”）运营的 WatchDive 预启动页面。使用本页面、报名，或在你选择时支付可选的价格预约费用，即表示你同意以下条款。",
    s1Title: "1. 本页面是什么",
    s1Body:
      "本页面用于登记你对 WatchDive 的兴趣并接收即将开启的 Kickstarter 众筹消息。免费的邮箱报名不是购买，不收款，不预留产品，也不保证特定价格。你可以另外选择可选的价格预约，通过 Stripe hosted Checkout 现在支付正好 USD $3。该费用加在产品价格之上，不从产品价格中扣除。付费价格预约保证你能在发布时以 USD $149 购买该产品，无论你是否属于公开的前 100 名。USD $149 仅在你之后选择购买时收取，我们不会自动收取、安排收取或授权收取。USD $3 费用与 USD $149 产品价格合计为适用的产品运费和税费之前的 USD $152。如果产品运费或税费适用，我们会在你购买产品之前告知。USD $3 费用不予退款，但如果我们取消产品发布，则退还该费用。本条款不限制适用法律不允许我们限制的权利，也不要求你放弃此类权利。",
    s2Title: "2. 预启动信息",
    s2Body:
      "WatchDive 仍在开发中。本页面展示的公开内容 — 包括功能、兼容性、规格、公开的早鸟价和上线日期 — 仅供参考，可能在 Kickstarter 众筹之前或期间发生变更。免费的邮箱报名不预留产品，也不保证特定价格。付费价格预约保证你能在发布时以 USD $149 购买该产品，无论你是否属于公开的前 100 名。",
    s3Title: "3. 邮件与短信通知",
    s3Body:
      "提交表单即请求一封包含确认链接的运营邮件。你的候补名单注册及接收上线与营销消息的同意，仅在你使用该链接时完成。若你同时提供手机号，即表示同意该输入框旁说明的可选短信通知。你可随时通过营销邮件中的链接或联系我们退订。我们如何处理你的数据，见隐私政策。",
    s3PrivacyLink: "隐私政策",
    s4Title: "4. 知识产权",
    s4Body:
      "本页面的全部内容 — 包括 WatchDive 与 DIVEROID 名称、标志、文字、图片与视频 — 均属 DIVEROID LTD 或其许可方所有。未经许可不得复制或再利用。",
    s5Title: "5. 免责声明",
    s5Body1:
      "WatchDive 是为配合兼容智能手表而设计的潜水辅助工具。发布后，它旨在辅助 — 而非替代 — 正规潜水训练与证书。请始终在训练范围内潜水并遵循安全潜水规范。",
    s5Body2:
      "本页面按“现状”提供，不含任何形式的保证。对因使用本页面产生的任何损害，我们不承担责任。 在适用法律不允许的范围内，该限制不适用。本条款不要求你放弃适用法律为你保留的权利。",
    s6Title: "6. 适用法律",
    s6Body: "本条款受大韩民国法律管辖。",
    s7Title: "7. 联系我们",
    s7Body: "有问题？请发邮件至 help@diveroid.com。",
    footerLine: "DIVEROID LTD · 英国（英格兰）注册 · 公司编号 16343651",
  },
};

const zhTWLaunchDate = formatKickstarterLaunchDate("zh-TW");
const zhTW: FrozenLandingMessages = {
  meta: {
    title: "WatchDive — 手上那支智慧手錶，陪你一起下水",
    description:
      "水深與水溫由外殼內建的 DIVEROID 感測器量測，數值顯示在支援的 Apple Watch 或 Galaxy Watch 上。Kickstarter 前 100 名贊助者早鳥價約 NT$5,000。",
    ogTitle: "WatchDive — 手上那支智慧手錶，陪你一起下水",
    ogDescription:
      "水深與水溫由外殼內建的 DIVEROID 感測器量測，數值顯示在支援的 Apple Watch 或 Galaxy Watch 上。Kickstarter 前 100 名贊助者早鳥價約 NT$5,000。",
    twitterTitle: "WatchDive — 手上那支智慧手錶，陪你一起下水",
    twitterDescription:
      "為你現有的 Apple Watch 或 Galaxy Watch 配一個 DIVEROID 感測器外殼。Kickstarter 前 100 名贊助者早鳥價約 NT$5,000。",
  },
  banner: {
    kicker: "Kickstarter",
    offer: "早鳥 · 5 折",
    joinCta: "通知我",
  },
  cta: {
    label: "通知我 · 前 100 名約 NT$5,000",
  },
  referral: {
    welcome: "朋友邀請了你。確認信箱後，你們就在同一份名單上。",
    welcomeHighlight: "朋友邀請了你",
    successTitle: "你已在名單上。",
    successBody: "WatchDive 在 Kickstarter 開賣的那一刻，我們就寄信給你。",
    buddyTitle: "找上你的潛伴",
    buddyBody:
      "把連結傳給和你一起下水的潛伴。每一位透過連結加入的人都會計入，募資開跑時，Kickstarter 連結會直接寄到你的信箱。",
    joinedOne: "已有 {count} 位潛水員透過你的連結加入",
    joinedOther: "已有 {count} 位潛水員透過你的連結加入",
    copied: "已複製",
    shareButton: "傳給你的潛伴",
    shareText:
      "WatchDive 是為我手上這支 Apple Watch / Galaxy Watch 配的 DIVEROID 感測器外殼。Kickstarter 前 100 名贊助者早鳥價約 NT$5,000，用我的連結一起加入名單吧。",
  },
  gallery: {
    black: "黑色",
    white: "白色",
    blackAlt: "黑色 WatchDive 保護殼",
    whiteAlt: "白色 WatchDive 保護殼",
    label: "選擇顏色",
  },
  inbox: {
    stepLabel: "第 2 步，共 2 步",
    action1: "開啟電子郵件 App",
    action2: "點選信件中的按鈕",
    requirement: "驗證電子郵件後，才能完成登記並收到上線通知。",
    help: "沒收到？請查看垃圾郵件或促銷分類。連結在 24 小時內有效。",
    countdown: "{seconds} 秒後重新寄送",

    title: "請查看信箱，完成登記。",
    note: "請找到主旨為「請確認您的 WatchDive 等候名單電子郵件」的郵件，點一下確認電子郵件。一分鐘內沒收到，就看看垃圾郵件與推廣郵件。連結 24 小時內有效，本頁會自動更新。",
    noteSubject: "「請確認您的 WatchDive 等候名單電子郵件」",
    noteButton: "確認電子郵件",
    resendIdle: "沒收到？重新寄送",
    resendWait: "稍後可重新寄送",
    resendBusy: "寄送中…",
    wrongAddress: "信箱填錯了？",
    inAppHint: "打開郵件 App，搜尋 WatchDive。",
    inAppHintHighlight: "WatchDive",
    openGmail: "開啟 Gmail",
    openOutlook: "開啟 Outlook",
    openYahoo: "開啟 Yahoo 信箱",
    openNaver: "네이버 메일 열기",
    openDaum: "다음 메일 열기",
    providerYahoo: "用 Yahoo 或 AOL 信箱？請打開「垃圾郵件」資料夾，點「不是垃圾郵件」。",
    providerApple: "用 iCloud 信箱？請查看「垃圾郵件」資料夾，再把郵件移到收件匣。",
    providerOutlook: "用 Outlook 或 Hotmail？請查看「垃圾郵件」資料夾，並標記為「不是垃圾郵件」。",
  },
  closed: {
    title: "名單已滿",
  },
  server: {
    pending: "如果這個信箱收得到信，確認連結很快就會到。打開連結就完成了。",
    closed: `開賣前的名單已滿。WatchDive 將於 ${zhTWLaunchDate}在 Kickstarter 上線。`,
  },
  toasts: {
    resent: "已要求重新寄送，請查看信箱。",
    error: "出了點狀況，請再試一次。",
  },
  form: {
    confirmRequired: "驗證電子郵件後，才能完成登記並收到上線通知。",
    emailPlaceholder: "you@email.com",
    phonePlaceholder: "手機號碼（選填）— 開賣當天傳簡訊",
    saving: "儲存中…",
    smsConsent: "Kickstarter 開賣時也用簡訊通知我。選填，不勾也不影響信箱報名。",
    step1: "填寫信箱",
    step2: "驗證電子郵件",
    step3: "開賣前 1 天與 1 小時各提醒一次",
    queued: "頁面還在載入，稍後會自動送出。",
  },
  heroProof: {
    readAll: "閱讀全部 {count} 則 Beta 心得 · 部分為譯文 ↓",
  },
  usp: {
    label: "WatchDive 重點",
    compatTitle: "就用你現在的智慧手錶",
    compatBody: "Apple Watch（Ultra 後續支援）· Galaxy Watch4–9",
    compatLink: "查看支援機型",
    priceTitle: "前 100 名{price}",
    priceBody: `公開售價{was}。${zhTWLaunchDate}在 Kickstarter 上線。`,
    wristTitle: "水深、時間、水溫，戴在手腕上",
    wristBody: "外殼已完成 60 公尺防水測試。水肺、自由潛都能用。潛水紀錄同步到 DIVEROID App。",
  },
  media: {
    play: "播放影片",
  },
  hero: {
    badge: "Kickstarter",
    h1: "WatchDive，讓手上的智慧手錶變身潛水電腦。",
    h1Highlight: "潛水電腦",
    sub: "把你現在戴的 Apple Watch 或 Galaxy Watch 裝進外殼，裡面的 DIVEROID 感測器量測水深與水溫。不必再買一台潛水電腦，也不必從頭學。",
    priceLine: `Kickstarter 前 100 名早鳥價約 NT$5,000。${zhTWLaunchDate}上線。`,
    backgroundAlt: "在繽紛珊瑚礁間探索的水肺潛水員",
    sideImageAlt: "珊瑚礁上方，潛水員手腕上的 WatchDive，螢幕顯示水深與潛水時間",
    stat1Label: "外殼 · 60 公尺",
    stat1Desc: "防水測試已完成",
    stat2Label: "水肺 + 自由潛",
    stat2Desc: "兩種模式",
    stat3Label: "約 NT$5,000",
    stat3Desc: "前 100 名 · 5 折",
    wasPrice: "約 NT$10,000",
    nowPrice: "約 NT$5,000",
    offBadge: "5 折",
    offNote: "開賣後僅限前 100 名",
    gift: "接著，把連結傳給真正會和你一起下水的人。",
    trust1: "留個信箱就好。開賣那天我們通知你。",
    trust2: "前一天一次，前一小時再一次。在 Kickstarter 上，前 100 名是約 NT$5,000。",
    backedBy: "NVIDIA Inception, AWS",
    featuredBy: "Samsung 廣告",
    nvidiaAlt: "NVIDIA Inception",
    awsAlt: "Amazon Web Services",
    samsungAlt: "Samsung",
    promiseKicker: "WatchDive",
    promiseText: "深度、時間、水溫。就在你戴著的那支智慧手錶上。",
    cardKicker: "Kickstarter",
    cardHeadline: "深度。時間。免減壓。",
    cardFrom: "前 100 名",
    cardPrice: "約 NT$5,000",
  },
  value: {
    kicker: "為什麼選 WatchDive",
    h2: "前 100 名約 NT$5,000。",
    imageAlt: "在水下戴於手腕的 WatchDive",
    overlayKicker: "戴在手上",
    overlayText: "外殼與感測器，裝在你本來就戴的那支智慧手錶上。",
    lead: "智慧手錶不用換。裝上外殼，紀錄留在 App 裡。",
    card1Title: "就用手上這支智慧手錶",
    card1Copy: "一支支援的 Apple Watch 或 Galaxy Watch 就夠，不必再學一台新裝置。",
    card2Title: "少帶一件裝備",
    card2Copy: "一個外殼，一支用慣的智慧手錶，一個 App。",
    card3Title: "量測交給外殼",
    card3Copy: "壓力感測器與水溫感測器，把每一次讀值透過藍牙送到智慧手錶。",
    card4Title: "日誌自己會寫",
    card4Copy: "上岸後，潛水剖面同步到 App，落進你的潛水日誌。",
  },
  functions: {
    kicker: "戴在手上",
    h2: "水下要看的那幾個數字。",
    sub: "深度、潛水時間、水溫、上升速度、安全停留、免減壓時間。一頁看完。",
    videoAria: "WatchDive 功能實拍",
    item1Title: "一頁看完",
    item1Body: "深度、潛水時間與水溫，就在視線自然落下的位置。",
    item2Title: "免減壓時間",
    item2Body: "整段下潛，一直顯示在手腕上。",
    item3Title: "安全停留與上升",
    item3Body: "到了安全停留會提醒你；上升太快，智慧手錶會示警。",
    item4Title: "水肺。自由潛。",
    item4Body: "在 WatchDive App 裡切換模式。",
  },
  how: {
    kicker: "怎麼用",
    h2: "三個步驟。",
    step1Title: "把智慧手錶裝進外殼",
    step1Body: "下水前，把支援的 Apple Watch 或 Galaxy Watch 放進外殼。",
    step1Alt: "把智慧手錶放入 WatchDive 外殼的雙手",
    step2Title: "外殼負責量測",
    step2Body: "下潛過程中，壓力感測器與水溫感測器透過藍牙把讀值送到手錶 App。",
    step2Alt: "潛水員在泳池中佩戴的 WatchDive",
    step3Title: "上岸就同步",
    step3Body: "潛水剖面進入 App，在潛水日誌裡回顧。",
    step3Alt: "在泳池邊用連動 App 查看潛水日誌的潛水員",
  },
  app: {
    kicker: "App · DIVEROID 3.0",
    h2: "上岸時，已經存好了。",
    lead: "WatchDive 同步到 DIVEROID App 3.0。日誌自己會寫，影片帶著潛水數據，附近的潛點也在同一個 App 裡。",
    leadHighlight: "DIVEROID App 3.0",
    tab1: "自動",
    tab1Desc: "日誌與相簿",
    screen1Title: "自動日誌與相簿",
    screen1Body: "每一潛，都帶著深度曲線和你的照片。",
    tab2: "分享",
    tab2Desc: "帶數據的短片",
    screen2Title: "把潛水數據放進畫面",
    screen2Body: "深度、時間與位置，疊在你的影片上。",
    tab3: "潛點",
    tab3Desc: "探索與評價",
    screen3Title: "你附近的潛點",
    screen3Body: "附近有哪些潛點，現在海況如何。",
    showAria: "顯示{title}",
    gotoAria: "前往{title}",
    prevAria: "上一個",
    nextAria: "下一個",
  },
  reviews: {
    kicker: "Beta",
    h2: "{count} 位 Beta 測試潛水員寫下了心得",
    sub: "翻譯說明：部分心得為方便閱讀而翻譯，語氣與細微含義可能和原文略有出入。",
    disclosure:
      "共 {total} 則，目前顯示 {published} 則。其餘提到了我們還沒查證完的產品細節，查證完成前先不顯示。",
    countryUS: "美國",
    countryUK: "英國",
    countryKR: "韓國",
    countrySG: "新加坡",
  },
  compat: {
    kicker: "相容性",
    h2: "本次發售是外殼 + App，僅 App 之後再說。",
    lead: "本次發售使用外殼內建的 DIVEROID 壓力與水溫感測器。僅 App 是另一條路線，本次不提供。",
    housingBadge: "本次發售",
    housingTitle: "外殼 + App",
    housingLead: "為本次發售機型準備的 DIVEROID 感測器。",
    housingBody:
      "智慧手錶本身不需要感測器。放進外殼後，內建的 DIVEROID 感測器會量測水壓與水溫，再交給 App。",
    housingModel1: "其餘所有 Apple Watch 型號",
    housingModel2: "Galaxy Watch4, Galaxy Watch4 Classic, Galaxy Watch5, Galaxy Watch5 Pro",
    housingModel3:
      "Galaxy Watch6, Galaxy Watch6 Classic, Galaxy Watch FE, Galaxy Watch7, Galaxy Watch Ultra",
    housingModel4: "Galaxy Watch8, Galaxy Watch8 Classic, Galaxy Watch9",
    housingAlt: "WatchDive 防水外殼",
    appOnlyTitle: "僅 App · 後續支援",
    appOnlyBody: "本次不提供。這條路線面向少數自帶深度與水溫感測器的智慧手錶。",
    appOnlyModel1: "Apple Watch Ultra",
    appOnlyModel2: "Apple Watch Ultra 2, Apple Watch Ultra 3",
    appOnlyModel3: "Galaxy Watch Ultra2",
    watchScreenAlt: "在智慧手錶上執行的 WatchDive App",
    footnote: "更多外殼 + App 機型還在查證。加入名單，開賣時把最終清單寄給你。",
  },
  cameras: {
    kicker: "也支援運動相機",
    h3: "你的運動相機也算上。",
    lead: "支援 GoPro、Insta360、Canon 等。影片和潛水日誌，收在同一個 App 裡。",
    chipMore: "以及更多",
    videoAria: "連動 App 中的運動相機配對與自動潛水日誌",
  },
  safety: {
    kicker: "在水裡",
    h2: "在水裡測過，界線也寫清楚。",
    point1Title: "WatchDive 外殼 · 60 公尺防水測試已完成",
    point1Body: "WatchDive 外殼的 60 公尺防水測試已完成。",
    point2Title: "海洋潛水 Beta 測試已完成",
    point2Body: "我們已在真實海域的潛水中完成產品 Beta 測試。",
    point3Title: "壓力與水溫，在外殼裡量",
    point3Body: "內建壓力感測器與水溫感測器，透過藍牙把讀值傳送到手錶 App。",
    disclaimer:
      "WatchDive 是潛水輔助工具，不能取代正規訓練。請在證照與能力範圍內潛水，並遵守標準安全程序。",
  },
  offer: {
    imageAlt: "泳池邊的 WatchDive 保護殼",
    kicker: "前 100 名 · 5 折",
    headline: "約 NT$10,000 約 NT$5,000 — 5 折。",
    headlineStrike: "約 NT$10,000",
    headlineNew: "約 NT$5,000",
    lead: "WatchDive 開賣時，第一時間通知你。公開售價約 NT$10,000，前 100 名早鳥價約 NT$5,000。以上台幣金額僅供參考，實際付款金額以 Kickstarter 頁面顯示為準。",
    leadHighlight: "第一時間",
  },
  creds: {
    heading: "做這件事的人",
    nvidiaAlt: "NVIDIA Inception 計畫成員徽章",
    nvidiaTitle: "NVIDIA Inception 成員",
    nvidiaBody: "NVIDIA 為以 AI 與加速運算開發的新創公司設立的扶持計畫。",
    awsAlt: "Amazon Web Services 標誌",
    awsTitle: "由 AWS 提供支援",
    awsBody: "我們的 App 與潛水資料運行在 Amazon Web Services 上。",
    samsungAlt: "出現在 Samsung 廣告中的 DIVEROID 潛水裝備",
    samsungFeatured: "出現在 Samsung 廣告",
    samsungLogoAlt: "Samsung",
    samsungBody: "我們的潛水裝備曾出現在 Samsung 智慧型手機廣告中。",
  },
  faq: {
    kicker: "問題",
    h2: "常見問題，簡短回答。",
    q1: "WatchDive 是潛水電腦嗎？",
    a1: "是的。WatchDive 可將您的智慧手錶變成潛水電腦。它提供減壓（deco）指引和指南針，並採用基於 Bühlmann 的減壓演算法。建議操作深度為 40 m，最大防水深度為 60 m。",
    q2: "WatchDive 可以在多深的水下使用？",
    a2: "WatchDive 外殼已完成 60 公尺防水測試。這只是測試完成的事實，既不是獨立機構認證，也不代表在任何環境下都安全。請依自己的訓練與當天條件潛水。",
    q3: "有安全停留和免減壓時間嗎？",
    a3: "有。安全停留、上升速度示警、深度、潛水時間、水溫與免減壓時間。",
    q4: "自由潛能用嗎？",
    a4: "能。水肺和自由潛都可以。",
    q5: "Kickstarter 什麼時候開賣？",
    a5: `${zhTWLaunchDate}在 Kickstarter 上線。留下信箱，上線那一刻我們就把連結寄給你。`,
    q6: "我的智慧手錶能用嗎？",
    a6: "本次發售：外殼 + App 支援其餘所有 Apple Watch 型號，以及下列 Samsung 智慧手錶：Galaxy Watch4、Galaxy Watch4 Classic、Galaxy Watch5、Galaxy Watch5 Pro、Galaxy Watch6、Galaxy Watch6 Classic、Galaxy Watch FE、Galaxy Watch7、Galaxy Watch Ultra、Galaxy Watch8、Galaxy Watch8 Classic、Galaxy Watch9。WatchDive 外殼內建的 DIVEROID 水壓與水溫感測器會與 App 搭配使用。僅 App 屬於後續支援，本次不提供：這條路線面向 Apple Watch Ultra、Apple Watch Ultra 2、Apple Watch Ultra 3 和 Galaxy Watch Ultra2，這些智慧手錶自帶深度（水壓）與水溫感測器。",
    q7: "它怎麼運作？",
    a7: "外殼量測水壓與水溫，再透過 Bluetooth 把讀值送到智慧手錶上的 App。",
    q8: "電池能用多久？可以更換嗎？",
    a8: "電池保固為兩年或 1,000 次潛水，以先到者為準。之後，WatchDive 授權服務中心可付費更換耗損的電池。",
  },
  footer: {
    brand: "WatchDive",
    legal:
      "© {year} WatchDive · 由 DIVEROID LTD 營運（公司編號 16343651，註冊於英格蘭）。即將登陸 Kickstarter。",
    terms: "條款",
    privacy: "隱私權政策",
    nvidiaTrademark:
      "© {year} NVIDIA、NVIDIA 標誌與 NVIDIA Inception 為 NVIDIA Corporation 在美國及其他國家/地區的商標和/或註冊商標。",
  },
  countdown: {
    launched: "Kickstarter 募資正在開跑。",
    opens: `${zhTWLaunchDate}在 Kickstarter 上線`,
    ariaPending: "距 Kickstarter 開賣還有",
    ariaLive: "距 Kickstarter 開賣還有 {days} 天 {hours} 小時 {minutes} 分 {seconds} 秒",
    days: "天",
    hrs: "時",
    min: "分",
    sec: "秒",
  },
  progress: {
    countLine: "{total} / {cap} 位潛水員",
    closedLabel: "名單已截止",
    spotsLeft: "剩 {remaining} 個名額",
    capNote: "名單滿 {cap} 位潛水員即停止，額滿就截止。",
    aria: "開賣前名單已佔名額",
  },
  verify: {
    metaTitle: "確認信箱 — WatchDive",
    metaDescription: "確認你的 WatchDive 名單信箱。",
    back: "← WatchDive",
    confirmingTitle: "正在確認你的信箱…",
    confirmingBody: "正在確認這個地址，請稍候。",
    waitingTitle: "確認你的信箱",
    waitingBody: "還沒完成確認。點一下按鈕就好。",
    confirmButton: "確認我的信箱",
    verifiedTitle: "名單信箱已確認",
    verifiedBody: `你已在名單上。${zhTWLaunchDate}募資開跑的那一刻，我們就把 Kickstarter 連結寄到你的信箱。`,
    buddyTitle: "找上你的潛伴",
    buddyBody: "把連結傳給和你一起下水的潛伴。",
    backHome: "回到 WatchDive",
    expiredTitle: "連結已過期",
    expiredBody: "確認連結 24 小時內有效。回到 WatchDive 頁面重新送出，就能拿到新的。",
    invalidTitle: "連結無效",
    invalidBody: "它可能已被更新的確認信取代。回到 WatchDive 頁面重新送出一次。",
    missingTitle: "這個頁面開啟時沒有確認碼",
    missingBody:
      "請重新打開確認郵件並點按鈕。確認碼在那條連結裡，這個頁面本身沒有。",
    errorTitle: "現在沒辦法確認",
    errorBody: "連結仍然有效，請再試一次。",
    tryAgain: "再試一次",
    footerPrivacy: "隱私權",
    footerTerms: "條款",
  },
  errors: {
    notFoundHeading: "找不到頁面",
    notFoundBody: "你要找的頁面不存在，或者已經搬走了。",
    goHome: "回到首頁",
    errorTitle: "頁面沒能載入",
    errorBody: "是我們這邊出了問題。可以重新整理，或回到首頁。",
    tryAgain: "再試一次",
  },
  privacy: {
    metaTitle: "隱私權政策 — WatchDive",
    metaDescription: "你報名接收 WatchDive 預先啟動消息、選擇可選的 USD $3 價格預約，以及選擇頁面測量時，DIVEROID LTD 如何處理你的資訊。",
    back: "← 回到首頁",
    h1: "隱私權政策 — WatchDive 預先啟動",
    effectiveLabel: "生效日期：",
    effectiveDate: "2026 年 10 月 18 日",
    intro1:
      "本隱私權政策說明 DIVEROID LTD（「我們」，「DIVEROID」）在你於 WatchDive 預先啟動頁面報名接收即將開啟的 Kickstarter 募資消息時，如何處理你的資訊。",
    intro2: "本頁面蒐集上線意向。免費的電子郵件報名不是購買，也不收款。如果你選擇可選的價格預約，Stripe hosted Checkout 現在收取正好 USD $3。該費用加在產品價格之上，不從產品價格中扣除。付費價格預約保證你能在發布時以 USD $149 購買該產品，無論你是否屬於公開的前 100 名。USD $149 僅在你之後選擇購買時收取，我們不會自動收取。費用與產品價格合計為適用的產品運費和稅費之前的 USD $152。如果產品運費或稅費適用，我們會在你購買產品之前告知。費用的付款條件見使用條款。",
    s1Title: "1. 我們是誰",
    s1Company: "公司：DIVEROID LTD（品牌：DIVEROID）",
    s1Rep: "代表人：Jay Kim",
    s1Addr: "註冊地址：Office 12146, 182-184 High Street North, East Ham, London, United Kingdom, E6 2JA",
    s1Reg: "公司編號：16343651",
    s1Contact: "隱私權聯絡信箱：help@diveroid.com",
    s2Title: "2. 我們蒐集什麼",
    s2Email: "電子郵件地址（必填）— 用於寄送你請求的確認信，以及確認後的 WatchDive 上線消息。",
    s2Phone: "電話號碼（選填）— 僅在你選擇接收 VIP 簡訊上線提醒時。",
    s2Security:
      "安全訊號 — 用於限制自動化或重複請求、在伺服器記憶體中使用的濫用旗標與短效的金鑰式網路分桶。潛在名單紀錄中不保留原始 IP 位址、網路分桶或完整的瀏覽器 user-agent。",
    s2Usage:
      "頁面測量 — 裝置類型（手機、平板或電腦）、瀏覽器視窗大小、頁面語言、時區、由託管網路根據 IP 位址得出的粗略國家代碼、停留時間、捲動深度、各區塊在畫面上停留的時間，以及報名按鈕這類有名稱的點擊與其在畫面上的大致位置。我們也會記錄來源網站的網域與連結中的活動標記（source、medium、campaign），這些紀錄歸在一個只在目前瀏覽器分頁中保留的隨機工作階段識別碼之下。在歐盟／歐洲經濟區、英國與瑞士，或無法判斷你所在的國家時，僅在你選擇「允許」後執行；在其他地區預設執行，你可以透過頁面底部的「Cookie 設定」關閉。這份紀錄不包含你的電子郵件、電話號碼、IP 位址、完整的瀏覽器使用者代理（User-Agent）、你輸入的文字、精確位置，也不推斷年齡或性別。允許測量時，我們將實驗版本保留最多 30 天，讓回訪時顯示相同頁面，並將隨機工作階段識別碼與實驗版本連結到新報名紀錄，以比較實際儲存和確認的信箱數量。彙總報告不包含信箱地址。Google Analytics 4、Google Ads、Meta Pixel 與 Microsoft Clarity 熱圖在識別碼已設定時遵循相同規則。支援聊天與 Vercel Web Analytics 可能隨頁面載入。報名時可能另行保存一個粗略國家代碼，它不同於可選的頁面測量。該代碼由託管網路根據 IP 位址得出，並同時保存該代碼來自該網路這一事實以及讀取時間。如果無法使用該訊號，國家會記為未知。我們不隨該國家代碼保留原始 IP 位址。",
    s2NoPayment: "可選的價格預約 — 僅在你選擇時。Stripe hosted Checkout 處理銀行卡資料並現在收取正好 USD $3。我們的伺服器保存付款識別碼、付款狀態，以及適用於該付款的預約條款。我們不保存完整卡號、卡片安全碼或其他完整卡片資訊。免費的電子郵件報名不蒐集付款資訊。USD $3 費用加在產品價格之上，不從產品價格中扣除。付費價格預約保證你能在發布時以 USD $149 購買該產品，無論你是否屬於公開的前 100 名。USD $149 僅在你之後選擇購買時收取，我們不會自動收取、安排收取或授權收取。與報名一起保存的粗略國家代碼不同於可選的頁面測量，也不是原始 IP 位址。",
    s3Title: "3. 使用目的",
    s3Intro: "你提供的資訊用於：",
    s3Item1: "寄送一次性連結，確認你掌控該電子郵件地址；",
    s3Item2: "在 WatchDive 登陸 Kickstarter 時通知你；",
    s3Item3: "分享早鳥價格與上線相關消息；",
    s3Item4: "保護表單與郵件寄送服務不被濫用；",
    s3Item5: "了解頁面的哪些部分有被使用，以便改進（在需要「允許」的地區，僅在你允許之後）。",
    s3Outro: "如果你選擇可選的價格預約，我們使用付款識別碼、付款狀態和預約條款來管理該預約。我們不會將你的資訊用於無關目的。",
    s4Title: "4. 法律依據",
    s4Body:
      "送出表單即請求一封營運性確認信。你的候補名單註冊及接收上線消息的同意，僅在你使用確認連結後完成。行銷與頁面測量 Cookie：在歐盟／歐洲經濟區、英國與瑞士，或無法判斷你所在的國家時，僅在你選擇「允許」後執行（同意）。在其他地區，基於我們衡量廣告成效的正當利益預設執行，你可以隨時透過頁面底部的「Cookie 設定」關閉。選擇「暫時不要」或瀏覽器送出 Global Privacy Control 訊號時，在任何地區都會保持關閉。我們會儲存一個短期的國家 Cookie，記錄適用哪項規則。該 Cookie 只保存由託管網路根據 IP 位址得出的粗略國家代碼，不保存原始 IP 位址；也會儲存語言偏好 Cookie，讓頁面維持你選擇的語言。你可以隨時撤回同意（見第 7 條）。",
    s5Title: "5. 共享與跨境傳輸",
    s5Body:
      "我們使用下列處理者來營運本頁面：在你選擇可選的 USD $3 價格預約時，Stripe 提供 Stripe hosted Checkout；Vercel 負責代管與 Web Analytics，Resend 負責確認信與消息信，Notion 保存候補名單紀錄以及與之分開的頁面測量摘要，另有我們自己的支援聊天；Google 與 Meta 僅在相應標籤已啟用且你的測量處於開啟狀態時使用（見第 4 條）。只有在你選擇簡訊提醒時才會使用簡訊服務商。這些供應商可能將資料儲存在韓國境外，包括美國。我們只分享服務所必需的資訊，絕不出售你的個人資訊。",
    s6Title: "6. 保存期間",
    s6Body:
      "候補名單資訊保存至 WatchDive 上線活動結束，或你要求刪除或取消訂閱為止，以先到者為準。頁面測量摘要最多保存 12 個月，之後刪除。收到刪除請求後，我們會盡速刪除相關紀錄。如果你支付可選的預約費用，我們保留該付款的付款識別碼、付款狀態和預約條款，僅用於管理該預約並滿足適用的法律和會計要求。",
    s7Title: "7. 你的權利",
    s7Intro: "你可以隨時：",
    s7Item1: "詢問我們持有你的哪些資訊；",
    s7Item2: "要求我們更正或刪除；",
    s7Item3: "取消訂閱郵件（透過我們任何郵件中的連結）或簡訊；",
    s7Item4: "撤回同意。",
    s7Outro: "行使上述任一權利，請寄信至 help@diveroid.com。",
    s8Title: "8. 兒童",
    s8Body: "本頁面不以未滿 14 歲兒童為對象，我們也不會蓄意蒐集其資訊。",
    s9Title: "9. 政策變更",
    s9Body: "我們可能不時更新本隱私權政策。最新版本一律可在本頁查看，頂端標註生效日期。",
    s10Title: "10. 聯絡我們",
    s10Body: "對隱私權有疑問？請寄信至 help@diveroid.com。",
    footerLine: "DIVEROID LTD · 英國（英格蘭）註冊 · 公司編號 16343651",
  },
  terms: {
    metaTitle: "使用條款 — WatchDive",
    metaDescription: "由 DIVEROID LTD 營運的 WatchDive 預先啟動頁面使用條款，包括可選的 USD $3 價格預約。",
    back: "← 回到首頁",
    h1: "使用條款 — WatchDive 預先啟動",
    effectiveLabel: "生效日期：",
    effectiveDate: "2026 年 10 月 18 日",
    intro:
      "歡迎來到由 DIVEROID LTD（「我們」，「DIVEROID」）營運的 WatchDive 預先啟動頁面。使用本頁面、報名，或在你選擇時支付可選的價格預約費用，即表示你同意以下條款。",
    s1Title: "1. 本頁面是什麼",
    s1Body:
      "本頁面用於登記你對 WatchDive 的興趣並接收即將開啟的 Kickstarter 募資消息。免費的電子郵件報名不是購買，不收款，不預留產品，也不保證特定價格。你可以另外選擇可選的價格預約，透過 Stripe hosted Checkout 現在支付正好 USD $3。該費用加在產品價格之上，不從產品價格中扣除。付費價格預約保證你能在發布時以 USD $149 購買該產品，無論你是否屬於公開的前 100 名。USD $149 僅在你之後選擇購買時收取，我們不會自動收取、安排收取或授權收取。USD $3 費用與 USD $149 產品價格合計為適用的產品運費和稅費之前的 USD $152。如果產品運費或稅費適用，我們會在你購買產品之前告知。USD $3 費用不予退款，但如果我們取消產品發布，則退還該費用。本條款不限制適用法律不允許我們限制的權利，也不要求你放棄此類權利。",
    s2Title: "2. 預先啟動資訊",
    s2Body:
      "WatchDive 仍在開發中。此處顯示的公開內容 — 包括功能、相容性、規格、公開的早鳥價與上線日期 — 僅供參考，可能在 Kickstarter 募資之前或期間變更。免費的電子郵件報名不預留產品，也不保證特定價格。付費價格預約保證你能在發布時以 USD $149 購買該產品，無論你是否屬於公開的前 100 名。",
    s3Title: "3. 郵件與簡訊通知",
    s3Body:
      "送出表單即請求一封包含確認連結的營運郵件。你的候補名單註冊及接收上線與行銷消息的同意，僅在你使用該連結時完成。若你同時提供電話號碼，即表示同意該欄位旁說明的選擇性簡訊通知。你可隨時透過行銷郵件中的連結或與我們聯絡取消訂閱。我們如何處理你的資料，請見隱私權政策。",
    s3PrivacyLink: "隱私權政策",
    s4Title: "4. 智慧財產權",
    s4Body:
      "本頁面的全部內容 — 包括 WatchDive 與 DIVEROID 名稱、標誌、文字、圖片與影片 — 均屬 DIVEROID LTD 或其授權方所有。未經許可不得複製或再利用。",
    s5Title: "5. 免責聲明",
    s5Body1:
      "WatchDive 是為搭配相容智慧手錶而設計的潛水輔助工具。發售後，它旨在輔助 — 而非取代 — 正規潛水訓練與證照。請始終在訓練範圍內潛水並遵循安全潛水規範。",
    s5Body2:
      "本頁面按「現狀」提供，不附任何形式的保證。對因使用本頁面而生的任何損害，我們不負責任。 在適用法律不允許的範圍內，該限制不適用。本條款不要求你放棄適用法律為你保留的權利。",
    s6Title: "6. 準據法",
    s6Body: "本條款受大韓民國法律管轄。",
    s7Title: "7. 聯絡我們",
    s7Body: "有問題嗎？請寄信至 help@diveroid.com。",
    footerLine: "DIVEROID LTD · 英國（英格蘭）註冊 · 公司編號 16343651",
  },
};

const jaLaunchDate = formatKickstarterLaunchDate("ja");
const ja: FrozenLandingMessages = {
  meta: {
    title: "WatchDive — いつものスマートウォッチで、潜る",
    description:
      "水深と水温は、ハウジング内蔵のDIVEROIDセンサーが計測。数値は対応する Apple Watch や Galaxy Watch に表示されます。Kickstarter 先着100名の早割は2万円台。",
    ogTitle: "WatchDive — いつものスマートウォッチで、潜る",
    ogDescription:
      "水深と水温は、ハウジング内蔵のDIVEROIDセンサーが計測。数値は対応する Apple Watch や Galaxy Watch に表示されます。Kickstarter 先着100名の早割は2万円台。",
    twitterTitle: "WatchDive — いつものスマートウォッチで、潜る",
    twitterDescription:
      "いつもの Apple Watch や Galaxy Watch に装着する、DIVEROIDセンサー内蔵のハウジング。Kickstarter 先着100名の早割は2万円台。",
  },
  banner: {
    kicker: "Kickstarter",
    offer: "早割 · 50% オフ",
    joinCta: "お知らせを受け取る",
  },
  cta: {
    label: "先着100名・2万円台の早割を知らせる",
  },
  referral: {
    welcome: "友だちからの招待です。メールアドレスを確認すると、同じリストに並びます。",
    welcomeHighlight: "友だちからの招待です",
    successTitle: "リストに登録されました。",
    successBody: "Kickstarter が始まったその瞬間に、メールでお知らせします。",
    buddyTitle: "バディにも",
    buddyBody:
      "一緒に潜るダイバーにリンクを送ってください。リンク経由の参加はすべてカウントされ、キャンペーンが始まると Kickstarter のリンクをメールでお届けします。",
    joinedOne: "あなたのリンクから {count} 人が参加しました",
    joinedOther: "あなたのリンクから {count} 人が参加しました",
    copied: "コピーしました",
    shareButton: "ダイビングバディに送る",
    shareText:
      "WatchDive は、いつもの Apple Watch や Galaxy Watch に装着する DIVEROIDセンサー内蔵のハウジングです。Kickstarter の早割は先着100名で2万円台。私のリンクから一緒に登録しませんか。",
  },
  gallery: {
    black: "ブラック",
    white: "ホワイト",
    blackAlt: "ブラックの WatchDive ハウジング",
    whiteAlt: "ホワイトの WatchDive ハウジング",
    label: "カラーを選択",
  },
  inbox: {
    stepLabel: "ステップ 2 / 2",
    action1: "メールアプリを開く",
    action2: "メール内のボタンを押す",
    requirement: "メール認証が完了すると登録され、発売のお知らせを受け取れます。",
    help: "届かない場合は迷惑メールやプロモーションをご確認ください。リンクの有効期限は24時間です。",
    countdown: "{seconds}秒後に再送信",

    title: "メールを確認して登録を完了。",
    note: "件名「WatchDiveウェイトリストのメールアドレスをご確認ください」のメールを探して、メールアドレスを確認を押してください。1分たっても届かない場合は、迷惑メールとプロモーションのフォルダをご確認ください。リンクの有効期限は24時間。このページは自動で切り替わります。",
    noteSubject: "「WatchDiveウェイトリストのメールアドレスをご確認ください」",
    noteButton: "メールアドレスを確認",
    resendIdle: "届きませんか？ 再送する",
    resendWait: "まもなく再送できます",
    resendBusy: "送信中…",
    wrongAddress: "アドレスが違いましたか？",
    inAppHint: "メールアプリを開いて WatchDive で検索してください。",
    inAppHintHighlight: "WatchDive",
    openGmail: "Gmail を開く",
    openOutlook: "Outlook を開く",
    openYahoo: "Yahoo!メールを開く",
    openNaver: "네이버 메일 열기",
    openDaum: "다음 메일 열기",
    providerYahoo:
      "Yahoo!メール・AOLメールの方は「迷惑メール」フォルダを開き、「迷惑メールではない」を押してください。",
    providerApple:
      "iCloudメールの方は「迷惑メール」フォルダを確認し、受信ボックスへ移動してください。",
    providerOutlook:
      "Outlook・Hotmailの方は「迷惑メール」フォルダを確認し、「迷惑メールではない」に設定してください。",
  },
  closed: {
    title: "リストは満員です",
  },
  server: {
    pending:
      "このアドレスでメールを受け取れる場合、確認リンクがまもなく届きます。リンクを開いて完了してください。",
    closed: `事前登録リストは満員です。WatchDive は${jaLaunchDate}に Kickstarter でローンチします。`,
  },
  toasts: {
    resent: "再送信をリクエストしました。メールをご確認ください。",
    error: "問題が発生しました。もう一度お試しください。",
  },
  form: {
    confirmRequired: "メール認証が完了すると登録され、発売のお知らせを受け取れます。",
    emailPlaceholder: "you@email.com",
    phonePlaceholder: "電話番号（任意）— 開始日の SMS 用",
    saving: "保存中…",
    smsConsent:
      "Kickstarter の開始を SMS でも知らせてください。任意です。チェックしなくてもメール登録はそのまま完了します。",
    step1: "メールアドレスを入力",
    step2: "メールを認証する",
    step3: "前日と1時間前にお知らせ",
    queued: "読み込み中です。まもなく自動で送信されます。",
  },
  heroProof: {
    readAll: "ベータレビュー {count} 件をすべて読む · 一部は翻訳 ↓",
  },
  usp: {
    label: "WatchDive のポイント",
    compatTitle: "いま使っているスマートウォッチで",
    compatBody: "Apple Watch（Ultra は後日対応）· Galaxy Watch4–9",
    compatLink: "対応機種を確認",
    priceTitle: "先着100名は{price}",
    priceBody: `一般価格は{was}。${jaLaunchDate}に Kickstarter でローンチ。`,
    wristTitle: "水深・時間・水温を手首に",
    wristBody:
      "ハウジングは60m防水テスト完了。スキューバにもフリーダイビングにも。ログは DIVEROID アプリへ。",
  },
  media: {
    play: "動画を再生",
  },
  hero: {
    badge: "Kickstarter",
    h1: "WatchDive で、いつものスマートウォッチがダイブコンピューターに。",
    h1Highlight: "ダイブコンピューター",
    sub: "今つけている Apple Watch や Galaxy Watch をハウジングに入れるだけ。内蔵の DIVEROID センサーが水深と水温を計測します。ダイブコンピューターを別に買って覚え直す必要はありません。",
    priceLine: `Kickstarter 先着100名の早割は2万円台。${jaLaunchDate}にローンチ。`,
    backgroundAlt: "色鮮やかなサンゴ礁を探索するスキューバダイバー",
    sideImageAlt: "サンゴ礁の上、ダイバーの手首の WatchDive。画面に水深と潜水時間",
    stat1Label: "ハウジング · 60m",
    stat1Desc: "防水テスト完了",
    stat2Label: "スキューバ + フリーダイビング",
    stat2Desc: "2つのモード",
    stat3Label: "2万円台",
    stat3Desc: "先着100名 · 50% オフ",
    wasPrice: "4万円台",
    nowPrice: "2万円台",
    offBadge: "50% オフ",
    offNote: "開始時の先着100名",
    gift: "そのあとは、一緒に潜る人にリンクを送ってください。",
    trust1: "メールアドレスだけ。始まる日にお知らせします。",
    trust2: "前日に一度、1時間前にもう一度。Kickstarter では、最初の100人が2万円台です。",
    backedBy: "NVIDIA Inception, AWS",
    featuredBy: "Samsung の広告",
    nvidiaAlt: "NVIDIA Inception",
    awsAlt: "Amazon Web Services",
    samsungAlt: "Samsung",
    promiseKicker: "WatchDive",
    promiseText: "水深、時間、水温。いつものスマートウォッチで。",
    cardKicker: "Kickstarter",
    cardHeadline: "水深。時間。無減圧。",
    cardFrom: "先着100名",
    cardPrice: "2万円台",
  },
  value: {
    kicker: "WatchDive を選ぶ理由",
    h2: "先着100名は2万円台。",
    imageAlt: "水中で手首に装着した WatchDive",
    overlayKicker: "手首の上で",
    overlayText: "いつものスマートウォッチに、ハウジングとセンサーを。",
    lead: "スマートウォッチはそのまま。ハウジングを足して、記録はアプリに残す。",
    card1Title: "いつものスマートウォッチで。",
    card1Copy:
      "対応する Apple Watch か Galaxy Watch があれば十分。新しい機器を覚える必要はありません。",
    card2Title: "荷物がひとつ減ります。",
    card2Copy: "ハウジングがひとつ、使い慣れたスマートウォッチ、そしてアプリ。",
    card3Title: "計測はハウジングが。",
    card3Copy: "水圧センサーと水温センサーが、測定値を Bluetooth でスマートウォッチへ送ります。",
    card4Title: "ログはひとりでに。",
    card4Copy: "浮上するとダイブプロファイルがアプリへ渡り、ログブックに残ります。",
  },
  functions: {
    kicker: "手首の上で",
    h2: "水中で見る数字。",
    sub: "水深、潜水時間、水温、浮上速度、安全停止、無減圧時間。ひとつの画面に。",
    videoAria: "動作中の WatchDive の機能",
    item1Title: "ひとつの画面。",
    item1Body: "水深、潜水時間、水温が、目が向く場所にあります。",
    item2Title: "無減圧時間。",
    item2Body: "潜っているあいだ、ずっと手首で。",
    item3Title: "安全停止と、浮上。",
    item3Body: "安全停止のタイミングを知らせ、浮上が速すぎればアラートで伝えます。",
    item4Title: "スキューバ。フリーダイビング。",
    item4Body: "モードは WatchDive アプリで切り替えます。",
  },
  how: {
    kicker: "使い方",
    h2: "3つのステップ。",
    step1Title: "スマートウォッチを入れる。",
    step1Body: "入水前に、対応する Apple Watch か Galaxy Watch をハウジングに収めます。",
    step1Alt: "スマートウォッチを WatchDive ハウジングに入れる手",
    step2Title: "ハウジングが計測する。",
    step2Body:
      "潜水中、水圧センサーと水温センサーが測定値を Bluetooth でウォッチアプリへ送ります。",
    step2Alt: "プールでダイバーの手首に装着した WatchDive",
    step3Title: "浮上したら同期。",
    step3Body: "ダイブプロファイルがアプリへ。ログブックで振り返れます。",
    step3Alt: "プールサイドで連携アプリのダイブログを確認するダイバー",
  },
  app: {
    kicker: "アプリ · DIVEROID 3.0",
    h2: "浮上したときには、もう保存されています。",
    lead: "WatchDive は DIVEROID App 3.0 へ同期します。ログはひとりでにたまり、映像にはダイビングのデータが重なり、近くのポイントも同じアプリの中に。",
    leadHighlight: "DIVEROID App 3.0",
    tab1: "自動",
    tab1Desc: "ログブック & ギャラリー",
    screen1Title: "自動のログブックとギャラリー",
    screen1Body: "一本ごとに、水深プロファイルと写真が残ります。",
    tab2: "共有",
    tab2Desc: "データを重ねた映像",
    screen2Title: "映像にダイビングのデータを",
    screen2Body: "水深、時間、場所を映像の上へ。",
    tab3: "ポイント",
    tab3Desc: "探す & レビュー",
    screen3Title: "近くのダイビングポイント",
    screen3Body: "近場のポイントと、いまのコンディション。",
    showAria: "{title}を表示",
    gotoAria: "{title}へ移動",
    prevAria: "前へ",
    nextAria: "次へ",
  },
  reviews: {
    kicker: "ベータ",
    h2: "ベータテスター {count} 人から声が届いています",
    sub: "翻訳について：読みやすさのために訳したレビューが含まれるため、原文と語調や細かなニュアンスが異なる場合があります。",
    disclosure:
      "全 {total} 件のうち {published} 件を表示しています。残りは確認が終わっていない製品の詳細に触れているため、確認できるまで見合わせています。",
    countryUS: "アメリカ",
    countryUK: "イギリス",
    countryKR: "韓国",
    countrySG: "シンガポール",
  },
  compat: {
    kicker: "対応機種",
    h2: "今回はハウジング + アプリ。アプリのみは後日。",
    lead: "今回の発売は、ハウジングに内蔵したDIVEROIDの水圧・水温センサーを使います。アプリのみは別の方式で、今回は対象外です。",
    housingBadge: "今回の発売",
    housingTitle: "ハウジング + アプリ",
    housingLead: "今回の対象スマートウォッチのための、DIVEROIDセンサー内蔵。",
    housingBody:
      "スマートウォッチ側にセンサーは要りません。ハウジングに収めれば、内蔵のDIVEROIDセンサーが水圧と水温を計測してアプリへ渡します。",
    housingModel1: "その他すべてのApple Watchモデル",
    housingModel2: "Galaxy Watch4, Galaxy Watch4 Classic, Galaxy Watch5, Galaxy Watch5 Pro",
    housingModel3:
      "Galaxy Watch6, Galaxy Watch6 Classic, Galaxy Watch FE, Galaxy Watch7, Galaxy Watch Ultra",
    housingModel4: "Galaxy Watch8, Galaxy Watch8 Classic, Galaxy Watch9",
    housingAlt: "WatchDive 防水ハウジング",
    appOnlyTitle: "アプリのみ · 後日対応",
    appOnlyBody:
      "今回は対象外です。水深と水温を自ら測れる一部のスマートウォッチに向けて準備しています。",
    appOnlyModel1: "Apple Watch Ultra",
    appOnlyModel2: "Apple Watch Ultra 2, Apple Watch Ultra 3",
    appOnlyModel3: "Galaxy Watch Ultra2",
    watchScreenAlt: "スマートウォッチで動作する WatchDive アプリ",
    footnote:
      "ハウジング + アプリの対応機種は、いまも確かめています。リストに登録しておくと、発売時に最終版が届きます。",
  },
  cameras: {
    kicker: "アクションカメラにも",
    h3: "いつものアクションカメラも。",
    lead: "GoPro、Insta360、Canon などに対応。映像もダイブログも、ひとつのアプリに集まります。",
    chipMore: "ほか多数",
    videoAria: "連携アプリでのアクションカメラのペアリングと自動ダイブログ",
  },
  safety: {
    kicker: "水の中で",
    h2: "水中で試し、限界も書きます。",
    point1Title: "WatchDiveハウジング · 60m防水テスト完了",
    point1Body: "WatchDiveハウジングの60m防水テストを完了しました。",
    point2Title: "海洋ダイビングでのベータテスト完了",
    point2Body: "実際の海でのダイビングを通じて、製品のベータテストを完了しました。",
    point3Title: "水圧と水温は、ハウジングで",
    point3Body:
      "内蔵の水圧センサーと水温センサーが、測定値を Bluetooth でウォッチアプリへ送ります。",
    disclaimer:
      "WatchDive はダイビングの補助器具です。トレーニングの代わりにはなりません。資格と限界の範囲で潜り、標準の安全手順に従ってください。",
  },
  offer: {
    imageAlt: "プールサイドの WatchDive ハウジング",
    kicker: "先着100名 · 50% オフ",
    headline: "4万円台 2万円台 — 50% オフ。",
    headlineStrike: "4万円台",
    headlineNew: "2万円台",
    lead: "WatchDive が始まる日を、いちばん早くお知らせします。一般価格は4万円台、先着100名の早割は2万円台です。円の金額は目安です。実際のお支払い額は Kickstarter のキャンペーンページでご確認ください。",
    leadHighlight: "いちばん早く",
  },
  creds: {
    heading: "つくっている人たち",
    nvidiaAlt: "NVIDIA Inception プログラムメンバーバッジ",
    nvidiaTitle: "NVIDIA Inception メンバー",
    nvidiaBody:
      "AI とアクセラレーテッドコンピューティングで開発するスタートアップのための、NVIDIA のプログラムです。",
    awsAlt: "Amazon Web Services ロゴ",
    awsTitle: "Powered by AWS",
    awsBody: "アプリとダイブデータは Amazon Web Services 上で動いています。",
    samsungAlt: "Samsung のキャンペーンに登場した DIVEROID のダイビングギア",
    samsungFeatured: "Samsung の広告に",
    samsungLogoAlt: "Samsung",
    samsungBody: "当社のダイビングギアが Samsung のスマートフォン広告に登場しました。",
  },
  faq: {
    kicker: "質問",
    h2: "よくある質問に、短くお答えします。",
    q1: "WatchDive はダイブコンピューターですか？",
    a1: "はい。WatchDive はスマートウォッチをダイブコンピューターに変えます。減圧（deco）ガイダンスとコンパスを備え、Bühlmann ベースの減圧アルゴリズムで動作します。推奨使用深度は 40 m、最大防水深度は 60 m です。",
    q2: "WatchDiveはどの水深まで使用できますか？",
    a2: "WatchDiveハウジングは60m防水テストを完了しています。第三者機関の認証ではなく、あらゆる環境での安全を約束するものでもありません。ご自身のトレーニングと、その日の状況の範囲で潜ってください。",
    q3: "安全停止や無減圧時間も出ますか？",
    a3: "はい。安全停止、浮上速度アラート、水深、潜水時間、水温、無減圧時間を表示します。",
    q4: "フリーダイビングでも使えますか？",
    a4: "はい。スキューバもフリーダイビングも使えます。",
    q5: "Kickstarter はいつ始まりますか？",
    a5: `${jaLaunchDate}に Kickstarter でローンチ予定です。メールアドレスをいただければ、公開の瞬間にリンクをお送りします。`,
    q6: "自分のスマートウォッチでも使えますか？",
    a6: "今回の発売：ハウジング + アプリは、その他すべてのApple Watchモデルと、次のSamsungスマートウォッチに対応します。Galaxy Watch4、Galaxy Watch4 Classic、Galaxy Watch5、Galaxy Watch5 Pro、Galaxy Watch6、Galaxy Watch6 Classic、Galaxy Watch FE、Galaxy Watch7、Galaxy Watch Ultra、Galaxy Watch8、Galaxy Watch8 Classic、Galaxy Watch9。ハウジング内蔵のDIVEROID水圧・水温センサーをアプリと組み合わせて使います。アプリのみは後日対応で、今回は対象外です。Apple Watch Ultra、Apple Watch Ultra 2、Apple Watch Ultra 3、Galaxy Watch Ultra2 のように、水深（水圧）センサーと水温センサーを自ら備えたモデルに向けた方式です。",
    q7: "どういう仕組みですか？",
    a7: "ハウジングが水圧と水温を計測します。測定値は Bluetooth でスマートウォッチのアプリへ届きます。",
    q8: "バッテリーはどのくらい使えますか。交換もできますか？",
    a8: "バッテリー保証は2年、または1,000ダイブのいずれか早い方までです。その後は、WatchDive 認定サービスセンターで消耗したバッテリーを有償で交換できます。",
  },
  footer: {
    brand: "WatchDive",
    legal:
      "© {year} WatchDive · 運営 DIVEROID LTD（会社番号 16343651、イングランド登記）。まもなく Kickstarter に登場。",
    terms: "利用規約",
    privacy: "プライバシーポリシー",
    nvidiaTrademark:
      "© {year} NVIDIA、NVIDIA ロゴ、NVIDIA Inception は、米国およびその他の国における NVIDIA Corporation の商標および/または登録商標です。",
  },
  countdown: {
    launched: "Kickstarter キャンペーンがいま始まります。",
    opens: `${jaLaunchDate}に Kickstarter でローンチ`,
    ariaPending: "Kickstarter 開始までの時間",
    ariaLive: "Kickstarter 開始まで {days} 日 {hours} 時間 {minutes} 分 {seconds} 秒",
    days: "日",
    hrs: "時間",
    min: "分",
    sec: "秒",
  },
  progress: {
    countLine: "{total} / {cap} 人",
    closedLabel: "受付終了",
    spotsLeft: "残り {remaining} 枠",
    capNote: "リストは {cap} 人で止まり、埋まり次第締め切ります。",
    aria: "事前登録リストの埋まり具合",
  },
  verify: {
    metaTitle: "メールアドレスの確認 — WatchDive",
    metaDescription: "WatchDive リストのメールアドレスを確認してください。",
    back: "← WatchDive",
    confirmingTitle: "メールアドレスを確認しています…",
    confirmingBody: "このアドレスを確認しています。少々お待ちください。",
    waitingTitle: "メールアドレスの確認",
    waitingBody: "まだ確認は完了していません。ボタンを押して終えてください。",
    confirmButton: "メールアドレスを確認する",
    verifiedTitle: "リストのメールアドレスを確認しました",
    verifiedBody:
      `リストに登録されました。${jaLaunchDate}にキャンペーンが始まった瞬間に Kickstarter のリンクをメールでお送りします。`,
    buddyTitle: "バディにも",
    buddyBody: "一緒に潜るダイバーにリンクを送ってください。",
    backHome: "WatchDive に戻る",
    expiredTitle: "このリンクは期限切れです",
    expiredBody:
      "確認リンクの有効期限は24時間です。WatchDive のページに戻ってもう一度送信すると、新しいリンクが届きます。",
    invalidTitle: "このリンクは使えません",
    invalidBody:
      "新しい確認メールが届いていると、前のリンクは使えなくなります。WatchDive のページに戻ってもう一度送信してください。",
    missingTitle: "確認コードなしでページが開きました",
    missingBody:
      "確認メールを開き直し、ボタンを押してください。コードはそのリンクにあり、このページにはまだありません。",
    errorTitle: "いまは確認できません",
    errorBody: "リンクはまだ有効です。もう一度お試しください。",
    tryAgain: "もう一度",
    footerPrivacy: "プライバシー",
    footerTerms: "規約",
  },
  errors: {
    notFoundHeading: "ページが見つかりません",
    notFoundBody: "お探しのページは存在しないか、移動しました。",
    goHome: "ホームへ",
    errorTitle: "ページを読み込めませんでした",
    errorBody: "こちら側で問題が起きました。再読み込みするか、ホームに戻ってください。",
    tryAgain: "もう一度",
  },
  privacy: {
    metaTitle: "プライバシーポリシー — WatchDive",
    metaDescription:
      "WatchDive の事前登録、任意の USD $3 価格予約、任意のページ計測について、DIVEROID LTD が情報をどのように取り扱うか。",
    back: "← ホームに戻る",
    h1: "プライバシーポリシー — WatchDive 事前登録",
    effectiveLabel: "発効日:",
    effectiveDate: "2026 年 10 月 18 日",
    intro1:
      "本プライバシーポリシーは、DIVEROID LTD（「当社」、「DIVEROID」）が、WatchDive 事前登録ページで今後の Kickstarter キャンペーン情報の受け取りにお申し込みいただいた際に、お客様の情報をどのように取り扱うかを説明するものです。",
    intro2:
      "このページはローンチへの関心を登録します。無料のメール登録は購入ではなく、支払いも受けません。任意の価格予約を選ぶと、Stripe hosted Checkout が今ちょうど USD $3 を請求します。この手数料は製品価格に加算され、製品価格から差し引かれません。有料の価格予約は、公開の先着100名に入るかどうかにかかわらず、ローンチ時に製品を USD $149 で購入できることを保証します。USD $149 は、後で購入を選んだときにだけ請求し、自動では請求しません。手数料と製品価格の合計は、適用される製品の送料と税金の前で USD $152 です。製品の送料または税金がかかる場合は、製品を購入する前に開示します。手数料の支払条件は利用規約にあります。",
    s1Title: "1. 当社について",
    s1Company: "会社: DIVEROID LTD（ブランド: DIVEROID）",
    s1Rep: "代表者: Jay Kim",
    s1Addr: "登記住所: Office 12146, 182-184 High Street North, East Ham, London, United Kingdom, E6 2JA",
    s1Reg: "会社番号: 16343651",
    s1Contact: "プライバシー窓口: help@diveroid.com",
    s2Title: "2. 収集する情報",
    s2Email:
      "メールアドレス（必須）— ご依頼の確認メールと、確認後の WatchDive ローンチ情報の送信のため。",
    s2Phone: "電話番号（任意）— VIP SMS ローンチ通知の受け取りを選んだ場合のみ。",
    s2Security:
      "セキュリティシグナル — 自動化された、または繰り返しのリクエストを制限するためにサーバーメモリ上で使う不正利用フラグと短命の鍵付きネットワークバケット。リード記録には、生の IP アドレス、ネットワークバケット、ブラウザーの完全な user-agent を保持しません。",
    s2Usage:
      "ページ計測 — 端末の種類（スマホ、タブレット、パソコン）、ブラウザのウィンドウサイズ、ページの言語、タイムゾーン、ホスティング側が IP アドレスから得た国レベルのコード、滞在時間、スクロールした深さ、各セクションが画面に表示されていた時間、そして登録ボタンのような名前のあるクリックと、その画面上のおおよその位置を記録します。参照元サイトのドメインと、リンクに付いたキャンペーンタグ（source・medium・campaign）も記録し、これらはそのブラウザタブの中だけで保たれるランダムなセッション識別子にまとめられます。EU/EEA、英国、スイスから、または国が判別できない場合は「許可する」を選んだときだけ動き、それ以外の地域では最初から動きます。ページ下部の「クッキー設定」からいつでも止められます。この記録には、メールアドレス、電話番号、IP アドレス、ブラウザのユーザーエージェント全文、入力した文字、正確な位置、推定した年齢や性別は含まれません。計測が許可された場合、再訪時に同じ画面を表示するため実験バージョンを最大30日間保存し、ランダムなセッション識別子と実験バージョンを新規登録情報に関連付けて、実際に保存・確認されたメールアドレスの件数を比較します。集計レポートにメールアドレスは含めません。Google Analytics 4、Google Ads、Meta ピクセル、Microsoft Clarity のヒートマップも、識別子が設定されている場合は同じルールに従います。サポートチャットと Vercel Web Analytics はページと一緒に読み込まれることがあります。登録と一緒に、任意のページ計測とは別に、大まかな国コードを保存することがあります。そのコードはホスティング側が IP アドレスから得て、そのコードがそのネットワーク由来であることと読み取った時刻も一緒に保存します。その信号を使えない場合、国は不明として保存します。その国コードと一緒に生の IP アドレスは保持しません。",
    s2NoPayment: "任意の価格予約 — 選んだ場合のみ。Stripe hosted Checkout がカードデータを処理し、今ちょうど USD $3 を請求します。当社のサーバーは、決済の識別子、決済状況、その支払いに適用される予約条件を保存します。カード番号の全体、セキュリティコード、その他のカード情報一式は保存しません。無料のメール登録では決済情報を収集しません。USD $3 の手数料は製品価格に加算され、製品価格から差し引かれません。有料の価格予約は、公開の先着100名に入るかどうかにかかわらず、ローンチ時に製品を USD $149 で購入できることを保証します。USD $149 は、後で購入を選んだときにだけ請求し、自動で請求せず、請求を予定せず、決済を承認しません。登録と一緒に保存する大まかな国コードは、任意のページ計測とは別であり、生の IP アドレスではありません。",
    s3Title: "3. 利用目的",
    s3Intro: "ご提供いただいた情報は次の目的で利用します:",
    s3Item1: "メールアドレスを管理していることを確認する 1 回限りのリンクの送信;",
    s3Item2: "WatchDive が Kickstarter でローンチした際の通知の送信;",
    s3Item3: "早割価格やローンチ関連情報の共有;",
    s3Item4: "フォームとメール配信サービスの不正利用からの保護;",
    s3Item5:
      "ページのどの部分が使われているかを把握し、改善するため（許可が必要な地域では、許可された場合のみ）。",
    s3Outro: "任意の価格予約を選んだ場合、決済の識別子、決済状況、予約条件を、その予約の管理に使います。無関係な目的でお客様の情報を利用することはありません。",
    s4Title: "4. 法的根拠",
    s4Body:
      "フォームの送信は、運用上の確認メールを依頼する行為です。ウェイトリストへの登録とローンチ情報受け取りへの同意は、確認リンクを使用した時点ではじめて完了します。マーケティング用とページ計測用のクッキーは、EU/EEA、英国、スイスから、または国が判別できない場合、「許可する」を選んだときだけ動きます（同意）。それ以外の地域では、広告の効果を測るという当社の正当な利益に基づいて最初から動き、ページ下部の「クッキー設定」からいつでも止められます。「今はしない」を選んだ場合や、ブラウザの Global Privacy Control 信号がある場合は、どの地域でも動きません。どのルールが適用されるかを記録する短期間の国クッキーと、選んだ言語でページを表示し続けるための言語設定クッキーを保存します。国クッキーに入るのは、ホスティング側が IP アドレスから得た国レベルのコードだけで、生の IP アドレスではありません。同意はいつでも撤回できます（第 7 条参照）。",
    s5Title: "5. 第三者提供と国外移転",
    s5Body:
      "このページの運営には次の処理者を利用します。任意の USD $3 価格予約では、Stripe が Stripe hosted Checkout を提供します。ホスティングと Web Analytics に Vercel、確認メールとお知らせメールに Resend、ウェイトリストの記録と、それとは別のページ計測の要約に Notion、そして当社のサポートチャットです。Google と Meta は、そのタグが設定され、お客様の計測がオンになっている場合だけ利用します（第 4 条参照）。SMS 配信事業者は、SMS 通知を選んだ場合だけ利用します。これらの提供者は、米国を含む韓国国外にデータを保存することがあります。サービスに必要なものだけを共有し、個人情報を販売することは決してありません。",
    s6Title: "6. 保存期間",
    s6Body:
      "ウェイトリストの情報は、WatchDive のローンチキャンペーンが終了するまで、または削除・配信停止のご依頼があるまで — いずれか早い方まで保持します。ページ計測の要約は最長 12 か月保持したのち削除します。削除のご依頼があれば、該当する記録を遅滞なく削除します。任意の予約手数料を支払った場合、その支払いの決済の識別子、決済状況、予約条件は、その予約を管理し、適用される法的・会計上の要件を満たすためだけに保管します。",
    s7Title: "7. お客様の権利",
    s7Intro: "いつでも次のことができます:",
    s7Item1: "当社が保有するご自身の情報の照会;",
    s7Item2: "訂正または削除の依頼;",
    s7Item3: "メール（当社からのメール内のリンク経由）または SMS の配信停止;",
    s7Item4: "同意の撤回。",
    s7Outro: "これらの権利を行使するには、help@diveroid.com までメールでご連絡ください。",
    s8Title: "8. 児童",
    s8Body:
      "このページは 14 歳未満の児童を対象としておらず、児童の情報を故意に収集することはありません。",
    s9Title: "9. ポリシーの変更",
    s9Body:
      "本プライバシーポリシーは随時更新されることがあります。最新版は常にこのページで確認でき、冒頭に発効日を表示します。",
    s10Title: "10. お問い合わせ",
    s10Body: "プライバシーに関するご質問は help@diveroid.com までメールでお寄せください。",
    footerLine: "DIVEROID LTD · 英国（イングランド）登記 · 会社番号 16343651",
  },
  terms: {
    metaTitle: "利用規約 — WatchDive",
    metaDescription: "DIVEROID LTD が運営する WatchDive 事前登録ページの利用規約。任意の USD $3 価格予約を含みます。",
    back: "← ホームに戻る",
    h1: "利用規約 — WatchDive 事前登録",
    effectiveLabel: "発効日:",
    effectiveDate: "2026 年 10 月 18 日",
    intro:
      "DIVEROID LTD（「当社」、「DIVEROID」）が運営する WatchDive 事前登録ページへようこそ。このページを利用し、登録し、または任意の価格予約手数料を支払うことで、以下の規約に同意したものとみなされます。",
    s1Title: "1. このページについて",
    s1Body:
      "このページでは、WatchDive への関心を登録し、今後の Kickstarter キャンペーン情報を受け取れます。無料のメール登録は購入ではなく、支払いを受けず、製品の予約でも特定価格の保証でもありません。別に、Stripe hosted Checkout で今ちょうど USD $3 を一度支払うと、任意の価格予約を選べます。この手数料は製品価格に加算され、製品価格から差し引かれません。有料の価格予約は、公開の先着100名に入るかどうかにかかわらず、ローンチ時に製品を USD $149 で購入できることを保証します。USD $149 は、後で購入を選んだときにだけ請求し、自動で請求せず、請求を予定せず、決済を承認しません。USD $3 の手数料と USD $149 の製品価格の合計は、適用される製品の送料と税金の前で USD $152 です。製品の送料または税金がかかる場合は、製品を購入する前に開示します。USD $3 の手数料は返金されません。ただし当社が製品のローンチを中止した場合は、その手数料を返金します。本規約は、適用される法律が制限を許さない権利を制限せず、その権利を放棄するよう求めません。",
    s2Title: "2. 事前公開情報",
    s2Body:
      "WatchDive はまだ開発中です。このページに表示される公開情報 — 機能、互換性、仕様、公開の早割価格、ローンチ日など — は情報提供のみを目的とし、Kickstarter キャンペーンの前または期間中に変更される可能性があります。無料のメール登録は製品の予約でも特定価格の保証でもありません。有料の価格予約は、公開の先着100名に入るかどうかにかかわらず、ローンチ時に製品を USD $149 で購入できることを保証します。",
    s3Title: "3. メールと SMS のお知らせ",
    s3Body:
      "フォームの送信は、確認リンクを含む運用メール 1 通を依頼する行為です。ウェイトリストへの登録と、ローンチおよびマーケティング情報の受け取りへの同意は、そのリンクを使用した時点で完了します。電話番号も入力した場合、その欄の横に記載された任意の SMS 通知に同意したことになります。マーケティングメール内のリンク、または当社への連絡により、いつでも配信を停止できます。データの取り扱いはプライバシーポリシーに記載しています。",
    s3PrivacyLink: "プライバシーポリシー",
    s4Title: "4. 知的財産",
    s4Body:
      "このページのすべてのコンテンツ — WatchDive と DIVEROID の名称、ロゴ、テキスト、画像、動画を含む — は、DIVEROID LTD またはそのライセンサーに帰属します。許可なく複製・再利用することはできません。",
    s5Title: "5. 免責事項",
    s5Body1:
      "WatchDive は、対応スマートウォッチと組み合わせて使うよう設計されたダイビング補助器具です。発売後も、正式なダイビングトレーニングと資格を置き換えるのではなく、補助することを目的としています。常にトレーニングの範囲内で潜り、安全なダイビング慣行に従ってください。",
    s5Body2:
      "このページは、いかなる種類の保証もなく「現状のまま」提供されます。当社は、このページの利用から生じるいかなる損害についても責任を負いません。 適用される法律が許さない範囲では、この制限は適用されません。本規約は、適用される法律があなたに残す権利を放棄するよう求めません。",
    s6Title: "6. 準拠法",
    s6Body: "本規約は大韓民国の法律に準拠します。",
    s7Title: "7. お問い合わせ",
    s7Body: "ご質問は help@diveroid.com までメールでお寄せください。",
    footerLine: "DIVEROID LTD · 英国（イングランド）登記 · 会社番号 16343651",
  },
};

const esLaunchDate = formatKickstarterLaunchDate("es");
const es: FrozenLandingMessages = {
  meta: {
    title: "WatchDive — tu smartwatch de siempre, bajo el agua",
    description:
      "Un sensor DIVEROID dentro de la carcasa mide la profundidad y la temperatura del agua, y tu Apple Watch o Galaxy Watch las muestra. Early bird por unos 140 € para los 100 primeros patrocinadores en Kickstarter.",
    ogTitle: "WatchDive — tu smartwatch de siempre, bajo el agua",
    ogDescription:
      "Un sensor DIVEROID dentro de la carcasa mide la profundidad y la temperatura del agua, y tu Apple Watch o Galaxy Watch las muestra. Early bird por unos 140 € para los 100 primeros patrocinadores en Kickstarter.",
    twitterTitle: "WatchDive — tu smartwatch de siempre, bajo el agua",
    twitterDescription:
      "Una carcasa con sensor DIVEROID para el Apple Watch o Galaxy Watch que ya llevas. Early bird por unos 140 € para los 100 primeros patrocinadores en Kickstarter.",
  },
  banner: {
    kicker: "Kickstarter",
    offer: "Early bird · 50 % dto.",
    joinCta: "Avísame",
  },
  cta: {
    label: "Avísame · 100 primeros a unos 140 €",
  },
  referral: {
    welcome: "Te ha invitado un amigo. Confirma tu correo y estaréis en la misma lista.",
    welcomeHighlight: "Te ha invitado un amigo",
    successTitle: "Ya estás en la lista.",
    successBody: "Te escribimos en cuanto WatchDive abra en Kickstarter.",
    buddyTitle: "Trae a tu compañero",
    buddyBody:
      "Pasa tu enlace a los buceadores con los que te metes al agua. Contamos a todo el que entra por él y, cuando abra la campaña, el enlace de Kickstarter te llega por correo.",
    joinedOne: "{count} buceador se ha unido con tu enlace",
    joinedOther: "{count} buceadores se han unido con tu enlace",
    copied: "Copiado",
    shareButton: "Enviar a tu compañero de buceo",
    shareText:
      "WatchDive es una carcasa con sensor DIVEROID para el Apple Watch o Galaxy Watch que ya llevo. El early bird ronda los 140 € para los 100 primeros patrocinadores en Kickstarter. Únete con mi enlace.",
  },
  gallery: {
    black: "Negro",
    white: "Blanco",
    blackAlt: "Carcasa WatchDive negra",
    whiteAlt: "Carcasa WatchDive blanca",
    label: "Elegir color",
  },
  inbox: {
    stepLabel: "Paso 2 de 2",
    action1: "Abre tu aplicación de correo",
    action2: "Pulsa el botón del correo",
    requirement:
      "Confirma tu correo para completar el registro y recibir los avisos de lanzamiento.",
    help: "¿No llega? Revisa Spam o Promociones. El enlace caduca en 24 horas.",
    countdown: "Reenviar en {seconds}s",

    title: "Revisa tu correo para terminar.",
    note: "Busca el asunto “Confirma tu correo para la lista de espera de WatchDive” y pulsa Confirmar mi correo. Mira en spam o promociones si no llega en un minuto. El enlace dura 24 horas y esta página se actualiza sola.",
    noteSubject: "“Confirma tu correo para la lista de espera de WatchDive”",
    noteButton: "Confirmar mi correo",
    resendIdle: "¿No te ha llegado? Reenviar",
    resendWait: "Podrás reenviar en un momento",
    resendBusy: "Enviando…",
    wrongAddress: "¿Dirección equivocada?",
    inAppHint: "Abre tu app de correo y busca WatchDive.",
    inAppHintHighlight: "WatchDive",
    openGmail: "Abrir Gmail",
    openOutlook: "Abrir Outlook",
    openYahoo: "Abrir Yahoo Mail",
    openNaver: "네이버 메일 열기",
    openDaum: "다음 메일 열기",
    providerYahoo: "¿Usas Yahoo o AOL Mail? Mira en Spam y pulsa “No es spam”.",
    providerApple:
      "¿Usas iCloud Mail? Mira en “Correo no deseado” y mueve el correo a la bandeja de entrada.",
    providerOutlook:
      "¿Usas Outlook o Hotmail? Mira en “Correo no deseado” y márcalo como “No es correo no deseado”.",
  },
  closed: {
    title: "La lista está llena",
  },
  server: {
    pending:
      "Si esta dirección puede recibir correo, el enlace de confirmación llegará enseguida. Ábrelo para terminar.",
    closed:
      `La lista de prelanzamiento está llena. WatchDive se lanza en Kickstarter el ${esLaunchDate}.`,
  },
  toasts: {
    resent: "Reenvío solicitado. Revisa tu correo.",
    error: "Algo ha fallado. Inténtalo de nuevo.",
  },
  form: {
    confirmRequired:
      "Confirma tu correo para completar el registro y recibir los avisos de lanzamiento.",
    emailPlaceholder: "tu@correo.com",
    phonePlaceholder: "Teléfono (opcional) — para un SMS el día que abra",
    saving: "Guardando…",
    smsConsent:
      "Avisadme por SMS cuando abra WatchDive en Kickstarter. Es opcional: tu registro por correo funciona igual sin esto.",
    step1: "Escribe tu correo",
    step2: "Confirma tu correo",
    step3: "Aviso 1 día y 1 hora antes",
    queued: "Aún está cargando. Tu registro se enviará solo en un momento.",
  },
  heroProof: {
    readAll: "Lee las {count} reseñas beta · algunas traducidas ↓",
  },
  usp: {
    label: "Por qué WatchDive",
    compatTitle: "Funciona con el smartwatch que ya tienes",
    compatBody: "Apple Watch, salvo Ultra (más adelante) · Galaxy Watch4–9",
    compatLink: "Comprueba tu modelo",
    priceTitle: "{price} para los 100 primeros",
    priceBody: `Precio público: {was}. En Kickstarter el ${esLaunchDate}.`,
    wristTitle: "Profundidad, tiempo y temperatura en la muñeca",
    wristBody:
      "Prueba de resistencia al agua de la carcasa a 60 m completada. Buceo y apnea. Tus inmersiones, en la app DIVEROID.",
  },
  media: {
    play: "Reproducir vídeo",
  },
  hero: {
    badge: "Kickstarter",
    h1: "WatchDive convierte tu smartwatch en un ordenador de buceo.",
    h1Highlight: "ordenador de buceo",
    sub: "Mete el Apple Watch o Galaxy Watch que ya llevas en la carcasa: su sensor DIVEROID mide la profundidad y la temperatura del agua. Sin un segundo ordenador de buceo que comprar ni aprender.",
    priceLine:
      `Early bird por unos 140 € para los 100 primeros en Kickstarter. Lanzamiento el ${esLaunchDate}.`,
    backgroundAlt: "Buceador explorando un arrecife de coral lleno de vida",
    sideImageAlt:
      "WatchDive en la muñeca de un buceador sobre un arrecife de coral, con la profundidad y el tiempo de inmersión en pantalla",
    stat1Label: "Carcasa · 60 m",
    stat1Desc: "Prueba de resistencia al agua completada",
    stat2Label: "Buceo + Apnea",
    stat2Desc: "Dos modos",
    stat3Label: "unos 140 €",
    stat3Desc: "Los 100 primeros · 50 % dto.",
    wasPrice: "unos 280 €",
    nowPrice: "unos 140 €",
    offBadge: "50 % dto.",
    offNote: "solo los 100 primeros al abrir",
    gift: "Y luego pasa tu enlace al buceador con el que te metes al agua.",
    trust1: "Deja tu correo. Te escribimos el día que abra.",
    trust2:
      "Un aviso el día antes y otro una hora antes. En Kickstarter, los 100 primeros pagan unos 140 €.",
    backedBy: "NVIDIA Inception, AWS",
    featuredBy: "Anuncio de Samsung",
    nvidiaAlt: "NVIDIA Inception",
    awsAlt: "Amazon Web Services",
    samsungAlt: "Samsung",
    promiseKicker: "WatchDive",
    promiseText: "Profundidad, tiempo y temperatura. En el smartwatch que ya llevas.",
    cardKicker: "Kickstarter",
    cardHeadline: "Profundidad. Tiempo. Sin deco.",
    cardFrom: "Los 100 primeros",
    cardPrice: "unos 140 €",
  },
  value: {
    kicker: "Por qué WatchDive",
    h2: "Unos 140 € para los 100 primeros.",
    imageAlt: "WatchDive en la muñeca bajo el agua",
    overlayKicker: "En la muñeca",
    overlayText: "La carcasa y su sensor, sobre el smartwatch que ya llevas.",
    lead: "Quédate con tu smartwatch. Añade la carcasa. La inmersión acaba en la app.",
    card1Title: "El smartwatch que ya tienes",
    card1Copy: "Un Apple Watch o Galaxy Watch compatible. Ningún aparato nuevo que aprender.",
    card2Title: "Un bulto menos",
    card2Copy: "Una carcasa, un smartwatch que ya conoces y una app.",
    card3Title: "Mide la carcasa",
    card3Copy:
      "Los sensores de presión y de temperatura del agua envían cada lectura al smartwatch por Bluetooth.",
    card4Title: "La bitácora se escribe sola",
    card4Copy:
      "Al salir a superficie, el perfil de la inmersión se sincroniza con la app y queda en tu bitácora.",
  },
  functions: {
    kicker: "En la muñeca",
    h2: "Los números que miras bajo el agua.",
    sub: "Profundidad, tiempo de inmersión, temperatura del agua, ascenso, parada de seguridad y curva de seguridad. Una sola pantalla.",
    videoAria: "Funciones de WatchDive en acción",
    item1Title: "Una pantalla",
    item1Body: "Profundidad, tiempo de inmersión y temperatura del agua, donde ya mira tu ojo.",
    item2Title: "Curva de seguridad",
    item2Body: "El tiempo sin descompresión, en la muñeca durante toda la inmersión.",
    item3Title: "Parada de seguridad y ascenso",
    item3Body: "Te avisa de la parada de seguridad y te alerta si subes demasiado rápido.",
    item4Title: "Buceo. Apnea.",
    item4Body: "Cambias de modo en la app WatchDive.",
  },
  how: {
    kicker: "Cómo funciona",
    h2: "Tres pasos.",
    step1Title: "Monta el smartwatch",
    step1Body:
      "Antes de entrar, coloca un Apple Watch o Galaxy Watch compatible dentro de la carcasa.",
    step1Alt: "Manos colocando un smartwatch en la carcasa WatchDive",
    step2Title: "La carcasa mide",
    step2Body:
      "Durante la inmersión, los sensores de presión y de temperatura del agua envían las lecturas a la app del smartwatch por Bluetooth.",
    step2Alt: "WatchDive en la muñeca de un buceador en la piscina",
    step3Title: "Sincroniza en superficie",
    step3Body: "El perfil de la inmersión pasa a la app. Lo lees en tu bitácora.",
    step3Alt: "Buceador revisando su bitácora en la app conectada junto a la piscina",
  },
  app: {
    kicker: "App · DIVEROID 3.0",
    h2: "Guardado al salir a superficie.",
    lead: "WatchDive se sincroniza con la DIVEROID App 3.0. La bitácora se escribe sola, tus vídeos llevan encima los datos de la inmersión y los puntos cercanos están en la misma app.",
    leadHighlight: "DIVEROID App 3.0",
    tab1: "Auto",
    tab1Desc: "Bitácora y galería",
    screen1Title: "Bitácora y galería automáticas",
    screen1Body: "Cada inmersión, con su perfil de profundidad y tus fotos.",
    tab2: "Vídeo",
    tab2Desc: "Vídeo con datos",
    screen2Title: "Comparte con los datos encima",
    screen2Body: "Profundidad, tiempo y lugar, sobre tus imágenes.",
    tab3: "Puntos",
    tab3Desc: "Descubrir y valorar",
    screen3Title: "Puntos de buceo cerca de ti",
    screen3Body: "Qué hay cerca y cómo están las condiciones.",
    showAria: "Mostrar {title}",
    gotoAria: "Ir a {title}",
    prevAria: "Anterior",
    nextAria: "Siguiente",
  },
  reviews: {
    kicker: "Beta",
    h2: "{count} beta testers nos han escrito",
    sub: "Aviso de traducción: algunas reseñas se han traducido para que se lean mejor, así que el tono o ciertos matices pueden diferir del original.",
    disclosure:
      "Mostramos {published} de {total}. El resto menciona detalles del producto que aún no hemos terminado de comprobar, así que los dejamos fuera hasta entonces.",
    countryUS: "Estados Unidos",
    countryUK: "Reino Unido",
    countryKR: "Corea del Sur",
    countrySG: "Singapur",
  },
  compat: {
    kicker: "Compatibilidad",
    h2: "Carcasa + App en este lanzamiento. Solo App, más adelante.",
    lead: "Este lanzamiento usa el sensor DIVEROID de presión y temperatura del agua que va dentro de la carcasa. Solo App es otra vía y no entra en este lanzamiento.",
    housingBadge: "En este lanzamiento",
    housingTitle: "Carcasa + App",
    housingLead: "Un sensor DIVEROID para los smartwatches de este lanzamiento.",
    housingBody:
      "El smartwatch no necesita sensor propio. Va dentro de la carcasa, y allí el sensor DIVEROID mide la presión y la temperatura del agua para la app.",
    housingModel1: "Todos los demás modelos de Apple Watch",
    housingModel2: "Galaxy Watch4, Galaxy Watch4 Classic, Galaxy Watch5, Galaxy Watch5 Pro",
    housingModel3:
      "Galaxy Watch6, Galaxy Watch6 Classic, Galaxy Watch FE, Galaxy Watch7, Galaxy Watch Ultra",
    housingModel4: "Galaxy Watch8, Galaxy Watch8 Classic, Galaxy Watch9",
    housingAlt: "Carcasa estanca WatchDive",
    appOnlyTitle: "Solo App · Más adelante",
    appOnlyBody:
      "No entra en este lanzamiento. Está previsto para los pocos smartwatches que ya miden profundidad y temperatura del agua.",
    appOnlyModel1: "Apple Watch Ultra",
    appOnlyModel2: "Apple Watch Ultra 2, Apple Watch Ultra 3",
    appOnlyModel3: "Galaxy Watch Ultra2",
    watchScreenAlt: "App WatchDive funcionando en un smartwatch",
    footnote:
      "Seguimos comprobando más modelos para Carcasa + App. Apúntate y te mandamos la lista definitiva cuando abra.",
  },
  cameras: {
    kicker: "También con cámaras de acción",
    h3: "Tu cámara de acción, también.",
    lead: "GoPro, Insta360, Canon y más. Las imágenes y la bitácora acaban en la misma app.",
    chipMore: "y más",
    videoAria: "Emparejamiento de cámara de acción y bitácora automática en la app conectada",
  },
  safety: {
    kicker: "En el agua",
    h2: "Probado en el agua, con los límites por escrito.",
    point1Title: "Carcasa WatchDive · prueba de resistencia al agua a 60 m completada",
    point1Body: "La carcasa WatchDive completó una prueba de resistencia al agua a 60 m.",
    point2Title: "Pruebas beta en el mar completadas",
    point2Body: "Completamos las pruebas beta del producto en inmersiones reales en el mar.",
    point3Title: "La presión y la temperatura se miden en la carcasa",
    point3Body:
      "Los sensores integrados de presión y de temperatura del agua envían las lecturas a la app del smartwatch por Bluetooth.",
    disclaimer:
      "WatchDive es una ayuda al buceo y no sustituye a la formación. Bucea dentro de tu certificación y de tus límites y sigue los procedimientos de seguridad habituales.",
  },
  offer: {
    imageAlt: "Carcasa WatchDive junto a la piscina",
    kicker: "Los 100 primeros · 50 % dto.",
    headline: "De unos 280 € a unos 140 € — 50 % de descuento.",
    headlineStrike: "unos 280 €",
    headlineNew: "unos 140 €",
    lead: "Regístrate y entérate primero del día que WatchDive abre en Kickstarter. El precio público rondará los 280 € y el early bird para los 100 primeros, los 140 €. Los importes en euros son orientativos; prevalecerá el que muestre Kickstarter.",
    leadHighlight: "entérate primero",
  },
  creds: {
    heading: "El equipo",
    nvidiaAlt: "Insignia de miembro del programa NVIDIA Inception",
    nvidiaTitle: "Miembro de NVIDIA Inception",
    nvidiaBody:
      "El programa de NVIDIA para startups que construyen con IA y computación acelerada.",
    awsAlt: "Logotipo de Amazon Web Services",
    awsTitle: "Con tecnología de AWS",
    awsBody: "Nuestra app y los datos de buceo funcionan sobre Amazon Web Services.",
    samsungAlt: "Equipo de buceo DIVEROID aparecido en una campaña de Samsung",
    samsungFeatured: "En un anuncio de Samsung",
    samsungLogoAlt: "Samsung",
    samsungBody: "Nuestro equipo de buceo apareció en un anuncio de smartphones de Samsung.",
  },
  faq: {
    kicker: "Preguntas",
    h2: "Preguntas y respuestas.",
    q1: "¿WatchDive es un ordenador de buceo?",
    a1: "Sí. WatchDive convierte tu smartwatch en un ordenador de buceo. Ofrece indicaciones de descompresión (deco) y una brújula, y utiliza un algoritmo de descompresión basado en Bühlmann. La profundidad de uso recomendada es de 40 m y la profundidad máxima de resistencia al agua es de 60 m.",
    q2: "¿Hasta qué profundidad puedo usar WatchDive?",
    a2: "La carcasa WatchDive ha completado una prueba de resistencia al agua a 60 m. No es una certificación independiente ni una promesa para cualquier entorno. Bucea dentro de tu formación y de las condiciones del día.",
    q3: "¿Muestra la parada de seguridad y el tiempo sin descompresión?",
    a3: "Sí. Parada de seguridad, alerta de velocidad de ascenso, profundidad, tiempo de inmersión, temperatura del agua y tiempo sin descompresión.",
    q4: "¿Sirve para apnea?",
    a4: "Sí. Buceo con botella y apnea.",
    q5: "¿Cuándo abre Kickstarter?",
    a5: `Lanzamiento en Kickstarter el ${esLaunchDate}. Déjanos tu correo y te enviamos el enlace en cuanto esté en marcha.`,
    q6: "¿Funcionará con mi smartwatch?",
    a6: "En este lanzamiento: Carcasa + App admite todos los demás modelos de Apple Watch y estos smartwatches Samsung: Galaxy Watch4, Galaxy Watch4 Classic, Galaxy Watch5, Galaxy Watch5 Pro, Galaxy Watch6, Galaxy Watch6 Classic, Galaxy Watch FE, Galaxy Watch7, Galaxy Watch Ultra, Galaxy Watch8, Galaxy Watch8 Classic y Galaxy Watch9. La carcasa WatchDive usa con la app su sensor DIVEROID de presión y temperatura del agua. Más adelante, y no entra en este lanzamiento: Solo App está previsto para Apple Watch Ultra, Apple Watch Ultra 2, Apple Watch Ultra 3 y Galaxy Watch Ultra2, que llevan sensores propios de profundidad (presión) y de temperatura del agua.",
    q7: "¿Cómo funciona?",
    a7: "La carcasa mide la presión y la temperatura del agua. Bluetooth lleva las lecturas a la app de tu smartwatch.",
    q8: "¿Cuánto dura la batería y se puede cambiar?",
    a8: "La garantía de la batería cubre dos años o 1.000 inmersiones, lo que ocurra primero. Después, un centro de servicio autorizado de WatchDive puede cambiar una batería gastada con un coste adicional.",
  },
  footer: {
    brand: "WatchDive",
    legal:
      "© {year} WatchDive · operado por DIVEROID LTD (n.º de compañía 16343651, registrada en Inglaterra). Muy pronto en Kickstarter.",
    terms: "Términos",
    privacy: "Política de privacidad",
    nvidiaTrademark:
      "© {year} NVIDIA, el logotipo de NVIDIA y NVIDIA Inception son marcas y/o marcas registradas de NVIDIA Corporation en EE. UU. y otros países.",
  },
  countdown: {
    launched: "La campaña de Kickstarter está abriendo ahora.",
    opens: `Lanzamiento en Kickstarter el ${esLaunchDate}`,
    ariaPending: "Tiempo hasta el lanzamiento en Kickstarter",
    ariaLive:
      "{days} días, {hours} horas, {minutes} minutos y {seconds} segundos para el lanzamiento en Kickstarter",
    days: "Días",
    hrs: "Hrs",
    min: "Min",
    sec: "Seg",
  },
  progress: {
    countLine: "{total} / {cap} buceadores",
    closedLabel: "Lista cerrada",
    spotsLeft: "Quedan {remaining} plazas",
    capNote: "La lista se para en {cap} buceadores y se cierra cuando se llena.",
    aria: "Plazas ocupadas de la lista de prelanzamiento",
  },
  verify: {
    metaTitle: "Confirma tu correo — WatchDive",
    metaDescription: "Confirma el correo de tu lista de WatchDive.",
    back: "← WatchDive",
    confirmingTitle: "Confirmando tu correo…",
    confirmingBody: "Un momento mientras confirmamos esta dirección.",
    waitingTitle: "Confirma tu correo",
    waitingBody: "Todavía no hay nada confirmado. Pulsa el botón para terminar.",
    confirmButton: "Confirmar mi correo",
    verifiedTitle: "Tu correo está confirmado",
    verifiedBody:
      `Si has elegido recibir novedades de WatchDive por correo, te enviaremos el enlace de Kickstarter cuando comience la campaña el ${esLaunchDate}.`,
    buddyTitle: "Trae a tu compañero",
    buddyBody: "Pasa tu enlace a los buceadores con los que te metes al agua.",
    backHome: "Volver a WatchDive",
    expiredTitle: "Este enlace ha caducado",
    expiredBody:
      "Los enlaces de confirmación duran 24 horas. Vuelve a la página de WatchDive y envía el formulario otra vez para recibir uno nuevo.",
    invalidTitle: "Este enlace no es válido",
    invalidBody:
      "Puede que un correo de confirmación más reciente lo haya sustituido. Vuelve a la página de WatchDive y envía el formulario otra vez.",
    missingTitle: "Esta página se abrió sin el código de confirmación",
    missingBody:
      "Vuelve a abrir el correo de confirmación y pulsa el botón. El código va en ese enlace; esta página no lo tiene sola.",
    errorTitle: "Ahora mismo no podemos confirmar",
    errorBody: "Tu enlace sigue siendo válido. Inténtalo de nuevo.",
    tryAgain: "Reintentar",
    footerPrivacy: "Privacidad",
    footerTerms: "Términos",
  },
  errors: {
    notFoundHeading: "Página no encontrada",
    notFoundBody: "La página que buscas no existe o se ha movido.",
    goHome: "Ir al inicio",
    errorTitle: "Esta página no se ha cargado",
    errorBody: "Ha fallado algo de nuestro lado. Puedes actualizar o volver al inicio.",
    tryAgain: "Reintentar",
  },
  privacy: {
    metaTitle: "Política de privacidad — WatchDive",
    metaDescription:
      "Cómo trata DIVEROID LTD tu información cuando te registras, eliges la reserva de precio opcional de USD $3 y la medición opcional de la página de prelanzamiento de WatchDive.",
    back: "← Volver al inicio",
    h1: "Política de privacidad — Prelanzamiento de WatchDive",
    effectiveLabel: "Fecha de entrada en vigor:",
    effectiveDate: "18 de octubre de 2026",
    intro1:
      'Esta Política de privacidad explica cómo DIVEROID LTD ("nosotros", "DIVEROID") trata tu información cuando te registras en la página de prelanzamiento de WatchDive para recibir novedades sobre nuestra próxima campaña de Kickstarter.',
    intro2:
      "Esta página recoge el interés en el lanzamiento. Un registro gratuito por email no es una compra y no cobra ningún pago. Si eliges la reserva de precio opcional, Stripe hosted Checkout cobra exactamente USD $3 ahora. La comisión se suma al precio del producto y no se deduce de él. La reserva de precio de pago garantiza que puedes comprar el producto por USD $149 en el lanzamiento, estés o no entre los 100 primeros públicos. Cobramos USD $149 más adelante solo cuando eliges comprar, y no lo cobramos automáticamente. La comisión y el precio del producto juntos son USD $152 antes de cualquier envío o impuesto del producto que se aplique. Si se aplican envío o impuestos del producto, los indicamos antes de que compres el producto. Las condiciones de pago de la comisión están en los Términos de uso.",
    s1Title: "1. Quiénes somos",
    s1Company: "Empresa: DIVEROID LTD (marca: DIVEROID)",
    s1Rep: "Representante: Jay Kim",
    s1Addr: "Domicilio social: Office 12146, 182-184 High Street North, East Ham, London, United Kingdom, E6 2JA",
    s1Reg: "N.º de empresa: 16343651",
    s1Contact: "Contacto de privacidad: help@diveroid.com",
    s2Title: "2. Qué recopilamos",
    s2Email:
      "Dirección de email (obligatoria) — para enviar la confirmación que solicitas y, tras confirmar, las novedades del lanzamiento de WatchDive.",
    s2Phone:
      "Número de teléfono (opcional) — solo si eliges recibir una alerta VIP por SMS en el lanzamiento.",
    s2Security:
      "Señales de seguridad — indicadores de abuso y un bucket de red cifrado y de corta vida usado en la memoria del servidor para limitar solicitudes automatizadas o repetidas. No conservamos la dirección IP en bruto, el bucket de red ni el user-agent completo del navegador en el registro del lead.",
    s2Usage:
      "Medición de la página — tipo de dispositivo (teléfono, tableta u ordenador), tamaño de la ventana del navegador, idioma de la página, zona horaria, un código de país aproximado derivado de la dirección IP por la red de alojamiento, tiempo en la página, hasta dónde te desplazas, cuánto tiempo estuvo cada sección en pantalla y clics con nombre, como el botón de registro, con su posición aproximada en la pantalla. También registra el dominio del sitio desde el que llegas y las etiquetas de campaña del enlace (source, medium y campaign), agrupados bajo un identificador de sesión aleatorio que solo se conserva en esa pestaña del navegador. En la UE/EEE, el Reino Unido y Suiza, o cuando no podemos saber tu país, solo funciona después de que elijas Permitir; en el resto funciona por defecto y puedes desactivarla desde Cookies, al pie de la página. Este registro no incluye tu email, tu número de teléfono, tu dirección IP, el agente de usuario completo del navegador, el texto que escribes, tu ubicación precisa ni una edad o un género inferidos. Cuando la medición está permitida, guardamos la versión del experimento hasta 30 días para mostrarte la misma versión al volver y vinculamos el identificador de sesión y la variante al nuevo registro, para comparar correos guardados y confirmados. El informe agregado no incluye direcciones de correo. Cuando sus identificadores están configurados, Google Analytics 4, Google Ads, el píxel de Meta y los mapas de calor de Microsoft Clarity siguen la misma regla. El chat de soporte y Vercel Web Analytics pueden cargarse con la página. Con tu registro puede guardarse un código de país aproximado, por separado de la medición opcional de la página. Lo deriva la red de alojamiento a partir de la dirección IP, junto con el hecho de que el código proviene de esa red y el momento en que se leyó. Si esa señal no se puede usar, el país se guarda como desconocido. No conservamos la dirección IP en bruto junto con ese código de país.",
    s2NoPayment: "Reserva de precio opcional — solo si la eliges. Stripe hosted Checkout procesa los datos de tu tarjeta y cobra exactamente USD $3 ahora. Nuestro servidor guarda identificadores de pago, el estado del pago y las condiciones de la reserva que se aplican a ese pago. No guardamos el número completo de la tarjeta, el código de seguridad ni el resto de los datos completos de la tarjeta. Un registro gratuito por email no recoge datos de pago. La comisión de USD $3 se suma al precio del producto y no se deduce de él. La reserva de precio de pago garantiza que puedes comprar el producto por USD $149 en el lanzamiento, estés o no entre los 100 primeros públicos. Cobramos USD $149 más adelante solo cuando eliges comprar, y no lo cobramos, programamos ni autorizamos automáticamente. Un código de país aproximado guardado con un registro es distinto de la medición opcional de la página y no es una dirección IP en bruto.",
    s3Title: "3. Para qué la usamos",
    s3Intro: "Usamos la información que proporcionas para:",
    s3Item1: "enviar un enlace de un solo uso que confirme que controlas la dirección de email;",
    s3Item2: "notificarte cuando WatchDive se lance en Kickstarter;",
    s3Item3: "compartir el precio early bird y novedades relacionadas con el lanzamiento;",
    s3Item4: "proteger el formulario y nuestro servicio de envío de email frente a abusos;",
    s3Item5:
      "ver qué partes de la página se usan para poder mejorarla (después de que permitas la medición, donde se requiere Permitir).",
    s3Outro: "Si eliges la reserva de precio opcional, usamos los identificadores de pago, el estado del pago y las condiciones de la reserva para administrar esa reserva. No usaremos tu información para fines no relacionados.",
    s4Title: "4. Base legal",
    s4Body:
      "Enviar el formulario solicita un email operativo de confirmación. Tu registro en la lista de espera y tu consentimiento para recibir novedades del lanzamiento se completan solo después de que uses el enlace de confirmación. Cookies de marketing y de medición: en la UE/EEE, el Reino Unido y Suiza, o cuando no podemos saber tu país, solo funcionan después de que elijas Permitir (consentimiento). En el resto funcionan por defecto, sobre la base de nuestro interés legítimo en medir nuestra publicidad, y puedes desactivarlas en cualquier momento desde Cookies, al pie de la página. Ahora no, o una señal Global Privacy Control del navegador, las mantiene desactivadas en todas partes. Una cookie de país de corta duración registra cuál de estas reglas se aplica. Esa cookie guarda un código de país aproximado derivado de la dirección IP por la red de alojamiento, no la dirección IP en bruto. Una cookie de idioma mantiene la página en el idioma que elegiste. Puedes retirar tu consentimiento en cualquier momento (ver Sección 7).",
    s5Title: "5. Compartición y transferencia internacional",
    s5Body:
      "Usamos encargados del tratamiento para operar esta página: Stripe, que ofrece Stripe hosted Checkout para la reserva de precio opcional de USD $3, Vercel para el alojamiento y Web Analytics, Resend para los emails de confirmación y de novedades, Notion para los registros de la lista de espera y, por separado, los resúmenes de medición de la página, nuestro propio chat de soporte, y Google y Meta solo cuando esas etiquetas están activadas y la medición está activa para ti (ver Sección 4). Solo usamos un proveedor de SMS si eliges recibir un aviso por mensaje de texto. Estos proveedores pueden almacenar datos fuera de Corea, incluido Estados Unidos. Solo compartimos lo que cada servicio necesita y nunca vendemos tu información personal.",
    s6Title: "6. Cuánto tiempo la conservamos",
    s6Body:
      "Conservamos los datos de la lista de espera hasta que termine la campaña de lanzamiento de WatchDive o hasta que nos pidas eliminarlos o darte de baja, lo que ocurra primero. Los resúmenes de medición de la página se conservan hasta 12 meses y después se eliminan. Tras una solicitud de eliminación, borramos los registros correspondientes sin demora indebida. Si pagas la comisión opcional de reserva, conservamos los identificadores de pago, el estado del pago y las condiciones de la reserva de ese pago solo para administrar la reserva y para cumplir los requisitos legales y contables aplicables.",
    s7Title: "7. Tus derechos",
    s7Intro: "Puedes en cualquier momento:",
    s7Item1: "preguntar qué información tenemos sobre ti;",
    s7Item2: "pedirnos corregirla o eliminarla;",
    s7Item3:
      "darte de baja de los emails (con el enlace de cualquier email que enviemos) o del SMS;",
    s7Item4: "retirar tu consentimiento.",
    s7Outro: "Para ejercer cualquiera de estos derechos, escribe a help@diveroid.com.",
    s8Title: "8. Menores",
    s8Body:
      "Esta página no está dirigida a menores de 14 años y no recopilamos información suya a sabiendas.",
    s9Title: "9. Cambios en esta política",
    s9Body:
      "Podemos actualizar esta Política de privacidad de vez en cuando. La versión más reciente estará siempre disponible en esta página, con la fecha de entrada en vigor arriba.",
    s10Title: "10. Contacto",
    s10Body: "¿Preguntas sobre tu privacidad? Escribe a help@diveroid.com.",
    footerLine: "DIVEROID LTD · Registrada en Inglaterra · N.º de empresa 16343651",
  },
  terms: {
    metaTitle: "Términos de uso — WatchDive",
    metaDescription:
      "Términos de uso de la página de prelanzamiento de WatchDive, operada por DIVEROID LTD, incluida la reserva de precio opcional de USD $3.",
    back: "← Volver al inicio",
    h1: "Términos de uso — Prelanzamiento de WatchDive",
    effectiveLabel: "Fecha de entrada en vigor:",
    effectiveDate: "18 de octubre de 2026",
    intro:
      'Bienvenido a la página de prelanzamiento de WatchDive, operada por DIVEROID LTD ("nosotros", "DIVEROID"). Al usar esta página, al registrarte y, si la eliges, al pagar la comisión opcional de reserva de precio, aceptas los siguientes términos.',
    s1Title: "1. Qué es esta página",
    s1Body:
      "Esta página te permite registrar tu interés en WatchDive y recibir novedades sobre nuestra próxima campaña de Kickstarter. Un registro gratuito por email no es una compra, no cobra ningún pago, no reserva una unidad y no garantiza un precio. Por separado puedes elegir una reserva de precio opcional pagando exactamente USD $3 ahora mediante Stripe hosted Checkout. Esa comisión se suma al precio del producto y no se deduce de él. La reserva de precio de pago garantiza que puedes comprar el producto por USD $149 en el lanzamiento, estés o no entre los 100 primeros públicos. Cobramos USD $149 más adelante solo cuando eliges comprar, y no lo cobramos, programamos ni autorizamos automáticamente. La comisión de USD $3 y el precio del producto de USD $149 juntos son USD $152 antes de cualquier envío o impuesto del producto que se aplique. Si se aplican envío o impuestos del producto, los indicamos antes de que compres el producto. La comisión de USD $3 no es reembolsable, salvo si cancelamos el lanzamiento del producto, en cuyo caso devolvemos la comisión. Nada en estos términos limita un derecho que la ley aplicable no nos permite limitar, y estos términos no te exigen renunciar a ese derecho.",
    s2Title: "2. Información de prelanzamiento",
    s2Body:
      "WatchDive sigue en desarrollo. Los datos públicos mostrados en esta página — incluidas funciones, compatibilidad, especificaciones, el precio early bird público y la fecha de lanzamiento — se ofrecen solo a título informativo y pueden cambiar antes o durante la campaña de Kickstarter. Un registro gratuito por email no reserva una unidad ni garantiza un precio concreto. La reserva de precio de pago garantiza que puedes comprar el producto por USD $149 en el lanzamiento, estés o no entre los 100 primeros públicos.",
    s3Title: "3. Novedades por email y SMS",
    s3Body:
      "Enviar el formulario solicita un único email operativo con un enlace de confirmación. Tu registro en la lista de espera y tu aceptación de recibir novedades de lanzamiento y marketing se completan solo cuando usas ese enlace. Si además proporcionas un número de teléfono, aceptas el aviso opcional por SMS descrito junto a ese campo. Puedes darte de baja del marketing en cualquier momento con el enlace de un email de marketing o contactándonos. Cómo tratamos tus datos se describe en nuestra Política de privacidad.",
    s3PrivacyLink: "Política de privacidad",
    s4Title: "4. Propiedad intelectual",
    s4Body:
      "Todo el contenido de esta página — incluidos los nombres WatchDive y DIVEROID, logotipos, textos, imágenes y vídeos — pertenece a DIVEROID LTD o a sus licenciantes. No puedes copiarlo ni reutilizarlo sin nuestro permiso.",
    s5Title: "5. Descargo de responsabilidad",
    s5Body1:
      "WatchDive es una ayuda al buceo diseñada para funcionar con un smartwatch compatible. Cuando se lance, está pensado para apoyar — no reemplazar — la formación de buceo adecuada y la certificación. Bucea siempre dentro de tu formación y sigue prácticas de buceo seguras.",
    s5Body2:
      'Esta página se ofrece "tal cual", sin garantías de ningún tipo. No somos responsables de ningún daño derivado de tu uso de esta página. Este límite no se aplica donde la ley aplicable no lo permite, y estos términos no te exigen renunciar a un derecho que la ley aplicable te conserva.',
    s6Title: "6. Ley aplicable",
    s6Body: "Estos términos se rigen por las leyes de la República de Corea.",
    s7Title: "7. Contacto",
    s7Body: "¿Preguntas? Escribe a help@diveroid.com.",
    footerLine: "DIVEROID LTD · Registrada en Inglaterra · N.º de empresa 16343651",
  },
};

const frLaunchDate = formatKickstarterLaunchDate("fr");
const fr: FrozenLandingMessages = {
  meta: {
    title: "WatchDive — votre montre connectée, sous l’eau",
    description:
      "Un capteur DIVEROID, dans le caisson, mesure la profondeur et la température de l’eau ; votre Apple Watch ou Galaxy Watch les affiche. Early bird à environ 140 € pour les 100 premiers contributeurs Kickstarter.",
    ogTitle: "WatchDive — votre montre connectée, sous l’eau",
    ogDescription:
      "Un capteur DIVEROID, dans le caisson, mesure la profondeur et la température de l’eau ; votre Apple Watch ou Galaxy Watch les affiche. Early bird à environ 140 € pour les 100 premiers contributeurs Kickstarter.",
    twitterTitle: "WatchDive — votre montre connectée, sous l’eau",
    twitterDescription:
      "Un caisson à capteur DIVEROID pour l’Apple Watch ou la Galaxy Watch que vous portez déjà. Early bird à environ 140 € pour les 100 premiers contributeurs Kickstarter.",
  },
  banner: {
    kicker: "Kickstarter",
    offer: "Early bird · −50 %",
    joinCta: "Me prévenir",
  },
  cta: {
    label: "Me prévenir · env. 140 € aux 100 premiers",
  },
  referral: {
    welcome: "Un ami vous a invité. Confirmez votre e-mail pour le rejoindre sur la liste.",
    welcomeHighlight: "Un ami vous a invité",
    successTitle: "Vous êtes sur la liste.",
    successBody: "Nous vous écrivons dès l’ouverture de WatchDive sur Kickstarter.",
    buddyTitle: "Invitez votre binôme",
    buddyBody:
      "Transmettez votre lien aux plongeurs avec qui vous descendez. Chaque inscription passée par ce lien est comptée, et le lien Kickstarter vous parvient dès l’ouverture de la campagne.",
    joinedOne: "{count} plongeur a rejoint via votre lien",
    joinedOther: "{count} plongeurs ont rejoint via votre lien",
    copied: "Copié",
    shareButton: "Envoyer à votre binôme",
    shareText:
      "WatchDive, c’est un caisson à capteur DIVEROID pour l’Apple Watch ou la Galaxy Watch que je porte déjà. L’early bird est à environ 140 € pour les 100 premiers contributeurs Kickstarter. Rejoignez la liste avec mon lien.",
  },
  gallery: {
    black: "Noir",
    white: "Blanc",
    blackAlt: "Boîtier WatchDive noir",
    whiteAlt: "Boîtier WatchDive blanc",
    label: "Choisir une couleur",
  },
  inbox: {
    stepLabel: "Étape 2 sur 2",
    action1: "Ouvrez votre messagerie",
    action2: "Appuyez sur le bouton dans l’e-mail",
    requirement:
      "Confirmez votre e-mail pour terminer l’inscription et recevoir les annonces du lancement.",
    help: "Rien reçu ? Vérifiez les spams ou l’onglet Promotions. Le lien expire après 24 heures.",
    countdown: "Renvoyer dans {seconds}s",

    title: "Vérifiez vos e-mails pour terminer.",
    note: "Cherchez l’objet « Confirmez votre adresse e-mail pour la liste d’attente WatchDive » et appuyez sur Confirmer mon adresse. Regardez dans les spams ou l’onglet Promotions s’il n’arrive pas dans la minute. Le lien est valable 24 heures et cette page se met à jour toute seule.",
    noteSubject: "« Confirmez votre adresse e-mail pour la liste d’attente WatchDive »",
    noteButton: "Confirmer mon adresse",
    resendIdle: "Rien reçu ? Renvoyer",
    resendWait: "Renvoi possible dans un instant",
    resendBusy: "Envoi…",
    wrongAddress: "Mauvaise adresse ?",
    inAppHint: "Ouvrez votre appli mail et cherchez WatchDive.",
    inAppHintHighlight: "WatchDive",
    openGmail: "Ouvrir Gmail",
    openOutlook: "Ouvrir Outlook",
    openYahoo: "Ouvrir Yahoo Mail",
    openNaver: "네이버 메일 열기",
    openDaum: "다음 메일 열기",
    providerYahoo: "Yahoo ou AOL Mail ? Ouvrez le dossier Spam et choisissez « Pas un spam ».",
    providerApple:
      "iCloud Mail ? Regardez dans « Indésirables », puis déplacez l’e-mail vers la boîte de réception.",
    providerOutlook:
      "Outlook ou Hotmail ? Regardez dans « Courrier indésirable », puis marquez l’e-mail comme légitime.",
  },
  closed: {
    title: "La liste est complète",
  },
  server: {
    pending:
      "Si cette adresse peut recevoir des e-mails, le lien de confirmation arrive sous peu. Ouvrez-le pour terminer.",
    closed:
      `La liste de prélancement est complète. WatchDive sera lancé sur Kickstarter le ${frLaunchDate}.`,
  },
  toasts: {
    resent: "Renvoi demandé. Vérifiez vos e-mails.",
    error: "Un problème est survenu. Veuillez réessayer.",
  },
  form: {
    confirmRequired:
      "Confirmez votre e-mail pour terminer l’inscription et recevoir les annonces du lancement.",
    emailPlaceholder: "vous@email.com",
    phonePlaceholder: "Téléphone (facultatif) — pour un SMS le jour de l’ouverture",
    saving: "Enregistrement…",
    smsConsent:
      "Prévenez-moi par SMS à l’ouverture de WatchDive sur Kickstarter. Facultatif : votre inscription par e-mail fonctionne sans.",
    step1: "Saisissez votre e-mail",
    step2: "Confirmez votre e-mail",
    step3: "Rappel 1 jour et 1 heure avant",
    queued: "Chargement en cours. Votre inscription partira toute seule dans un instant.",
  },
  heroProof: {
    readAll: "Lire les {count} avis bêta · certains traduits ↓",
  },
  usp: {
    label: "Pourquoi WatchDive",
    compatTitle: "Avec la montre connectée que vous avez",
    compatBody: "Apple Watch, sauf Ultra (plus tard) · Galaxy Watch4–9",
    compatLink: "Vérifier mon modèle",
    priceTitle: "{price} pour les 100 premiers",
    priceBody: `Tarif public : {was}. Sur Kickstarter le ${frLaunchDate}.`,
    wristTitle: "Profondeur, temps et température au poignet",
    wristBody:
      "Test d’étanchéité du caisson à 60 m terminé. Plongée bouteille et apnée. Vos plongées rejoignent l’appli DIVEROID.",
  },
  media: {
    play: "Lire la vidéo",
  },
  hero: {
    badge: "Kickstarter",
    h1: "WatchDive transforme votre montre connectée en ordinateur de plongée.",
    h1Highlight: "ordinateur de plongée",
    sub: "Glissez l’Apple Watch ou la Galaxy Watch que vous portez déjà dans le caisson : son capteur DIVEROID mesure la profondeur et la température de l’eau. Pas de second ordinateur de plongée à acheter ni à apprivoiser.",
    priceLine:
      `Early bird à environ 140 € pour les 100 premiers sur Kickstarter. Lancement le ${frLaunchDate}.`,
    backgroundAlt: "Plongeur explorant un récif corallien éclatant",
    sideImageAlt:
      "WatchDive au poignet d’un plongeur au-dessus d’un récif corallien, profondeur et temps de plongée à l’écran",
    stat1Label: "Caisson · 60 m",
    stat1Desc: "Test d’étanchéité terminé",
    stat2Label: "Plongée bouteille + apnée",
    stat2Desc: "Deux modes",
    stat3Label: "environ 140 €",
    stat3Desc: "Les 100 premiers · −50 %",
    wasPrice: "environ 280 €",
    nowPrice: "environ 140 €",
    offBadge: "−50 %",
    offNote: "pour les 100 premiers à l’ouverture",
    gift: "Ensuite, transmettez votre lien au plongeur avec qui vous descendez.",
    trust1: "Laissez votre e-mail. Nous écrivons le jour de l’ouverture.",
    trust2:
      "Un message la veille, un autre une heure avant. Sur Kickstarter, les 100 premiers sont à environ 140 €.",
    backedBy: "NVIDIA Inception, AWS",
    featuredBy: "Publicité Samsung",
    nvidiaAlt: "NVIDIA Inception",
    awsAlt: "Amazon Web Services",
    samsungAlt: "Samsung",
    promiseKicker: "WatchDive",
    promiseText: "Profondeur, temps, température. Sur la montre connectée que vous portez déjà.",
    cardKicker: "Kickstarter",
    cardHeadline: "Profondeur. Temps. Sans palier.",
    cardFrom: "Les 100 premiers",
    cardPrice: "environ 140 €",
  },
  value: {
    kicker: "Pourquoi WatchDive",
    h2: "Environ 140 € pour les 100 premiers.",
    imageAlt: "WatchDive au poignet sous l’eau",
    overlayKicker: "Au poignet",
    overlayText: "Le caisson et son capteur, sur la montre connectée que vous portez déjà.",
    lead: "Gardez la montre connectée. Ajoutez le caisson. La plongée finit dans l’appli.",
    card1Title: "La montre connectée que vous avez",
    card1Copy: "Une Apple Watch ou une Galaxy Watch compatible. Aucun nouvel appareil à apprendre.",
    card2Title: "Un équipement de moins",
    card2Copy: "Un caisson, une montre connectée que vous connaissez déjà, une appli.",
    card3Title: "C’est le caisson qui mesure",
    card3Copy:
      "Les capteurs de pression et de température de l’eau envoient chaque relevé à la montre connectée en Bluetooth.",
    card4Title: "Le carnet s’écrit tout seul",
    card4Copy:
      "À la remontée, le profil de plongée se synchronise avec l’appli et rejoint votre carnet.",
  },
  functions: {
    kicker: "Au poignet",
    h2: "Les chiffres que vous regardez sous l’eau.",
    sub: "Profondeur, temps de plongée, température de l’eau, remontée, palier de sécurité et courbe de sécurité. Un seul écran.",
    videoAria: "Les fonctions WatchDive en action",
    item1Title: "Un seul écran",
    item1Body: "Profondeur, temps de plongée et température de l’eau, là où l’œil va déjà.",
    item2Title: "Courbe de sécurité",
    item2Body: "Le temps sans palier, au poignet pendant toute la plongée.",
    item3Title: "Palier de sécurité et remontée",
    item3Body: "Une invite au moment du palier de sécurité. Une alerte si vous remontez trop vite.",
    item4Title: "Bouteille. Apnée.",
    item4Body: "Vous changez de mode dans l’appli WatchDive.",
  },
  how: {
    kicker: "Comment ça marche",
    h2: "Trois étapes.",
    step1Title: "Installez la montre connectée",
    step1Body:
      "Avant de descendre, placez une Apple Watch ou une Galaxy Watch compatible dans le caisson.",
    step1Alt: "Mains plaçant une montre connectée dans le caisson WatchDive",
    step2Title: "Le caisson mesure",
    step2Body:
      "Pendant la plongée, les capteurs de pression et de température de l’eau envoient les relevés à l’appli de la montre connectée en Bluetooth.",
    step2Alt: "WatchDive au poignet d’un plongeur en piscine",
    step3Title: "Synchronisez à la remontée",
    step3Body: "Le profil de plongée passe dans l’appli. Vous le relisez dans votre carnet.",
    step3Alt: "Plongeur consultant son carnet de plongée dans l’appli connectée au bord du bassin",
  },
  app: {
    kicker: "Appli · DIVEROID 3.0",
    h2: "Enregistré dès que vous refaites surface.",
    lead: "WatchDive se synchronise avec la DIVEROID App 3.0. Le carnet s’écrit tout seul, vos images portent les données de la plongée, et les spots voisins vivent dans la même appli.",
    leadHighlight: "DIVEROID App 3.0",
    tab1: "Auto",
    tab1Desc: "Carnet & galerie",
    screen1Title: "Carnet et galerie automatiques",
    screen1Body: "Chaque plongée, avec son profil de profondeur et vos photos.",
    tab2: "Vidéo",
    tab2Desc: "Vidéo avec données",
    screen2Title: "Partagez avec les données dessus",
    screen2Body: "Profondeur, temps et lieu, sur vos images.",
    tab3: "Spots",
    tab3Desc: "Découvrir & noter",
    screen3Title: "Les spots près de chez vous",
    screen3Body: "Ce qu’il y a à côté, et les conditions du moment.",
    showAria: "Afficher {title}",
    gotoAria: "Aller à {title}",
    prevAria: "Précédent",
    nextAria: "Suivant",
  },
  reviews: {
    kicker: "Bêta",
    h2: "{count} bêta-testeurs nous ont écrit",
    sub: "Note de traduction : certains avis ont été traduits pour en faciliter la lecture ; le ton ou certaines nuances peuvent donc différer du texte d’origine.",
    disclosure:
      "{published} affichés sur {total}. Les autres mentionnent des détails produit dont la vérification n’est pas terminée ; nous les gardons de côté jusque-là.",
    countryUS: "États-Unis",
    countryUK: "Royaume-Uni",
    countryKR: "Corée du Sud",
    countrySG: "Singapour",
  },
  compat: {
    kicker: "Compatibilité",
    h2: "Caisson + Appli dans ce lancement. Appli seule, plus tard.",
    lead: "Ce lancement s’appuie sur le capteur DIVEROID de pression et de température de l’eau logé dans le caisson. Appli seule est une autre voie : elle n’est pas dans ce lancement.",
    housingBadge: "Dans ce lancement",
    housingTitle: "Caisson + Appli",
    housingLead: "Un capteur DIVEROID, pour les montres connectées de ce lancement.",
    housingBody:
      "La montre connectée n’a pas besoin de son propre capteur. Elle se place dans le caisson, où le capteur DIVEROID mesure la pression et la température de l’eau pour l’appli.",
    housingModel1: "Tous les autres modèles d’Apple Watch",
    housingModel2: "Galaxy Watch4, Galaxy Watch4 Classic, Galaxy Watch5, Galaxy Watch5 Pro",
    housingModel3:
      "Galaxy Watch6, Galaxy Watch6 Classic, Galaxy Watch FE, Galaxy Watch7, Galaxy Watch Ultra",
    housingModel4: "Galaxy Watch8, Galaxy Watch8 Classic, Galaxy Watch9",
    housingAlt: "Caisson étanche WatchDive",
    appOnlyTitle: "Appli seule · Plus tard",
    appOnlyBody:
      "Pas dans ce lancement. Prévue pour les rares montres connectées qui mesurent déjà la profondeur et la température de l’eau.",
    appOnlyModel1: "Apple Watch Ultra",
    appOnlyModel2: "Apple Watch Ultra 2, Apple Watch Ultra 3",
    appOnlyModel3: "Galaxy Watch Ultra2",
    watchScreenAlt: "L’appli WatchDive sur une montre connectée",
    footnote:
      "D’autres modèles Caisson + Appli sont en cours de contrôle. Inscrivez-vous : la liste définitive vous parvient à l’ouverture.",
  },
  cameras: {
    kicker: "Aussi avec les caméras d’action",
    h3: "Votre caméra d’action aussi.",
    lead: "GoPro, Insta360, Canon et d’autres. Les images et le carnet de plongée se retrouvent dans une seule appli.",
    chipMore: "et plus",
    videoAria: "Association d’une caméra d’action et carnet automatique dans l’appli connectée",
  },
  safety: {
    kicker: "Dans l’eau",
    h2: "Testé dans l’eau, limites comprises.",
    point1Title: "Caisson WatchDive · test d’étanchéité à 60 m terminé",
    point1Body: "Le test d’étanchéité à 60 m du caisson WatchDive est terminé.",
    point2Title: "Tests bêta en mer terminés",
    point2Body: "Nous avons terminé les tests bêta du produit lors de plongées réelles en mer.",
    point3Title: "Pression et température mesurées dans le caisson",
    point3Body:
      "Les capteurs intégrés de pression et de température de l’eau envoient les relevés à l’appli de la montre connectée en Bluetooth.",
    disclaimer:
      "WatchDive est une aide à la plongée : il ne remplace pas une formation. Plongez dans les limites de votre certification et respectez les procédures de sécurité habituelles.",
  },
  offer: {
    imageAlt: "Boîtier WatchDive au bord de la piscine",
    kicker: "Les 100 premiers · −50 %",
    headline: "D’environ 280 € à environ 140 € — 50 % de réduction.",
    headlineStrike: "environ 280 €",
    headlineNew: "environ 140 €",
    lead: "Inscrivez-vous pour être prévenu en premier de l’ouverture de WatchDive sur Kickstarter. Le tarif public sera d’environ 280 € et l’early bird, réservé aux 100 premiers, d’environ 140 €. Ces montants sont indicatifs ; le montant affiché sur Kickstarter fera foi.",
    leadHighlight: "en premier",
  },
  creds: {
    heading: "L’équipe",
    nvidiaAlt: "Badge de membre du programme NVIDIA Inception",
    nvidiaTitle: "Membre de NVIDIA Inception",
    nvidiaBody:
      "Le programme NVIDIA pour les startups qui développent avec l’IA et le calcul accéléré.",
    awsAlt: "Logo Amazon Web Services",
    awsTitle: "Propulsé par AWS",
    awsBody: "Notre appli et les données de plongée tournent sur Amazon Web Services.",
    samsungAlt: "Équipement de plongée DIVEROID apparu dans une campagne Samsung",
    samsungFeatured: "Dans une publicité Samsung",
    samsungLogoAlt: "Samsung",
    samsungBody:
      "Notre équipement de plongée est apparu dans une publicité Samsung pour smartphone.",
  },
  faq: {
    kicker: "Questions",
    h2: "Questions et réponses.",
    q1: "WatchDive est-il un ordinateur de plongée ?",
    a1: "Oui. WatchDive transforme votre montre connectée en ordinateur de plongée. Il fournit des indications de décompression (déco) et une boussole, et utilise un algorithme de décompression basé sur Bühlmann. La profondeur d’utilisation recommandée est de 40 m et la profondeur maximale d’étanchéité est de 60 m.",
    q2: "Jusqu’à quelle profondeur puis-je utiliser WatchDive ?",
    a2: "Le test d’étanchéité à 60 m du caisson WatchDive est terminé. Ce n’est pas une certification indépendante, ni une promesse valable dans tous les environnements. Plongez dans les limites de votre formation et des conditions du jour.",
    q3: "Affiche-t-il le palier de sécurité et le temps sans palier ?",
    a3: "Oui. Palier de sécurité, alerte de vitesse de remontée, profondeur, temps de plongée, température de l’eau et temps sans palier.",
    q4: "Fonctionne-t-il en apnée ?",
    a4: "Oui. Plongée bouteille et apnée.",
    q5: "Quand Kickstarter ouvre-t-il ?",
    a5: `Lancement sur Kickstarter le ${frLaunchDate}. Laissez votre e-mail : nous envoyons le lien dès la mise en ligne.`,
    q6: "Ma montre connectée est-elle compatible ?",
    a6: "Dans ce lancement : Caisson + Appli prend en charge tous les autres modèles d’Apple Watch et les montres connectées Samsung suivantes : Galaxy Watch4, Galaxy Watch4 Classic, Galaxy Watch5, Galaxy Watch5 Pro, Galaxy Watch6, Galaxy Watch6 Classic, Galaxy Watch FE, Galaxy Watch7, Galaxy Watch Ultra, Galaxy Watch8, Galaxy Watch8 Classic et Galaxy Watch9. Le caisson WatchDive utilise avec l’appli son capteur DIVEROID intégré de pression et de température de l’eau. Plus tard, et pas dans ce lancement : Appli seule est prévue pour Apple Watch Ultra, Apple Watch Ultra 2, Apple Watch Ultra 3 et Galaxy Watch Ultra2, qui embarquent leurs propres capteurs de profondeur (pression) et de température de l’eau.",
    q7: "Comment ça marche ?",
    a7: "Le caisson mesure la pression et la température de l’eau. Le Bluetooth porte les relevés jusqu’à l’appli de votre montre connectée.",
    q8: "Quelle est l’autonomie de la batterie et peut-on la remplacer ?",
    a8: "La garantie de la batterie court sur deux ans ou 1 000 plongées, au premier des deux termes atteint. Ensuite, un centre de service agréé WatchDive peut remplacer une batterie usée moyennant des frais.",
  },
  footer: {
    brand: "WatchDive",
    legal:
      "© {year} WatchDive · exploité par DIVEROID LTD (société n° 16343651, immatriculée en Angleterre). Bientôt sur Kickstarter.",
    terms: "Conditions",
    privacy: "Politique de confidentialité",
    nvidiaTrademark:
      "© {year} NVIDIA, le logo NVIDIA et NVIDIA Inception sont des marques et/ou des marques déposées de NVIDIA Corporation aux États-Unis et dans d’autres pays.",
  },
  countdown: {
    launched: "La campagne Kickstarter ouvre en ce moment même.",
    opens: `Lancement sur Kickstarter le ${frLaunchDate}`,
    ariaPending: "Temps restant avant le lancement Kickstarter",
    ariaLive:
      "{days} jours, {hours} heures, {minutes} minutes et {seconds} secondes avant le lancement Kickstarter",
    days: "Jours",
    hrs: "Heures",
    min: "Min",
    sec: "Sec",
  },
  progress: {
    countLine: "{total} / {cap} plongeurs",
    closedLabel: "Liste close",
    spotsLeft: "{remaining} places restantes",
    capNote: "La liste s’arrête à {cap} plongeurs et ferme une fois pleine.",
    aria: "Places prises sur la liste d’attente de prélancement",
  },
  verify: {
    metaTitle: "Confirmez votre e-mail — WatchDive",
    metaDescription: "Confirmez l’e-mail de votre liste WatchDive.",
    back: "← WatchDive",
    confirmingTitle: "Confirmation de votre e-mail…",
    confirmingBody: "Un instant, nous confirmons cette adresse.",
    waitingTitle: "Confirmez votre e-mail",
    waitingBody: "Rien n’est encore confirmé. Appuyez sur le bouton pour terminer.",
    confirmButton: "Confirmer mon e-mail",
    verifiedTitle: "L’e-mail de votre liste est confirmé",
    verifiedBody:
      `Si vous avez choisi de recevoir les actualités de WatchDive par e-mail, nous vous enverrons le lien Kickstarter à l’ouverture de la campagne le ${frLaunchDate}.`,
    buddyTitle: "Invitez votre binôme",
    buddyBody: "Transmettez votre lien aux plongeurs avec qui vous descendez.",
    backHome: "Retour à WatchDive",
    expiredTitle: "Ce lien a expiré",
    expiredBody:
      "Les liens de confirmation durent 24 heures. Retournez sur la page WatchDive et renvoyez le formulaire pour en recevoir un nouveau.",
    invalidTitle: "Ce lien n’est pas valide",
    invalidBody:
      "Un e-mail de confirmation plus récent l’a peut-être remplacé. Retournez sur la page WatchDive et renvoyez le formulaire.",
    missingTitle: "Cette page s’est ouverte sans le code de confirmation",
    missingBody:
      "Rouvrez l’e-mail de confirmation et appuyez sur le bouton. Le code est dans ce lien, pas sur cette page seule.",
    errorTitle: "Impossible de confirmer pour le moment",
    errorBody: "Votre lien est toujours valable. Veuillez réessayer.",
    tryAgain: "Réessayer",
    footerPrivacy: "Confidentialité",
    footerTerms: "Conditions",
  },
  errors: {
    notFoundHeading: "Page introuvable",
    notFoundBody: "La page que vous cherchez n’existe pas ou a été déplacée.",
    goHome: "Retour à l’accueil",
    errorTitle: "Cette page ne s’est pas chargée",
    errorBody: "Un problème est survenu de notre côté. Actualisez la page ou revenez à l’accueil.",
    tryAgain: "Réessayer",
  },
  privacy: {
    metaTitle: "Politique de confidentialité — WatchDive",
    metaDescription:
      "Comment DIVEROID LTD traite l’inscription, la réservation de prix facultative de USD $3 et la mesure facultative de page sur le prélancement WatchDive.",
    back: "← Retour à l’accueil",
    h1: "Politique de confidentialité — Prélancement WatchDive",
    effectiveLabel: "Date d’entrée en vigueur :",
    effectiveDate: "18 octobre 2026",
    intro1:
      "La présente Politique de confidentialité explique comment DIVEROID LTD (« nous », « DIVEROID ») traite vos informations lorsque vous vous inscrivez sur la page de prélancement de WatchDive pour recevoir des nouvelles de notre prochaine campagne Kickstarter.",
    intro2:
      "Cette page recueille l’intérêt pour le lancement. Une inscription gratuite par e-mail n’est pas un achat et n’encaisse pas de paiement. Si vous choisissez la réservation de prix facultative, Stripe hosted Checkout prélève exactement USD $3 maintenant. Les frais s’ajoutent au prix du produit et le montant n’est pas déduit du prix du produit. La réservation de prix payée garantit que vous pouvez acheter le produit pour USD $149 au lancement, que vous figuriez ou non parmi les 100 premiers annoncés publiquement. Nous facturons USD $149 plus tard seulement lorsque vous choisissez d’acheter, et nous ne le prélevons pas automatiquement. Les frais et le prix du produit font ensemble USD $152 avant tout frais de livraison ou taxe du produit qui s’applique. Si des frais de livraison ou des taxes du produit s’appliquent, nous les indiquons avant que vous achetiez le produit. Les conditions de paiement des frais figurent dans les Conditions d’utilisation.",
    s1Title: "1. Qui nous sommes",
    s1Company: "Société : DIVEROID LTD (marque : DIVEROID)",
    s1Rep: "Représentant : Jay Kim",
    s1Addr: "Siège social : Office 12146, 182-184 High Street North, East Ham, London, United Kingdom, E6 2JA",
    s1Reg: "N° de société : 16343651",
    s1Contact: "Contact confidentialité : help@diveroid.com",
    s2Title: "2. Ce que nous collectons",
    s2Email:
      "Adresse e-mail (obligatoire) — pour envoyer la confirmation que vous demandez et, après confirmation, les actualités du lancement de WatchDive.",
    s2Phone:
      "Numéro de téléphone (facultatif) — uniquement si vous choisissez de recevoir une alerte VIP de lancement par SMS.",
    s2Security:
      "Signaux de sécurité — indicateurs d’abus et compartiment réseau chiffré à courte durée de vie, utilisés en mémoire serveur pour limiter les requêtes automatisées ou répétées. Nous ne conservons ni l’adresse IP brute, ni le compartiment réseau, ni le user-agent complet du navigateur dans la fiche du prospect.",
    s2Usage:
      "Mesure de la page — type d’appareil (téléphone, tablette ou ordinateur), taille de la fenêtre du navigateur, langue de la page, fuseau horaire, un code pays approximatif déduit de l’adresse IP par le réseau d’hébergement, temps passé sur la page, profondeur de défilement, durée d’affichage de chaque section à l’écran et clics nommés, comme le bouton d’inscription, avec leur position approximative à l’écran. Elle enregistre aussi le domaine du site d’origine et les balises de campagne du lien (source, medium et campaign), regroupés sous un identifiant de session aléatoire conservé uniquement dans cet onglet du navigateur. Dans l’UE/EEE, au Royaume-Uni et en Suisse, ou lorsque nous ne pouvons pas déterminer votre pays, elle ne fonctionne qu’après Autoriser ; ailleurs, elle est active par défaut et vous pouvez la désactiver via Cookies, en bas de la page. Cet enregistrement ne contient ni votre adresse e-mail, ni votre numéro de téléphone, ni votre adresse IP, ni l’agent utilisateur complet du navigateur, ni le texte saisi, ni votre position précise, ni un âge ou un genre déduit. Lorsque la mesure est autorisée, nous conservons la version de l’expérience pendant 30 jours maximum pour vos prochaines visites et relions l’identifiant de session et la variante à une nouvelle inscription, afin de comparer les e-mails enregistrés et confirmés. Le rapport agrégé ne contient aucune adresse e-mail. Lorsque leurs identifiants sont configurés, Google Analytics 4, Google Ads, le pixel Meta et les cartes de chaleur Microsoft Clarity suivent la même règle. Le chat d’assistance et Vercel Web Analytics peuvent se charger avec la page. Un code pays approximatif peut être enregistré avec votre inscription, séparément de la mesure facultative de la page. Le réseau d’hébergement le déduit de l’adresse IP, avec le fait que le code provient de ce réseau et l’heure de lecture. Si ce signal ne peut pas être utilisé, le pays est enregistré comme inconnu. Nous ne conservons pas l’adresse IP brute avec ce code pays.",
    s2NoPayment: "Réservation de prix facultative — seulement si vous la choisissez. Stripe hosted Checkout traite les données de votre carte et prélève exactement USD $3 maintenant. Notre serveur conserve les identifiants de paiement, le statut du paiement et les conditions de la réservation qui s’appliquent à ce paiement. Nous ne stockons pas le numéro complet de la carte, le cryptogramme ni les autres données complètes de carte. Une inscription gratuite par e-mail ne collecte pas de données de paiement. Les frais de USD $3 s’ajoutent au prix du produit et le montant n’est pas déduit du prix du produit. La réservation de prix payée garantit que vous pouvez acheter le produit pour USD $149 au lancement, que vous figuriez ou non parmi les 100 premiers annoncés publiquement. Nous facturons USD $149 plus tard seulement lorsque vous choisissez d’acheter, et nous ne le prélevons pas, ne le programmons pas et ne l’autorisons pas automatiquement. Un code pays approximatif enregistré avec une inscription est distinct de la mesure facultative de la page et n’est pas une adresse IP brute.",
    s3Title: "3. Pourquoi nous les utilisons",
    s3Intro: "Nous utilisons les informations que vous fournissez pour :",
    s3Item1: "envoyer un lien à usage unique confirmant que vous contrôlez l’adresse e-mail ;",
    s3Item2: "vous notifier quand WatchDive sera lancé sur Kickstarter ;",
    s3Item3: "partager le tarif early bird et les actualités liées au lancement ;",
    s3Item4: "protéger le formulaire et notre service d’envoi d’e-mails contre les abus ;",
    s3Item5:
      "comprendre quelles parties de la page sont utilisées afin de l’améliorer (après votre autorisation, là où Autoriser est requis).",
    s3Outro: "Si vous choisissez la réservation de prix facultative, nous utilisons les identifiants de paiement, le statut du paiement et les conditions de la réservation pour gérer cette réservation. Nous n’utiliserons pas vos informations à des fins sans rapport.",
    s4Title: "4. Base légale",
    s4Body:
      "L’envoi du formulaire demande un e-mail opérationnel de confirmation. Votre inscription sur la liste d’attente et votre consentement aux actualités de lancement ne sont finalisés qu’après utilisation du lien de confirmation. Cookies marketing et de mesure : dans l’UE/EEE, au Royaume-Uni et en Suisse, ou lorsque nous ne pouvons pas déterminer votre pays, ils ne fonctionnent qu’après Autoriser (consentement). Ailleurs, ils sont actifs par défaut, sur la base de notre intérêt légitime à mesurer notre publicité, et vous pouvez vous y opposer à tout moment via Cookies, en bas de la page. Pas maintenant, ou un signal Global Privacy Control du navigateur, les maintient désactivés partout. Un cookie de pays de courte durée indique laquelle de ces règles s’applique. Ce cookie contient un code pays approximatif déduit de l’adresse IP par le réseau d’hébergement, et non l’adresse IP brute. Un cookie de langue conserve la page dans la langue choisie. Vous pouvez retirer votre consentement à tout moment (voir Section 7).",
    s5Title: "5. Partage et transfert international",
    s5Body:
      "Nous faisons appel à des sous-traitants pour exploiter cette page : Stripe, qui fournit Stripe hosted Checkout pour la réservation de prix facultative de USD $3, Vercel pour l’hébergement et Web Analytics, Resend pour les e-mails de confirmation et d’actualités, Notion pour les inscriptions à la liste d’attente et, séparément, les résumés de mesure de la page, notre propre chat d’assistance, ainsi que Google et Meta uniquement lorsque ces balises sont activées et que la mesure est active pour vous (voir Section 4). Un prestataire SMS n’est utilisé que si vous choisissez une alerte par SMS. Ces prestataires peuvent stocker des données hors de Corée, y compris aux États-Unis. Nous ne partageons que ce dont chaque service a besoin et ne vendons jamais vos informations personnelles.",
    s6Title: "6. Durée de conservation",
    s6Body:
      "Nous conservons les informations de la liste d’attente jusqu’à la fin de la campagne de lancement de WatchDive, ou jusqu’à ce que vous demandiez leur suppression ou votre désinscription — au premier des deux termes. Les résumés de mesure de la page sont conservés 12 mois au maximum, puis supprimés. Après une demande de suppression, nous effaçons les enregistrements concernés sans retard injustifié. Si vous payez les frais facultatifs de réservation, nous conservons les identifiants de paiement, le statut du paiement et les conditions de la réservation de ce paiement uniquement pour gérer la réservation et pour respecter les obligations légales et comptables applicables.",
    s7Title: "7. Vos droits",
    s7Intro: "Vous pouvez à tout moment :",
    s7Item1: "demander quelles informations nous détenons à votre sujet ;",
    s7Item2: "nous demander de les corriger ou de les supprimer ;",
    s7Item3:
      "vous désinscrire des e-mails (via le lien de n’importe quel e-mail envoyé) ou des SMS ;",
    s7Item4: "retirer votre consentement.",
    s7Outro: "Pour exercer l’un de ces droits, écrivez à help@diveroid.com.",
    s8Title: "8. Mineurs",
    s8Body:
      "Cette page ne s’adresse pas aux enfants de moins de 14 ans et nous ne collectons pas sciemment leurs informations.",
    s9Title: "9. Modifications de cette politique",
    s9Body:
      "Nous pouvons mettre à jour cette Politique de confidentialité de temps à autre. La dernière version sera toujours disponible sur cette page, avec la date d’entrée en vigueur affichée en haut.",
    s10Title: "10. Contact",
    s10Body: "Des questions sur votre vie privée ? Écrivez à help@diveroid.com.",
    footerLine: "DIVEROID LTD · Immatriculée en Angleterre · N° de société 16343651",
  },
  terms: {
    metaTitle: "Conditions d’utilisation — WatchDive",
    metaDescription:
      "Conditions d’utilisation de la page de prélancement WatchDive, exploitée par DIVEROID LTD, y compris la réservation de prix facultative de USD $3.",
    back: "← Retour à l’accueil",
    h1: "Conditions d’utilisation — Prélancement WatchDive",
    effectiveLabel: "Date d’entrée en vigueur :",
    effectiveDate: "18 octobre 2026",
    intro:
      "Bienvenue sur la page de prélancement de WatchDive, exploitée par DIVEROID LTD (« nous », « DIVEROID »). En utilisant cette page, en vous inscrivant et, si vous la choisissez, en payant les frais facultatifs de réservation de prix, vous acceptez les conditions suivantes.",
    s1Title: "1. Ce qu’est cette page",
    s1Body:
      "Cette page vous permet d’enregistrer votre intérêt pour WatchDive et de recevoir des nouvelles de notre prochaine campagne Kickstarter. Une inscription gratuite par e-mail n’est pas un achat, n’encaisse pas de paiement, ne réserve pas d’unité et ne garantit aucun prix. Vous pouvez séparément choisir une réservation de prix facultative en payant exactement USD $3 maintenant via Stripe hosted Checkout. Ces frais s’ajoutent au prix du produit et le montant n’est pas déduit du prix du produit. La réservation de prix payée garantit que vous pouvez acheter le produit pour USD $149 au lancement, que vous figuriez ou non parmi les 100 premiers annoncés publiquement. Nous facturons USD $149 plus tard seulement lorsque vous choisissez d’acheter, et nous ne le prélevons pas, ne le programmons pas et ne l’autorisons pas automatiquement. Les frais de USD $3 et le prix du produit de USD $149 font ensemble USD $152 avant tout frais de livraison ou taxe du produit qui s’applique. Si des frais de livraison ou des taxes du produit s’appliquent, nous les indiquons avant que vous achetiez le produit. Les frais de USD $3 ne sont pas remboursables, sauf si nous annulons le lancement du produit, auquel cas nous remboursons les frais. Rien dans ces conditions ne limite un droit que le droit applicable ne nous permet pas de limiter, et ces conditions ne vous demandent pas de renoncer à un tel droit.",
    s2Title: "2. Informations de prélancement",
    s2Body:
      "WatchDive est encore en développement. Les informations publiques présentées ici — y compris fonctionnalités, compatibilité, spécifications, le tarif early bird public et la date de lancement — sont fournies à titre informatif uniquement et peuvent changer avant ou pendant la campagne Kickstarter. L’inscription gratuite par e-mail ne réserve pas d’unité et ne garantit aucun prix. La réservation de prix payée garantit que vous pouvez acheter le produit pour USD $149 au lancement, que vous figuriez ou non parmi les 100 premiers annoncés publiquement.",
    s3Title: "3. Actualités par e-mail et SMS",
    s3Body:
      "L’envoi du formulaire demande un unique e-mail opérationnel contenant un lien de confirmation. Votre inscription sur la liste d’attente et votre accord pour recevoir les actualités de lancement et marketing ne sont finalisés que lorsque vous utilisez ce lien. Si vous fournissez aussi un numéro de téléphone, vous acceptez la notification SMS facultative décrite à côté de ce champ. Vous pouvez vous désinscrire du marketing à tout moment via le lien d’un e-mail marketing ou en nous contactant. Le traitement de vos données est décrit dans notre Politique de confidentialité.",
    s3PrivacyLink: "Politique de confidentialité",
    s4Title: "4. Propriété intellectuelle",
    s4Body:
      "Tout le contenu de cette page — y compris les noms WatchDive et DIVEROID, logos, textes, images et vidéos — appartient à DIVEROID LTD ou à ses concédants. Vous ne pouvez pas le copier ni le réutiliser sans notre autorisation.",
    s5Title: "5. Avertissement",
    s5Body1:
      "WatchDive est une aide à la plongée conçue pour fonctionner avec une montre connectée compatible. À sa sortie, il est destiné à accompagner — et non remplacer — une formation de plongée adéquate et la certification. Plongez toujours dans les limites de votre formation et respectez les pratiques de plongée sûres.",
    s5Body2:
      "Cette page est fournie « en l’état », sans garantie d’aucune sorte. Nous ne sommes pas responsables des dommages résultant de votre utilisation de cette page. Cette limite ne s’applique pas là où la loi applicable ne le permet pas, et ces conditions ne vous demandent pas de renoncer à un droit que la loi applicable vous conserve.",
    s6Title: "6. Droit applicable",
    s6Body: "Les présentes conditions sont régies par le droit de la République de Corée.",
    s7Title: "7. Contact",
    s7Body: "Des questions ? Écrivez à help@diveroid.com.",
    footerLine: "DIVEROID LTD · Immatriculée en Angleterre · N° de société 16343651",
  },
};

const deLaunchDate = formatKickstarterLaunchDate("de");
const de: FrozenLandingMessages = {
  meta: {
    title: "WatchDive — deine Smartwatch, auch unter Wasser",
    description:
      "Tiefe und Wassertemperatur misst ein DIVEROID-Sensor im Gehäuse, deine unterstützte Apple Watch oder Galaxy Watch zeigt sie an. Early Bird auf Kickstarter: rund 140 € für die ersten 100 Unterstützer.",
    ogTitle: "WatchDive — deine Smartwatch, auch unter Wasser",
    ogDescription:
      "Tiefe und Wassertemperatur misst ein DIVEROID-Sensor im Gehäuse, deine unterstützte Apple Watch oder Galaxy Watch zeigt sie an. Early Bird auf Kickstarter: rund 140 € für die ersten 100 Unterstützer.",
    twitterTitle: "WatchDive — deine Smartwatch, auch unter Wasser",
    twitterDescription:
      "Ein Gehäuse mit DIVEROID-Sensor für die Apple Watch oder Galaxy Watch, die du ohnehin trägst. Early Bird auf Kickstarter: rund 140 € für die ersten 100 Unterstützer.",
  },
  banner: {
    kicker: "Kickstarter",
    offer: "Early Bird · 50 % Rabatt",
    joinCta: "Benachrichtige mich",
  },
  cta: {
    label: "Erinnere mich · erste 100 für rund 140 €",
  },
  referral: {
    welcome:
      "Ein Tauchbuddy hat dich eingeladen. Bestätige deine E-Mail, dann steht ihr auf derselben Liste.",
    welcomeHighlight: "Ein Tauchbuddy hat dich eingeladen",
    successTitle: "Du stehst auf der Liste.",
    successBody: "Wir schreiben dir, sobald WatchDive auf Kickstarter öffnet.",
    buddyTitle: "Nimm deinen Buddy mit",
    buddyBody:
      "Gib deinen Link an die Taucher weiter, mit denen du wirklich ins Wasser gehst. Jeder, der darüber dazukommt, wird gezählt, und der Kickstarter-Link erreicht dich in dem Moment, in dem die Kampagne öffnet.",
    joinedOne: "{count} Taucher ist über deinen Link dazugekommen",
    joinedOther: "{count} Taucher sind über deinen Link dazugekommen",
    copied: "Kopiert",
    shareButton: "An deinen Tauchbuddy senden",
    shareText:
      "WatchDive ist ein Gehäuse mit DIVEROID-Sensor für die Apple Watch oder Galaxy Watch, die ich ohnehin trage. Für die ersten 100 Unterstützer liegt der Early Bird auf Kickstarter bei rund 140 €. Komm über meinen Link auf die Liste.",
  },
  gallery: {
    black: "Schwarz",
    white: "Weiß",
    blackAlt: "WatchDive Gehäuse in Schwarz",
    whiteAlt: "WatchDive Gehäuse in Weiß",
    label: "Farbe wählen",
  },
  inbox: {
    stepLabel: "Schritt 2 von 2",
    action1: "Öffne deine E-Mail-App",
    action2: "Tippe auf den Button in der E-Mail",
    requirement:
      "Bestätige deine E-Mail, um die Anmeldung abzuschließen und Launch-Updates zu erhalten.",
    help: "Keine E-Mail? Prüfe Spam oder Werbung. Der Link ist 24 Stunden gültig.",
    countdown: "Erneut senden in {seconds}s",

    title: "Jetzt dein Postfach öffnen.",
    note: "Such nach dem Betreff „Bestätige deine E-Mail für die WatchDive-Warteliste“ und klick auf E-Mail-Adresse bestätigen. Schau in Spam oder Werbung, falls binnen einer Minute nichts ankommt. Der Link gilt 24 Stunden, und diese Seite aktualisiert sich von selbst.",
    noteSubject: "„Bestätige deine E-Mail für die WatchDive-Warteliste“",
    noteButton: "E-Mail-Adresse bestätigen",
    resendIdle: "Nichts angekommen? Erneut senden",
    resendWait: "Gleich wieder sendbar",
    resendBusy: "Wird gesendet…",
    wrongAddress: "Falsche Adresse?",
    inAppHint: "Öffne deine Mail-App und such nach WatchDive.",
    inAppHintHighlight: "WatchDive",
    openGmail: "Gmail öffnen",
    openOutlook: "Outlook öffnen",
    openYahoo: "Yahoo Mail öffnen",
    openNaver: "네이버 메일 열기",
    openDaum: "다음 메일 열기",
    providerYahoo: "Yahoo oder AOL Mail? Schau im Spam-Ordner nach und tippe auf „Kein Spam“.",
    providerApple:
      "iCloud Mail? Schau im Ordner „Werbung“ nach und verschiebe die E-Mail in den Posteingang.",
    providerOutlook:
      "Outlook oder Hotmail? Schau unter „Junk-E-Mail“ nach und markiere sie als „Keine Junk-E-Mail“.",
  },
  closed: {
    title: "Die Liste ist voll",
  },
  server: {
    pending:
      "Wenn diese Adresse E-Mails empfangen kann, kommt der Bestätigungslink gleich an. Öffne ihn, um fertig zu werden.",
    closed: `Die Vorstart-Liste ist voll. WatchDive startet am ${deLaunchDate} auf Kickstarter.`,
  },
  toasts: {
    resent: "Erneuter Versand angefragt. Prüfe dein Postfach.",
    error: "Da ist etwas schiefgelaufen. Bitte versuch es erneut.",
  },
  form: {
    confirmRequired:
      "Bestätige deine E-Mail, um die Anmeldung abzuschließen und Launch-Updates zu erhalten.",
    emailPlaceholder: "du@email.com",
    phonePlaceholder: "Telefon (optional) — für eine SMS am Starttag",
    saving: "Wird gespeichert…",
    smsConsent:
      "Schick mir eine SMS, wenn WatchDive auf Kickstarter startet. Optional — deine Anmeldung per E-Mail funktioniert auch ohne.",
    step1: "E-Mail eingeben",
    step2: "E-Mail bestätigen",
    step3: "Erinnerung 1 Tag und 1 Stunde vorher",
    queued: "Lädt noch. Deine Anmeldung wird gleich automatisch gesendet.",
  },
  heroProof: {
    readAll: "Alle {count} Beta-Bewertungen lesen · teils übersetzt ↓",
  },
  usp: {
    label: "Warum WatchDive",
    compatTitle: "Mit der Smartwatch, die du hast",
    compatBody: "Apple Watch außer Ultra (später) · Galaxy Watch4–9",
    compatLink: "Modell prüfen",
    priceTitle: "{price} für die ersten 100",
    priceBody: `Öffentlicher Preis: {was}. Start auf Kickstarter am ${deLaunchDate}.`,
    wristTitle: "Tiefe, Zeit und Temperatur am Handgelenk",
    wristBody:
      "Dichtigkeitstest des Gehäuses bei 60 m abgeschlossen. Gerätetauchen und Apnoe. Deine Tauchgänge landen in der DIVEROID App.",
  },
  media: {
    play: "Video abspielen",
  },
  hero: {
    badge: "Kickstarter",
    h1: "WatchDive macht deine Smartwatch zum Tauchcomputer.",
    h1Highlight: "Tauchcomputer",
    sub: "Die Apple Watch oder Galaxy Watch, die du schon trägst, kommt ins Gehäuse. Sein DIVEROID-Sensor misst Tiefe und Wassertemperatur. Kein zweiter Tauchcomputer, den du kaufen und lernen musst.",
    priceLine: `Early Bird für die ersten 100 auf Kickstarter: rund 140 €. Start am ${deLaunchDate}.`,
    backgroundAlt: "Taucher erkundet ein farbenprächtiges Korallenriff",
    sideImageAlt:
      "WatchDive am Handgelenk eines Tauchers über einem Korallenriff, mit Tiefe und Tauchzeit auf dem Display",
    stat1Label: "Gehäuse · 60 m",
    stat1Desc: "Dichtigkeitstest abgeschlossen",
    stat2Label: "Gerätetauchen + Apnoe",
    stat2Desc: "Zwei Modi",
    stat3Label: "rund 140 €",
    stat3Desc: "Die ersten 100 · 50 % Rabatt",
    wasPrice: "rund 280 €",
    nowPrice: "rund 140 €",
    offBadge: "50 % Rabatt",
    offNote: "nur die ersten 100 zum Start",
    gift: "Und dann gib deinen Link an den Taucher weiter, mit dem du ins Wasser gehst.",
    trust1: "Lass deine E-Mail da. Wir schreiben am Tag des Starts.",
    trust2:
      "Eine Nachricht am Vortag, eine Stunde vorher noch eine. Auf Kickstarter zahlen die ersten 100 rund 140 €.",
    backedBy: "NVIDIA Inception, AWS",
    featuredBy: "Samsung-Anzeige",
    nvidiaAlt: "NVIDIA Inception",
    awsAlt: "Amazon Web Services",
    samsungAlt: "Samsung",
    promiseKicker: "WatchDive",
    promiseText: "Tiefe, Zeit, Temperatur. Auf der Smartwatch, die du schon trägst.",
    cardKicker: "Kickstarter",
    cardHeadline: "Tiefe. Zeit. Nullzeit.",
    cardFrom: "Die ersten 100",
    cardPrice: "rund 140 €",
  },
  value: {
    kicker: "Warum WatchDive",
    h2: "Rund 140 € für die ersten 100.",
    imageAlt: "WatchDive am Handgelenk unter Wasser",
    overlayKicker: "Am Handgelenk",
    overlayText: "Gehäuse und Sensor, auf der Smartwatch, die du schon trägst.",
    lead: "Die Smartwatch bleibt. Das Gehäuse kommt dazu. Der Tauchgang landet in der App.",
    card1Title: "Die Smartwatch, die du hast",
    card1Copy:
      "Eine unterstützte Apple Watch oder Galaxy Watch. Kein zweites Gerät, das du lernen musst.",
    card2Title: "Ein Teil weniger im Gepäck",
    card2Copy: "Ein Gehäuse, eine Smartwatch, die du kennst, eine App.",
    card3Title: "Gemessen wird im Gehäuse",
    card3Copy:
      "Druck- und Wassertemperatursensoren schicken jeden Messwert per Bluetooth an die Smartwatch.",
    card4Title: "Das Logbuch schreibt sich selbst",
    card4Copy: "Oben angekommen, geht das Tiefenprofil in die App und steht in deinem Logbuch.",
  },
  functions: {
    kicker: "Am Handgelenk",
    h2: "Die Zahlen, auf die du unter Wasser schaust.",
    sub: "Tiefe, Tauchzeit, Wassertemperatur, Aufstieg, Sicherheitsstopp und Nullzeit. Ein Display.",
    videoAria: "Funktionen von WatchDive in Aktion",
    item1Title: "Ein Display",
    item1Body: "Tiefe, Tauchzeit und Wassertemperatur dort, wo dein Blick ohnehin hingeht.",
    item2Title: "Nullzeit",
    item2Body: "Den ganzen Tauchgang über am Handgelenk.",
    item3Title: "Sicherheitsstopp und Aufstieg",
    item3Body: "Ein Hinweis zum Sicherheitsstopp. Eine Warnung, wenn du zu schnell aufsteigst.",
    item4Title: "Gerätetauchen. Apnoe.",
    item4Body: "Den Modus wechselst du in der WatchDive App.",
  },
  how: {
    kicker: "So funktioniert es",
    h2: "Drei Schritte.",
    step1Title: "Smartwatch einsetzen",
    step1Body:
      "Vor dem Abtauchen kommt eine unterstützte Apple Watch oder Galaxy Watch ins Gehäuse.",
    step1Alt: "Hände legen eine Smartwatch in das Gehäuse von WatchDive",
    step2Title: "Das Gehäuse misst",
    step2Body:
      "Während des Tauchgangs schicken Druck- und Wassertemperatursensoren die Messwerte per Bluetooth an die Watch-App.",
    step2Alt: "WatchDive am Handgelenk eines Tauchers im Pool",
    step3Title: "Oben synchronisieren",
    step3Body: "Das Tiefenprofil geht in die App. Du liest es in deinem Logbuch nach.",
    step3Alt: "Taucher prüft sein Tauch-Logbuch in der vernetzten App am Beckenrand",
  },
  app: {
    kicker: "App · DIVEROID 3.0",
    h2: "Gespeichert, sobald du auftauchst.",
    lead: "WatchDive synchronisiert sich mit der DIVEROID App 3.0. Das Logbuch schreibt sich selbst, deine Aufnahmen tragen die Tauchdaten, und die Spots in der Nähe stehen in derselben App.",
    leadHighlight: "DIVEROID App 3.0",
    tab1: "Auto",
    tab1Desc: "Logbuch & Galerie",
    screen1Title: "Logbuch und Galerie, automatisch",
    screen1Body: "Jeder Tauchgang, mit Tiefenprofil und deinen Fotos.",
    tab2: "Teilen",
    tab2Desc: "Clips mit Daten",
    screen2Title: "Teilen, mit dem Tauchgang darauf",
    screen2Body: "Tiefe, Zeit und Ort, über deinen Aufnahmen.",
    tab3: "Spots",
    tab3Desc: "Finden & bewerten",
    screen3Title: "Tauchplätze in deiner Nähe",
    screen3Body: "Was in der Nähe liegt und wie die Bedingungen sind.",
    showAria: "{title} anzeigen",
    gotoAria: "Zu {title} wechseln",
    prevAria: "Zurück",
    nextAria: "Weiter",
  },
  reviews: {
    kicker: "Beta",
    h2: "{count} Beta-Tester haben uns geschrieben",
    sub: "Übersetzungshinweis: Einige Bewertungen wurden der Lesbarkeit halber übersetzt; Ton und Nuancen können deshalb vom Original abweichen.",
    disclosure:
      "{published} von {total} werden angezeigt. Der Rest erwähnt Produktdetails, die wir noch nicht zu Ende geklärt haben — die halten wir so lange zurück.",
    countryUS: "USA",
    countryUK: "Großbritannien",
    countryKR: "Südkorea",
    countrySG: "Singapur",
  },
  compat: {
    kicker: "Kompatibilität",
    h2: "Gehäuse + App in diesem Launch. Nur App später.",
    lead: "Dieser Launch nutzt den DIVEROID-Druck- und Wassertemperatursensor im Gehäuse. Nur App ist ein eigener Weg und nicht in diesem Launch.",
    housingBadge: "In diesem Launch",
    housingTitle: "Gehäuse + App",
    housingLead: "Ein DIVEROID-Sensor für die Smartwatches dieses Launches.",
    housingBody:
      "Die Smartwatch braucht keinen eigenen Sensor. Sie sitzt im Gehäuse, und dort misst der DIVEROID-Sensor Druck und Wassertemperatur für die App.",
    housingModel1: "Alle anderen Apple Watch-Modelle",
    housingModel2: "Galaxy Watch4, Galaxy Watch4 Classic, Galaxy Watch5, Galaxy Watch5 Pro",
    housingModel3:
      "Galaxy Watch6, Galaxy Watch6 Classic, Galaxy Watch FE, Galaxy Watch7, Galaxy Watch Ultra",
    housingModel4: "Galaxy Watch8, Galaxy Watch8 Classic, Galaxy Watch9",
    housingAlt: "Wasserdichtes Gehäuse von WatchDive",
    appOnlyTitle: "Nur App · Später",
    appOnlyBody:
      "Nicht in diesem Launch. Vorgesehen für die wenigen Smartwatches, die Tiefe und Wassertemperatur schon selbst messen.",
    appOnlyModel1: "Apple Watch Ultra",
    appOnlyModel2: "Apple Watch Ultra 2, Apple Watch Ultra 3",
    appOnlyModel3: "Galaxy Watch Ultra2",
    watchScreenAlt: "WatchDive App auf einer Smartwatch",
    footnote:
      "Weitere Modelle für Gehäuse + App klären wir gerade. Komm auf die Warteliste, dann erreicht dich die endgültige Liste zum Start.",
  },
  cameras: {
    kicker: "Auch mit Actioncams",
    h3: "Deine Actioncam auch.",
    lead: "GoPro, Insta360, Canon und mehr. Aufnahmen und Tauchlogbuch landen in einer App.",
    chipMore: "& mehr",
    videoAria: "Actioncam-Kopplung und automatisches Tauchlog in der vernetzten App",
  },
  safety: {
    kicker: "Im Wasser",
    h2: "Im Wasser getestet, Grenzen benannt.",
    point1Title: "WatchDive Gehäuse · Dichtigkeitstest bei 60 m abgeschlossen",
    point1Body: "Der Dichtigkeitstest des WatchDive Gehäuses bei 60 m ist abgeschlossen.",
    point2Title: "Beta-Tauchgänge im Meer abgeschlossen",
    point2Body: "Den Produkt-Beta-Test haben wir bei echten Tauchgängen im Meer abgeschlossen.",
    point3Title: "Druck und Temperatur misst das Gehäuse",
    point3Body:
      "Eingebaute Druck- und Wassertemperatursensoren schicken die Messwerte per Bluetooth an die Watch-App.",
    disclaimer:
      "WatchDive ist eine Tauchhilfe und kein Ersatz für eine Ausbildung. Tauche im Rahmen deiner Zertifizierung und deiner Grenzen und halte dich an die üblichen Sicherheitsverfahren.",
  },
  offer: {
    imageAlt: "WatchDive Gehäuse am Beckenrand",
    kicker: "Die ersten 100 · 50 % Rabatt",
    headline: "Von rund 280 € auf rund 140 € — 50 % Rabatt.",
    headlineStrike: "rund 280 €",
    headlineNew: "rund 140 €",
    lead: "Melde dich an und erfahre als Erstes, wann WatchDive auf Kickstarter startet. Der öffentliche Preis liegt bei rund 280 €, der Early Bird für die ersten 100 bei rund 140 €. Die Eurobeträge sind unverbindliche Richtwerte. Maßgeblich ist der auf Kickstarter angezeigte Betrag.",
    leadHighlight: "als Erstes",
  },
  creds: {
    heading: "Das Team",
    nvidiaAlt: "Mitgliedsabzeichen des NVIDIA-Inception-Programms",
    nvidiaTitle: "Mitglied bei NVIDIA Inception",
    nvidiaBody:
      "NVIDIAs Programm für Startups, die mit KI und beschleunigtem Computing entwickeln.",
    awsAlt: "Amazon-Web-Services-Logo",
    awsTitle: "Powered by AWS",
    awsBody: "Unsere App und die Tauchdaten laufen auf Amazon Web Services.",
    samsungAlt: "DIVEROID-Tauchausrüstung in einer Samsung-Kampagne",
    samsungFeatured: "In einer Samsung-Anzeige",
    samsungLogoAlt: "Samsung",
    samsungBody: "Unsere Tauchausrüstung war in einer Samsung-Smartphone-Werbung zu sehen.",
  },
  faq: {
    kicker: "Fragen",
    h2: "Fragen und Antworten.",
    q1: "Ist WatchDive ein Tauchcomputer?",
    a1: "Ja. WatchDive verwandelt deine Smartwatch in einen Tauchcomputer. Es bietet Dekompressionshinweise (Deko) und einen Kompass und verwendet einen auf Bühlmann basierenden Dekompressionsalgorithmus. Die empfohlene Einsatztiefe beträgt 40 m, die maximale Wasserdichtigkeitstiefe 60 m.",
    q2: "Bis zu welcher Tiefe kann ich WatchDive verwenden?",
    a2: "Der Dichtigkeitstest des WatchDive Gehäuses bei 60 m ist abgeschlossen. Das ist keine unabhängige Zertifizierung und kein Versprechen für jede Umgebung. Tauche im Rahmen deiner Ausbildung und der Bedingungen vor Ort.",
    q3: "Zeigt es Sicherheitsstopp und Nullzeit?",
    a3: "Ja. Sicherheitsstopp, Aufstiegswarnung, Tiefe, Tauchzeit, Wassertemperatur und Nullzeit.",
    q4: "Funktioniert es beim Apnoetauchen?",
    a4: "Ja. Gerätetauchen und Apnoe.",
    q5: "Wann öffnet Kickstarter?",
    a5: `Start auf Kickstarter am ${deLaunchDate}. Lass deine E-Mail da, dann schicken wir den Link, sobald es losgeht.`,
    q6: "Passt meine Smartwatch?",
    a6: "In diesem Launch: Gehäuse + App unterstützt alle anderen Apple Watch-Modelle sowie diese Samsung-Smartwatches: Galaxy Watch4, Galaxy Watch4 Classic, Galaxy Watch5, Galaxy Watch5 Pro, Galaxy Watch6, Galaxy Watch6 Classic, Galaxy Watch FE, Galaxy Watch7, Galaxy Watch Ultra, Galaxy Watch8, Galaxy Watch8 Classic und Galaxy Watch9. Das WatchDive-Gehäuse nutzt dafür seinen eingebauten DIVEROID-Druck- und Wassertemperatursensor zusammen mit der App. Später, und nicht in diesem Launch: Nur App ist für Apple Watch Ultra, Apple Watch Ultra 2, Apple Watch Ultra 3 und Galaxy Watch Ultra2 vorgesehen, die Tiefen- beziehungsweise Drucksensoren und Wassertemperatursensoren schon eingebaut haben.",
    q7: "Wie funktioniert das?",
    a7: "Das Gehäuse misst Druck und Wassertemperatur. Bluetooth bringt die Messwerte in die App auf deiner Smartwatch.",
    q8: "Wie lange hält der Akku, und lässt er sich tauschen?",
    a8: "Die Garantie auf den Akku gilt zwei Jahre oder 1.000 Tauchgänge, je nachdem, was zuerst eintritt. Danach tauscht ein autorisiertes WatchDive Servicecenter einen verbrauchten Akku gegen Gebühr aus.",
  },
  footer: {
    brand: "WatchDive",
    legal:
      "© {year} WatchDive · betrieben von DIVEROID LTD (Firmennr. 16343651, eingetragen in England). Bald auf Kickstarter.",
    terms: "AGB",
    privacy: "Datenschutzerklärung",
    nvidiaTrademark:
      "© {year} NVIDIA, das NVIDIA-Logo und NVIDIA Inception sind Marken und/oder eingetragene Marken der NVIDIA Corporation in den USA und anderen Ländern.",
  },
  countdown: {
    launched: "Die Kickstarter-Kampagne öffnet gerade.",
    opens: `Start auf Kickstarter am ${deLaunchDate}`,
    ariaPending: "Zeit bis zum Kickstarter-Start",
    ariaLive:
      "{days} Tage, {hours} Stunden, {minutes} Minuten und {seconds} Sekunden bis zum Kickstarter-Start",
    days: "Tage",
    hrs: "Std",
    min: "Min",
    sec: "Sek",
  },
  progress: {
    countLine: "{total} / {cap} Taucher",
    closedLabel: "Liste geschlossen",
    spotsLeft: "Noch {remaining} Plätze",
    capNote: "Die Warteliste endet bei {cap} Tauchern und schließt, sobald sie voll ist.",
    aria: "Belegte Plätze der Vorstart-Warteliste",
  },
  verify: {
    metaTitle: "E-Mail bestätigen — WatchDive",
    metaDescription: "Bestätige die E-Mail deiner WatchDive-Liste.",
    back: "← WatchDive",
    confirmingTitle: "Deine E-Mail wird bestätigt…",
    confirmingBody: "Einen Moment, wir bestätigen diese Adresse.",
    waitingTitle: "Bestätige deine E-Mail",
    waitingBody: "Noch ist nichts bestätigt. Drück den Button, um fertig zu werden.",
    confirmButton: "Meine E-Mail bestätigen",
    verifiedTitle: "Deine E-Mail ist bestätigt",
    verifiedBody:
      `Du stehst auf der Liste. Wir mailen dir den Kickstarter-Link, sobald die Kampagne am ${deLaunchDate} öffnet.`,
    buddyTitle: "Nimm deinen Buddy mit",
    buddyBody: "Gib deinen Link an die Taucher weiter, mit denen du ins Wasser gehst.",
    backHome: "Zurück zu WatchDive",
    expiredTitle: "Dieser Link ist abgelaufen",
    expiredBody:
      "Bestätigungslinks gelten 24 Stunden. Geh zurück zur WatchDive-Seite und schick das Formular erneut ab, dann kommt ein neuer.",
    invalidTitle: "Dieser Link ist ungültig",
    invalidBody:
      "Womöglich hat ihn eine neuere Bestätigungsmail ersetzt. Geh zurück zur WatchDive-Seite und schick das Formular erneut ab.",
    missingTitle: "Diese Seite wurde ohne Bestätigungscode geöffnet",
    missingBody:
      "Öffnen Sie die Bestätigungs-E-Mail erneut und tippen Sie auf die Schaltfläche. Der Code steckt in diesem Link, nicht auf dieser Seite allein.",
    errorTitle: "Bestätigung gerade nicht möglich",
    errorBody: "Dein Link ist weiterhin gültig. Bitte versuch es erneut.",
    tryAgain: "Erneut versuchen",
    footerPrivacy: "Datenschutz",
    footerTerms: "AGB",
  },
  errors: {
    notFoundHeading: "Seite nicht gefunden",
    notFoundBody: "Die gesuchte Seite gibt es nicht oder sie wurde verschoben.",
    goHome: "Zur Startseite",
    errorTitle: "Diese Seite konnte nicht geladen werden",
    errorBody: "Bei uns ist etwas schiefgelaufen. Lade neu oder geh zurück zur Startseite.",
    tryAgain: "Erneut versuchen",
  },
  privacy: {
    metaTitle: "Datenschutzerklärung — WatchDive",
    metaDescription:
      "Wie DIVEROID LTD deine Daten behandelt, wenn du dich anmeldest, die optionale Preisreservierung von USD $3 wählst und die optionale Seitenmessung der WatchDive-Vorstart-Seite nutzt.",
    back: "← Zur Startseite",
    h1: "Datenschutzerklärung — WatchDive Vorstart",
    effectiveLabel: "Gültig ab:",
    effectiveDate: "18. Oktober 2026",
    intro1:
      "Diese Datenschutzerklärung erläutert, wie DIVEROID LTD („wir“, „uns“, „DIVEROID“) deine Daten behandelt, wenn du dich auf der WatchDive-Vorstart-Seite anmeldest, um Updates zu unserer kommenden Kickstarter-Kampagne zu erhalten.",
    intro2:
      "Diese Seite erfasst Interesse am Start. Eine kostenlose E-Mail-Anmeldung ist kein Kauf und nimmt keine Zahlung entgegen. Wenn du die optionale Preisreservierung wählst, berechnet Stripe hosted Checkout jetzt genau USD $3. Die Gebühr kommt zum Produktpreis hinzu und wird nicht vom Produktpreis abgezogen. Eine bezahlte Preisreservierung garantiert, dass du das Produkt zum Start für USD $149 kaufen kannst, ob du zu den öffentlichen ersten 100 gehörst oder nicht. USD $149 berechnen wir später nur, wenn du den Kauf wählst, und wir belasten ihn nicht automatisch. Die Gebühr und der Produktpreis sind zusammen USD $152 vor anwendbarem Produktversand oder anwendbarer Produktsteuer. Wenn Produktversand oder Produktsteuer anfällt, nennen wir das, bevor du das Produkt kaufst. Die Zahlungsbedingungen der Gebühr stehen in den Nutzungsbedingungen.",
    s1Title: "1. Wer wir sind",
    s1Company: "Unternehmen: DIVEROID LTD (Marke: DIVEROID)",
    s1Rep: "Vertreter: Jay Kim",
    s1Addr: "Eingetragener Sitz: Office 12146, 182-184 High Street North, East Ham, London, United Kingdom, E6 2JA",
    s1Reg: "Unternehmensnr.: 16343651",
    s1Contact: "Datenschutz-Kontakt: help@diveroid.com",
    s2Title: "2. Was wir erheben",
    s2Email:
      "E-Mail-Adresse (erforderlich) — um die von dir angeforderte Bestätigung zu senden und, nach deiner Bestätigung, WatchDive-Start-Updates.",
    s2Phone: "Telefonnummer (optional) — nur wenn du dich für eine VIP-SMS zum Start entscheidest.",
    s2Security:
      "Sicherheitssignale — Missbrauchs-Flags und ein kurzlebiger, verschlüsselter Netzwerk-Bucket im Serverspeicher, um automatisierte oder wiederholte Anfragen zu begrenzen. Rohe IP-Adresse, Netzwerk-Bucket oder den vollständigen Browser-User-Agent bewahren wir im Lead-Datensatz nicht auf.",
    s2Usage:
      "Seitenmessung — Geräteklasse (Telefon, Tablet oder Computer), Größe des Browserfensters, Seitensprache, Zeitzone, ein grober Ländercode, den das Hosting-Netz aus der IP-Adresse ableitet, Verweildauer, Scrolltiefe, wie lange jeder Abschnitt auf dem Bildschirm war, und benannte Klicks wie der Anmeldebutton samt ihrer ungefähren Position auf dem Bildschirm. Außerdem erfasst sie die Domain der verweisenden Website und die Kampagnen-Tags im Link (source, medium und campaign), zusammengefasst unter einer zufälligen Sitzungskennung, die nur in diesem Browser-Tab erhalten bleibt. In der EU/im EWR, im Vereinigten Königreich und in der Schweiz oder wenn wir dein Land nicht erkennen können, läuft sie erst, nachdem du Erlauben gewählt hast; anderswo läuft sie standardmäßig, und du kannst sie über die Cookie-Einstellungen unten auf der Seite abschalten. Dieser Datensatz enthält weder deine E-Mail-Adresse noch deine Telefonnummer, deine IP-Adresse, den vollständigen User-Agent deines Browsers, eingegebenen Text, deinen genauen Standort oder ein geschätztes Alter oder Geschlecht. Wenn die Messung erlaubt ist, speichern wir die Testvariante bis zu 30 Tage für einheitliche Wiederbesuche und verknüpfen die zufällige Sitzungskennung und Variante mit einer neuen Anmeldung, um gespeicherte und bestätigte E-Mails zu vergleichen. Der aggregierte Bericht enthält keine E-Mail-Adressen. Wenn ihre Kennungen gesetzt sind, folgen Google Analytics 4, Google Ads, das Meta-Pixel und Microsoft-Clarity-Heatmaps derselben Regel. Der Support-Chat und Vercel Web Analytics können mit der Seite laden. Mit deiner Anmeldung kann ein grober Ländercode gespeichert werden, getrennt von der optionalen Seitenmessung. Das Hosting-Netz leitet ihn aus der IP-Adresse ab, zusammen mit der Tatsache, dass der Code von diesem Netz stammt, und dem Zeitpunkt des Abrufs. Wenn dieses Signal nicht verwendbar ist, wird das Land als unbekannt gespeichert. Wir behalten die rohe IP-Adresse nicht zusammen mit diesem Ländercode.",
    s2NoPayment: "Optionale Preisreservierung — nur wenn du sie wählst. Stripe hosted Checkout verarbeitet deine Kartendaten und berechnet jetzt genau USD $3. Unser Server speichert Zahlungskennungen, den Zahlungsstatus und die Reservierungsbedingungen, die für diese Zahlung gelten. Wir speichern nicht die vollständige Kartennummer, den Sicherheitscode oder sonstige vollständige Kartendaten. Eine kostenlose E-Mail-Anmeldung erfasst keine Zahlungsdaten. Die Gebühr von USD $3 kommt zum Produktpreis hinzu und wird nicht vom Produktpreis abgezogen. Eine bezahlte Preisreservierung garantiert, dass du das Produkt zum Start für USD $149 kaufen kannst, ob du zu den öffentlichen ersten 100 gehörst oder nicht. USD $149 berechnen wir später nur, wenn du den Kauf wählst, und wir belasten ihn nicht automatisch, planen ihn nicht ein und autorisieren ihn nicht. Ein grober Ländercode, der mit einer Anmeldung gespeichert wird, ist von der optionalen Seitenmessung getrennt und keine rohe IP-Adresse.",
    s3Title: "3. Wofür wir sie nutzen",
    s3Intro: "Wir nutzen die von dir angegebenen Daten, um:",
    s3Item1:
      "einen Einmal-Link zu senden, der bestätigt, dass du die E-Mail-Adresse kontrollierst;",
    s3Item2: "dich zu benachrichtigen, wenn WatchDive auf Kickstarter startet;",
    s3Item3: "Early-Bird-Preise und startbezogene Updates zu teilen;",
    s3Item4: "das Formular und unseren E-Mail-Versanddienst vor Missbrauch zu schützen;",
    s3Item5:
      "zu sehen, welche Teile der Seite genutzt werden, um sie zu verbessern (wo Erlauben erforderlich ist, erst nach deiner Zustimmung).",
    s3Outro: "Wenn du die optionale Preisreservierung wählst, nutzen wir die Zahlungskennungen, den Zahlungsstatus und die Reservierungsbedingungen, um diese Reservierung zu verwalten. Wir verwenden deine Daten nicht für sachfremde Zwecke.",
    s4Title: "4. Rechtsgrundlage",
    s4Body:
      "Das Absenden des Formulars fordert eine betriebliche Bestätigungsmail an. Deine Wartelisten-Registrierung und die Einwilligung in Start-Updates werden erst abgeschlossen, wenn du den Bestätigungslink verwendest. Marketing- und Messcookies: In der EU/im EWR, im Vereinigten Königreich und in der Schweiz oder wenn wir dein Land nicht erkennen können, laufen sie erst, nachdem du Erlauben gewählt hast (Einwilligung). Anderswo laufen sie standardmäßig auf Grundlage unseres berechtigten Interesses, unsere Werbung zu messen, und du kannst jederzeit über die Cookie-Einstellungen unten auf der Seite widersprechen. Jetzt nicht oder ein Global-Privacy-Control-Signal deines Browsers hält sie überall ausgeschaltet. Ein kurzlebiges Länder-Cookie hält fest, welche dieser Regeln gilt. Dieses Cookie speichert einen groben Ländercode, den das Hosting-Netz aus der IP-Adresse ableitet, nicht die rohe IP-Adresse. Ein Sprach-Cookie sorgt dafür, dass die Seite in der gewählten Sprache bleibt. Du kannst deine Einwilligung jederzeit widerrufen (siehe Abschnitt 7).",
    s5Title: "5. Weitergabe und internationale Übermittlung",
    s5Body:
      "Für den Betrieb dieser Seite nutzen wir Auftragsverarbeiter: Stripe für Stripe hosted Checkout bei der optionalen Preisreservierung von USD $3, Vercel für Hosting und Web Analytics, Resend für Bestätigungs- und Update-E-Mails, Notion für die Wartelisten-Einträge und, getrennt davon, die Zusammenfassungen der Seitenmessung, unseren eigenen Support-Chat sowie Google und Meta nur, wenn diese Tags aktiviert sind und die Messung für dich aktiv ist (siehe Abschnitt 4). Einen SMS-Anbieter nutzen wir nur, wenn du eine SMS-Benachrichtigung wählst. Diese Anbieter können Daten außerhalb Koreas speichern, auch in den USA. Wir teilen nur, was der jeweilige Dienst braucht, und verkaufen deine personenbezogenen Daten niemals.",
    s6Title: "6. Wie lange wir sie aufbewahren",
    s6Body:
      "Wartelisten-Daten bewahren wir auf, bis die WatchDive-Startkampagne endet oder du uns um Löschung bittest bzw. dich abmeldest — je nachdem, was zuerst eintritt. Zusammenfassungen der Seitenmessung werden höchstens 12 Monate aufbewahrt und dann gelöscht. Nach einer Löschanfrage löschen wir die betreffenden Datensätze ohne unangemessene Verzögerung. Wenn du die optionale Reservierungsgebühr zahlst, bewahren wir die Zahlungskennungen, den Zahlungsstatus und die Reservierungsbedingungen dieser Zahlung nur auf, um die Reservierung zu verwalten und anwendbare gesetzliche und buchhalterische Anforderungen zu erfüllen.",
    s7Title: "7. Deine Rechte",
    s7Intro: "Du kannst jederzeit:",
    s7Item1: "erfragen, welche Daten wir über dich gespeichert haben;",
    s7Item2: "uns um Berichtigung oder Löschung bitten;",
    s7Item3: "dich von E-Mails (über den Link in jeder unserer E-Mails) oder SMS abmelden;",
    s7Item4: "deine Einwilligung widerrufen.",
    s7Outro: "Um eines dieser Rechte auszuüben, schreib an help@diveroid.com.",
    s8Title: "8. Kinder",
    s8Body:
      "Diese Seite richtet sich nicht an Kinder unter 14 Jahren, und wir erheben deren Daten nicht wissentlich.",
    s9Title: "9. Änderungen dieser Erklärung",
    s9Body:
      "Wir können diese Datenschutzerklärung von Zeit zu Zeit aktualisieren. Die aktuelle Version ist stets auf dieser Seite verfügbar, mit dem Gültigkeitsdatum oben.",
    s10Title: "10. Kontakt",
    s10Body: "Fragen zu deinen Daten? Schreib an help@diveroid.com.",
    footerLine: "DIVEROID LTD · Registriert in England · Unternehmensnr. 16343651",
  },
  terms: {
    metaTitle: "Nutzungsbedingungen — WatchDive",
    metaDescription:
      "Nutzungsbedingungen der WatchDive-Vorstart-Seite, betrieben von DIVEROID LTD, einschließlich der optionalen Preisreservierung von USD $3.",
    back: "← Zur Startseite",
    h1: "Nutzungsbedingungen — WatchDive Vorstart",
    effectiveLabel: "Gültig ab:",
    effectiveDate: "18. Oktober 2026",
    intro:
      "Willkommen auf der WatchDive-Vorstart-Seite, betrieben von DIVEROID LTD („wir“, „uns“, „DIVEROID“). Mit der Nutzung dieser Seite, mit deiner Anmeldung und, wenn du sie wählst, mit der Zahlung der optionalen Preisreservierungsgebühr stimmst du den folgenden Bedingungen zu.",
    s1Title: "1. Was diese Seite ist",
    s1Body:
      "Auf dieser Seite kannst du dein Interesse an WatchDive registrieren und Updates zu unserer kommenden Kickstarter-Kampagne erhalten. Eine kostenlose E-Mail-Anmeldung ist kein Kauf, nimmt keine Zahlung entgegen, reserviert kein Gerät und garantiert keinen Preis. Getrennt kannst du eine optionale Preisreservierung wählen, indem du jetzt genau USD $3 über Stripe hosted Checkout zahlst. Diese Gebühr kommt zum Produktpreis hinzu und wird nicht vom Produktpreis abgezogen. Eine bezahlte Preisreservierung garantiert, dass du das Produkt zum Start für USD $149 kaufen kannst, ob du zu den öffentlichen ersten 100 gehörst oder nicht. USD $149 berechnen wir später nur, wenn du den Kauf wählst, und wir belasten ihn nicht automatisch, planen ihn nicht ein und autorisieren ihn nicht. Die Gebühr von USD $3 und der Produktpreis von USD $149 sind zusammen USD $152 vor anwendbarem Produktversand oder anwendbarer Produktsteuer. Wenn Produktversand oder Produktsteuer anfällt, nennen wir das, bevor du das Produkt kaufst. Die Gebühr von USD $3 ist nicht erstattungsfähig, außer wenn wir die Produkteinführung absagen; dann erstatten wir die Gebühr. Diese Bedingungen beschränken kein Recht, das anwendbares Recht uns zu beschränken verbietet, und sie verlangen nicht, dass du auf ein solches Recht verzichtest.",
    s2Title: "2. Vorstart-Informationen",
    s2Body:
      "WatchDive ist noch in Entwicklung. Öffentliche Angaben auf dieser Seite — einschließlich Funktionen, Kompatibilität, Spezifikationen, dem öffentlichen Early-Bird-Preis und dem Startdatum — dienen nur der Information und können sich vor oder während der Kickstarter-Kampagne ändern. Eine kostenlose E-Mail-Anmeldung reserviert kein Gerät und garantiert keinen bestimmten Preis. Eine bezahlte Preisreservierung garantiert, dass du das Produkt zum Start für USD $149 kaufen kannst, ob du zu den öffentlichen ersten 100 gehörst oder nicht.",
    s3Title: "3. E-Mail- und SMS-Updates",
    s3Body:
      "Das Absenden des Formulars fordert eine einzelne betriebliche E-Mail mit einem Bestätigungslink an. Deine Wartelisten-Registrierung und deine Zustimmung zu Start- und Marketing-Updates werden erst abgeschlossen, wenn du diesen Link verwendest. Gibst du zusätzlich eine Telefonnummer an, stimmst du der optionalen SMS-Benachrichtigung zu, die neben dem Feld beschrieben ist. Du kannst dich jederzeit über den Link in einer Marketing-E-Mail oder per Kontakt zu uns vom Marketing abmelden. Wie wir deine Daten behandeln, steht in unserer Datenschutzerklärung.",
    s3PrivacyLink: "Datenschutzerklärung",
    s4Title: "4. Geistiges Eigentum",
    s4Body:
      "Alle Inhalte dieser Seite — einschließlich der Namen WatchDive und DIVEROID, Logos, Texte, Bilder und Videos — gehören DIVEROID LTD oder ihren Lizenzgebern. Ohne unsere Erlaubnis darfst du sie nicht kopieren oder weiterverwenden.",
    s5Title: "5. Haftungsausschluss",
    s5Body1:
      "WatchDive ist eine Tauchhilfe, die für die Nutzung mit einer kompatiblen Smartwatch entwickelt wurde. Nach der Veröffentlichung soll es eine ordentliche Tauchausbildung und Zertifizierung unterstützen — nicht ersetzen. Tauche immer im Rahmen deiner Ausbildung und befolge sichere Tauchpraktiken.",
    s5Body2:
      "Diese Seite wird „wie besehen“ ohne jegliche Gewährleistung bereitgestellt. Für Schäden aus deiner Nutzung dieser Seite haften wir nicht. Diese Grenze gilt nicht, wo anwendbares Recht sie nicht erlaubt, und diese Bedingungen verlangen nicht, dass du auf ein Recht verzichtest, das anwendbares Recht dir erhält.",
    s6Title: "6. Anwendbares Recht",
    s6Body: "Diese Bedingungen unterliegen dem Recht der Republik Korea.",
    s7Title: "7. Kontakt",
    s7Body: "Fragen? Schreib an help@diveroid.com.",
    footerLine: "DIVEROID LTD · Registriert in England · Unternehmensnr. 16343651",
  },
};

const ptBRLaunchDate = formatKickstarterLaunchDate("pt-BR");
const ptBR: FrozenLandingMessages = {
  meta: {
    title: "WatchDive — seu smartwatch de sempre, debaixo d'água",
    description:
      "Um sensor DIVEROID dentro da caixa mede a profundidade e a temperatura da água, e o seu Apple Watch ou Galaxy Watch mostra tudo. Early bird por cerca de R$ 800 para os 100 primeiros apoiadores no Kickstarter.",
    ogTitle: "WatchDive — seu smartwatch de sempre, debaixo d'água",
    ogDescription:
      "Um sensor DIVEROID dentro da caixa mede a profundidade e a temperatura da água, e o seu Apple Watch ou Galaxy Watch mostra tudo. Early bird por cerca de R$ 800 para os 100 primeiros apoiadores no Kickstarter.",
    twitterTitle: "WatchDive — seu smartwatch de sempre, debaixo d'água",
    twitterDescription:
      "Uma caixa com sensor DIVEROID para o Apple Watch ou Galaxy Watch que você já usa. Early bird por cerca de R$ 800 para os 100 primeiros apoiadores no Kickstarter.",
  },
  banner: {
    kicker: "Kickstarter",
    offer: "Early bird · 50% off",
    joinCta: "Me avise",
  },
  cta: {
    label: "Me avise · 100 primeiros por cerca de R$ 800",
  },
  referral: {
    welcome: "Um amigo te convidou. Confirme seu e-mail para entrar na mesma lista.",
    welcomeHighlight: "Um amigo te convidou",
    successTitle: "Você está na lista.",
    successBody: "A gente te escreve assim que o WatchDive abrir no Kickstarter.",
    buddyTitle: "Chame seu parceiro",
    buddyBody:
      "Passe seu link para os mergulhadores com quem você entra na água. Todo mundo que entrar por ele é contado, e o link do Kickstarter chega no seu e-mail assim que a campanha abrir.",
    joinedOne: "{count} mergulhador entrou pelo seu link",
    joinedOther: "{count} mergulhadores entraram pelo seu link",
    copied: "Copiado",
    shareButton: "Mandar para seu parceiro de mergulho",
    shareText:
      "WatchDive é uma caixa com sensor DIVEROID para o Apple Watch ou Galaxy Watch que eu já uso. O early bird sai por cerca de R$ 800 para os 100 primeiros apoiadores no Kickstarter. Entra na lista pelo meu link.",
  },
  gallery: {
    black: "Preto",
    white: "Branco",
    blackAlt: "Caixa WatchDive preta",
    whiteAlt: "Caixa WatchDive branca",
    label: "Escolher cor",
  },
  inbox: {
    stepLabel: "Etapa 2 de 2",
    action1: "Abra seu aplicativo de e-mail",
    action2: "Toque no botão dentro do e-mail",
    requirement: "Confirme seu e-mail para concluir o cadastro e receber os avisos de lançamento.",
    help: "Não chegou? Confira Spam ou Promoções. O link expira em 24 horas.",
    countdown: "Reenviar em {seconds}s",

    title: "Confira seu e-mail para concluir.",
    note: "Procure o assunto “Confirme seu e-mail para a lista de espera do WatchDive” e toque em Confirmar meu e-mail. Se não chegar em um minuto, olhe no spam ou em promoções. O link vale 24 horas e esta página se atualiza sozinha.",
    noteSubject: "“Confirme seu e-mail para a lista de espera do WatchDive”",
    noteButton: "Confirmar meu e-mail",
    resendIdle: "Não chegou? Reenviar",
    resendWait: "Dá para reenviar em instantes",
    resendBusy: "Enviando…",
    wrongAddress: "Endereço errado?",
    inAppHint: "Abra seu app de e-mail e procure por WatchDive.",
    inAppHintHighlight: "WatchDive",
    openGmail: "Abrir Gmail",
    openOutlook: "Abrir Outlook",
    openYahoo: "Abrir Yahoo Mail",
    openNaver: "네이버 메일 열기",
    openDaum: "다음 메일 열기",
    providerYahoo: "Usa Yahoo ou AOL Mail? Abra a pasta Spam e toque em “Não é spam”.",
    providerApple:
      "Usa o e-mail do iCloud? Veja em “Lixo” e mova a mensagem para a Caixa de Entrada.",
    providerOutlook:
      "Usa Outlook ou Hotmail? Veja em “Lixo Eletrônico” e marque como “Não é lixo eletrônico”.",
  },
  closed: {
    title: "A lista está cheia",
  },
  server: {
    pending:
      "Se este endereço recebe e-mail, o link de confirmação chega em instantes. Abra o link para concluir.",
    closed:
      `A lista de pré-lançamento está cheia. O WatchDive será lançado no Kickstarter em ${ptBRLaunchDate}.`,
  },
  toasts: {
    resent: "Reenvio solicitado. Confira seu e-mail.",
    error: "Deu algo errado. Tente de novo.",
  },
  form: {
    confirmRequired:
      "Confirme seu e-mail para concluir o cadastro e receber os avisos de lançamento.",
    emailPlaceholder: "voce@email.com",
    phonePlaceholder: "Telefone (opcional) — para um SMS no dia da abertura",
    saving: "Salvando…",
    smsConsent:
      "Quero um SMS quando o WatchDive abrir no Kickstarter. Opcional — seu cadastro por e-mail funciona sem isso.",
    step1: "Escreva seu e-mail",
    step2: "Confirme seu e-mail",
    step3: "Lembrete 1 dia e 1 hora antes",
    queued: "Ainda carregando. Seu cadastro é enviado sozinho em instantes.",
  },
  heroProof: {
    readAll: "Leia as {count} avaliações beta · algumas traduzidas ↓",
  },
  usp: {
    label: "Por que WatchDive",
    compatTitle: "Funciona com o smartwatch que você já tem",
    compatBody: "Apple Watch, exceto Ultra (mais adiante) · Galaxy Watch4–9",
    compatLink: "Confira seu modelo",
    priceTitle: "{price} para os 100 primeiros",
    priceBody: `Preço público: {was}. No Kickstarter em ${ptBRLaunchDate}.`,
    wristTitle: "Profundidade, tempo e temperatura no pulso",
    wristBody:
      "Teste de resistência à água da caixa a 60 m concluído. Cilindro e apneia. Seus mergulhos vão para o app DIVEROID.",
  },
  media: {
    play: "Reproduzir vídeo",
  },
  hero: {
    badge: "Kickstarter",
    h1: "WatchDive transforma seu smartwatch em um computador de mergulho.",
    h1Highlight: "computador de mergulho",
    sub: "Encaixe o Apple Watch ou Galaxy Watch que você já usa na caixa: o sensor DIVEROID mede a profundidade e a temperatura da água. Nada de comprar e aprender um segundo computador de mergulho.",
    priceLine:
      `Early bird por cerca de R$ 800 para os 100 primeiros no Kickstarter. Lançamento em ${ptBRLaunchDate}.`,
    backgroundAlt: "Mergulhador explorando um recife de coral vibrante",
    sideImageAlt:
      "WatchDive no pulso de um mergulhador sobre um recife de coral, com profundidade e tempo de mergulho na tela",
    stat1Label: "Caixa · 60 m",
    stat1Desc: "Teste de resistência à água concluído",
    stat2Label: "Cilindro + Apneia",
    stat2Desc: "Dois modos",
    stat3Label: "cerca de R$ 800",
    stat3Desc: "Os 100 primeiros · 50% off",
    wasPrice: "cerca de R$ 1.600",
    nowPrice: "cerca de R$ 800",
    offBadge: "50% off",
    offNote: "só os 100 primeiros na abertura",
    gift: "Depois, passe seu link para o mergulhador com quem você entra na água.",
    trust1: "Deixe seu e-mail. A gente escreve no dia da abertura.",
    trust2:
      "Um aviso na véspera e outro uma hora antes. No Kickstarter, os 100 primeiros pagam cerca de R$ 800.",
    backedBy: "NVIDIA Inception, AWS",
    featuredBy: "Anúncio da Samsung",
    nvidiaAlt: "NVIDIA Inception",
    awsAlt: "Amazon Web Services",
    samsungAlt: "Samsung",
    promiseKicker: "WatchDive",
    promiseText: "Profundidade, tempo e temperatura. No smartwatch que você já usa.",
    cardKicker: "Kickstarter",
    cardHeadline: "Profundidade. Tempo. Sem deco.",
    cardFrom: "Os 100 primeiros",
    cardPrice: "cerca de R$ 800",
  },
  value: {
    kicker: "Por que WatchDive",
    h2: "Cerca de R$ 800 para os 100 primeiros.",
    imageAlt: "WatchDive no pulso debaixo d’água",
    overlayKicker: "No pulso",
    overlayText: "A caixa e o sensor, sobre o smartwatch que você já usa.",
    lead: "O smartwatch fica. A caixa entra. O mergulho termina no app.",
    card1Title: "O smartwatch que você já tem",
    card1Copy: "Um Apple Watch ou Galaxy Watch compatível. Nenhum aparelho novo para aprender.",
    card2Title: "Um item a menos na mala",
    card2Copy: "Uma caixa, um smartwatch que você já conhece, um app.",
    card3Title: "Quem mede é a caixa",
    card3Copy:
      "Os sensores de pressão e de temperatura da água mandam cada leitura para o smartwatch por Bluetooth.",
    card4Title: "O logbook se escreve sozinho",
    card4Copy: "Ao subir, o perfil do mergulho sincroniza com o app e entra no seu logbook.",
  },
  functions: {
    kicker: "No pulso",
    h2: "Os números que você olha embaixo d'água.",
    sub: "Profundidade, tempo de mergulho, temperatura da água, subida, parada de segurança e curva de segurança. Uma tela só.",
    videoAria: "Funções do WatchDive em ação",
    item1Title: "Uma tela só",
    item1Body: "Profundidade, tempo de mergulho e temperatura da água, onde seu olho já vai.",
    item2Title: "Curva de segurança",
    item2Body: "O tempo sem descompressão, no pulso do começo ao fim.",
    item3Title: "Parada de segurança e subida",
    item3Body: "Um aviso na hora da parada de segurança. Um alerta se você subir rápido demais.",
    item4Title: "Cilindro. Apneia.",
    item4Body: "Você troca de modo no app WatchDive.",
  },
  how: {
    kicker: "Como funciona",
    h2: "Três passos.",
    step1Title: "Encaixe o smartwatch",
    step1Body:
      "Antes de entrar, coloque um Apple Watch ou Galaxy Watch compatível dentro da caixa.",
    step1Alt: "Mãos colocando um smartwatch na caixa WatchDive",
    step2Title: "A caixa mede",
    step2Body:
      "Durante o mergulho, os sensores de pressão e de temperatura da água mandam as leituras para o app do smartwatch por Bluetooth.",
    step2Alt: "WatchDive no pulso de um mergulhador na piscina",
    step3Title: "Sincronize na superfície",
    step3Body: "O perfil do mergulho vai para o app. Você lê no seu logbook.",
    step3Alt: "Mergulhador revendo o log de mergulho no app conectado à beira da piscina",
  },
  app: {
    kicker: "App · DIVEROID 3.0",
    h2: "Salvo assim que você sobe.",
    lead: "O WatchDive sincroniza com o DIVEROID App 3.0. O logbook se escreve sozinho, suas imagens levam os dados do mergulho e os pontos por perto ficam no mesmo app.",
    leadHighlight: "DIVEROID App 3.0",
    tab1: "Auto",
    tab1Desc: "Logbook e galeria",
    screen1Title: "Logbook e galeria automáticos",
    screen1Body: "Cada mergulho, com o perfil de profundidade e as suas fotos.",
    tab2: "Vídeo",
    tab2Desc: "Vídeo com dados",
    screen2Title: "Compartilhe com os dados por cima",
    screen2Body: "Profundidade, tempo e lugar, sobre as suas imagens.",
    tab3: "Pontos",
    tab3Desc: "Descobrir e avaliar",
    screen3Title: "Pontos de mergulho perto de você",
    screen3Body: "O que tem por perto e como estão as condições.",
    showAria: "Mostrar {title}",
    gotoAria: "Ir para {title}",
    prevAria: "Anterior",
    nextAria: "Próximo",
  },
  reviews: {
    kicker: "Beta",
    h2: "{count} testadores beta escreveram para a gente",
    sub: "Aviso de tradução: algumas avaliações foram traduzidas para facilitar a leitura, então o tom ou algumas nuances podem diferir do original.",
    disclosure:
      "Mostrando {published} de {total}. As outras citam detalhes do produto que ainda não terminamos de conferir, então ficam de fora até lá.",
    countryUS: "Estados Unidos",
    countryUK: "Reino Unido",
    countryKR: "Coreia do Sul",
    countrySG: "Singapura",
  },
  compat: {
    kicker: "Compatibilidade",
    h2: "Caixa + App neste lançamento. Só o App, mais adiante.",
    lead: "Este lançamento usa o sensor DIVEROID de pressão e temperatura da água que fica dentro da caixa. Só o App é outro caminho e não entra neste lançamento.",
    housingBadge: "Neste lançamento",
    housingTitle: "Caixa + App",
    housingLead: "Um sensor DIVEROID para os smartwatches deste lançamento.",
    housingBody:
      "O smartwatch não precisa de sensor próprio. Ele entra na caixa, e lá o sensor DIVEROID mede a pressão e a temperatura da água para o app.",
    housingModel1: "Todos os outros modelos de Apple Watch",
    housingModel2: "Galaxy Watch4, Galaxy Watch4 Classic, Galaxy Watch5, Galaxy Watch5 Pro",
    housingModel3:
      "Galaxy Watch6, Galaxy Watch6 Classic, Galaxy Watch FE, Galaxy Watch7, Galaxy Watch Ultra",
    housingModel4: "Galaxy Watch8, Galaxy Watch8 Classic, Galaxy Watch9",
    housingAlt: "Caixa à prova d'água WatchDive",
    appOnlyTitle: "Só o App · Mais adiante",
    appOnlyBody:
      "Não entra neste lançamento. Está planejado para os poucos smartwatches que já medem profundidade e temperatura da água.",
    appOnlyModel1: "Apple Watch Ultra",
    appOnlyModel2: "Apple Watch Ultra 2, Apple Watch Ultra 3",
    appOnlyModel3: "Galaxy Watch Ultra2",
    watchScreenAlt: "App WatchDive rodando em um smartwatch",
    footnote:
      "Seguimos conferindo mais modelos para Caixa + App. Entre na lista e a relação final chega até você na abertura.",
  },
  cameras: {
    kicker: "Também com câmeras de ação",
    h3: "Sua câmera de ação também.",
    lead: "GoPro, Insta360, Canon e outras. As imagens e o log de mergulho param no mesmo app.",
    chipMore: "e mais",
    videoAria: "Pareamento de câmera de ação e log automático de mergulho no app conectado",
  },
  safety: {
    kicker: "Na água",
    h2: "Testado na água, com os limites claros.",
    point1Title: "Caixa WatchDive · teste de resistência à água a 60 m concluído",
    point1Body: "A caixa do WatchDive concluiu um teste de resistência à água a 60 m.",
    point2Title: "Testes beta no mar concluídos",
    point2Body: "Concluímos os testes beta do produto em mergulhos reais no mar.",
    point3Title: "Pressão e temperatura medidas na caixa",
    point3Body:
      "Os sensores internos de pressão e de temperatura da água mandam as leituras para o app do smartwatch por Bluetooth.",
    disclaimer:
      "O WatchDive é um auxílio ao mergulho e não substitui treinamento. Mergulhe dentro da sua certificação e dos seus limites e siga os procedimentos de segurança de sempre.",
  },
  offer: {
    imageAlt: "Caixa WatchDive na borda da piscina",
    kicker: "Os 100 primeiros · 50% off",
    headline: "De cerca de R$ 1.600 para cerca de R$ 800 — 50% de desconto.",
    headlineStrike: "cerca de R$ 1.600",
    headlineNew: "cerca de R$ 800",
    lead: "Cadastre-se e saiba primeiro quando o WatchDive abre no Kickstarter. O preço público deve ficar em cerca de R$ 1.600 e o early bird, para os 100 primeiros, em cerca de R$ 800. Os valores em reais são estimativas; vale o valor exibido no Kickstarter.",
    leadHighlight: "saiba primeiro",
  },
  creds: {
    heading: "O time",
    nvidiaAlt: "Selo de membro do programa NVIDIA Inception",
    nvidiaTitle: "Membro do NVIDIA Inception",
    nvidiaBody: "O programa da NVIDIA para startups que constroem com IA e computação acelerada.",
    awsAlt: "Logo da Amazon Web Services",
    awsTitle: "Com tecnologia AWS",
    awsBody: "Nosso app e os dados de mergulho rodam na Amazon Web Services.",
    samsungAlt: "Equipamento de mergulho DIVEROID em uma campanha da Samsung",
    samsungFeatured: "Em um anúncio da Samsung",
    samsungLogoAlt: "Samsung",
    samsungBody: "Nosso equipamento de mergulho apareceu em um anúncio de smartphone da Samsung.",
  },
  faq: {
    kicker: "Perguntas",
    h2: "Perguntas e respostas.",
    q1: "O WatchDive é um computador de mergulho?",
    a1: "Sim. O WatchDive transforma seu smartwatch em um computador de mergulho. Ele oferece orientação de descompressão (deco) e bússola e utiliza um algoritmo de descompressão baseado em Bühlmann. A profundidade de operação recomendada é de 40 m, com profundidade máxima de resistência à água de 60 m.",
    q2: "Até que profundidade posso usar o WatchDive?",
    a2: "A caixa do WatchDive concluiu um teste de resistência à água a 60 m. Isso não é certificação independente nem promessa para qualquer ambiente. Mergulhe dentro do seu treinamento e das condições do dia.",
    q3: "Mostra parada de segurança e tempo sem descompressão?",
    a3: "Sim. Parada de segurança, alerta de velocidade de subida, profundidade, tempo de mergulho, temperatura da água e tempo sem descompressão.",
    q4: "Funciona para apneia?",
    a4: "Sim. Mergulho com cilindro e apneia.",
    q5: "Quando o Kickstarter abre?",
    a5: `Lançamento no Kickstarter em ${ptBRLaunchDate}. Deixe seu e-mail e mandamos o link assim que estiver no ar.`,
    q6: "Meu smartwatch vai funcionar?",
    a6: "Neste lançamento: Caixa + App funciona com todos os outros modelos de Apple Watch e com estes smartwatches Samsung: Galaxy Watch4, Galaxy Watch4 Classic, Galaxy Watch5, Galaxy Watch5 Pro, Galaxy Watch6, Galaxy Watch6 Classic, Galaxy Watch FE, Galaxy Watch7, Galaxy Watch Ultra, Galaxy Watch8, Galaxy Watch8 Classic e Galaxy Watch9. A caixa WatchDive usa com o app o seu sensor DIVEROID interno de pressão e temperatura da água. Mais adiante, e não entra neste lançamento: Só o App está planejado para Apple Watch Ultra, Apple Watch Ultra 2, Apple Watch Ultra 3 e Galaxy Watch Ultra2, que já trazem sensores próprios de profundidade (pressão) e de temperatura da água.",
    q7: "Como funciona?",
    a7: "A caixa mede a pressão e a temperatura da água. O Bluetooth leva as leituras até o app do seu smartwatch.",
    q8: "Quanto dura a bateria? Dá para trocar?",
    a8: "A garantia da bateria vale dois anos ou 1.000 mergulhos, o que vier primeiro. Depois disso, um centro de serviço autorizado WatchDive troca a bateria gasta mediante taxa.",
  },
  footer: {
    brand: "WatchDive",
    legal:
      "© {year} WatchDive · operado pela DIVEROID LTD (empresa nº 16343651, registrada na Inglaterra). Em breve no Kickstarter.",
    terms: "Termos",
    privacy: "Política de Privacidade",
    nvidiaTrademark:
      "© {year} NVIDIA, o logo NVIDIA e NVIDIA Inception são marcas e/ou marcas registradas da NVIDIA Corporation nos EUA e em outros países.",
  },
  countdown: {
    launched: "A campanha no Kickstarter está abrindo agora.",
    opens: `Lançamento no Kickstarter em ${ptBRLaunchDate}`,
    ariaPending: "Tempo até o lançamento no Kickstarter",
    ariaLive:
      "{days} dias, {hours} horas, {minutes} minutos e {seconds} segundos até o lançamento no Kickstarter",
    days: "Dias",
    hrs: "Hrs",
    min: "Min",
    sec: "Seg",
  },
  progress: {
    countLine: "{total} / {cap} mergulhadores",
    closedLabel: "Lista encerrada",
    spotsLeft: "Restam {remaining} vagas",
    capNote: "A lista para em {cap} mergulhadores e fecha quando enche.",
    aria: "Vagas ocupadas da lista de espera de pré-lançamento",
  },
  verify: {
    metaTitle: "Confirme seu e-mail — WatchDive",
    metaDescription: "Confirme o e-mail da sua lista do WatchDive.",
    back: "← WatchDive",
    confirmingTitle: "Confirmando seu e-mail…",
    confirmingBody: "Um momento enquanto confirmamos este endereço.",
    waitingTitle: "Confirme seu e-mail",
    waitingBody: "Ainda não há nada confirmado. Aperte o botão para concluir.",
    confirmButton: "Confirmar meu e-mail",
    verifiedTitle: "Seu e-mail está confirmado",
    verifiedBody:
      `Você está na lista. Mandamos o link do Kickstarter assim que a campanha abrir em ${ptBRLaunchDate}.`,
    buddyTitle: "Chame seu parceiro",
    buddyBody: "Passe seu link para os mergulhadores com quem você entra na água.",
    backHome: "Voltar ao WatchDive",
    expiredTitle: "Este link expirou",
    expiredBody:
      "Links de confirmação valem 24 horas. Volte à página do WatchDive e envie o formulário de novo para receber outro.",
    invalidTitle: "Este link não vale",
    invalidBody:
      "Um e-mail de confirmação mais recente pode ter substituído ele. Volte à página do WatchDive e envie o formulário de novo.",
    missingTitle: "Esta página abriu sem o código de confirmação",
    missingBody:
      "Abra de novo o e-mail de confirmação e toque no botão. O código está nesse link; esta página não o tem sozinha.",
    errorTitle: "Não deu para confirmar agora",
    errorBody: "Seu link continua válido. Tente de novo.",
    tryAgain: "Tentar de novo",
    footerPrivacy: "Privacidade",
    footerTerms: "Termos",
  },
  errors: {
    notFoundHeading: "Página não encontrada",
    notFoundBody: "A página que você procura não existe ou foi movida.",
    goHome: "Ir para o início",
    errorTitle: "Não foi possível carregar esta página",
    errorBody: "Deu algo errado do nosso lado. Você pode atualizar ou voltar ao início.",
    tryAgain: "Tentar de novo",
  },
  privacy: {
    metaTitle: "Política de Privacidade — WatchDive",
    metaDescription:
      "Como a DIVEROID LTD trata suas informações quando você se cadastra, escolhe a reserva de preço opcional de USD $3 e a medição opcional da página de pré-lançamento do WatchDive.",
    back: "← Voltar ao início",
    h1: "Política de Privacidade — Pré-lançamento WatchDive",
    effectiveLabel: "Data de vigência:",
    effectiveDate: "18 de outubro de 2026",
    intro1:
      'Esta Política de Privacidade explica como a DIVEROID LTD ("nós", "DIVEROID") trata suas informações quando você se cadastra na página de pré-lançamento do WatchDive para receber novidades sobre nossa próxima campanha no Kickstarter.',
    intro2:
      "Esta página registra o interesse no lançamento. Um cadastro gratuito por e-mail não é uma compra e não recebe pagamento. Se você escolher a reserva de preço opcional, o Stripe hosted Checkout cobra exatamente USD $3 agora. A taxa é somada ao preço do produto e não é deduzida do preço do produto. A reserva de preço paga garante que você pode comprar o produto por USD $149 no lançamento, esteja você ou não entre os 100 primeiros anunciados publicamente. Cobramos USD $149 depois somente quando você escolhe comprar, e não cobramos automaticamente. A taxa e o preço do produto juntos são USD $152 antes de qualquer frete ou imposto do produto que se aplique. Se frete ou imposto do produto se aplicar, informamos antes de você comprar o produto. As condições de pagamento da taxa estão nos Termos de Uso.",
    s1Title: "1. Quem somos",
    s1Company: "Empresa: DIVEROID LTD (marca: DIVEROID)",
    s1Rep: "Representante: Jay Kim",
    s1Addr: "Sede registrada: Office 12146, 182-184 High Street North, East Ham, London, United Kingdom, E6 2JA",
    s1Reg: "Nº da empresa: 16343651",
    s1Contact: "Contato de privacidade: help@diveroid.com",
    s2Title: "2. O que coletamos",
    s2Email:
      "Endereço de e-mail (obrigatório) — para enviar a confirmação que você solicita e, depois de confirmada, as novidades do lançamento do WatchDive.",
    s2Phone:
      "Número de telefone (opcional) — apenas se você optar por receber um alerta VIP de lançamento por SMS.",
    s2Security:
      "Sinais de segurança — marcadores de abuso e um bucket de rede com chave e vida curta, usados na memória do servidor para limitar solicitações automatizadas ou repetidas. Não retemos o endereço IP bruto, o bucket de rede nem o user-agent completo do navegador no registro do lead.",
    s2Usage:
      "Medição da página — tipo de aparelho (telefone, tablet ou computador), tamanho da janela do navegador, idioma da página, fuso horário, um código de país aproximado derivado do endereço IP pela rede de hospedagem, tempo na página, até onde você rolou, quanto tempo cada seção ficou na tela e cliques nomeados, como o botão de cadastro, com a posição aproximada na tela. Também registra o domínio do site de onde você veio e as tags de campanha do link (source, medium e campaign), reunidos sob um identificador de sessão aleatório que só fica guardado naquela aba do navegador. Na UE/EEE, no Reino Unido e na Suíça, ou quando não conseguimos identificar seu país, ela só funciona depois que você escolhe Permitir; nos demais lugares, funciona por padrão e você pode desativá-la em Cookies, no rodapé da página. Esse registro não inclui seu e-mail, seu número de telefone, seu endereço IP, o user-agent completo do navegador, o texto digitado, sua localização precisa nem idade ou gênero inferidos. Quando a medição é permitida, guardamos a versão do teste por até 30 dias para manter a mesma página nas próximas visitas e vinculamos o identificador de sessão e a variante ao novo cadastro, para comparar e-mails salvos e confirmados. O relatório agregado não contém endereços de e-mail. Quando os identificadores estão configurados, Google Analytics 4, Google Ads, o pixel da Meta e os mapas de calor do Microsoft Clarity seguem a mesma regra. O chat de suporte e o Vercel Web Analytics podem carregar com a página. Um código de país aproximado pode ser guardado com o seu cadastro, separadamente da medição opcional da página. A rede de hospedagem o deriva do endereço IP, junto com o fato de que o código veio dessa rede e o momento em que foi lido. Se esse sinal não puder ser usado, o país é guardado como desconhecido. Não retemos o endereço IP bruto junto com esse código de país.",
    s2NoPayment: "Reserva de preço opcional — somente se você escolher. O Stripe hosted Checkout processa os dados do seu cartão e cobra exatamente USD $3 agora. Nosso servidor guarda identificadores de pagamento, o status do pagamento e as condições da reserva que se aplicam a esse pagamento. Não guardamos o número completo do cartão, o código de segurança nem os demais dados completos do cartão. Um cadastro gratuito por e-mail não coleta dados de pagamento. A taxa de USD $3 é somada ao preço do produto e não é deduzida do preço do produto. A reserva de preço paga garante que você pode comprar o produto por USD $149 no lançamento, esteja você ou não entre os 100 primeiros anunciados publicamente. Cobramos USD $149 depois somente quando você escolhe comprar, e não cobramos, não agendamos e não autorizamos essa cobrança automaticamente. Um código de país aproximado guardado com um cadastro é separado da medição opcional da página e não é um endereço IP bruto.",
    s3Title: "3. Por que usamos",
    s3Intro: "Usamos as informações que você fornece para:",
    s3Item1: "enviar um link de uso único para confirmar que você controla o endereço de e-mail;",
    s3Item2: "avisar quando o WatchDive lançar no Kickstarter;",
    s3Item3: "compartilhar o preço early bird e novidades relacionadas ao lançamento;",
    s3Item4: "proteger o formulário e nosso serviço de envio de e-mails contra abuso;",
    s3Item5:
      "ver quais partes da página são usadas para melhorá-la (depois que você permite a medição, onde Permitir é exigido).",
    s3Outro: "Se você escolher a reserva de preço opcional, usamos os identificadores de pagamento, o status do pagamento e as condições da reserva para administrar essa reserva. Não usaremos suas informações para fins não relacionados.",
    s4Title: "4. Base legal",
    s4Body:
      "Enviar o formulário solicita um e-mail operacional de confirmação. Seu registro na lista de espera e o consentimento para receber novidades do lançamento só se completam depois que você usa o link de confirmação. Cookies de marketing e de medição: na UE/EEE, no Reino Unido e na Suíça, ou quando não conseguimos identificar seu país, só funcionam depois que você escolhe Permitir (consentimento). Nos demais lugares, funcionam por padrão com base no nosso legítimo interesse em medir nossa publicidade, e você pode desativá-los a qualquer momento em Cookies, no rodapé da página. Agora não, ou um sinal Global Privacy Control do navegador, os mantém desligados em qualquer lugar. Um cookie de país de curta duração registra qual dessas regras se aplica. Esse cookie guarda um código de país aproximado derivado do endereço IP pela rede de hospedagem, não o endereço IP bruto. Um cookie de idioma mantém a página no idioma que você escolheu. Você pode retirar seu consentimento a qualquer momento (veja a Seção 7).",
    s5Title: "5. Compartilhamento e transferência internacional",
    s5Body:
      "Usamos operadores para manter esta página: a Stripe, que fornece o Stripe hosted Checkout para a reserva de preço opcional de USD $3, a Vercel para hospedagem e Web Analytics, Resend para e-mails de confirmação e de novidades, Notion para os registros da lista de espera e, separadamente, os resumos de medição da página, nosso próprio chat de suporte, e Google e Meta só quando essas tags estão ativadas e a medição está ligada para você (veja a Seção 4). Um provedor de SMS só é usado se você escolher receber um alerta por mensagem de texto. Esses provedores podem armazenar dados fora da Coreia, inclusive nos Estados Unidos. Compartilhamos apenas o que cada serviço precisa e nunca vendemos suas informações pessoais.",
    s6Title: "6. Por quanto tempo guardamos",
    s6Body:
      "Guardamos os dados da lista de espera até o fim da campanha de lançamento do WatchDive ou até você pedir a exclusão ou cancelar a inscrição — o que ocorrer primeiro. Os resumos de medição da página ficam guardados por até 12 meses e depois são excluídos. Após um pedido de exclusão, apagamos os registros correspondentes sem demora injustificada. Se você pagar a taxa opcional de reserva, guardamos os identificadores de pagamento, o status do pagamento e as condições da reserva desse pagamento somente para administrar a reserva e para cumprir exigências legais e contábeis aplicáveis.",
    s7Title: "7. Seus direitos",
    s7Intro: "Você pode, a qualquer momento:",
    s7Item1: "perguntar quais informações temos sobre você;",
    s7Item2: "pedir que a gente corrija ou exclua;",
    s7Item3: "cancelar a inscrição de e-mails (pelo link em qualquer e-mail que enviarmos) ou SMS;",
    s7Item4: "retirar seu consentimento.",
    s7Outro: "Para exercer qualquer um desses direitos, escreva para help@diveroid.com.",
    s8Title: "8. Crianças",
    s8Body:
      "Esta página não é destinada a menores de 14 anos, e não coletamos informações deles de forma consciente.",
    s9Title: "9. Alterações nesta política",
    s9Body:
      "Podemos atualizar esta Política de Privacidade de tempos em tempos. A versão mais recente estará sempre disponível nesta página, com a data de vigência no topo.",
    s10Title: "10. Contato",
    s10Body: "Dúvidas sobre sua privacidade? Escreva para help@diveroid.com.",
    footerLine: "DIVEROID LTD · Registrada na Inglaterra · Nº da empresa 16343651",
  },
  terms: {
    metaTitle: "Termos de Uso — WatchDive",
    metaDescription:
      "Termos de Uso da página de pré-lançamento do WatchDive, operada pela DIVEROID LTD, incluindo a reserva de preço opcional de USD $3.",
    back: "← Voltar ao início",
    h1: "Termos de Uso — Pré-lançamento WatchDive",
    effectiveLabel: "Data de vigência:",
    effectiveDate: "18 de outubro de 2026",
    intro:
      'Bem-vindo à página de pré-lançamento do WatchDive, operada pela DIVEROID LTD ("nós", "DIVEROID"). Ao usar esta página, ao se cadastrar e, se escolher, ao pagar a taxa opcional de reserva de preço, você concorda com os termos a seguir.',
    s1Title: "1. O que é esta página",
    s1Body:
      "Esta página permite registrar seu interesse no WatchDive e receber novidades sobre nossa próxima campanha no Kickstarter. Um cadastro gratuito por e-mail não é uma compra, não recebe pagamento, não reserva uma unidade e não garante um preço. Você pode, separadamente, escolher uma reserva de preço opcional pagando exatamente USD $3 agora pelo Stripe hosted Checkout. Essa taxa é somada ao preço do produto e não é deduzida do preço do produto. A reserva de preço paga garante que você pode comprar o produto por USD $149 no lançamento, esteja você ou não entre os 100 primeiros anunciados publicamente. Cobramos USD $149 depois somente quando você escolhe comprar, e não cobramos, não agendamos e não autorizamos essa cobrança automaticamente. A taxa de USD $3 e o preço do produto de USD $149 juntos são USD $152 antes de qualquer frete ou imposto do produto que se aplique. Se frete ou imposto do produto se aplicar, informamos antes de você comprar o produto. A taxa de USD $3 não é reembolsável, exceto se cancelarmos o lançamento do produto, caso em que devolvemos a taxa. Nada nestes termos limita um direito que a lei aplicável não nos permite limitar, e estes termos não exigem que você abra mão de tal direito.",
    s2Title: "2. Informações de pré-lançamento",
    s2Body:
      "O WatchDive ainda está em desenvolvimento. As informações públicas mostradas aqui — incluindo funções, compatibilidade, especificações, o preço early bird público e a data de lançamento — são fornecidas apenas a título informativo e podem mudar antes ou durante a campanha no Kickstarter. Um cadastro gratuito por e-mail não reserva uma unidade nem garante um preço específico. A reserva de preço paga garante que você pode comprar o produto por USD $149 no lançamento, esteja você ou não entre os 100 primeiros anunciados publicamente.",
    s3Title: "3. Novidades por e-mail e SMS",
    s3Body:
      "Enviar o formulário solicita um único e-mail operacional com um link de confirmação. Seu registro na lista de espera e a concordância em receber novidades de lançamento e marketing só se completam quando você usa esse link. Se você também informar um telefone, concorda com o aviso opcional por SMS descrito ao lado daquele campo. Você pode cancelar o marketing a qualquer momento pelo link de um e-mail de marketing ou falando com a gente. Como tratamos seus dados está descrito na nossa Política de Privacidade.",
    s3PrivacyLink: "Política de Privacidade",
    s4Title: "4. Propriedade intelectual",
    s4Body:
      "Todo o conteúdo desta página — incluindo os nomes WatchDive e DIVEROID, logos, textos, imagens e vídeos — pertence à DIVEROID LTD ou a seus licenciadores. Você não pode copiá-lo nem reutilizá-lo sem nossa permissão.",
    s5Title: "5. Isenção de responsabilidade",
    s5Body1:
      "O WatchDive é um auxílio ao mergulho projetado para funcionar com um smartwatch compatível. Quando lançado, destina-se a apoiar — não substituir — o treinamento adequado de mergulho e a certificação. Mergulhe sempre dentro do seu treinamento e siga práticas seguras de mergulho.",
    s5Body2:
      'Esta página é fornecida "como está", sem garantias de qualquer tipo. Não nos responsabilizamos por danos decorrentes do seu uso desta página. Esse limite não se aplica onde a lei aplicável não o permite, e estes termos não exigem que você abra mão de um direito que a lei aplicável preserva.',
    s6Title: "6. Lei aplicável",
    s6Body: "Estes termos são regidos pelas leis da República da Coreia.",
    s7Title: "7. Contato",
    s7Body: "Dúvidas? Escreva para help@diveroid.com.",
    footerLine: "DIVEROID LTD · Registrada na Inglaterra · Nº da empresa 16343651",
  },
};

/** Inserted beside the existing first-100 guarantee. English source stays in frozen-landing-en.ts. */
const LOWEST_LAUNCH_PRICE: Record<FrozenLandingLocale, { after: string; sentence: string }> = {
  en: {
    after: "whether or not you are among the public first 100.",
    sentence: "That USD $149 price is the lowest launch price.",
  },
  ko: {
    after: "출시 시 제품을 USD $149에 구매할 수 있음을 보장합니다.",
    sentence: "USD $149는 최저 출시가입니다.",
  },
  "zh-CN": {
    after: "无论你是否属于公开的前 100 名。",
    sentence: "USD $149 是最低发布价。",
  },
  "zh-TW": {
    after: "無論你是否屬於公開的前 100 名。",
    sentence: "USD $149 是最低上市價。",
  },
  ja: {
    after: "ローンチ時に製品を USD $149 で購入できることを保証します。",
    sentence: "USD $149 は最低の発売価格です。",
  },
  es: {
    after: "estés o no entre los 100 primeros públicos.",
    sentence: "USD $149 es el precio de lanzamiento más bajo.",
  },
  fr: {
    after: "que vous figuriez ou non parmi les 100 premiers annoncés publiquement.",
    sentence: "USD $149 est le prix de lancement le plus bas.",
  },
  de: {
    after: "ob du zu den öffentlichen ersten 100 gehörst oder nicht.",
    sentence: "USD $149 ist der niedrigste Startpreis.",
  },
  "pt-BR": {
    after: "esteja você ou não entre os 100 primeiros anunciados publicamente.",
    sentence: "USD $149 é o menor preço de lançamento.",
  },
  nl: {
    after: "of je nu wel of niet bij de openbare eerste 100 hoort.",
    sentence: "Die prijs van USD $149 is de laagste lanceringsprijs.",
  },
  it: {
    after: "che tu sia o no tra i primi 100 pubblici.",
    sentence: "USD $149 è il prezzo di lancio più basso.",
  },
};

function insertAfter(text: string, after: string, sentence: string): string {
  if (text.includes(sentence) || !text.includes(after)) return text;
  return text.replaceAll(after, `${after} ${sentence}`);
}

function withLowestLaunchPrice(
  messages: FrozenLandingMessages,
  locale: FrozenLandingLocale,
): FrozenLandingMessages {
  const { after, sentence } = LOWEST_LAUNCH_PRICE[locale];
  return {
    ...messages,
    privacy: {
      ...messages.privacy,
      intro2: insertAfter(messages.privacy.intro2, after, sentence),
      s2NoPayment: insertAfter(messages.privacy.s2NoPayment, after, sentence),
    },
    terms: {
      ...messages.terms,
      s1Body: insertAfter(messages.terms.s1Body, after, sentence),
      s2Body: insertAfter(messages.terms.s2Body, after, sentence),
    },
  };
}

export const FROZEN_LANDING_MESSAGES: Record<FrozenLandingLocale, FrozenLandingMessages> = {
  en: withLowestLaunchPrice(en, "en"),
  ko: withLowestLaunchPrice(ko, "ko"),
  "zh-CN": withLowestLaunchPrice(zhCN, "zh-CN"),
  "zh-TW": withLowestLaunchPrice(zhTW, "zh-TW"),
  ja: withLowestLaunchPrice(ja, "ja"),
  es: withLowestLaunchPrice(es, "es"),
  fr: withLowestLaunchPrice(fr, "fr"),
  de: withLowestLaunchPrice(de, "de"),
  "pt-BR": withLowestLaunchPrice(ptBR, "pt-BR"),
  nl: withLowestLaunchPrice(NL_FROZEN_LANDING_MESSAGES, "nl"),
  it: withLowestLaunchPrice(IT_FROZEN_LANDING_MESSAGES, "it"),
};
