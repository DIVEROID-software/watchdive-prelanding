// Buddy Invite copy for every surface: landing card, leaderboard, status page,
// mails and the official rules. Numbers are interpolated from program.ts only
// ({placeholders}); never type a threshold, stock, price or hour count here.
//
// Placeholders: {count} {remaining} {tier} {hours} {price} {seats} {stock}
// {winners} {cap} {noticeDays} {min} {max} {codeMin} {codeMax} {hoursFirst}
// {hoursBuddy} {nickname} {time} {reward} {lightValue} {prizeValue} {ageKr}
// {ageOther} {longStop} {deliveryBy} {taxFree} {taxRate} — {longStop},
// {deliveryBy} and {launchDate} arrive already
// written in the locale's own date form (values.ts), so each sentence around
// them is phrased for that form.
//
// ko and en are the reviewed source; the other locales are native edits
// of them (tests/referralCopy.test.ts checks keys, placeholders and claim words).
//
// Editing rules every locale follows (2026-10-22 copy review):
//   - Same words as the frozen landing (src/lib/i18n/frozen-landing-messages.ts)
//     for waitlist, Kickstarter, early bird, backer, confirm and buddy, and the
//     same form of address (du / tú / vous / você / je / 你).
//   - Tier names keep " · " before the friend count: the landing card shows
//     only the part before it (src/routes/index.tsx).
//   - A string that takes {count} or {remaining} must read correctly for 1 as
//     well as for 12. Languages with plural nouns use "Label: {count}" or
//     "{remaining} more" shapes instead of "{count} friends".
//   - The rules state only what the ledger and ops review actually do.

import type { Locale } from "../i18n/locale.ts";
import type { ReferralTierId } from "./program.ts";

export type ReferralCopy = {
  event: {
    label: string;
    headline: string;
    subline: string;
    // Western locales put the noun in the caption; their numeric unit is empty.
    badges: { unit: string; one: string; other: string; top: string };
    reached: string;
    next: string;
    conditionsTitle: string;
    earlyQualifier: string;
    conditions: { team: string; leader: string; top: string };
    benefits: Record<ReferralTierId | "top", string>;
  };
  programName: string;
  tiers: Record<ReferralTierId, { name: string; reward: string }>;
  top: { name: string; reward: string };
  countingNote: string;
  card: {
    title: string;
    body: string;
    progress: string;
    progressNone: string;
    progressMax: string;
    statusLink: string;
    rulesLink: string;
    /** For someone who arrived through an invite link: what the inviter can see. */
    invitedNote: string;
  };
  leaderboard: {
    title: string;
    subtitle: string;
    entry: string;
    privateDiver: string;
    empty: string;
    closed: string;
    rulesLink: string;
  };
  status: {
    title: string;
    countLabel: string;
    tierLabel: string;
    tierNone: string;
    rankLabel: string;
    rankNone: string;
    earlyNotice: string;
    lightEligible: string;
    lightGone: string;
    shareTitle: string;
    nicknameLabel: string;
    nicknameHelp: string;
    nicknameHiddenNote: string;
    leaderboardToggle: string;
    noticesToggle: string;
    save: string;
    saving: string;
    saved: string;
    invalidLink: string;
    errors: Record<
      "too_short" | "too_long" | "contact_info" | "link" | "reserved" | "invalid_chars" | "failed",
      string
    >;
  };
  /** Memorable code. Secondary to the invite link. Bounds come from {codeMin}/{codeMax}. */
  shareCode: {
    mine: string;
    copy: string;
    copied: string;
    claimSummary: string;
    claimHelp: string;
    claimPlaceholder: string;
    claimButton: string;
    claimSaving: string;
    claimSaved: string;
    lockedNote: string;
    onceNote: string;
    signupAsk: string;
    signupPlaceholder: string;
    signupUnknown: string;
    errors: Record<
      | "too_short"
      | "too_long"
      | "invalid_chars"
      | "contact_info"
      | "link"
      | "reserved"
      | "profanity"
      | "taken"
      | "locked"
      | "already_claimed"
      | "failed",
      string
    >;
  };
  mail: {
    eventHeading: string;
    shareHeading: string;
    conditions: string[];
    welcomeSubject: string;
    welcomeHeading: string;
    welcomeIntro: string;
    welcomeCode: string;
    welcomeTiersHeading: string;
    welcomeButton: string;
    welcomeFallback: string;
    welcomeStatus: string;
    welcomeRules: string;
    welcomeOutro: string;
    noticeSubject: string;
    noticeHeading: string;
    noticeBody: string;
    /**
     * Catalog lines for a progress card. The status notice mail does not
     * render them: that mail states the count and tiers already reached.
     */
    noticeTierReached: string;
    noticeNext: string;
    noticeMax: string;
    noticeButton: string;
    noticeFooter: string;
  };
  rules: {
    title: string;
    updated: string;
    /**
     * The words in the "Leaderboard and privacy" section that name the privacy
     * policy, exactly as they appear there; the rules page links them to the
     * policy's Buddy Invite section (`#buddy-invite`).
     */
    privacyLink: string;
    sections: { heading: string; paragraphs: string[] }[];
  };
};

const en: ReferralCopy = {
  event: {
    label: "EVENT",
    headline: "Bring your buddies. Unlock rewards you won’t want to miss.",
    subline: "Start with {count}. Rewards grow with every friend who confirms their email.",
    badges: { unit: "", one: "buddy invited", other: "buddies invited", top: "Invite ranking" },
    reached: "Reached",
    next: "Up next",
    conditionsTitle: "Good to know",
    earlyQualifier: "Ahead of the general list",
    conditions: {
      team: "Use your private {price} Dive Team link on the Kickstarter website during the live campaign, even after the public {seats} spots fill. One pledge per member; don’t share the link.",
      leader:
        "Light worth about {lightValue}; {stock} units, in order the tier is reached. Shipping and taxes are paid by the recipient.",
      top: "Top {winners} at the close each receive a WatchDive, even if the campaign is late or does not go ahead. Shipping and taxes are paid by the recipient.",
    },
    benefits: {
      first: "Launch email {hoursFirst} hour earlier",
      buddy: "Launch email {hoursBuddy} hours earlier",
      team: "Keep the {price} early-bird price",
      leader: "Underwater light · first {stock}",
      top: "Receive a WatchDive",
    },
  },
  programName: "Buddy Invite",
  tiers: {
    first: {
      name: "First invite · 1 friend",
      reward: "Get the Kickstarter launch email {hours} hour before the general list.",
    },
    buddy: {
      name: "Buddy · 3 friends",
      reward: "Get the Kickstarter launch email {hours} hours before the general list.",
    },
    team: {
      name: "Dive Team · 5 friends",
      reward:
        "Get a private Kickstarter reward link at the {price} early-bird price. It works during the live campaign on the Kickstarter website, even after the early-bird spots for the first {seats} backers are gone. One pledge per Dive Team member. Please don’t share the link.",
    },
    leader: {
      name: "Dive Leader · 10 friends",
      reward:
        "Get an underwater light worth about {lightValue}. {stock} in stock, awarded in the order people reach 10. Shipping and taxes are paid by the recipient.",
    },
  },
  top: {
    name: "Top {winners} inviters",
    reward:
      "The {winners} people with the most verified friends at the closing time each get one WatchDive, even if the campaign is late or does not go ahead. Shipping and taxes are paid by the recipient.",
  },
  countingNote: "Only friends who confirm their email count.",
  card: {
    title: "Invite your dive buddies",
    body: "Share your link with divers you know. Rewards grow with every friend who confirms their email.",
    progress: "{count} joined · {remaining} more for {tier}",
    progressNone: "No friends yet · {remaining} more for {tier}",
    progressMax: "{count} joined · every tier reached. Go for the top {winners}.",
    statusLink: "See my invites",
    rulesLink: "Official rules",
    invitedNote:
      "You were invited by a friend. When you confirm your email, they get credit for one friend. They see only the number, never your email.",
  },
  leaderboard: {
    title: "Buddy Invite top {winners}",
    subtitle: "Verified friends only · as of {time} · subject to review",
    entry: "{count} joined",
    privateDiver: "Private diver",
    empty: "No one is on the board yet. Your first invite could put you here.",
    closed: "The Buddy Invite contest has closed. Winners are being reviewed.",
    rulesLink: "Official rules",
  },
  status: {
    title: "My Buddy Invite",
    countLabel: "Friends who joined",
    tierLabel: "Current tier",
    tierNone: "None yet",
    rankLabel: "Leaderboard rank",
    rankNone: "Not ranked yet",
    earlyNotice: "You will get the Kickstarter launch email {hours} h before the general list.",
    lightEligible:
      "You are provisionally among the first {stock} Dive Leaders. After our review we will email you about your underwater light.",
    lightGone: "All {stock} underwater lights have been claimed.",
    shareTitle: "Your invite link",
    nicknameLabel: "Nickname for the leaderboard",
    nicknameHelp:
      "{min}–{max} characters: letters, numbers, spaces, dots, hyphens or underscores. No email addresses, phone numbers, links or names that could pass for WatchDive staff.",
    nicknameHiddenNote: "This nickname was hidden by our team. Please choose another.",
    leaderboardToggle: "Show my nickname on the top {winners} leaderboard",
    noticesToggle: "Email me when a friend joins",
    save: "Save",
    saving: "Saving…",
    saved: "Saved",
    invalidLink: "This link is not valid. Open the latest link from your WatchDive email.",
    errors: {
      too_short: "Use at least {min} characters.",
      too_long: "Use at most {max} characters.",
      contact_info: "A nickname cannot contain an email address or phone number.",
      link: "A nickname cannot contain a link.",
      reserved: "Please choose a different nickname.",
      invalid_chars:
        "Use only letters, numbers, spaces, dots, hyphens or underscores, and don’t mix Latin with Cyrillic or Greek letters.",
      failed: "Could not save. Please try again.",
    },
  },
  shareCode: {
    mine: "Your referral code",
    copy: "Copy code",
    copied: "Code copied",
    claimSummary: "Choose your own code",
    claimHelp:
      "{codeMin}–{codeMax} letters or numbers. You can set this once. No email, phone number, link, or a name that could pass for WatchDive staff.",
    claimPlaceholder: "JEJUBUDDY",
    claimButton: "Save code",
    claimSaving: "Saving…",
    claimSaved: "Code saved",
    lockedNote: "Friends have already joined with this code, so it stays as it is.",
    onceNote: "This is the code you chose. It stays as it is.",
    signupAsk: "Have a referral code?",
    signupPlaceholder: "Referral code",
    signupUnknown:
      "We couldn’t match that code, so this signup isn’t linked to a friend. You’re still on the list.",
    errors: {
      too_short: "Use at least {codeMin} characters.",
      too_long: "Use at most {codeMax} characters.",
      invalid_chars: "Use only letters and numbers.",
      contact_info: "A code cannot contain an email address or phone number.",
      link: "A code cannot contain a link.",
      reserved: "Please choose a different code.",
      profanity: "Please choose a different code.",
      taken: "That code is already in use. Please choose another.",
      locked: "Friends have already joined with this code, so it stays as it is.",
      already_claimed: "You already chose a code, and it stays as it is.",
      failed: "Could not save the code. Please try again.",
    },
  },
  mail: {
    eventHeading: "Event overview",
    shareHeading: "Share link · referral code",
    conditions: [
      "Only friends who confirm their email count. No purchase necessary.",
      "Dive Team: the {price} private Kickstarter link works during the live campaign on the Kickstarter website; one pledge per member; please don’t share it.",
      "Underwater light worth about {lightValue}, {stock} units, in the order people reach {count}.",
      "Top {winners} at the close each get one WatchDive, even if the campaign is late or doesn’t go ahead.",
      "Recipients pay shipping and taxes.",
    ],
    welcomeSubject: "You’re on the WatchDive waitlist — invite your buddies",
    welcomeHeading: "You’re on the WatchDive waitlist",
    welcomeIntro:
      "Your email is confirmed. Share your personal invite link with divers you know. Rewards grow with every friend who confirms their email.",
    welcomeCode: "Your referral code:",
    welcomeTiersHeading: "Buddy Invite rewards",
    welcomeButton: "Share my invite link",
    welcomeFallback: "Or copy this link:",
    welcomeStatus: "Check your invites and set a leaderboard nickname:",
    welcomeRules: "Eligibility, closing time, taxes and all other conditions are in the official rules.",
    welcomeOutro: "We will email you when WatchDive goes live on Kickstarter.",
    noticeSubject: "A buddy joined through your link ({count} so far)",
    noticeHeading: "A buddy joined through your link",
    noticeBody: "Friends who joined through your link and confirmed their email: {count}.",
    noticeTierReached: "You reached {tier}: {reward}",
    noticeNext: "{remaining} more for {tier}.",
    noticeMax: "Every tier reached. Keep going for the top {winners}.",
    noticeButton: "See my invites",
    noticeFooter: "You can turn these emails off on your invite page.",
  },
  rules: {
    title: "Buddy Invite official rules",
    updated: "Last updated: 22 October 2026",
    privacyLink: "privacy policy",
    sections: [
      {
        heading: "Organizer",
        paragraphs: [
          "Buddy Invite is run by DIVEROID LTD, the maker of WatchDive (company no. 16343651, Office 12146, 182-184 High Street North, East Ham, London E6 2JA, United Kingdom). Questions: help@diveroid.com.",
        ],
      },
      {
        heading: "Who can take part",
        paragraphs: [
          "You must be {ageOther} or older, or {ageKr} or older if you live in South Korea, and at least the age of majority where you live. Employees and contractors of DIVEROID LTD and its group companies, people who help run this program, and their households cannot receive physical rewards. You may join from anywhere, but underwater lights and WatchDive prizes can only be sent to a country the WatchDive Kickstarter campaign ships to. We will publish that list on this page before the closing time. If you live elsewhere, you still get the early launch email and the Dive Team link, but a physical reward passes to the next person in order. The program is void where prohibited by law.",
        ],
      },
      {
        heading: "Period",
        paragraphs: [
          "The program starts on 22 October 2026 and closes immediately before the WatchDive Kickstarter campaign goes live, and no later than {longStop}. The campaign is planned for {launchDate}. We will announce the exact closing time on this page and by email at least {noticeDays} days in advance.",
        ],
      },
      {
        heading: "How to take part",
        paragraphs: [
          "Join the WatchDive waitlist and confirm your email. You then get a personal invite link and a referral code. A friend counts for you when they join through your link or enter your code, then confirm their email.",
          "No purchase or Kickstarter pledge is needed to take part or to win. You use the early-bird price link only if you choose to back the campaign.",
        ],
      },
      {
        heading: "What counts",
        paragraphs: [
          "Only friends who confirm their email count, and each person counts once. A repeat sign-up by the same person does not count again, including the same mailbox written another way (for example a Gmail address with dots or a +tag, or the same name at icloud.com, me.com and mac.com). Your own address never counts for you, and inviting yourself with another address breaks the fair play rules. Addresses from known disposable email services and sign-ups flagged as abusive do not count either.",
          "A friend counts for the invite link or referral code they used when they first joined the waitlist. Joining again through another link or code does not move them to another inviter or count them twice. Friends who joined through your link and confirmed their email before the program started on 22 October 2026 also count.",
          "At most {cap} friends are counted for one person per day, by the day each friend confirms (Korea Standard Time). Friends over that limit are not counted, and they do not carry over to a later day. Friends who confirm after the closing time do not count.",
          "Counts are frozen at the closing time. A counted friend who later unsubscribes from WatchDive emails still counts. A friend who asks us to delete their data, or whom we remove in review, stops counting.",
          "Once you reach a tier and we tell you, you keep it unless our review finds that the friends who got you there broke these rules. If you unsubscribe from WatchDive emails yourself, you keep the rewards you have reached, but we can no longer send you the early launch email or notices.",
        ],
      },
      {
        heading: "Fair play",
        paragraphs: [
          "One entry per person. Share your link only with people you know who would want to hear about WatchDive. You may not sign up other people without their consent, pay or reward anyone for signing up, send bulk or unsolicited messages, use referral-exchange sites, post your link where promotion is not allowed (including replies or comments on WatchDive’s own ads), or buy ads that use your link. Friends gained that way do not count. If you post your link in public, say that you receive a reward when people join.",
          "Each person and each household can receive at most one underwater light and one WatchDive prize; one person can win both. We check this at shipping by name, address and phone number.",
        ],
      },
      {
        heading: "Rewards",
        paragraphs: [
          "1 friend: the Kickstarter launch email {hoursFirst} hour before the general list. The general list is everyone on the waitlist who has not reached a Buddy Invite tier.",
          "3 friends (Buddy): the launch email {hoursBuddy} hours before the general list.",
          "5 friends (Dive Team): before the campaign goes live, we email you a private Kickstarter reward link at the {price} early-bird price. You can use it while the campaign is live, on the Kickstarter website (desktop or mobile browser, signed in), even after the early-bird spots for the first {seats} backers are gone. It does not work in the Kickstarter app, for late pledges or in the pledge manager. One pledge per Dive Team member; please do not share the link. Shipping and any taxes are charged as for other backers.",
          "10 friends (Dive Leader): one underwater light worth about {lightValue}. We have {stock}. They go to the first {stock} people to reach 10 friends, in the order they reach it. When they are gone, we will say so on this page.",
          "Top {winners}: the {winners} people with the most counted friends at the closing time each get one WatchDive. If two people have the same count, the one who reached it first ranks higher.",
          "A WatchDive prize is one WatchDive sensor housing, in the Apple Watch or Galaxy Watch version of the winner’s choice, worth {prizeValue} (the planned public price). The watch is not included, and WatchDive works only with the supported watch models listed on our site. Prizes have no cash alternative.",
        ],
      },
      {
        heading: "If the campaign is late or does not go ahead",
        paragraphs: [
          "If the Kickstarter campaign has not gone live by {longStop}, the program closes at that time anyway. Once we have announced the closing time, we move it at most once, and only with at least 48 hours’ email notice before the original time. Even if the campaign does not reach its goal, is cancelled or is delayed, the top {winners} still each receive a WatchDive. If we end the program early, we rank people by their counts at that time and award the top {winners} prizes on that basis.",
        ],
      },
      {
        heading: "Review and disqualification",
        paragraphs: [
          "The underwater light order and the leaderboard ranking are provisional until review. Before any light or WatchDive is sent, we review the counted friends. We may remove friends that break these rules and disqualify anyone who uses fake or automated sign-ups or breaks the fair play rules. We email winners within 14 days after the closing time (lights: within 14 days after review). If a winner does not reply within 14 days, or cannot receive the reward under these rules, the light passes to the next Dive Leader in the order of reaching 10 friends, and a WatchDive prize passes to the next person in the ranking.",
        ],
      },
      {
        heading: "Delivery, shipping and taxes",
        paragraphs: [
          "Recipients pay shipping and any import duties or taxes. We ship only to countries the WatchDive Kickstarter campaign ships to. Lights are sent after review, and all physical rewards are sent before {deliveryBy}.",
          "For winners who live in South Korea, Korean law requires the payer to withhold {taxRate}% income tax (other income tax plus local income tax) on a prize whose taxable value is over {taxFree}. This applies to both the underwater light (worth about {lightValue}) and the WatchDive. Before we ship, we tell you the amount and ask you to pay it to us, and we report and pay it to the tax office. For this we ask Korean winners for their legal name, resident registration number and address, used only for the tax report and kept only as long as tax law requires.",
        ],
      },
      {
        heading: "Leaderboard and privacy",
        paragraphs: [
          "The leaderboard shows only a nickname you set and choose to show. Your email address is never shown. People who do not choose to show a nickname appear as “Private diver”. A nickname has {min} to {max} characters: letters, numbers, spaces, dots, hyphens and underscores, without mixing Latin with Cyrillic or Greek letters. It cannot contain an email address, phone number or link, or look like a name of WatchDive, Kickstarter or their staff (such as “admin” or “official”). We may hide a nickname that is offensive or impersonates someone. The leaderboard and the counts on your invite page are updated every few minutes, so a new friend can take a few minutes to appear.",
          "We never tell you which friends joined, only how many. See our privacy policy for how we handle waitlist data.",
        ],
      },
      {
        heading: "Changes",
        paragraphs: [
          "If we must change or end the program, we will announce it here and by email first. Changes never take away a reward you have already reached and never reduce the prizes for the top {winners}.",
        ],
      },
    ],
  },
};

const ko: ReferralCopy = {
  event: {
    label: "EVENT",
    headline: "친구와 함께 시작하는, 놓칠 수 없는 버디 초대 혜택",
    subline: "친구 {count}명부터, 이메일 인증을 마친 친구 수만큼 혜택이 커져요",
    badges: { unit: "명", one: "초대하면", other: "초대하면", top: "초대 랭킹" },
    reached: "달성",
    next: "다음 혜택",
    conditionsTitle: "유의사항",
    earlyQualifier: "일반 알림 명단보다 먼저",
    conditions: {
      team: "다이브 팀 전용 {price} 링크는 공개 얼리버드 {seats}명 마감 후에도 캠페인 진행 중 Kickstarter 웹사이트에서 사용할 수 있어요. 회원당 한 번만 후원하며, 링크는 공유하지 마세요.",
      leader:
        "수중 라이트는 약 {lightValue} 상당, 등급 달성 순서대로 {stock}개를 드려요. 배송비와 세금은 받는 분이 부담해요.",
      top: "마감 시점 상위 {winners}명에게 WatchDive를 드려요. 캠페인이 늦거나 진행되지 않아도 지급하며, 배송비와 세금은 받는 분이 부담해요.",
    },
    benefits: {
      first: "오픈 소식 {hoursFirst}시간 먼저",
      buddy: "오픈 소식 {hoursBuddy}시간 먼저",
      team: "얼리버드 {price} 그대로",
      leader: "수중 라이트 증정 · 선착순 {stock}명",
      top: "WatchDive 증정",
    },
  },
  programName: "버디 초대",
  tiers: {
    first: {
      name: "첫 초대 · 1명",
      reward: "Kickstarter 오픈 소식을 일반 명단보다 {hours}시간 먼저 이메일로 받아요.",
    },
    buddy: {
      name: "버디 · 3명",
      reward: "Kickstarter 오픈 소식을 일반 명단보다 {hours}시간 먼저 이메일로 받아요.",
    },
    team: {
      name: "다이브 팀 · 5명",
      reward:
        "얼리버드 가격 {price}로 후원할 수 있는 Kickstarter 전용 리워드 링크를 드려요. 선착순 {seats}명 공개 얼리버드가 마감된 뒤에도 캠페인 기간 중 Kickstarter 웹사이트에서 쓸 수 있어요. 다이브 팀 회원 1명당 1건이며, 링크는 다른 사람과 공유하지 말아 주세요.",
    },
    leader: {
      name: "다이브 리더 · 10명",
      reward:
        "약 {lightValue} 상당의 수중 라이트 1개를 드려요. 준비된 수량은 {stock}개로, 10명을 먼저 달성한 순서대로 드려요. 배송비와 제세공과금은 받는 분이 부담합니다.",
    },
  },
  top: {
    name: "초대 랭킹 Top {winners}",
    reward:
      "마감 시각 기준 인증을 마친 친구가 가장 많은 {winners}명에게 WatchDive를 1개씩 드려요. 캠페인이 늦어지거나 진행되지 않아도 드립니다. 배송비와 제세공과금은 받는 분이 부담합니다.",
  },
  countingNote: "이메일 인증을 마친 친구만 집계됩니다.",
  card: {
    title: "다이빙 버디를 초대하세요",
    body: "아는 다이버에게 내 링크를 공유해 주세요. 이메일 인증을 마친 친구가 늘어날수록 혜택이 커집니다.",
    progress: "{count}명 참여 · {tier}까지 {remaining}명 남았어요",
    progressNone: "아직 참여한 친구가 없어요 · {tier}까지 {remaining}명 남았어요",
    progressMax: "{count}명 참여 · 모든 단계를 달성했어요. 랭킹 Top {winners}에 도전해 보세요.",
    statusLink: "내 초대 현황 보기",
    rulesLink: "공식 규칙",
    invitedNote:
      "친구의 초대로 오셨어요. 이메일을 인증하시면 초대한 분의 집계에 1명이 더해지며, 그분에게는 인원수만 보이고 이메일은 보이지 않습니다.",
  },
  leaderboard: {
    title: "버디 초대 랭킹 Top {winners}",
    subtitle: "인증을 마친 친구만 집계 · {time} 기준 · 검수 전 잠정 순위",
    entry: "{count}명",
    privateDiver: "비공개 다이버",
    empty: "아직 랭킹에 오른 분이 없어요. 첫 초대로 이 자리에 올라 보세요.",
    closed: "버디 초대 이벤트가 마감되었습니다. 당첨자를 검수하고 있어요.",
    rulesLink: "공식 규칙",
  },
  status: {
    title: "내 버디 초대 현황",
    countLabel: "참여한 친구",
    tierLabel: "현재 단계",
    tierNone: "아직 없음",
    rankLabel: "랭킹 순위",
    rankNone: "아직 순위 없음",
    earlyNotice: "Kickstarter 오픈 소식을 일반 명단보다 {hours}시간 먼저 이메일로 받아요.",
    lightEligible:
      "수중 라이트 {stock}개 대상에 잠정적으로 들었어요. 검수를 마치면 이메일로 연락드릴게요.",
    lightGone: "수중 라이트 {stock}개가 모두 소진되었습니다.",
    shareTitle: "내 초대 링크",
    nicknameLabel: "랭킹에 표시할 닉네임",
    nicknameHelp:
      "{min}~{max}자, 글자·숫자·공백·점(.)·하이픈(-)·밑줄(_)만 쓸 수 있어요. 이메일 주소, 전화번호, 링크, WatchDive 운영진으로 오해될 수 있는 이름은 쓸 수 없어요.",
    nicknameHiddenNote: "운영팀이 이 닉네임을 숨겼어요. 다른 닉네임을 정해 주세요.",
    leaderboardToggle: "랭킹 Top {winners}에 내 닉네임 표시하기",
    noticesToggle: "친구가 참여하면 이메일로 알림 받기",
    save: "저장",
    saving: "저장 중…",
    saved: "저장했어요",
    invalidLink: "올바른 링크가 아니에요. WatchDive 이메일에 있는 최신 링크로 열어 주세요.",
    errors: {
      too_short: "{min}자 이상 입력해 주세요.",
      too_long: "{max}자 이하로 입력해 주세요.",
      contact_info: "닉네임에 이메일 주소나 전화번호를 넣을 수 없어요.",
      link: "닉네임에 링크를 넣을 수 없어요.",
      reserved: "다른 닉네임을 정해 주세요.",
      invalid_chars:
        "글자, 숫자, 공백, 점(.), 하이픈(-), 밑줄(_)만 쓸 수 있고, 라틴 문자와 키릴·그리스 문자는 섞어 쓸 수 없어요.",
      failed: "저장하지 못했어요. 다시 시도해 주세요.",
    },
  },
  shareCode: {
    mine: "내 추천 코드",
    copy: "코드 복사",
    copied: "코드를 복사했어요",
    claimSummary: "나만의 코드 정하기",
    claimHelp:
      "영문과 숫자 {codeMin}–{codeMax}자. 한 번만 정할 수 있어요. 이메일, 전화번호, 링크, WatchDive 직원으로 보일 수 있는 이름은 쓸 수 없습니다.",
    claimPlaceholder: "BUSANDIVE",
    claimButton: "코드 저장",
    claimSaving: "저장 중…",
    claimSaved: "코드를 저장했어요",
    lockedNote: "이 코드로 이미 친구가 신청해서 코드는 그대로 유지됩니다.",
    onceNote: "직접 정한 코드입니다. 이 코드는 바뀌지 않습니다.",
    signupAsk: "추천 코드가 있나요?",
    signupPlaceholder: "추천 코드",
    signupUnknown:
      "코드를 찾지 못해 이번 신청은 친구에게 연결되지 않았어요. 알림 신청은 그대로 완료됩니다.",
    errors: {
      too_short: "{codeMin}자 이상 입력해 주세요.",
      too_long: "{codeMax}자 이하로 입력해 주세요.",
      invalid_chars: "영문과 숫자만 사용할 수 있어요.",
      contact_info: "코드에 이메일 주소나 전화번호를 넣을 수 없어요.",
      link: "코드에 링크를 넣을 수 없어요.",
      reserved: "다른 코드를 골라 주세요.",
      profanity: "다른 코드를 골라 주세요.",
      taken: "이미 쓰이고 있는 코드예요. 다른 코드를 골라 주세요.",
      locked: "이 코드로 이미 친구가 신청해서 코드는 그대로 유지됩니다.",
      already_claimed: "이미 코드를 정했고, 그 코드는 바뀌지 않습니다.",
      failed: "코드를 저장하지 못했어요. 다시 시도해 주세요.",
    },
  },
  mail: {
    eventHeading: "이벤트 소개",
    shareHeading: "공유 링크 · 추천 코드",
    conditions: [
      "이메일 인증을 마친 친구만 집계됩니다. 구매 없이 참여할 수 있어요.",
      "다이브 팀: {price} 전용 링크는 캠페인 진행 중 Kickstarter 웹사이트에서 사용할 수 있어요. 회원당 한 번만 후원하고, 링크는 공유하지 말아 주세요.",
      "약 {lightValue} 상당 수중 라이트 {stock}개를 {count}명 달성 순서대로 드려요.",
      "마감 시 상위 {winners}명은 캠페인이 늦어지거나 진행되지 않아도 WatchDive를 하나씩 받아요.",
      "배송비와 세금은 수령자 부담입니다.",
    ],
    welcomeSubject: "WatchDive 출시 알림 신청 완료 · 버디를 초대하세요",
    welcomeHeading: "알림 신청이 완료되었습니다.",
    welcomeIntro:
      "이메일 인증이 완료되었습니다. 아래 내 초대 링크를 아는 다이버에게 공유해 주세요. 이메일 인증을 마친 친구가 늘어날수록 혜택이 커집니다.",
    welcomeCode: "내 추천 코드:",
    welcomeTiersHeading: "버디 초대 혜택",
    welcomeButton: "내 초대 링크 공유하기",
    welcomeFallback: "링크를 직접 복사하려면:",
    welcomeStatus: "초대 현황 확인과 랭킹 닉네임 설정:",
    welcomeRules: "참여 자격·마감·세금 등 자세한 조건은 공식 규칙에서 확인하세요.",
    welcomeOutro: "WatchDive가 Kickstarter에 공개되면 이메일로 알려드리겠습니다.",
    noticeSubject: "내 링크로 버디가 참여했어요 (지금까지 {count}명)",
    noticeHeading: "내 링크로 버디가 참여했어요",
    noticeBody: "지금까지 {count}명이 내 링크로 참여해 이메일 인증까지 마쳤어요.",
    noticeTierReached: "{tier} 달성! {reward}",
    noticeNext: "{tier}까지 {remaining}명 남았어요.",
    noticeMax: "모든 단계를 달성했어요. 랭킹 Top {winners}에 계속 도전해 보세요.",
    noticeButton: "내 초대 현황 보기",
    noticeFooter: "이 알림은 초대 현황 페이지에서 끌 수 있어요.",
  },
  rules: {
    title: "버디 초대 공식 규칙",
    updated: "최종 수정: 2026년 10월 22일",
    privacyLink: "개인정보 처리방침",
    sections: [
      {
        heading: "주최",
        paragraphs: [
          "버디 초대는 WatchDive를 만드는 DIVEROID LTD(영국 회사번호 16343651, Office 12146, 182-184 High Street North, East Ham, London E6 2JA, United Kingdom)가 운영합니다. 문의: help@diveroid.com",
        ],
      },
      {
        heading: "참여 자격",
        paragraphs: [
          "만 {ageKr}세 이상만 참여할 수 있습니다(대한민국 외 거주자는 만 {ageOther}세 이상이면서 거주지 법상 성년이어야 합니다). DIVEROID LTD 및 계열사의 임직원·계약자, 이 프로그램 운영에 참여하는 분과 그 가구원은 실물 혜택을 받을 수 없습니다. 어느 나라에서든 참여할 수 있지만, 수중 라이트와 WatchDive 경품은 WatchDive Kickstarter 캠페인의 배송 국가로만 보낼 수 있으며, 그 목록은 마감 전에 이 페이지에 공개합니다. 배송 국가 밖에 사는 분도 오픈 소식 선공개 메일과 다이브 팀 링크는 받을 수 있지만, 실물 혜택은 다음 순서의 분에게 넘어갑니다. 법으로 금지된 지역에서는 이 프로그램이 적용되지 않습니다.",
        ],
      },
      {
        heading: "기간",
        paragraphs: [
          "2026년 10월 22일에 시작해 WatchDive Kickstarter 캠페인이 공개되기 직전에 마감하며, 늦어도 {longStop}에는 마감합니다. 캠페인은 {launchDate}에 공개할 예정이며, 정확한 마감 시각은 최소 {noticeDays}일 전에 이 페이지와 이메일로 알려드립니다.",
        ],
      },
      {
        heading: "참여 방법",
        paragraphs: [
          "WatchDive 출시 알림을 신청하고 이메일을 인증하면 내 초대 링크와 추천 코드가 생깁니다. 친구가 내 링크로 들어오거나 내 추천 코드를 입력해 알림을 신청하고 이메일 인증까지 마치면 1명으로 집계됩니다.",
          "참여와 당첨에 구매나 Kickstarter 후원 조건은 없습니다. 얼리버드 가격 링크는 캠페인을 후원하기로 했을 때만 사용합니다.",
        ],
      },
      {
        heading: "집계 기준",
        paragraphs: [
          "이메일 인증을 마친 친구만 집계하며, 한 사람은 한 번만 집계합니다. 같은 사람이 다시 가입해도 다시 집계하지 않으며, 같은 메일함을 다른 형태로 쓴 주소(예: 점(.)이나 +태그를 넣은 Gmail 주소, 같은 이름의 icloud.com·me.com·mac.com 주소)도 같은 사람으로 봅니다. 본인 주소는 집계하지 않으며, 본인의 다른 주소로 자신을 초대하는 것은 공정한 참여 규칙 위반입니다. 알려진 일회용 이메일 서비스의 주소와 부정 가입으로 표시된 가입도 집계하지 않습니다.",
          "친구는 처음 알림을 신청할 때 사용한 초대 링크 또는 추천 코드의 주인에게 집계됩니다. 나중에 다른 링크나 코드로 다시 신청해도 초대한 사람이 바뀌거나 두 번 집계되지 않습니다. 프로그램 시작일(2026년 10월 22일) 전에 내 링크로 신청해 이메일 인증을 마친 친구도 집계합니다.",
          "한 사람당 하루 최대 {cap}명까지 집계하며, 날짜는 친구가 인증한 날(한국 시간 기준)로 셉니다. 이 한도를 넘은 친구는 집계하지 않으며, 다음 날로 넘어가지도 않습니다. 마감 시각 이후에 인증한 친구도 집계하지 않습니다.",
          "집계는 마감 시각 기준으로 확정됩니다. 집계된 친구가 나중에 WatchDive 메일 수신을 거부해도 계속 집계되지만, 정보 삭제를 요청했거나 검수에서 제외된 친구는 집계에서 빠집니다.",
          "단계를 달성했다는 안내를 받은 뒤에는, 검수에서 그 단계를 채운 가입이 규칙 위반으로 확인되지 않는 한 그 단계가 유지됩니다. 본인이 WatchDive 메일 수신을 거부해도 이미 달성한 혜택은 유지되지만, 오픈 소식 선공개 메일과 알림은 보내드릴 수 없습니다.",
        ],
      },
      {
        heading: "공정한 참여",
        paragraphs: [
          "1인 1회만 참여할 수 있습니다. 내 링크는 WatchDive 소식을 반길 만한 지인에게만 공유해 주세요. 본인 동의 없이 다른 사람을 신청시키는 행위, 돈이나 보상을 주고 가입을 유도하는 행위, 대량·무단 메시지 발송, 추천 링크 교환 사이트 이용, 홍보가 금지된 곳에 게시하는 행위(WatchDive 광고의 댓글이나 답글 포함), 내 링크로 광고를 집행하는 행위는 허용되지 않으며, 이런 방식으로 늘어난 가입은 집계하지 않습니다. 공개된 곳에 링크를 올릴 때는 가입하면 내가 혜택을 받는다는 사실을 함께 밝혀 주세요.",
          "수중 라이트와 WatchDive 경품은 1인당, 1가구당 각각 1개까지 받을 수 있으며, 한 사람이 둘 다 받을 수도 있습니다. 발송 시 이름, 주소, 전화번호로 확인합니다.",
        ],
      },
      {
        heading: "혜택",
        paragraphs: [
          "1명: Kickstarter 오픈 소식을 일반 명단보다 {hoursFirst}시간 먼저 이메일로 받습니다. 일반 명단은 버디 초대 단계가 없는 대기 명단 전체를 말합니다.",
          "3명(버디): 오픈 소식을 일반 명단보다 {hoursBuddy}시간 먼저 받습니다.",
          "5명(다이브 팀): 캠페인 공개 전에 얼리버드 가격 {price}로 후원할 수 있는 Kickstarter 전용 리워드 링크를 이메일로 보내 드립니다. 선착순 {seats}명 공개 얼리버드가 마감된 뒤에도 캠페인 진행 기간에 Kickstarter 웹사이트(PC 또는 모바일 브라우저, 로그인 상태)에서 사용할 수 있습니다. Kickstarter 앱, 레이트 플레지, 플레지 매니저에서는 쓸 수 없습니다. 다이브 팀 회원 1명당 1건만 후원할 수 있으며, 링크는 다른 사람과 공유하지 말아 주세요. 배송비와 세금은 다른 후원자와 같은 기준으로 부과됩니다.",
          "10명(다이브 리더): 약 {lightValue} 상당의 수중 라이트 1개를 받습니다. 준비된 수량은 {stock}개이며, 10명을 먼저 달성한 {stock}명에게 달성 순서대로 드립니다. 모두 소진되면 이 페이지에 알립니다.",
          "Top {winners}: 마감 시각 기준 집계된 친구가 가장 많은 {winners}명에게 WatchDive를 1개씩 드립니다. 집계 수가 같으면 그 수에 먼저 도달한 분이 앞섭니다.",
          "WatchDive 경품은 당첨자가 고른 Apple Watch용 또는 Galaxy Watch용 WatchDive 센서 하우징 1개(예정 정가 {prizeValue} 상당)입니다. 스마트워치는 포함되지 않으며, 사이트에 안내된 지원 모델에서만 작동합니다. 경품은 현금으로 대신 지급하지 않습니다.",
        ],
      },
      {
        heading: "캠페인이 늦어지거나 진행되지 않는 경우",
        paragraphs: [
          "Kickstarter 캠페인이 {longStop}까지 공개되지 않으면 이 프로그램은 그 시각에 마감합니다. 마감 시각을 알린 뒤에는 한 번만 변경할 수 있으며, 변경할 때는 원래 마감 시각 최소 48시간 전에 이메일로 알려드립니다. 캠페인이 목표 금액에 도달하지 못하거나 취소되거나 늦어지더라도 Top {winners}에게는 WatchDive를 1개씩 드립니다. 프로그램을 일찍 종료하는 경우 종료 시점의 집계로 순위를 정해 Top {winners} 경품을 드립니다.",
        ],
      },
      {
        heading: "검수와 실격",
        paragraphs: [
          "수중 라이트 지급 순서와 랭킹은 검수 전까지 잠정적입니다. 수중 라이트와 WatchDive를 보내기 전에 집계된 친구를 검수합니다. 규칙에 맞지 않는 가입은 집계에서 빼고, 가짜 또는 자동화된 가입을 이용하거나 공정한 참여 규칙을 어긴 경우 실격 처리할 수 있습니다. 당첨자에게는 마감 후 14일 안에(수중 라이트는 검수 후 14일 안에) 이메일로 연락드립니다. 14일 안에 회신이 없거나 이 규칙상 받을 수 없는 경우, 수중 라이트는 10명 달성 순서상 다음 다이브 리더에게, WatchDive 경품은 랭킹상 다음 분에게 넘어갑니다.",
        ],
      },
      {
        heading: "배송과 제세공과금",
        paragraphs: [
          "배송비와 관세·세금 등 제세공과금은 받는 분이 부담합니다. 배송은 WatchDive Kickstarter 캠페인의 배송 대상 국가로만 가능합니다. 수중 라이트는 검수 후 발송하며, 모든 실물 혜택은 {deliveryBy} 전에 발송합니다.",
          "대한민국 거주 당첨자의 경우, 과세 대상 금액이 {taxFree}을 넘는 경품에는 소득세법에 따라 지급자가 {taxRate}%(기타소득세 및 지방소득세)를 원천징수해야 합니다. 이는 수중 라이트(약 {lightValue} 상당)와 WatchDive 모두에 해당합니다. 발송 전에 해당 금액을 안내드리며, 이를 회사에 입금해 주시면 회사가 세무서에 신고·납부합니다. 이를 위해 한국 당첨자에게 성명, 주민등록번호, 주소를 받으며, 세무 신고에만 쓰고 세법이 정한 기간만 보관합니다.",
        ],
      },
      {
        heading: "랭킹과 개인정보",
        paragraphs: [
          "랭킹에는 본인이 정하고 공개를 선택한 닉네임만 표시합니다. 이메일 주소는 절대 공개하지 않습니다. 닉네임 공개를 선택하지 않은 분은 ‘비공개 다이버’로 표시됩니다. 닉네임은 {min}~{max}자의 글자, 숫자, 공백, 점(.), 하이픈(-), 밑줄(_)로 정하며, 라틴 문자와 키릴·그리스 문자를 섞어 쓸 수 없습니다. 이메일 주소, 전화번호, 링크를 넣거나 WatchDive·Kickstarter 또는 운영진으로 보일 수 있는 이름(예: admin, 공식)은 쓸 수 없습니다. 불쾌하거나 타인을 사칭하는 닉네임은 숨길 수 있습니다. 랭킹과 초대 현황 페이지의 인원수는 몇 분마다 갱신되므로, 새로 참여한 친구가 반영되기까지 몇 분 걸릴 수 있습니다.",
          "초대한 친구가 누구인지는 알려드리지 않고, 참여한 인원수만 알려드립니다. 대기 명단 정보 처리는 개인정보 처리방침을 따릅니다.",
        ],
      },
      {
        heading: "변경",
        paragraphs: [
          "프로그램을 변경하거나 종료해야 하는 경우 이 페이지와 이메일로 먼저 알려드립니다. 변경으로 이미 달성한 혜택이 없어지거나 Top {winners} 경품이 줄어드는 일은 없습니다.",
        ],
      },
    ],
  },
};

const zhCN: ReferralCopy = {
  event: {
    label: "EVENT",
    headline: "邀上潜伴，解锁不容错过的好礼",
    subline: "从 {count} 位好友开始，完成邮箱验证的好友越多，奖励越丰富。",
    badges: { unit: "位", one: "邀请好友", other: "邀请好友", top: "邀请排名" },
    reached: "已达成",
    next: "下一档",
    conditionsTitle: "活动须知",
    earlyQualifier: "比普通名单更早收到",
    conditions: {
      team: "Dive Team 专属 {price} 链接可在活动进行期间通过 Kickstarter 网站使用，即使公开早鸟名额 {seats} 个已满。每位成员限支持一次，请勿分享链接。",
      leader:
        "潜水灯价值约 {lightValue}，共 {stock} 个，按达成等级的先后顺序发放。运费和税费由收件人承担。",
      top: "截止时排名前 {winners} 位各获赠一台 WatchDive，即使众筹延期或未能开展也会发放。运费和税费由收件人承担。",
    },
    benefits: {
      first: "提前 {hoursFirst} 小时收到上线邮件",
      buddy: "提前 {hoursBuddy} 小时收到上线邮件",
      team: "仍享 {price} 早鸟价",
      leader: "赠送潜水灯 · 前 {stock} 位",
      top: "获赠 WatchDive",
    },
  },
  programName: "潜伴邀请",
  tiers: {
    first: {
      name: "首次邀请 · 1 位朋友",
      reward: "比普通名单早 {hours} 小时收到 Kickstarter 开启通知邮件。",
    },
    buddy: {
      name: "潜伴 · 3 位朋友",
      reward: "比普通名单早 {hours} 小时收到 Kickstarter 开启通知邮件。",
    },
    team: {
      name: "潜水小队 · 5 位朋友",
      reward:
        "获得以 {price} 早鸟价支持的专属 Kickstarter 回报链接。众筹进行期间可在 Kickstarter 网站使用，即使前 {seats} 名支持者的早鸟名额已满也可以。每位潜水小队成员限支持 1 次，请勿分享此链接。",
    },
    leader: {
      name: "潜水队长 · 10 位朋友",
      reward:
        "获得 1 个价值约 {lightValue} 的潜水灯。共 {stock} 个，按达到 10 位朋友的先后顺序发放。运费和税费由收件人承担。",
    },
  },
  top: {
    name: "邀请榜前 {winners} 名",
    reward:
      "截止时已验证朋友最多的 {winners} 位各获得 1 台 WatchDive；即使众筹延期或未能进行，也照常发放。运费和税费由收件人承担。",
  },
  countingNote: "只有确认邮箱的朋友才会计入。",
  card: {
    title: "邀请你的潜伴",
    body: "把链接分享给认识的潜伴。每多一位朋友确认邮箱，奖励就更进一步。",
    progress: "已加入 {count} 位 · 再邀 {remaining} 位达成“{tier}”",
    progressNone: "还没有朋友加入 · 再邀 {remaining} 位达成“{tier}”",
    progressMax: "已加入 {count} 位 · 所有等级均已达成，冲刺前 {winners} 名吧。",
    statusLink: "查看我的邀请",
    rulesLink: "官方规则",
    invitedNote:
      "你是通过朋友的邀请来的。确认邮箱后，邀请你的人会计入 1 位朋友。对方只能看到人数，看不到你的邮箱。",
  },
  leaderboard: {
    title: "潜伴邀请榜 前 {winners} 名",
    subtitle: "仅计已验证的朋友 · 截至 {time} · 以审核结果为准",
    entry: "{count} 位朋友",
    privateDiver: "匿名潜水员",
    empty: "榜单上还没有人。发出第一个邀请，下一个上榜的也许就是你。",
    closed: "潜伴邀请活动已结束，正在审核获奖者。",
    rulesLink: "官方规则",
  },
  status: {
    title: "我的潜伴邀请",
    countLabel: "已加入的朋友",
    tierLabel: "当前等级",
    tierNone: "暂无",
    rankLabel: "排行榜名次",
    rankNone: "暂未上榜",
    earlyNotice: "你将比普通名单早 {hours} 小时收到 Kickstarter 开启通知邮件。",
    lightEligible:
      "你已暂列前 {stock} 位潜水队长之中。审核完成后，我们会发邮件与你联系潜水灯事宜。",
    lightGone: "{stock} 个潜水灯已全部送完。",
    shareTitle: "你的邀请链接",
    nicknameLabel: "排行榜昵称",
    nicknameHelp:
      "{min}–{max} 个字符，可使用文字、数字、空格、点（.）、连字符（-）和下划线（_）；不能包含邮箱地址、电话号码、链接，或可能被误认为 WatchDive 工作人员的名称。",
    nicknameHiddenNote: "这个昵称已被我们隐藏，请换一个。",
    leaderboardToggle: "在前 {winners} 名排行榜上显示我的昵称",
    noticesToggle: "有朋友加入时发邮件通知我",
    save: "保存",
    saving: "保存中…",
    saved: "已保存",
    invalidLink: "链接无效。请打开 WatchDive 最近一封邮件中的链接。",
    errors: {
      too_short: "请至少输入 {min} 个字符。",
      too_long: "最多 {max} 个字符。",
      contact_info: "昵称不能包含邮箱地址或电话号码。",
      link: "昵称不能包含链接。",
      reserved: "请换一个昵称。",
      invalid_chars:
        "只能使用文字、数字、空格、点（.）、连字符（-）和下划线（_），且不能混用拉丁字母与西里尔字母或希腊字母。",
      failed: "保存失败，请重试。",
    },
  },
  shareCode: {
    mine: "你的推荐码",
    copy: "复制推荐码",
    copied: "推荐码已复制",
    claimSummary: "自定义推荐码",
    claimHelp:
      "使用 {codeMin}–{codeMax} 位字母或数字。只能设置一次。不能包含邮箱、电话号码、链接，或可能被误认为 WatchDive 工作人员的名称。",
    claimPlaceholder: "SANYADIVE",
    claimButton: "保存推荐码",
    claimSaving: "保存中…",
    claimSaved: "推荐码已保存",
    lockedNote: "已有朋友用这个推荐码加入，所以它保持不变。",
    onceNote: "这是你选定的推荐码，会一直保持不变。",
    signupAsk: "有推荐码吗？",
    signupPlaceholder: "推荐码",
    signupUnknown: "没有找到这个推荐码，所以这次报名没有记到朋友名下。你的报名仍然有效。",
    errors: {
      too_short: "请至少输入 {codeMin} 个字符。",
      too_long: "最多 {codeMax} 个字符。",
      invalid_chars: "只能使用字母和数字。",
      contact_info: "推荐码不能包含邮箱地址或电话号码。",
      link: "推荐码不能包含链接。",
      reserved: "请换一个推荐码。",
      profanity: "请换一个推荐码。",
      taken: "这个推荐码已经有人使用，请另选一个。",
      locked: "已有朋友用这个推荐码加入，所以它保持不变。",
      already_claimed: "你已经选定了推荐码，它会保持不变。",
      failed: "推荐码没有保存成功，请重试。",
    },
  },
  mail: {
    eventHeading: "活动介绍",
    shareHeading: "分享链接 · 推荐码",
    conditions: [
      "只有确认邮箱的朋友才会计入。无需购买即可参加。",
      "潜水小队：{price} Kickstarter 专属链接可在众筹期间于 Kickstarter 网站使用；每位成员仅限支持一次，请勿分享链接。",
      "价值约 {lightValue} 的水下灯共 {stock} 盏，按达到 {count} 人的先后顺序发放。",
      "截止时排名前 {winners} 的参与者各获一个 WatchDive，即使众筹延期或未开展也会发放。",
      "运费和税费由收件人承担。",
    ],
    welcomeSubject: "你已加入 WatchDive 候补名单 — 邀请你的潜伴",
    welcomeHeading: "你已加入 WatchDive 候补名单",
    welcomeIntro:
      "邮箱已确认。把你的专属邀请链接分享给认识的潜伴吧。每多一位朋友确认邮箱，奖励就更进一步。",
    welcomeCode: "你的推荐码：",
    welcomeTiersHeading: "潜伴邀请奖励",
    welcomeButton: "分享我的邀请链接",
    welcomeFallback: "或复制此链接：",
    welcomeStatus: "查看邀请进度、设置排行榜昵称：",
    welcomeRules: "参与资格、截止时间、税费及其他条件请查看官方规则。",
    welcomeOutro: "WatchDive 在 Kickstarter 开启时，我们会发邮件通知你。",
    noticeSubject: "有潜伴通过你的链接加入了（目前共 {count} 位）",
    noticeHeading: "有潜伴通过你的链接加入了",
    noticeBody: "目前已有 {count} 位朋友通过你的链接加入并确认了邮箱。",
    noticeTierReached: "你已达成“{tier}”：{reward}",
    noticeNext: "再邀 {remaining} 位即可达成“{tier}”。",
    noticeMax: "所有等级均已达成，继续冲刺前 {winners} 名吧。",
    noticeButton: "查看我的邀请",
    noticeFooter: "你可以在邀请页面关闭此类邮件。",
  },
  rules: {
    title: "潜伴邀请官方规则",
    updated: "最后更新：2026 年 10 月 22 日",
    privacyLink: "隐私政策",
    sections: [
      {
        heading: "主办方",
        paragraphs: [
          "潜伴邀请由 WatchDive 的制造商 DIVEROID LTD 主办（英国公司编号 16343651，地址：Office 12146, 182-184 High Street North, East Ham, London E6 2JA, United Kingdom）。咨询：help@diveroid.com。",
        ],
      },
      {
        heading: "参与资格",
        paragraphs: [
          "参与者须年满 {ageOther} 岁，并已达到居住地的法定成年年龄；居住在韩国的参与者须年满 {ageKr} 岁。DIVEROID LTD 及其关联公司的员工和合同方、协助运营本活动的人员及其家庭成员，不能获得实物奖励。任何国家和地区的人都可以参与，但潜水灯和 WatchDive 奖品只能寄往 WatchDive Kickstarter 众筹可配送的国家和地区，该名单将在截止时间前在本页面公布。居住在其他地区的人仍可获得提前的开启通知邮件和潜水小队链接，但实物奖励将顺延给下一位。在法律禁止的地区，本活动无效。",
        ],
      },
      {
        heading: "活动时间",
        paragraphs: [
          "活动自 2026 年 10 月 22 日开始，至 WatchDive 的 Kickstarter 众筹开启前一刻结束，最迟于 {longStop}结束。众筹计划于 {launchDate}开启。确切的截止时间将至少提前 {noticeDays} 天在本页面公布，并通过邮件通知。",
        ],
      },
      {
        heading: "参与方式",
        paragraphs: [
          "加入 WatchDive 候补名单并确认邮箱后，你会获得专属邀请链接和推荐码。朋友通过你的链接加入，或输入你的推荐码后加入候补名单并确认邮箱，即计为你邀请的 1 位朋友。",
          "参与和获奖均无需购买，也无需在 Kickstarter 上支持。早鸟价链接仅在你自己决定支持众筹时使用。",
        ],
      },
      {
        heading: "计入规则",
        paragraphs: [
          "只有确认邮箱的朋友才会计入，且每人只计入一次。同一人重复报名不会再次计入，同一邮箱的其他写法也视为同一人（例如加了点号或 +标签的 Gmail 地址，或 icloud.com、me.com、mac.com 下的同名地址）。你自己的邮箱不会计入，用自己的其他邮箱邀请自己也违反公平参与规则。来自已知一次性邮箱服务的地址，以及被标记为滥用的报名，同样不计入。",
          "朋友计入其首次加入候补名单时所用邀请链接或推荐码的主人名下。之后通过其他链接或推荐码再次报名，既不会改记到别人名下，也不会重复计入。在活动开始日（2026 年 10 月 22 日）之前通过你的链接加入并确认邮箱的朋友，同样计入。",
          "每人每天最多计入 {cap} 位朋友，按朋友确认邮箱的日期计算（以韩国标准时间为准）。超出上限的朋友不计入，也不会顺延到之后的日期。截止时间之后才确认邮箱的朋友不计入。",
          "计入数以截止时间为准锁定。已计入的朋友之后即使退订 WatchDive 邮件，仍继续计入；但要求删除个人数据、或在审核中被剔除的朋友不再计入。",
          "你达成某个等级并收到我们的通知后，该等级将一直保留，除非审核发现帮你达成该等级的朋友违反了本规则。你自己退订 WatchDive 邮件后，已达成的奖励仍会保留，但我们将无法再给你发送提前的开启通知邮件和邀请通知。",
        ],
      },
      {
        heading: "公平参与",
        paragraphs: [
          "每人只能参与一次。请只把链接分享给愿意了解 WatchDive 的熟人。禁止未经本人同意替他人报名、以金钱或奖励换取报名、群发或未经请求的消息、使用互换邀请的网站、在不允许推广的地方发布链接（包括 WatchDive 官方广告的评论或回复），以及用你的链接投放广告。以此增加的报名不计入。在公开场合发布链接时，请说明别人通过该链接加入后你会获得奖励。",
          "潜水灯和 WatchDive 奖品，每人、每户各限 1 份；同一人可以同时获得两者。寄送时我们会核对姓名、地址和电话号码。",
        ],
      },
      {
        heading: "奖励",
        paragraphs: [
          "1 位朋友：比普通名单早 {hoursFirst} 小时收到 Kickstarter 开启通知邮件。普通名单是候补名单里还没有达到潜伴邀请任何等级的所有人。",
          "3 位朋友（潜伴）：比普通名单早 {hoursBuddy} 小时收到开启通知邮件。",
          "5 位朋友（潜水小队）：众筹开启前，我们会通过邮件发给你以 {price} 早鸟价支持的专属 Kickstarter 回报链接。众筹进行期间，即使前 {seats} 名支持者的早鸟名额已满，你仍可在 Kickstarter 网站（电脑或手机浏览器，需登录）使用。该链接不适用于 Kickstarter App、延迟支持（Late Pledge）或 Pledge Manager。每位潜水小队成员限支持 1 次，请勿分享此链接。运费和税费与其他支持者按相同标准收取。",
          "10 位朋友（潜水队长）：获得 1 个价值约 {lightValue} 的潜水灯。共 {stock} 个，按达到 10 位朋友的先后顺序，发给最先达到的 {stock} 人。送完后，我们会在本页面说明。",
          "前 {winners} 名：截止时计入朋友数最多的 {winners} 位，各获得 1 台 WatchDive。人数相同时，先达到该人数者排名靠前。",
          "WatchDive 奖品为 1 个 WatchDive 传感器外壳，Apple Watch 版或 Galaxy Watch 版由获奖者选择，价值 {prizeValue}（计划公开售价）。不含手表，且仅适用于我们网站列出的支持机型。奖品不可兑换现金。",
        ],
      },
      {
        heading: "众筹延期或未能进行时",
        paragraphs: [
          "如果 Kickstarter 众筹在 {longStop}前仍未开启，活动将于该时间照常结束。截止时间公布后最多只调整一次，且会在原定截止时间至少 48 小时前通过邮件通知。即使众筹未达成目标、被取消或延期，前 {winners} 名仍各获得 1 台 WatchDive。如果我们提前结束活动，将按结束时的计入数排名，并据此发放前 {winners} 名奖品。",
        ],
      },
      {
        heading: "审核与取消资格",
        paragraphs: [
          "潜水灯的发放顺序和排行榜名次在审核完成前均为暂定。寄出潜水灯或 WatchDive 之前，我们会审核已计入的朋友。我们可能剔除违反本规则的朋友，并取消使用虚假或自动化报名、或违反公平参与规则者的资格。我们会在截止后 14 天内（潜水灯为审核后 14 天内）通过邮件联系获奖者。获奖者如在 14 天内未回复，或按本规则无法领取奖励，潜水灯将顺延给按达到 10 位朋友先后顺序的下一位潜水队长，WatchDive 奖品将顺延给排行榜上的下一位。",
        ],
      },
      {
        heading: "配送、运费与税费",
        paragraphs: [
          "收件人需承担运费及任何关税或税费。我们只寄送到 WatchDive Kickstarter 众筹可配送的国家和地区。潜水灯在审核后寄出；所有实物奖励都会在 {deliveryBy}前寄出。",
          "对于居住在韩国的获奖者，根据韩国法律，应税价值超过 {taxFree} 的奖品须由支付方代扣 {taxRate}% 的所得税（其他所得税及地方所得税）。潜水灯（价值约 {lightValue}）和 WatchDive 均适用。寄送前，我们会告知你应缴金额，请你先支付给我们，由我们向税务机关申报并缴纳。为此，我们会向韩国获奖者收集法定姓名、居民登记号码和地址，仅用于税务申报，并只在税法规定的期限内保存。",
        ],
      },
      {
        heading: "排行榜与隐私",
        paragraphs: [
          "排行榜只显示你自己设置并选择公开的昵称，绝不显示你的邮箱地址。未选择公开昵称的人显示为“匿名潜水员”。昵称须为 {min}–{max} 个字符，只能使用文字、数字、空格、点（.）、连字符（-）和下划线（_），且不能混用拉丁字母与西里尔字母或希腊字母；不能包含邮箱地址、电话号码或链接，也不能使用可能被误认为 WatchDive、Kickstarter 或其工作人员的名称（如 admin、官方）。带有冒犯性或冒充他人的昵称，我们可能会隐藏。排行榜和邀请页面上的人数每隔几分钟更新一次，新加入的朋友可能要过几分钟才会显示。",
          "我们不会告诉你是哪些朋友加入，只告诉你加入的人数。候补名单数据的处理方式，请参阅我们的隐私政策。",
        ],
      },
      {
        heading: "变更",
        paragraphs: [
          "如需变更或终止本活动，我们会事先在本页面公布并通过邮件通知。任何变更都不会取消你已达成的奖励，也不会减少前 {winners} 名的奖品。",
        ],
      },
    ],
  },
};

const zhTW: ReferralCopy = {
  event: {
    label: "EVENT",
    headline: "揪潛伴一起來，解鎖不容錯過的好禮",
    subline: "從 {count} 位好友開始，完成電子郵件驗證的好友越多，獎勵越豐富。",
    badges: { unit: "位", one: "邀請好友", other: "邀請好友", top: "邀請排名" },
    reached: "已達成",
    next: "下一階",
    conditionsTitle: "活動須知",
    earlyQualifier: "比一般名單更早收到",
    conditions: {
      team: "Dive Team 專屬 {price} 連結可在活動進行期間透過 Kickstarter 網站使用，即使公開早鳥名額 {seats} 個已滿。每位成員限贊助一次，請勿分享連結。",
      leader:
        "水中燈價值約 {lightValue}，共 {stock} 個，依達成等級的先後順序發放。運費及稅費由收件人負擔。",
      top: "截止時排名前 {winners} 位各獲贈一台 WatchDive，即使募資延期或未能進行也會發放。運費及稅費由收件人負擔。",
    },
    benefits: {
      first: "提前 {hoursFirst} 小時收到上線通知",
      buddy: "提前 {hoursBuddy} 小時收到上線通知",
      team: "仍享 {price} 早鳥價",
      leader: "贈送潛水燈 · 前 {stock} 位",
      top: "獲贈 WatchDive",
    },
  },
  programName: "潛伴邀請",
  tiers: {
    first: {
      name: "首次邀請 · 1 位朋友",
      reward: "比一般名單早 {hours} 小時收到 Kickstarter 募資開跑通知信。",
    },
    buddy: {
      name: "潛伴 · 3 位朋友",
      reward: "比一般名單早 {hours} 小時收到 Kickstarter 募資開跑通知信。",
    },
    team: {
      name: "潛水小隊 · 5 位朋友",
      reward:
        "取得以 {price} 早鳥價贊助的專屬 Kickstarter 回饋連結。募資期間可在 Kickstarter 網站使用，即使前 {seats} 名贊助者的早鳥名額已滿也可以。每位潛水小隊成員限贊助 1 次，請勿分享此連結。",
    },
    leader: {
      name: "潛水隊長 · 10 位朋友",
      reward:
        "獲得 1 支價值約 {lightValue} 的潛水燈。共 {stock} 支，依達到 10 位朋友的先後順序發送。運費與稅費由收件人負擔。",
    },
  },
  top: {
    name: "邀請榜前 {winners} 名",
    reward:
      "截止時已驗證朋友最多的 {winners} 位各獲得 1 台 WatchDive；即使募資延期或未能進行，也照常發送。運費與稅費由收件人負擔。",
  },
  countingNote: "只有確認信箱的朋友才會計入。",
  card: {
    title: "邀請你的潛伴",
    body: "把連結分享給認識的潛伴。每多一位朋友確認信箱，獎勵就更進一步。",
    progress: "已加入 {count} 位 · 再邀 {remaining} 位達成「{tier}」",
    progressNone: "還沒有朋友加入 · 再邀 {remaining} 位達成「{tier}」",
    progressMax: "已加入 {count} 位 · 所有等級皆已達成，衝刺前 {winners} 名吧。",
    statusLink: "查看我的邀請",
    rulesLink: "官方規則",
    invitedNote:
      "你是透過朋友的邀請來的。確認信箱後，邀請你的人會計入 1 位朋友。對方只能看到人數，看不到你的信箱。",
  },
  leaderboard: {
    title: "潛伴邀請榜 前 {winners} 名",
    subtitle: "僅計已驗證的朋友 · 截至 {time} · 以審核結果為準",
    entry: "{count} 位朋友",
    privateDiver: "匿名潛水員",
    empty: "排行榜上還沒有人。送出第一個邀請，下一個上榜的也許就是你。",
    closed: "潛伴邀請活動已結束，正在審核得獎者。",
    rulesLink: "官方規則",
  },
  status: {
    title: "我的潛伴邀請",
    countLabel: "已加入的朋友",
    tierLabel: "目前等級",
    tierNone: "尚無",
    rankLabel: "排行榜名次",
    rankNone: "尚未上榜",
    earlyNotice: "你將比一般名單早 {hours} 小時收到 Kickstarter 募資開跑通知信。",
    lightEligible: "你已暫列前 {stock} 位潛水隊長之中。審核完成後，我們會寄信與你聯絡潛水燈事宜。",
    lightGone: "{stock} 支潛水燈已全數送出。",
    shareTitle: "你的邀請連結",
    nicknameLabel: "排行榜暱稱",
    nicknameHelp:
      "{min}–{max} 個字元，可使用文字、數字、空格、句點（.）、連字號（-）和底線（_）；不能包含電子郵件地址、電話號碼、連結，或可能被誤認為 WatchDive 工作人員的名稱。",
    nicknameHiddenNote: "這個暱稱已被我們隱藏，請換一個。",
    leaderboardToggle: "在前 {winners} 名排行榜上顯示我的暱稱",
    noticesToggle: "有朋友加入時寄信通知我",
    save: "儲存",
    saving: "儲存中…",
    saved: "已儲存",
    invalidLink: "連結無效。請開啟 WatchDive 最近一封信中的連結。",
    errors: {
      too_short: "請至少輸入 {min} 個字元。",
      too_long: "最多 {max} 個字元。",
      contact_info: "暱稱不能包含電子郵件地址或電話號碼。",
      link: "暱稱不能包含連結。",
      reserved: "請換一個暱稱。",
      invalid_chars:
        "只能使用文字、數字、空格、句點（.）、連字號（-）和底線（_），且不能混用拉丁字母與西里爾字母或希臘字母。",
      failed: "儲存失敗，請再試一次。",
    },
  },
  shareCode: {
    mine: "你的推薦碼",
    copy: "複製推薦碼",
    copied: "推薦碼已複製",
    claimSummary: "自訂推薦碼",
    claimHelp:
      "使用 {codeMin}–{codeMax} 個字母或數字。只能設定一次。不能包含電子郵件、電話號碼、連結，或可能被誤認為 WatchDive 工作人員的名稱。",
    claimPlaceholder: "KENTING",
    claimButton: "儲存推薦碼",
    claimSaving: "儲存中…",
    claimSaved: "推薦碼已儲存",
    lockedNote: "已有朋友用這個推薦碼加入，所以它維持不變。",
    onceNote: "這是你選定的推薦碼，會一直維持不變。",
    signupAsk: "有推薦碼嗎？",
    signupPlaceholder: "推薦碼",
    signupUnknown: "找不到這個推薦碼，所以這次登記沒有記到朋友名下。你的登記仍然有效。",
    errors: {
      too_short: "請至少輸入 {codeMin} 個字元。",
      too_long: "最多 {codeMax} 個字元。",
      invalid_chars: "只能使用字母和數字。",
      contact_info: "推薦碼不能包含電子郵件地址或電話號碼。",
      link: "推薦碼不能包含連結。",
      reserved: "請換一個推薦碼。",
      profanity: "請換一個推薦碼。",
      taken: "這個推薦碼已經有人使用，請另選一個。",
      locked: "已有朋友用這個推薦碼加入，所以它維持不變。",
      already_claimed: "你已經選定了推薦碼，它會維持不變。",
      failed: "推薦碼沒有儲存成功，請再試一次。",
    },
  },
  mail: {
    eventHeading: "活動介紹",
    shareHeading: "分享連結 · 推薦碼",
    conditions: [
      "只有確認信箱的朋友才會計入。無須購買即可參加。",
      "潛水小隊：{price} Kickstarter 專屬連結可在募資期間於 Kickstarter 網站使用；每位成員僅限贊助一次，請勿分享連結。",
      "價值約 {lightValue} 的水下燈共 {stock} 盞，按達到 {count} 人的先後順序發放。",
      "截止時排名前 {winners} 的參加者各獲一個 WatchDive，即使募資延期或未進行也會發放。",
      "運費和稅費由收件人負擔。",
    ],
    welcomeSubject: "你已加入 WatchDive 等候名單 — 邀請你的潛伴",
    welcomeHeading: "你已加入 WatchDive 等候名單",
    welcomeIntro:
      "信箱已確認。把你的專屬邀請連結分享給認識的潛伴吧。每多一位朋友確認信箱，獎勵就更進一步。",
    welcomeCode: "你的推薦碼：",
    welcomeTiersHeading: "潛伴邀請獎勵",
    welcomeButton: "分享我的邀請連結",
    welcomeFallback: "或複製此連結：",
    welcomeStatus: "查看邀請進度、設定排行榜暱稱：",
    welcomeRules: "參加資格、截止時間、稅費及其他條件請查看官方規則。",
    welcomeOutro: "WatchDive 在 Kickstarter 開賣時，我們會寄信通知你。",
    noticeSubject: "有潛伴透過你的連結加入了（目前共 {count} 位）",
    noticeHeading: "有潛伴透過你的連結加入了",
    noticeBody: "目前已有 {count} 位朋友透過你的連結加入並確認了信箱。",
    noticeTierReached: "你已達成「{tier}」：{reward}",
    noticeNext: "再邀 {remaining} 位即可達成「{tier}」。",
    noticeMax: "所有等級皆已達成，繼續衝刺前 {winners} 名吧。",
    noticeButton: "查看我的邀請",
    noticeFooter: "你可以在邀請頁面關閉這類通知信。",
  },
  rules: {
    title: "潛伴邀請官方規則",
    updated: "最後更新：2026 年 10 月 22 日",
    privacyLink: "隱私權政策",
    sections: [
      {
        heading: "主辦單位",
        paragraphs: [
          "潛伴邀請由 WatchDive 的製造商 DIVEROID LTD 主辦（英國公司編號 16343651，地址：Office 12146, 182-184 High Street North, East Ham, London E6 2JA, United Kingdom）。洽詢：help@diveroid.com。",
        ],
      },
      {
        heading: "參加資格",
        paragraphs: [
          "參加者須年滿 {ageOther} 歲，並已達居住地的法定成年年齡；居住在韓國的參加者須年滿 {ageKr} 歲。DIVEROID LTD 及其關係企業的員工與約聘人員、協助營運本活動的人員及其家庭成員，不能獲得實體獎勵。任何國家和地區的人都可以參加，但潛水燈和 WatchDive 獎品只能寄往 WatchDive Kickstarter 募資可配送的國家和地區，該名單將在截止時間前於本頁面公布。居住在其他地區的人仍可收到提前的開跑通知信和潛水小隊連結，但實體獎勵將順延給下一位。在法律禁止的地區，本活動無效。",
        ],
      },
      {
        heading: "活動期間",
        paragraphs: [
          "活動自 2026 年 10 月 22 日開始，至 WatchDive 的 Kickstarter 募資開跑前一刻結束，最遲於 {longStop}結束。募資預計於 {launchDate}開跑。確切的截止時間將至少提前 {noticeDays} 天在本頁面公布，並寄信通知。",
        ],
      },
      {
        heading: "參加方式",
        paragraphs: [
          "加入 WatchDive 等候名單並確認信箱後，你會取得專屬邀請連結和推薦碼。朋友透過你的連結加入，或輸入你的推薦碼後加入等候名單並確認信箱，即計為你邀請的 1 位朋友。",
          "參加和得獎都不需要購買，也不需要在 Kickstarter 上贊助。早鳥價連結只在你自己決定贊助募資時使用。",
        ],
      },
      {
        heading: "計入規則",
        paragraphs: [
          "只有確認信箱的朋友才會計入，且每人只計入一次。同一人重複登記不會再次計入，同一信箱的其他寫法也視為同一人（例如加了句點或 +標籤的 Gmail 地址，或 icloud.com、me.com、mac.com 下的同名地址）。你自己的信箱不會計入，用自己的其他信箱邀請自己也違反公平參加規則。來自已知拋棄式信箱服務的地址，以及被標記為濫用的登記，同樣不計入。",
          "朋友會計入其首次加入等候名單時所用邀請連結或推薦碼的主人名下。之後透過其他連結或推薦碼再次登記，既不會改記到別人名下，也不會重複計入。在活動開始日（2026 年 10 月 22 日）之前透過你的連結加入並確認信箱的朋友，同樣計入。",
          "每人每天最多計入 {cap} 位朋友，依朋友確認信箱的日期計算（以韓國標準時間為準）。超出上限的朋友不計入，也不會順延到之後的日期。截止時間之後才確認信箱的朋友不計入。",
          "計入數以截止時間為準鎖定。已計入的朋友之後即使取消訂閱 WatchDive 信件，仍繼續計入；但要求刪除個人資料、或在審核中被剔除的朋友不再計入。",
          "你達成某個等級並收到我們的通知後，該等級會一直保留，除非審核發現幫你達成該等級的朋友違反本規則。你自己取消訂閱 WatchDive 信件後，已達成的獎勵仍會保留，但我們將無法再寄給你提前的開跑通知信和邀請通知。",
        ],
      },
      {
        heading: "公平參加",
        paragraphs: [
          "每人只能參加一次。請只把連結分享給願意了解 WatchDive 的熟人。禁止未經本人同意替他人登記、以金錢或獎勵換取登記、群發或未經請求的訊息、使用互換邀請的網站、在不允許推廣的地方張貼連結（包括 WatchDive 官方廣告的留言或回覆），以及用你的連結投放廣告。以此增加的登記不計入。在公開場合張貼連結時，請說明別人透過該連結加入後你會獲得獎勵。",
          "潛水燈和 WatchDive 獎品，每人、每戶各限 1 份；同一人可以同時獲得兩者。寄送時我們會核對姓名、地址和電話號碼。",
        ],
      },
      {
        heading: "獎勵",
        paragraphs: [
          "1 位朋友：比一般名單早 {hoursFirst} 小時收到 Kickstarter 募資開跑通知信。一般名單是候補名單裡還沒有達到潛伴邀請任何等級的所有人。",
          "3 位朋友（潛伴）：比一般名單早 {hoursBuddy} 小時收到開跑通知信。",
          "5 位朋友（潛水小隊）：募資開跑前，我們會寄給你以 {price} 早鳥價贊助的專屬 Kickstarter 回饋連結。募資期間，即使前 {seats} 名贊助者的早鳥名額已滿，你仍可在 Kickstarter 網站（電腦或手機瀏覽器，需登入）使用。此連結不適用於 Kickstarter App、延遲贊助（Late Pledge）或 Pledge Manager。每位潛水小隊成員限贊助 1 次，請勿分享此連結。運費與稅費依其他贊助者的相同標準收取。",
          "10 位朋友（潛水隊長）：獲得 1 支價值約 {lightValue} 的潛水燈。共 {stock} 支，依達到 10 位朋友的先後順序，送給最先達到的 {stock} 人。送完後，我們會在本頁面說明。",
          "前 {winners} 名：截止時計入朋友數最多的 {winners} 位，各獲得 1 台 WatchDive。人數相同時，先達到該人數者排名在前。",
          "WatchDive 獎品為 1 個 WatchDive 感測器外殼，Apple Watch 版或 Galaxy Watch 版由得獎者選擇，價值 {prizeValue}（預計公開售價）。不含手錶，且僅適用於我們網站列出的支援機型。獎品不可兌換現金。",
        ],
      },
      {
        heading: "募資延期或未能進行時",
        paragraphs: [
          "如果 Kickstarter 募資在 {longStop}前仍未開跑，活動將於該時間照常結束。截止時間公布後最多只調整一次，且會在原定截止時間至少 48 小時前寄信通知。即使募資未達目標、被取消或延期，前 {winners} 名仍各獲得 1 台 WatchDive。如果我們提前結束活動，將依結束時的計入數排名，並據此發送前 {winners} 名獎品。",
        ],
      },
      {
        heading: "審核與取消資格",
        paragraphs: [
          "潛水燈的發送順序和排行榜名次在審核完成前皆為暫定。寄出潛水燈或 WatchDive 之前，我們會審核已計入的朋友。我們可能剔除違反本規則的朋友，並取消使用虛假或自動化登記、或違反公平參加規則者的資格。我們會在截止後 14 天內（潛水燈為審核後 14 天內）寄信聯絡得獎者。得獎者若在 14 天內未回覆，或依本規則無法領取獎勵，潛水燈將順延給依達到 10 位朋友先後順序的下一位潛水隊長，WatchDive 獎品將順延給排行榜上的下一位。",
        ],
      },
      {
        heading: "配送、運費與稅費",
        paragraphs: [
          "收件人須負擔運費及任何關稅或稅費。我們只寄送到 WatchDive Kickstarter 募資可配送的國家和地區。潛水燈在審核後寄出；所有實體獎勵都會在 {deliveryBy}前寄出。",
          "對於居住在韓國的得獎者，依韓國法律，應稅價值超過 {taxFree} 的獎品須由支付方代扣 {taxRate}% 的所得稅（其他所得稅及地方所得稅）。潛水燈（價值約 {lightValue}）和 WatchDive 皆適用。寄送前，我們會告知你應繳金額，請你先支付給我們，由我們向稅務機關申報並繳納。為此，我們會向韓國得獎者蒐集法定姓名、居民登錄號碼和地址，僅用於稅務申報，並只在稅法規定的期間內保存。",
        ],
      },
      {
        heading: "排行榜與隱私",
        paragraphs: [
          "排行榜只顯示你自己設定並選擇公開的暱稱，絕不顯示你的電子郵件地址。未選擇公開暱稱的人會顯示為「匿名潛水員」。暱稱須為 {min}–{max} 個字元，只能使用文字、數字、空格、句點（.）、連字號（-）和底線（_），且不能混用拉丁字母與西里爾字母或希臘字母；不能包含電子郵件地址、電話號碼或連結，也不能使用可能被誤認為 WatchDive、Kickstarter 或其工作人員的名稱（如 admin、官方）。帶有冒犯性或冒充他人的暱稱，我們可能會隱藏。排行榜和邀請頁面上的人數每隔幾分鐘更新一次，新加入的朋友可能要過幾分鐘才會顯示。",
          "我們不會告訴你是哪些朋友加入，只告訴你加入的人數。等候名單資料的處理方式，請參閱我們的隱私權政策。",
        ],
      },
      {
        heading: "變更",
        paragraphs: [
          "如需變更或終止本活動，我們會事先在本頁面公布並寄信通知。任何變更都不會取消你已達成的獎勵，也不會減少前 {winners} 名的獎品。",
        ],
      },
    ],
  },
};

const ja: ReferralCopy = {
  event: {
    label: "EVENT",
    headline: "バディを誘って、見逃せない特典を手に入れよう",
    subline: "友達 {count} 人からスタート。メール認証を済ませた友達が増えるほど、特典も充実。",
    badges: { unit: "人", one: "招待すると", other: "招待すると", top: "招待ランキング" },
    reached: "達成",
    next: "次の特典",
    conditionsTitle: "ご確認ください",
    earlyQualifier: "一般リストより早くお知らせ",
    conditions: {
      team: "Dive Team 専用の {price} リンクは、一般向け早期割引 {seats} 枠の終了後も、キャンペーン開催中に Kickstarter のウェブサイトで使えます。メンバーにつき支援は一回のみ。リンクの共有はお控えください。",
      leader:
        "水中ライトは約 {lightValue} 相当。達成順に {stock} 個を進呈します。送料と税金は受取人の負担です。",
      top: "締切時点の上位 {winners} 名に WatchDive を進呈します。キャンペーンが延期・中止になっても進呈し、送料と税金は受取人の負担です。",
    },
    benefits: {
      first: "公開メールを {hoursFirst} 時間早く",
      buddy: "公開メールを {hoursBuddy} 時間早く",
      team: "早期割引価格 {price} のまま",
      leader: "水中ライト進呈 · 先着 {stock} 名",
      top: "WatchDive を進呈",
    },
  },
  programName: "バディ招待",
  tiers: {
    first: {
      name: "はじめての招待 · 友だち1人",
      reward: "Kickstarter 開始のお知らせメールを、一般リストより{hours}時間早く受け取れます。",
    },
    buddy: {
      name: "バディ · 友だち3人",
      reward: "Kickstarter 開始のお知らせメールを、一般リストより{hours}時間早く受け取れます。",
    },
    team: {
      name: "ダイブチーム · 友だち5人",
      reward:
        "{price}の早割価格で支援できる、専用の Kickstarter リワードリンクをお送りします。先着{seats}名の早割枠が埋まったあとも、キャンペーン期間中に Kickstarter のウェブサイトで使えます。ダイブチームのメンバー1人につき支援は1件までです。リンクはほかの人と共有しないでください。",
    },
    leader: {
      name: "ダイブリーダー · 友だち10人",
      reward:
        "約{lightValue}相当の水中ライトを1個プレゼント。在庫は{stock}個で、友だち10人に到達した順にお渡しします。送料・税金は受取人のご負担です。",
    },
  },
  top: {
    name: "招待ランキング上位{winners}名",
    reward:
      "終了日時の時点で確認済みの友だちが最も多い{winners}名に、WatchDive を1台ずつプレゼントします。キャンペーンが遅れたり実施されなかったりした場合も同様です。送料・税金は受取人のご負担です。",
  },
  countingNote: "カウントされるのは、メールアドレスを確認した友だちだけです。",
  card: {
    title: "ダイビングバディを招待しよう",
    body: "知っているダイバーにあなたのリンクをシェアしましょう。メールアドレスを確認した友だちが増えるほど、特典が増えていきます。",
    progress: "{count}人が参加 · 「{tier}」まであと{remaining}人",
    progressNone: "まだ参加した友だちはいません · 「{tier}」まであと{remaining}人",
    progressMax: "{count}人が参加 · すべての段階を達成しました。上位{winners}名を目指しましょう。",
    statusLink: "招待状況を見る",
    rulesLink: "公式ルール",
    invitedNote:
      "友だちの招待で来ました。メールアドレスを確認すると、招待した人の人数に1人加算されます。相手に見えるのは人数だけで、メールアドレスは見えません。",
  },
  leaderboard: {
    title: "バディ招待ランキング 上位{winners}名",
    subtitle: "確認済みの友だちのみ · {time}時点 · 審査前の暫定順位",
    entry: "{count}人",
    privateDiver: "匿名ダイバー",
    empty: "まだランキングには誰もいません。最初の招待で、ここに載るのはあなたかもしれません。",
    closed: "バディ招待は終了しました。現在、当選者を審査しています。",
    rulesLink: "公式ルール",
  },
  status: {
    title: "バディ招待の状況",
    countLabel: "参加した友だち",
    tierLabel: "現在の段階",
    tierNone: "まだありません",
    rankLabel: "ランキング順位",
    rankNone: "まだランク外です",
    earlyNotice: "Kickstarter 開始のお知らせメールを、一般リストより{hours}時間早くお届けします。",
    lightEligible:
      "ダイブリーダーの先着{stock}名に暫定で入っています。審査が終わったら、水中ライトについてメールでご連絡します。",
    lightGone: "水中ライト{stock}個は、すべてなくなりました。",
    shareTitle: "あなたの招待リンク",
    nicknameLabel: "ランキングに表示するニックネーム",
    nicknameHelp:
      "{min}〜{max}文字。文字・数字・スペース・ドット（.）・ハイフン（-）・アンダースコア（_）が使えます。メールアドレス・電話番号・リンクや、WatchDive の運営者と誤解される名前は使えません。",
    nicknameHiddenNote:
      "このニックネームは運営により非表示になりました。別のニックネームを設定してください。",
    leaderboardToggle: "上位{winners}名のランキングにニックネームを表示する",
    noticesToggle: "友だちが参加したらメールで知らせる",
    save: "保存",
    saving: "保存中…",
    saved: "保存しました",
    invalidLink: "このリンクは無効です。WatchDive から届いた最新のメールのリンクを開いてください。",
    errors: {
      too_short: "{min}文字以上で入力してください。",
      too_long: "{max}文字以内で入力してください。",
      contact_info: "ニックネームにメールアドレスや電話番号は使えません。",
      link: "ニックネームにリンクは使えません。",
      reserved: "別のニックネームを設定してください。",
      invalid_chars:
        "使えるのは文字、数字、スペース、ドット（.）、ハイフン（-）、アンダースコア（_）です。ラテン文字とキリル文字・ギリシャ文字は混ぜられません。",
      failed: "保存できませんでした。もう一度お試しください。",
    },
  },
  shareCode: {
    mine: "あなたの紹介コード",
    copy: "コードをコピー",
    copied: "コードをコピーしました",
    claimSummary: "自分のコードを決める",
    claimHelp:
      "英数字 {codeMin}～{codeMax} 文字。設定できるのは一度だけです。メールアドレス、電話番号、リンク、WatchDive のスタッフに見間違われる名前は使えません。",
    claimPlaceholder: "OKINAWA",
    claimButton: "コードを保存",
    claimSaving: "保存しています…",
    claimSaved: "コードを保存しました",
    lockedNote: "このコードですでに友だちが登録しているため、コードはこのままです。",
    onceNote: "ご自身で決めたコードです。このコードはこのままです。",
    signupAsk: "紹介コードはお持ちですか？",
    signupPlaceholder: "紹介コード",
    signupUnknown:
      "このコードは見つからなかったため、今回の登録は友だちにはつながりません。ウェイトリストへの登録自体は完了しています。",
    errors: {
      too_short: "{codeMin} 文字以上で入力してください。",
      too_long: "{codeMax} 文字以内で入力してください。",
      invalid_chars: "使えるのは英数字だけです。",
      contact_info: "コードにメールアドレスや電話番号は入れられません。",
      link: "コードにリンクは入れられません。",
      reserved: "別のコードを選んでください。",
      profanity: "別のコードを選んでください。",
      taken: "このコードはすでに使われています。別のコードを選んでください。",
      locked: "このコードですでに友だちが登録しているため、コードはこのままです。",
      already_claimed: "コードはすでに決まっていて、このまま変更できません。",
      failed: "コードを保存できませんでした。もう一度お試しください。",
    },
  },
  mail: {
    eventHeading: "イベントのご案内",
    shareHeading: "共有リンク · 紹介コード",
    conditions: [
      "メールアドレスを確認した友だちだけがカウントされます。購入は不要です。",
      "ダイブチーム：{price}の専用リンクはキャンペーン期間中、Kickstarterサイトで利用できます。支援は会員ごとに一度限り。リンクは共有しないでください。",
      "約{lightValue}相当の水中ライト{stock}個を、{count}人達成順にお渡しします。",
      "締切時の上位{winners}名には、キャンペーンが遅れたり実施されなくても、WatchDiveを一つずつお渡しします。",
      "送料と税金は受取人の負担です。",
    ],
    welcomeSubject: "WatchDive のウェイトリストに登録されました — バディを招待しましょう",
    welcomeHeading: "WatchDive のウェイトリストに登録されました",
    welcomeIntro:
      "メールアドレスの確認が完了しました。あなた専用の招待リンクを、知っているダイバーにシェアしましょう。メールアドレスを確認した友だちが増えるほど、特典が増えていきます。",
    welcomeCode: "あなたの紹介コード：",
    welcomeTiersHeading: "バディ招待の特典",
    welcomeButton: "招待リンクをシェアする",
    welcomeFallback: "またはこのリンクをコピー：",
    welcomeStatus: "招待状況の確認と、ランキング用ニックネームの設定：",
    welcomeRules: "参加資格・締切・税金などの詳しい条件は公式ルールをご確認ください。",
    welcomeOutro: "WatchDive の Kickstarter キャンペーンが始まったら、メールでお知らせします。",
    noticeSubject: "あなたのリンクからバディが参加しました（これまでに{count}人）",
    noticeHeading: "あなたのリンクからバディが参加しました",
    noticeBody:
      "これまでに{count}人の友だちがあなたのリンクから参加し、メールアドレスを確認しました。",
    noticeTierReached: "「{tier}」を達成しました：{reward}",
    noticeNext: "「{tier}」まで、あと{remaining}人です。",
    noticeMax: "すべての段階を達成しました。引き続き上位{winners}名を目指しましょう。",
    noticeButton: "招待状況を見る",
    noticeFooter: "このお知らせメールは、招待状況のページで停止できます。",
  },
  rules: {
    title: "バディ招待 公式ルール",
    updated: "最終更新：2026年10月22日",
    privacyLink: "プライバシーポリシー",
    sections: [
      {
        heading: "主催者",
        paragraphs: [
          "バディ招待は、WatchDive を開発・製造する DIVEROID LTD（英国法人、会社番号 16343651、所在地：Office 12146, 182-184 High Street North, East Ham, London E6 2JA, United Kingdom）が運営しています。お問い合わせ：help@diveroid.com",
        ],
      },
      {
        heading: "参加資格",
        paragraphs: [
          "参加できるのは{ageOther}歳以上で、お住まいの国・地域の法律上の成年に達している方です（韓国にお住まいの方は{ageKr}歳以上）。DIVEROID LTD とそのグループ会社の従業員・業務委託先、本プログラムの運営に関わる方、およびその同一世帯の方は、物品の特典を受け取れません。どの国・地域からでも参加できますが、水中ライトと賞品の WatchDive の発送先は、WatchDive の Kickstarter キャンペーンの発送対象国に限ります。対象国の一覧は、終了日時までにこのページで公開します。対象国以外にお住まいの方も、開始のお知らせメールの先行配信とダイブチームのリンクは受け取れますが、物品の特典は次の順位の方に移ります。法律で禁止されている地域では、本プログラムは無効です。",
        ],
      },
      {
        heading: "期間",
        paragraphs: [
          "本プログラムは2026年10月22日に始まり、WatchDive の Kickstarter キャンペーン開始の直前に終了します。遅くとも{longStop}には終了します。キャンペーンは{launchDate}に開始予定です。正確な終了日時は、少なくとも{noticeDays}日前までに、このページとメールでお知らせします。",
        ],
      },
      {
        heading: "参加方法",
        paragraphs: [
          "WatchDive のウェイトリストに登録してメールアドレスを確認すると、あなた専用の招待リンクと紹介コードが届きます。友だちがそのリンクから登録するか、紹介コードを入力して登録し、メールアドレスを確認すると、あなたの招待1人としてカウントされます。",
          "参加や当選に、購入や Kickstarter での支援は必要ありません。早割価格のリンクは、キャンペーンを支援すると決めた場合にのみお使いいただくものです。",
        ],
      },
      {
        heading: "カウント対象",
        paragraphs: [
          "カウントされるのは、メールアドレスを確認した友だちだけで、1人につき1回だけカウントされます。同一人物が再度登録してもカウントは増えず、同じメールボックスを別の書き方にしたアドレス（例：ドットや +タグを付けた Gmail アドレス、icloud.com・me.com・mac.com の同じ名前のアドレス）も同一人物として扱います。ご自身のアドレスはカウントされず、ご自身の別のアドレスで自分を招待することはフェアプレーのルール違反です。既知の使い捨てメールサービスのアドレスと、不正と判断された登録もカウントされません。",
          "友だちは、最初にウェイトリストに登録したときに使った招待リンクまたは紹介コードの持ち主にカウントされます。あとから別のリンクやコードで登録し直しても、カウント先が変わったり、二重にカウントされたりすることはありません。プログラム開始日（2026年10月22日）より前にあなたのリンクから登録し、メールアドレスを確認した友だちもカウントされます。",
          "カウントは1人につき1日最大{cap}人までで、日付は友だちがメールアドレスを確認した日（韓国標準時）で数えます。上限を超えた友だちはカウントされず、翌日以降に繰り越されることもありません。終了日時より後にメールアドレスを確認した友だちもカウントされません。",
          "カウントは終了日時の時点で確定します。カウントされた友だちが後で WatchDive のメール配信を停止しても、引き続きカウントされます。ただし、データの削除を依頼した友だちや、審査で除外された友だちはカウントされなくなります。",
          "段階を達成し、そのお知らせを受け取ったあとは、その段階に到達させた友だちのルール違反が審査で判明しないかぎり、その段階はそのまま有効です。ご自身が WatchDive のメール配信を停止しても、達成済みの特典は有効ですが、開始のお知らせメールの先行配信や招待のお知らせはお送りできなくなります。",
        ],
      },
      {
        heading: "フェアプレー",
        paragraphs: [
          "参加は1人1回までです。リンクは WatchDive の話を聞いてくれそうな知人にだけシェアしてください。本人の同意なく他人を登録すること、お金や見返りと引き換えに登録してもらうこと、一斉送信や頼まれていないメッセージ、紹介リンク交換サイトの利用、宣伝が禁じられた場所への投稿（WatchDive の広告のコメント欄や返信を含みます）、自分のリンクを使った広告出稿は禁止で、その方法で増えた登録は集計しません。公開の場所にリンクを載せるときは、登録すると自分に特典があることを書いてください。",
          "水中ライトと賞品の WatchDive は、それぞれ1人・1世帯につき1つまでです。1人で両方を受け取ることはできます。発送時に、氏名・住所・電話番号で確認します。",
        ],
      },
      {
        heading: "特典",
        paragraphs: [
          "友だち1人：Kickstarter 開始のお知らせメールを、一般リストより{hoursFirst}時間早く受け取れます。一般リストとは、バディ招待の段階に達していないウェイトリストの全員です。",
          "友だち3人（バディ）：開始のお知らせメールを、一般リストより{hoursBuddy}時間早く受け取れます。",
          "友だち5人（ダイブチーム）：キャンペーン開始前に、{price}の早割価格で支援できる専用の Kickstarter リワードリンクをメールでお送りします。先着{seats}名の早割枠が埋まったあとも、キャンペーン期間中に Kickstarter のウェブサイト（パソコンまたはスマートフォンのブラウザで、ログインした状態）で使えます。Kickstarter アプリ、レイトプレッジ、プレッジマネージャーでは使えません。ダイブチームのメンバー1人につき支援は1件までで、リンクはほかの人と共有しないでください。送料と税金は、ほかの支援者と同じ基準でかかります。",
          "友だち10人（ダイブリーダー）：約{lightValue}相当の水中ライトを1個プレゼントします。在庫は{stock}個で、友だち10人に到達した最初の{stock}名に、到達した順にお渡しします。なくなった場合は、このページでお知らせします。",
          "上位{winners}名：終了日時の時点でカウントされた友だちが最も多い{winners}名に、WatchDive を1台ずつプレゼントします。人数が同じ場合は、先にその人数に到達した方が上位になります。",
          "賞品の WatchDive は、当選者が選べる Apple Watch 用または Galaxy Watch 用の WatchDive センサーハウジング1個（予定一般価格{prizeValue}相当）です。スマートウォッチは含まれず、サイトに掲載している対応モデルでのみ使えます。賞品を現金に換えることはできません。",
        ],
      },
      {
        heading: "キャンペーンが遅れた場合・実施されない場合",
        paragraphs: [
          "{longStop}までに Kickstarter キャンペーンが始まらない場合も、本プログラムはその時点で終了します。終了日時をお知らせしたあとに変更するのは1回だけで、その場合は元の終了日時の48時間以上前にメールでお知らせします。キャンペーンが目標金額に届かなかった場合、中止された場合、または遅れた場合でも、上位{winners}名には WatchDive を1台ずつお贈りします。本プログラムを早期に終了する場合は、その時点のカウントで順位を決め、上位{winners}名に賞品をお贈りします。",
        ],
      },
      {
        heading: "審査と失格",
        paragraphs: [
          "水中ライトをお渡しする順番とランキングの順位は、審査が終わるまで暫定です。水中ライトや WatchDive を発送する前に、カウントされた友だちを審査します。ルールに反する友だちはカウントから除外することがあり、偽の登録や自動化された登録を使った方、フェアプレーのルールに違反した方は失格となる場合があります。当選者には、終了日時から14日以内（水中ライトは審査から14日以内）にメールでご連絡します。14日以内にご返信がない場合や、このルール上受け取れない場合、水中ライトは友だち10人に到達した順で次のダイブリーダーに、WatchDive はランキングで次の方に移ります。",
        ],
      },
      {
        heading: "配送・送料・税金",
        paragraphs: [
          "送料と、関税を含む各種税金は受取人のご負担です。発送先は、WatchDive の Kickstarter キャンペーンの発送対象国に限ります。水中ライトは審査後に発送し、物品の特典はすべて{deliveryBy}より前に発送します。",
          "韓国にお住まいの当選者の場合、韓国の法律により、課税対象額が{taxFree}を超える賞品には、支払者が{taxRate}%（その他所得税と地方所得税）を源泉徴収する必要があります。これは水中ライト（約{lightValue}相当）と WatchDive の両方に当てはまります。発送前に金額をお知らせしますので、その額を当社にお支払いください。当社が税務署へ申告・納付します。このため、韓国の当選者からは法的な氏名、住民登録番号、住所をお預かりします。これらは税務申告にのみ使い、税法で定められた期間だけ保管します。",
        ],
      },
      {
        heading: "ランキングとプライバシー",
        paragraphs: [
          "ランキングに表示されるのは、ご自身で設定し、表示を選んだニックネームだけです。メールアドレスが表示されることはありません。ニックネームの表示を選ばなかった方は「匿名ダイバー」と表示されます。ニックネームは{min}〜{max}文字で、使えるのは文字、数字、スペース、ドット（.）、ハイフン（-）、アンダースコア（_）です。ラテン文字とキリル文字・ギリシャ文字を混ぜることはできません。メールアドレス・電話番号・リンクを含むものや、WatchDive・Kickstarter やその運営者と誤解されるおそれのある名前（例：admin、公式）は使えません。不適切なニックネームや、他人になりすましたニックネームは非表示にすることがあります。ランキングと招待ページの人数は数分ごとに更新されるため、新しく参加した友だちが反映されるまで数分かかることがあります。",
          "どの友だちが参加したかはお知らせせず、人数だけをお知らせします。ウェイトリストのデータの取り扱いについては、プライバシーポリシーをご覧ください。",
        ],
      },
      {
        heading: "変更",
        paragraphs: [
          "プログラムを変更または終了する必要がある場合は、事前にこのページとメールでお知らせします。変更によって、達成済みの特典がなくなったり、上位{winners}名の賞品が減ったりすることはありません。",
        ],
      },
    ],
  },
};

const es: ReferralCopy = {
  event: {
    label: "EVENT",
    headline: "Invita a tus compañeros. Descubre recompensas que no querrás perderte.",
    subline: "Empieza con {count}. Las recompensas crecen con cada amigo que confirma su correo.",
    badges: { unit: "", one: "amigo invitado", other: "amigos invitados", top: "Ranking de invitaciones" },
    reached: "Alcanzado",
    next: "Siguiente paso",
    conditionsTitle: "Ten en cuenta",
    earlyQualifier: "Antes que la lista general",
    conditions: {
      team: "Usa tu enlace privado Dive Team de {price} en la web de Kickstarter durante la campaña, incluso si se agotan las {seats} plazas públicas early bird. Una aportación por miembro; no compartas el enlace.",
      leader:
        "Linterna valorada en unos {lightValue}; {stock} unidades por orden de llegada al nivel. El destinatario paga el envío y los impuestos.",
      top: "Los {winners} primeros al cierre reciben un WatchDive cada uno, aunque la campaña se retrase o no se realice. El destinatario paga el envío y los impuestos.",
    },
    benefits: {
      first: "Aviso de lanzamiento {hoursFirst} hora antes",
      buddy: "Aviso de lanzamiento {hoursBuddy} horas antes",
      team: "Mantén el precio early bird de {price}",
      leader: "Linterna submarina · primeras {stock} personas",
      top: "Recibe un WatchDive",
    },
  },
  programName: "Invita a tu compañero",
  tiers: {
    first: {
      name: "Primera invitación · 1 amigo",
      reward:
        "Recibe el correo del lanzamiento en Kickstarter {hours} hora antes que la lista general.",
    },
    buddy: {
      name: "Compañero · 3 amigos",
      reward:
        "Recibe el correo del lanzamiento en Kickstarter {hours} horas antes que la lista general.",
    },
    team: {
      name: "Equipo de buceo · 5 amigos",
      reward:
        "Consigue un enlace privado de recompensa en Kickstarter con el precio early bird de {price}. Funciona durante la campaña en la web de Kickstarter, aunque ya se hayan cubierto las plazas de los {seats} primeros patrocinadores. Un apoyo por cada miembro del Equipo de buceo. Por favor, no compartas el enlace.",
    },
    leader: {
      name: "Líder de buceo · 10 amigos",
      reward:
        "Llévate una linterna de buceo valorada en unos {lightValue}. Hay {stock} unidades y se entregan por orden de llegada a los 10 amigos. Envío e impuestos a cargo de quien la recibe.",
    },
  },
  top: {
    name: "Top {winners} en invitaciones",
    reward:
      "Las {winners} personas con más amigos verificados a la hora de cierre se llevan un WatchDive cada una, aunque la campaña se retrase o no salga adelante. Envío e impuestos a cargo de quien lo recibe.",
  },
  countingNote: "Solo cuentan los amigos que confirman su correo.",
  card: {
    title: "Invita a tus compañeros de buceo",
    body: "Comparte tu enlace con buceadores que conozcas. Cada amigo que confirma su correo te acerca a la siguiente recompensa.",
    progress: "Amigos: {count} · {remaining} más para {tier}",
    progressNone: "Aún no se ha unido nadie · {remaining} más para {tier}",
    progressMax: "Amigos: {count} · has alcanzado todos los niveles. ¡Ve a por el top {winners}!",
    statusLink: "Ver mis invitaciones",
    rulesLink: "Bases oficiales",
    invitedNote:
      "Llegaste por la invitación de un amigo. Cuando confirmes tu correo, esa persona suma un amigo. Solo ve el número, nunca tu correo.",
  },
  leaderboard: {
    title: "Top {winners} · Invita a tu compañero",
    subtitle: "Solo amigos verificados · actualizado: {time} · pendiente de revisión",
    entry: "Amigos: {count}",
    privateDiver: "Buceador anónimo",
    empty:
      "Todavía no hay nadie en la clasificación. Con tu primera invitación podrías aparecer aquí.",
    closed: "El concurso “Invita a tu compañero” ha terminado. Estamos revisando a los ganadores.",
    rulesLink: "Bases oficiales",
  },
  status: {
    title: "Mis invitaciones",
    countLabel: "Amigos que se han unido",
    tierLabel: "Nivel actual",
    tierNone: "Ninguno todavía",
    rankLabel: "Puesto en la clasificación",
    rankNone: "Aún sin puesto",
    earlyNotice:
      "Recibirás el correo del lanzamiento en Kickstarter {hours} h antes que la lista general.",
    lightEligible:
      "De forma provisional, estás entre los primeros {stock} en llegar a Líder de buceo. Tras nuestra revisión, te escribiremos por correo sobre tu linterna de buceo.",
    lightGone: "Ya no quedan linternas: las {stock} están asignadas.",
    shareTitle: "Tu enlace de invitación",
    nicknameLabel: "Alias para la clasificación",
    nicknameHelp:
      "De {min} a {max} caracteres: letras, números, espacios, puntos, guiones o guiones bajos. Sin correos, teléfonos, enlaces ni nombres que parezcan del equipo de WatchDive.",
    nicknameHiddenNote: "Nuestro equipo ha ocultado este alias. Elige otro, por favor.",
    leaderboardToggle: "Mostrar mi alias en el top {winners}",
    noticesToggle: "Avisarme por correo cuando se una un amigo",
    save: "Guardar",
    saving: "Guardando…",
    saved: "Guardado",
    invalidLink: "Este enlace no es válido. Abre el enlace del correo más reciente de WatchDive.",
    errors: {
      too_short: "Usa al menos {min} caracteres.",
      too_long: "Usa como máximo {max} caracteres.",
      contact_info: "El alias no puede incluir un correo ni un teléfono.",
      link: "El alias no puede incluir enlaces.",
      reserved: "Elige otro alias, por favor.",
      invalid_chars:
        "Usa solo letras, números, espacios, puntos, guiones o guiones bajos, sin mezclar letras latinas con cirílicas o griegas.",
      failed: "No se ha podido guardar. Inténtalo de nuevo.",
    },
  },
  shareCode: {
    mine: "Tu código de invitación",
    copy: "Copiar código",
    copied: "Código copiado",
    claimSummary: "Elige tu propio código",
    claimHelp:
      "{codeMin}–{codeMax} letras o números. Solo puedes elegirlo una vez. Sin correo, teléfono, enlace ni un nombre que pueda parecer de alguien del equipo de WatchDive.",
    claimPlaceholder: "COZUMEL",
    claimButton: "Guardar código",
    claimSaving: "Guardando…",
    claimSaved: "Código guardado",
    lockedNote: "Ya hay amigos que se unieron con este código, así que se queda como está.",
    onceNote: "Este es el código que elegiste. Se queda como está.",
    signupAsk: "¿Tienes un código de invitación?",
    signupPlaceholder: "Código de invitación",
    signupUnknown:
      "No encontramos ese código, así que esta inscripción no queda ligada a un amigo. Sigues en la lista.",
    errors: {
      too_short: "Usa al menos {codeMin} caracteres.",
      too_long: "Usa como máximo {codeMax} caracteres.",
      invalid_chars: "Usa solo letras y números.",
      contact_info: "Un código no puede incluir un correo ni un teléfono.",
      link: "Un código no puede incluir un enlace.",
      reserved: "Elige otro código.",
      profanity: "Elige otro código.",
      taken: "Ese código ya está en uso. Elige otro.",
      locked: "Ya hay amigos que se unieron con este código, así que se queda como está.",
      already_claimed: "Ya elegiste un código y se queda como está.",
      failed: "No se pudo guardar el código. Inténtalo de nuevo.",
    },
  },
  mail: {
    eventHeading: "Sobre el evento",
    shareHeading: "Enlace para compartir · código",
    conditions: [
      "Solo cuentan los amigos que confirman su correo. No hace falta comprar.",
      "Equipo de buceo: el enlace privado de {price} funciona en la web de Kickstarter mientras la campaña está activa; una aportación por miembro; no lo compartas.",
      "Linterna submarina valorada en unos {lightValue}: {stock} unidades, por orden de llegada a {count}.",
      "Los {winners} primeros al cierre reciben un WatchDive cada uno, aunque la campaña se retrase o no se lleve a cabo.",
      "El envío y los impuestos corren a cargo de quien recibe el premio.",
    ],
    welcomeSubject: "Ya estás en la lista de espera de WatchDive — invita a tus compañeros",
    welcomeHeading: "Ya estás en la lista de espera de WatchDive",
    welcomeIntro:
      "Tu correo está confirmado. Comparte tu enlace de invitación personal con buceadores que conozcas. Cada amigo que confirma su correo te acerca a la siguiente recompensa.",
    welcomeCode: "Tu código de invitación:",
    welcomeTiersHeading: "Recompensas por invitar",
    welcomeButton: "Compartir mi enlace",
    welcomeFallback: "O copia este enlace:",
    welcomeStatus: "Consulta tus invitaciones y elige un alias para la clasificación:",
    welcomeRules: "Consulta los requisitos, la hora de cierre, los impuestos y las demás condiciones en las bases oficiales.",
    welcomeOutro: "Te escribiremos en cuanto WatchDive abra en Kickstarter.",
    noticeSubject: "Un compañero se ha unido con tu enlace ({count} en total)",
    noticeHeading: "Un compañero se ha unido con tu enlace",
    noticeBody: "Amigos que se han unido con tu enlace y han confirmado su correo: {count}.",
    noticeTierReached: "Has llegado a {tier}: {reward}",
    noticeNext: "Para {tier}: {remaining} más.",
    noticeMax: "Has alcanzado todos los niveles. ¡Sigue a por el top {winners}!",
    noticeButton: "Ver mis invitaciones",
    noticeFooter: "Puedes desactivar estos correos en tu página de invitaciones.",
  },
  rules: {
    title: "Bases oficiales de “Invita a tu compañero”",
    updated: "Última actualización: 22 de octubre de 2026",
    privacyLink: "política de privacidad",
    sections: [
      {
        heading: "Organizador",
        paragraphs: [
          "“Invita a tu compañero” lo organiza DIVEROID LTD, la empresa que fabrica WatchDive (n.º de sociedad 16343651, Office 12146, 182-184 High Street North, East Ham, London E6 2JA, Reino Unido). Consultas: help@diveroid.com.",
        ],
      },
      {
        heading: "Quién puede participar",
        paragraphs: [
          "Debes tener al menos {ageOther} años, o {ageKr} si vives en Corea del Sur, y ser mayor de edad donde vivas. Los empleados y colaboradores de DIVEROID LTD y de las empresas de su grupo, las personas que ayudan a gestionar este programa y quienes conviven con ellos no pueden recibir premios físicos. Puedes participar desde cualquier lugar, pero las linternas y los premios WatchDive solo pueden enviarse a los países a los que envía la campaña de WatchDive en Kickstarter. Publicaremos esa lista en esta página antes de la hora de cierre. Si vives en otro país, sigues recibiendo el correo anticipado del lanzamiento y el enlace del Equipo de buceo, pero el premio físico pasa a la siguiente persona por orden. El programa no es válido donde la ley lo prohíba.",
        ],
      },
      {
        heading: "Periodo",
        paragraphs: [
          "El programa empieza el 22 de octubre de 2026 y termina justo antes de que abra la campaña de WatchDive en Kickstarter, prevista para el {launchDate}, y como muy tarde el {longStop}. Anunciaremos la hora exacta de cierre en esta página y por correo con al menos {noticeDays} días de antelación.",
        ],
      },
      {
        heading: "Cómo participar",
        paragraphs: [
          "Únete a la lista de espera de WatchDive y confirma tu correo: recibirás un enlace de invitación personal y un código. Un amigo cuenta para ti cuando se une con tu enlace o escribe tu código, y luego confirma su correo.",
          "No hace falta comprar nada ni apoyar la campaña en Kickstarter para participar ni para ganar. El enlace con el precio early bird solo se usa si decides apoyar la campaña.",
        ],
      },
      {
        heading: "Qué cuenta",
        paragraphs: [
          "Solo cuentan los amigos que confirman su correo, y cada persona cuenta una sola vez. Si la misma persona vuelve a registrarse, no cuenta de nuevo, aunque use el mismo buzón escrito de otra forma (por ejemplo, una dirección de Gmail con puntos o con una +etiqueta, o el mismo nombre en icloud.com, me.com y mac.com). Tu propia dirección nunca cuenta para ti, e invitarte a ti mismo con otra dirección incumple las reglas de juego limpio. Tampoco cuentan las direcciones de servicios conocidos de correo desechable ni los registros marcados como abusivos.",
          "Cada amigo cuenta para el enlace de invitación o el código que usó la primera vez que se unió a la lista de espera. Si vuelve a registrarse con otro enlace o código, no pasa a contar para otra persona ni cuenta dos veces. También cuentan los amigos que se unieron con tu enlace y confirmaron su correo antes del inicio del programa, el 22 de octubre de 2026.",
          "Se cuentan como máximo {cap} amigos por persona y día, según el día en que cada amigo confirma su correo (hora estándar de Corea). Los amigos que superen ese límite no se cuentan, tampoco en días posteriores. Los amigos que confirmen después de la hora de cierre no cuentan.",
          "Los recuentos quedan fijados a la hora de cierre. Un amigo ya contado que más adelante se da de baja de los correos de WatchDive sigue contando; deja de contar si nos pide borrar sus datos o si lo retiramos en la revisión.",
          "Cuando alcanzas un nivel y te lo comunicamos, lo conservas, salvo que la revisión demuestre que los amigos con los que lo alcanzaste incumplían estas bases. Si te das de baja de los correos de WatchDive, conservas las recompensas ya alcanzadas, pero ya no podremos enviarte el correo anticipado del lanzamiento ni los avisos.",
        ],
      },
      {
        heading: "Juego limpio",
        paragraphs: [
          "Cada persona puede participar una sola vez. Comparte tu enlace solo con gente que conozcas y a la que le interese WatchDive. No está permitido apuntar a otras personas sin su consentimiento, pagar u ofrecer incentivos a cambio de registros, enviar mensajes masivos o no solicitados, usar webs de intercambio de referidos, publicar el enlace donde no se permita la promoción (incluidas las respuestas o comentarios de los anuncios de WatchDive) ni comprar anuncios con tu enlace. Los amigos conseguidos así no cuentan. Si publicas el enlace en un sitio público, di que recibes una recompensa cuando la gente se apunta.",
          "Cada persona y cada hogar puede recibir como máximo una linterna de buceo y un premio WatchDive; una misma persona puede ganar ambos. Lo comprobamos al hacer el envío, por nombre, dirección y teléfono.",
        ],
      },
      {
        heading: "Recompensas",
        paragraphs: [
          "1 amigo: el correo del lanzamiento en Kickstarter {hoursFirst} hora antes que la lista general. La lista general es quien está en la lista de espera y no ha alcanzado ningún nivel de Invita a tu compañero.",
          "3 amigos (Compañero): el correo del lanzamiento {hoursBuddy} horas antes que la lista general.",
          "5 amigos (Equipo de buceo): antes de que abra la campaña, te enviamos por correo un enlace privado de recompensa en Kickstarter con el precio early bird de {price}. Puedes usarlo mientras la campaña esté activa, en la web de Kickstarter (en el navegador del ordenador o del móvil, con la sesión iniciada), aunque ya se hayan cubierto las plazas de los {seats} primeros patrocinadores. No funciona en la app de Kickstarter, en los apoyos tardíos (late pledges) ni en el pledge manager. Un apoyo por cada miembro del Equipo de buceo; por favor, no compartas el enlace. El envío y los impuestos se cobran igual que al resto de patrocinadores.",
          "10 amigos (Líder de buceo): una linterna de buceo valorada en unos {lightValue}. Tenemos {stock} y son para las primeras {stock} personas que lleguen a 10 amigos, por orden de llegada. Cuando se agoten, lo indicaremos en esta página.",
          "Top {winners}: las {winners} personas con más amigos contados a la hora de cierre se llevan un WatchDive cada una. En caso de empate, queda por delante quien alcanzó antes esa cifra.",
          "Un premio WatchDive es una carcasa con sensor WatchDive, en la versión para Apple Watch o para Galaxy Watch que elija la persona ganadora, valorada en {prizeValue} (el precio público previsto). El reloj no está incluido y WatchDive solo funciona con los modelos compatibles indicados en nuestra web. Los premios no se pueden cambiar por dinero.",
        ],
      },
      {
        heading: "Si la campaña se retrasa o no sale adelante",
        paragraphs: [
          "Si la campaña de Kickstarter no ha abierto antes del {longStop}, el programa se cierra igualmente en ese momento. Una vez anunciada la hora de cierre, la cambiaremos como máximo una vez, avisando por correo con al menos 48 horas de antelación sobre la hora original. Aunque la campaña no alcance su objetivo, se cancele o se retrase, las personas del top {winners} recibirán igualmente un WatchDive cada una. Si terminamos el programa antes de tiempo, la clasificación se hará con los recuentos de ese momento y los premios del top {winners} se darán según esa clasificación.",
        ],
      },
      {
        heading: "Revisión y descalificación",
        paragraphs: [
          "El orden de entrega de las linternas y la clasificación son provisionales hasta la revisión. Antes de enviar cualquier linterna o WatchDive, revisamos los amigos contados. Podemos retirar a los amigos que incumplan estas bases y descalificar a quien use registros falsos o automatizados o no respete las normas de juego limpio. Escribimos a los ganadores en los 14 días siguientes al cierre (en el caso de las linternas, en los 14 días siguientes a la revisión). Si un ganador no responde en 14 días o no puede recibir la recompensa según estas bases, la linterna pasa al siguiente Líder de buceo por orden de llegada a los 10 amigos, y el premio WatchDive, a la siguiente persona de la clasificación.",
        ],
      },
      {
        heading: "Entrega, envío e impuestos",
        paragraphs: [
          "Quien recibe el premio paga el envío y cualquier arancel o impuesto. Solo enviamos a los países a los que envía la campaña de WatchDive en Kickstarter. Las linternas se envían tras la revisión, y todos los premios físicos se envían antes de {deliveryBy}.",
          "Si la persona ganadora vive en Corea del Sur, la ley coreana obliga a quien paga el premio a retener un {taxRate} % de impuesto sobre la renta (impuesto sobre otros ingresos más impuesto local) en los premios cuyo valor imponible supere {taxFree}. Esto se aplica tanto a la linterna (valorada en unos {lightValue}) como al WatchDive. Antes del envío te indicaremos el importe y te pediremos que nos lo abones; nosotros lo declaramos e ingresamos en la administración tributaria. Para ello pediremos a los ganadores residentes en Corea su nombre legal, su número de registro de residente y su dirección, que usaremos solo para la declaración fiscal y conservaremos solo el tiempo que exija la ley tributaria.",
        ],
      },
      {
        heading: "Clasificación y privacidad",
        paragraphs: [
          "La clasificación solo muestra el alias que tú eliges y decides mostrar. Tu correo nunca se muestra. Quien no decide mostrar un alias aparece como “Buceador anónimo”. El alias debe tener entre {min} y {max} caracteres: letras, números, espacios, puntos, guiones y guiones bajos, sin mezclar letras latinas con cirílicas o griegas. No puede contener correos, teléfonos ni enlaces, ni parecer un nombre de WatchDive, de Kickstarter o de su equipo (como “admin” o “staff”). Podemos ocultar alias ofensivos o que suplanten a otra persona. La clasificación y los recuentos de tu página de invitaciones se actualizan cada pocos minutos, así que un amigo nuevo puede tardar unos minutos en aparecer.",
          "Nunca te decimos qué amigos se han unido, solo cuántos. Consulta nuestra política de privacidad para saber cómo tratamos los datos de la lista de espera.",
        ],
      },
      {
        heading: "Cambios",
        paragraphs: [
          "Si tenemos que cambiar o terminar el programa, lo anunciaremos antes aquí y por correo. Ningún cambio te quitará una recompensa ya alcanzada ni reducirá los premios del top {winners}.",
        ],
      },
    ],
  },
};

const fr: ReferralCopy = {
  event: {
    label: "EVENT",
    headline: "Invitez vos binômes. Des récompenses à ne pas manquer.",
    subline:
      "Commencez avec {count}. Chaque ami qui confirme son e-mail vous rapproche de nouvelles récompenses.",
    badges: { unit: "", one: "ami invité", other: "amis invités", top: "Classement des invitations" },
    reached: "Palier atteint",
    next: "Prochain palier",
    conditionsTitle: "À savoir",
    earlyQualifier: "Avant la liste générale",
    conditions: {
      team: "Utilisez votre lien privé Dive Team à {price} sur le site Kickstarter pendant la campagne, même après épuisement des {seats} places early bird publiques. Une contribution par membre ; ne partagez pas le lien.",
      leader:
        "Lampe d’une valeur d’environ {lightValue} : {stock} exemplaires, par ordre d’accès au palier. Frais de port et taxes à la charge du destinataire.",
      top: "Les {winners} premiers à la clôture reçoivent chacun un WatchDive, même si la campagne est retardée ou n’a pas lieu. Frais de port et taxes à la charge du destinataire.",
    },
    benefits: {
      first: "E-mail de lancement {hoursFirst} heure avant",
      buddy: "E-mail de lancement {hoursBuddy} heures avant",
      team: "Gardez le prix early bird de {price}",
      leader: "Lampe de plongée · les {stock} premiers",
      top: "Recevez un WatchDive",
    },
  },
  programName: "Invitez votre binôme",
  tiers: {
    first: {
      name: "Première invitation · 1 ami",
      reward: "Recevez l’e-mail de lancement Kickstarter {hours} heure avant le reste de la liste.",
    },
    buddy: {
      name: "Binôme · 3 amis",
      reward:
        "Recevez l’e-mail de lancement Kickstarter {hours} heures avant le reste de la liste.",
    },
    team: {
      name: "Palanquée · 5 amis",
      reward:
        "Recevez un lien de contrepartie Kickstarter privé au tarif early bird de {price}. Il fonctionne pendant la campagne sur le site Kickstarter, même quand les places des {seats} premiers contributeurs sont prises. Une contribution par membre de la Palanquée. Merci de ne pas partager ce lien.",
    },
    leader: {
      name: "Chef de file · 10 amis",
      reward:
        "Recevez une lampe de plongée d’une valeur d’environ {lightValue}. {stock} exemplaires, attribués dans l’ordre où chacun atteint 10 amis. Frais de port et taxes à la charge du destinataire.",
    },
  },
  top: {
    name: "Top {winners} des invitations",
    reward:
      "À l’heure de clôture, les {winners} personnes qui comptent le plus d’amis vérifiés reçoivent chacune un WatchDive, même si la campagne est retardée ou n’a pas lieu. Frais de port et taxes à la charge du destinataire.",
  },
  countingNote: "Seuls les amis qui confirment leur e-mail comptent.",
  card: {
    title: "Invitez vos binômes de plongée",
    body: "Partagez votre lien avec des plongeurs que vous connaissez. Chaque ami qui confirme son e-mail vous rapproche de la récompense suivante.",
    progress: "Amis inscrits : {count} · encore {remaining} pour {tier}",
    progressNone: "Aucun ami inscrit pour l’instant · encore {remaining} pour {tier}",
    progressMax:
      "Amis inscrits : {count} · tous les paliers sont atteints. Visez le top {winners} !",
    statusLink: "Voir mes invitations",
    rulesLink: "Règlement officiel",
    invitedNote:
      "Vous êtes arrivé par l’invitation d’un ami. Quand vous confirmez votre adresse e-mail, cette personne compte un ami de plus. Elle ne voit que le nombre, jamais votre adresse.",
  },
  leaderboard: {
    title: "Top {winners} · Invitez votre binôme",
    subtitle: "Amis vérifiés uniquement · mis à jour : {time} · sous réserve de vérification",
    entry: "Amis : {count}",
    privateDiver: "Plongeur anonyme",
    empty:
      "Personne n’est encore au classement. Votre première invitation pourrait vous y faire entrer.",
    closed: "Le concours « Invitez votre binôme » est terminé. Nous vérifions les gagnants.",
    rulesLink: "Règlement officiel",
  },
  status: {
    title: "Mes invitations",
    countLabel: "Amis inscrits",
    tierLabel: "Palier actuel",
    tierNone: "Aucun pour l’instant",
    rankLabel: "Rang au classement",
    rankNone: "Pas encore classé",
    earlyNotice:
      "Vous recevrez l’e-mail de lancement Kickstarter {hours} h avant le reste de la liste.",
    lightEligible:
      "Vous faites provisoirement partie des {stock} premiers à atteindre le palier Chef de file. Après notre vérification, nous vous écrirons au sujet de votre lampe de plongée.",
    lightGone: "Les {stock} lampes de plongée ont toutes été attribuées.",
    shareTitle: "Votre lien d’invitation",
    nicknameLabel: "Pseudo affiché dans le classement",
    nicknameHelp:
      "{min} à {max} caractères : lettres, chiffres, espaces, points, tirets et tirets bas. Ni adresse e-mail, ni numéro de téléphone, ni lien, ni nom pouvant passer pour l’équipe WatchDive.",
    nicknameHiddenNote: "Notre équipe a masqué ce pseudo. Merci d’en choisir un autre.",
    leaderboardToggle: "Afficher mon pseudo dans le top {winners}",
    noticesToggle: "Me prévenir par e-mail quand un ami s’inscrit",
    save: "Enregistrer",
    saving: "Enregistrement…",
    saved: "Enregistré",
    invalidLink: "Ce lien n’est pas valide. Ouvrez le lien du dernier e-mail reçu de WatchDive.",
    errors: {
      too_short: "Au moins {min} caractères.",
      too_long: "{max} caractères maximum.",
      contact_info: "Le pseudo ne peut pas contenir d’adresse e-mail ni de numéro de téléphone.",
      link: "Le pseudo ne peut pas contenir de lien.",
      reserved: "Merci de choisir un autre pseudo.",
      invalid_chars:
        "Lettres, chiffres, espaces, points, tirets et tirets bas uniquement, sans mélanger lettres latines et lettres cyrilliques ou grecques.",
      failed: "Enregistrement impossible. Veuillez réessayer.",
    },
  },
  shareCode: {
    mine: "Votre code de parrainage",
    copy: "Copier le code",
    copied: "Code copié",
    claimSummary: "Choisissez votre code",
    claimHelp:
      "{codeMin} à {codeMax} lettres ou chiffres. Vous ne pouvez le choisir qu’une fois. Pas d’adresse e-mail, de numéro de téléphone, de lien, ni d’un nom qui pourrait passer pour celui de l’équipe WatchDive.",
    claimPlaceholder: "MARSEILLE",
    claimButton: "Enregistrer le code",
    claimSaving: "Enregistrement…",
    claimSaved: "Code enregistré",
    lockedNote: "Des amis ont déjà rejoint avec ce code, il reste donc tel quel.",
    onceNote: "Voici le code que vous avez choisi. Il reste tel quel.",
    signupAsk: "Vous avez un code de parrainage ?",
    signupPlaceholder: "Code de parrainage",
    signupUnknown:
      "Ce code est introuvable, donc cette inscription n’est pas reliée à un ami. Vous êtes tout de même sur la liste.",
    errors: {
      too_short: "Utilisez au moins {codeMin} caractères.",
      too_long: "Utilisez au plus {codeMax} caractères.",
      invalid_chars: "Utilisez seulement des lettres et des chiffres.",
      contact_info: "Un code ne peut pas contenir une adresse e-mail ou un numéro de téléphone.",
      link: "Un code ne peut pas contenir un lien.",
      reserved: "Choisissez un autre code.",
      profanity: "Choisissez un autre code.",
      taken: "Ce code est déjà utilisé. Choisissez-en un autre.",
      locked: "Des amis ont déjà rejoint avec ce code, il reste donc tel quel.",
      already_claimed: "Vous avez déjà choisi un code, et il reste tel quel.",
      failed: "Le code n’a pas pu être enregistré. Veuillez réessayer.",
    },
  },
  mail: {
    eventHeading: "Présentation de l’événement",
    shareHeading: "Lien à partager · code de parrainage",
    conditions: [
      "Seuls les amis qui confirment leur e-mail comptent. Aucun achat nécessaire.",
      "Palanquée : le lien privé à {price} fonctionne sur le site Kickstarter pendant la campagne ; une contribution par membre ; ne le partagez pas.",
      "Lampe de plongée d’une valeur d’environ {lightValue} : {stock} exemplaires, dans l’ordre où les participants atteignent {count}.",
      "Les {winners} premiers à la clôture reçoivent chacun un WatchDive, même si la campagne est retardée ou n’a pas lieu.",
      "Les frais de livraison et les taxes sont à la charge des destinataires.",
    ],
    welcomeSubject: "Vous êtes sur la liste d’attente WatchDive — invitez vos binômes",
    welcomeHeading: "Vous êtes sur la liste d’attente WatchDive",
    welcomeIntro:
      "Votre adresse e-mail est confirmée. Partagez votre lien d’invitation personnel avec des plongeurs que vous connaissez. Chaque ami qui confirme son e-mail vous rapproche de la récompense suivante.",
    welcomeCode: "Votre code de parrainage :",
    welcomeTiersHeading: "Vos récompenses",
    welcomeButton: "Partager mon lien",
    welcomeFallback: "Ou copiez ce lien :",
    welcomeStatus: "Suivez vos invitations et choisissez un pseudo pour le classement :",
    welcomeRules: "Les critères de participation, l’heure de clôture, les taxes et les autres conditions figurent dans le règlement officiel.",
    welcomeOutro: "Nous vous écrirons dès l’ouverture de WatchDive sur Kickstarter.",
    noticeSubject: "Un binôme s’est inscrit via votre lien (total : {count})",
    noticeHeading: "Un binôme s’est inscrit via votre lien",
    noticeBody: "Amis inscrits via votre lien qui ont confirmé leur e-mail : {count}.",
    noticeTierReached: "Palier atteint — {tier} : {reward}",
    noticeNext: "Pour {tier} : encore {remaining}.",
    noticeMax: "Tous les paliers sont atteints. Continuez, visez le top {winners} !",
    noticeButton: "Voir mes invitations",
    noticeFooter: "Vous pouvez désactiver ces e-mails depuis votre page d’invitations.",
  },
  rules: {
    title: "Règlement officiel « Invitez votre binôme »",
    updated: "Dernière mise à jour : 22 octobre 2026",
    privacyLink: "politique de confidentialité",
    sections: [
      {
        heading: "Organisateur",
        paragraphs: [
          "« Invitez votre binôme » est organisé par DIVEROID LTD, fabricant de WatchDive (société n° 16343651, Office 12146, 182-184 High Street North, East Ham, London E6 2JA, Royaume-Uni). Questions : help@diveroid.com.",
        ],
      },
      {
        heading: "Qui peut participer",
        paragraphs: [
          "Vous devez avoir au moins {ageOther} ans, ou {ageKr} ans si vous résidez en Corée du Sud, et être majeur selon la loi de votre lieu de résidence. Les salariés et prestataires de DIVEROID LTD et des sociétés de son groupe, les personnes qui participent à l’organisation de ce programme et les membres de leur foyer ne peuvent pas recevoir de lots physiques. Vous pouvez participer depuis n’importe quel pays, mais les lampes et les WatchDive ne peuvent être envoyés que dans un pays desservi par la campagne Kickstarter de WatchDive. Nous publierons cette liste sur cette page avant l’heure de clôture. Si vous résidez ailleurs, vous recevez quand même l’e-mail de lancement en avance et le lien Palanquée, mais le lot physique passe à la personne suivante dans l’ordre. Le programme est nul là où la loi l’interdit.",
        ],
      },
      {
        heading: "Période",
        paragraphs: [
          "Le programme commence le 22 octobre 2026 et se termine juste avant l’ouverture de la campagne WatchDive sur Kickstarter, prévue le {launchDate}, et au plus tard le {longStop}. Nous annoncerons l’heure exacte de clôture sur cette page et par e-mail au moins {noticeDays} jours à l’avance.",
        ],
      },
      {
        heading: "Comment participer",
        paragraphs: [
          "Inscrivez-vous sur la liste d’attente WatchDive et confirmez votre adresse e-mail : vous recevez alors un lien d’invitation personnel et un code de parrainage. Un ami compte pour vous lorsqu’il s’inscrit avec votre lien ou saisit votre code, puis confirme son adresse e-mail.",
          "Aucun achat ni aucune contribution Kickstarter n’est nécessaire pour participer ou gagner. Le lien au tarif early bird ne sert que si vous décidez de soutenir la campagne.",
        ],
      },
      {
        heading: "Ce qui compte",
        paragraphs: [
          "Seuls les amis qui confirment leur adresse e-mail comptent, et chaque personne ne compte qu’une fois. Une nouvelle inscription de la même personne ne compte pas, même si elle utilise la même boîte de réception sous une autre forme (par exemple une adresse Gmail avec des points ou un +libellé, ou le même nom chez icloud.com, me.com et mac.com). Votre propre adresse ne compte jamais pour vous, et vous inviter vous-même avec une autre adresse enfreint les règles de fair-play. Les adresses de services d’e-mail jetable connus et les inscriptions signalées comme abusives ne comptent pas non plus.",
          "Un ami compte pour le lien d’invitation ou le code de parrainage qu’il a utilisé lors de sa première inscription sur la liste d’attente. S’il se réinscrit via un autre lien ou un autre code, il ne change pas de parrain et ne compte pas deux fois. Les amis inscrits via votre lien qui ont confirmé leur adresse avant le début du programme, le 22 octobre 2026, comptent aussi.",
          "Au maximum {cap} amis sont comptés par personne et par jour, selon le jour où chaque ami confirme son adresse (heure normale de Corée). Les amis au-delà de cette limite ne sont pas comptés, ni ce jour-là ni plus tard. Les amis qui confirment après l’heure de clôture ne comptent pas.",
          "Les compteurs sont figés à l’heure de clôture. Un ami déjà compté qui se désinscrit ensuite des e-mails WatchDive reste compté ; il cesse de compter s’il nous demande de supprimer ses données ou si nous le retirons lors de la vérification.",
          "Une fois qu’un palier est atteint et que nous vous l’avons annoncé, vous le conservez, sauf si notre vérification établit que les amis qui vous l’ont fait atteindre enfreignaient ce règlement. Si vous vous désinscrivez des e-mails WatchDive, vous conservez les récompenses déjà obtenues, mais nous ne pourrons plus vous envoyer l’e-mail de lancement en avance ni les notifications.",
        ],
      },
      {
        heading: "Fair-play",
        paragraphs: [
          "Une seule participation par personne. Partagez votre lien seulement avec des personnes que vous connaissez et qui souhaiteraient avoir des nouvelles de WatchDive. Il est interdit d’inscrire d’autres personnes sans leur accord, de payer ou de récompenser des inscriptions, d’envoyer des messages en masse ou non sollicités, d’utiliser des sites d’échange de parrainages, de publier le lien là où la promotion n’est pas autorisée (y compris en réponse ou en commentaire des publicités de WatchDive) et d’acheter de la publicité avec votre lien. Les amis obtenus ainsi ne comptent pas. Si vous publiez le lien en public, dites que vous recevez une récompense lorsque des personnes s’inscrivent.",
          "Chaque personne et chaque foyer peut recevoir au maximum une lampe de plongée et un WatchDive gagné ; une même personne peut gagner les deux. Nous le vérifions à l’expédition, d’après le nom, l’adresse et le numéro de téléphone.",
        ],
      },
      {
        heading: "Récompenses",
        paragraphs: [
          "1 ami : l’e-mail de lancement Kickstarter {hoursFirst} heure avant le reste de la liste. La liste générale, ce sont toutes les personnes sur la liste d’attente qui n’ont atteint aucun palier d’Invitez votre binôme.",
          "3 amis (Binôme) : l’e-mail de lancement {hoursBuddy} heures avant le reste de la liste.",
          "5 amis (Palanquée) : avant l’ouverture de la campagne, nous vous envoyons par e-mail un lien de contrepartie Kickstarter privé au tarif early bird de {price}. Vous pouvez l’utiliser pendant la campagne, sur le site Kickstarter (navigateur sur ordinateur ou mobile, en étant connecté), même quand les places des {seats} premiers contributeurs sont prises. Il ne fonctionne ni dans l’application Kickstarter, ni pour les contributions tardives (late pledges), ni dans le pledge manager. Une contribution par membre de la Palanquée ; merci de ne pas partager ce lien. Les frais de port et les taxes sont facturés comme pour les autres contributeurs.",
          "10 amis (Chef de file) : une lampe de plongée d’une valeur d’environ {lightValue}. Nous en avons {stock}, attribuées aux {stock} premières personnes qui atteignent 10 amis, dans l’ordre où elles y parviennent. Quand il n’y en aura plus, nous l’indiquerons sur cette page.",
          "Top {winners} : les {winners} personnes qui comptent le plus d’amis à l’heure de clôture reçoivent chacune un WatchDive. En cas d’égalité, la personne qui a atteint ce nombre en premier est mieux classée.",
          "Un WatchDive gagné correspond à un caisson à capteur WatchDive, en version Apple Watch ou Galaxy Watch au choix du gagnant, d’une valeur de {prizeValue} (prix public prévu). La montre n’est pas incluse et WatchDive ne fonctionne qu’avec les modèles compatibles indiqués sur notre site. Les lots ne peuvent pas être échangés contre de l’argent.",
        ],
      },
      {
        heading: "Si la campagne est retardée ou n’a pas lieu",
        paragraphs: [
          "Si la campagne Kickstarter n’a pas ouvert d’ici le {longStop}, le programme se termine quand même à ce moment-là. Une fois l’heure de clôture annoncée, nous ne la modifierons qu’une seule fois au plus, en prévenant par e-mail au moins 48 heures avant l’heure initiale. Même si la campagne n’atteint pas son objectif, est annulée ou retardée, les personnes du top {winners} reçoivent chacune un WatchDive. Si nous arrêtons le programme plus tôt, le classement sera établi d’après les compteurs à ce moment-là et les lots du top {winners} seront attribués sur cette base.",
        ],
      },
      {
        heading: "Vérification et disqualification",
        paragraphs: [
          "L’ordre d’attribution des lampes et le classement restent provisoires jusqu’à la vérification. Avant l’envoi de toute lampe ou de tout WatchDive, nous vérifions les amis comptés. Nous pouvons retirer les amis qui enfreignent ce règlement et disqualifier toute personne qui utilise des inscriptions fausses ou automatisées ou qui ne respecte pas les règles de fair-play. Nous contactons les gagnants par e-mail dans les 14 jours suivant la clôture (pour les lampes : dans les 14 jours suivant la vérification). Si un gagnant ne répond pas sous 14 jours ou ne peut pas recevoir la récompense selon ce règlement, la lampe passe au Chef de file suivant dans l’ordre d’arrivée à 10 amis, et le WatchDive à la personne suivante du classement.",
        ],
      },
      {
        heading: "Livraison, frais de port et taxes",
        paragraphs: [
          "Les destinataires paient les frais de port ainsi que les éventuels droits de douane et taxes. Nous expédions uniquement vers les pays desservis par la campagne Kickstarter de WatchDive. Les lampes sont envoyées après vérification, et tous les lots physiques sont envoyés avant {deliveryBy}.",
          "Pour les gagnants résidant en Corée du Sud, la loi coréenne impose à celui qui remet le lot de retenir {taxRate} % d’impôt sur le revenu (impôt sur les autres revenus et impôt local) sur tout lot dont la valeur imposable dépasse {taxFree}. Cela concerne aussi bien la lampe (d’une valeur d’environ {lightValue}) que le WatchDive. Avant l’envoi, nous vous indiquons le montant et vous demandons de nous le régler ; nous le déclarons et le versons ensuite à l’administration fiscale. Pour cela, nous demandons aux gagnants résidant en Corée leur nom légal, leur numéro d’enregistrement de résident et leur adresse, utilisés uniquement pour la déclaration fiscale et conservés seulement pendant la durée exigée par la loi fiscale.",
        ],
      },
      {
        heading: "Classement et confidentialité",
        paragraphs: [
          "Le classement n’affiche que le pseudo que vous avez choisi et décidé d’afficher. Votre adresse e-mail n’est jamais affichée. Les personnes qui n’affichent pas de pseudo apparaissent sous le nom « Plongeur anonyme ». Un pseudo compte de {min} à {max} caractères : lettres, chiffres, espaces, points, tirets et tirets bas, sans mélanger lettres latines et lettres cyrilliques ou grecques. Il ne peut contenir ni adresse e-mail, ni numéro de téléphone, ni lien, ni ressembler à un nom de WatchDive, de Kickstarter ou de leurs équipes (comme « admin » ou « staff »). Nous pouvons masquer un pseudo offensant ou qui usurpe l’identité de quelqu’un. Le classement et les compteurs de votre page d’invitations sont actualisés à quelques minutes d’intervalle : un nouvel ami peut donc mettre quelques minutes à apparaître.",
          "Nous ne vous disons jamais quels amis se sont inscrits, seulement combien. Consultez notre politique de confidentialité pour savoir comment nous traitons les données de la liste d’attente.",
        ],
      },
      {
        heading: "Modifications",
        paragraphs: [
          "Si nous devons modifier ou arrêter le programme, nous l’annoncerons d’abord ici et par e-mail. Une modification ne vous retire jamais une récompense déjà obtenue et ne réduit jamais les lots du top {winners}.",
        ],
      },
    ],
  },
};

const de: ReferralCopy = {
  event: {
    label: "EVENT",
    headline: "Hol deine Buddys dazu. Entdecke Vorteile, die du nicht verpassen willst.",
    subline:
      "Starte mit {count}. Mit jedem Freund, der seine E-Mail bestätigt, wachsen deine Vorteile.",
    badges: { unit: "", one: "Buddy eingeladen", other: "Buddys eingeladen", top: "Einladungsrang" },
    reached: "Erreicht",
    next: "Nächste Stufe",
    conditionsTitle: "Gut zu wissen",
    earlyQualifier: "Vor der allgemeinen Liste",
    conditions: {
      team: "Nutze deinen privaten Dive-Team-Link für {price} während der laufenden Kampagne auf der Kickstarter-Website, auch nach Vergabe der {seats} öffentlichen Early-Bird-Plätze. Ein Beitrag pro Mitglied; bitte teile den Link nicht.",
      leader:
        "Tauchlampe im Wert von etwa {lightValue}; {stock} Stück in der Reihenfolge, in der die Stufe erreicht wird. Versand und Steuern zahlt der Empfänger.",
      top: "Die besten {winners} bei Ende erhalten je eine WatchDive, auch wenn die Kampagne später oder gar nicht stattfindet. Versand und Steuern zahlt der Empfänger.",
    },
    benefits: {
      first: "Start-E-Mail {hoursFirst} Stunde früher",
      buddy: "Start-E-Mail {hoursBuddy} Stunden früher",
      team: "Behalte den Early-Bird-Preis von {price}",
      leader: "Tauchlampe · für die ersten {stock}",
      top: "Erhalte eine WatchDive",
    },
  },
  programName: "Buddy-Einladung",
  tiers: {
    first: {
      name: "Erste Einladung · 1 Freund",
      reward:
        "Du bekommst die E-Mail zum Kickstarter-Start {hours} Stunde vor der allgemeinen Liste.",
    },
    buddy: {
      name: "Buddy · 3 Freunde",
      reward:
        "Du bekommst die E-Mail zum Kickstarter-Start {hours} Stunden vor der allgemeinen Liste.",
    },
    team: {
      name: "Tauchteam · 5 Freunde",
      reward:
        "Du bekommst einen privaten Kickstarter-Reward-Link zum Early-Bird-Preis von {price}. Er funktioniert während der laufenden Kampagne auf der Kickstarter-Website, auch wenn die Plätze für die ersten {seats} Unterstützer schon vergeben sind. Eine Unterstützung pro Tauchteam-Mitglied. Bitte gib den Link nicht weiter.",
    },
    leader: {
      name: "Teamleiter · 10 Freunde",
      reward:
        "Du bekommst eine Tauchlampe im Wert von rund {lightValue}. {stock} Stück sind da, vergeben in der Reihenfolge, in der 10 Freunde erreicht werden. Versand und Steuern zahlt der Empfänger.",
    },
  },
  top: {
    name: "Top {winners} der Einladenden",
    reward:
      "Die {winners} Personen mit den meisten bestätigten Freunden zum Endzeitpunkt bekommen je ein WatchDive, auch wenn sich die Kampagne verzögert oder nicht stattfindet. Versand und Steuern zahlt der Empfänger.",
  },
  countingNote: "Es zählen nur Freunde, die ihre E-Mail-Adresse bestätigen.",
  card: {
    title: "Lade deine Tauchbuddys ein",
    body: "Teile deinen Link mit Tauchern, die du kennst. Jeder Freund, der seine E-Mail-Adresse bestätigt, bringt dich der nächsten Belohnung näher.",
    progress: "{count} dabei · noch {remaining} bis {tier}",
    progressNone: "Noch niemand dabei · noch {remaining} bis {tier}",
    progressMax: "{count} dabei · alle Stufen erreicht. Jetzt geht’s um die Top {winners}.",
    statusLink: "Meine Einladungen",
    rulesLink: "Teilnahmebedingungen",
    invitedNote:
      "Du bist über die Einladung eines Freundes hier. Wenn du deine E-Mail-Adresse bestätigst, zählt das für diese Person als ein Freund. Sie sieht nur die Zahl, nie deine E-Mail-Adresse.",
  },
  leaderboard: {
    title: "Buddy-Einladung: Top {winners}",
    subtitle: "Nur bestätigte Freunde · Stand: {time} · vorläufig bis zur Prüfung",
    entry: "Freunde: {count}",
    privateDiver: "Anonymer Taucher",
    empty:
      "Noch steht niemand in der Rangliste. Mit deiner ersten Einladung könntest du hier auftauchen.",
    closed: "Die Buddy-Einladung ist beendet. Wir prüfen gerade die Gewinner.",
    rulesLink: "Teilnahmebedingungen",
  },
  status: {
    title: "Meine Buddy-Einladung",
    countLabel: "Freunde dabei",
    tierLabel: "Aktuelle Stufe",
    tierNone: "Noch keine",
    rankLabel: "Platz in der Rangliste",
    rankNone: "Noch nicht platziert",
    earlyNotice:
      "Du bekommst die E-Mail zum Kickstarter-Start {hours} Std. vor der allgemeinen Liste.",
    lightEligible:
      "Du bist vorläufig unter den ersten {stock}, die die Stufe Teamleiter erreicht haben. Nach unserer Prüfung melden wir uns per E-Mail wegen deiner Tauchlampe.",
    lightGone: "Alle {stock} Tauchlampen sind vergeben.",
    shareTitle: "Dein Einladungslink",
    nicknameLabel: "Nickname für die Rangliste",
    nicknameHelp:
      "{min}–{max} Zeichen: Buchstaben, Zahlen, Leerzeichen, Punkte, Binde- und Unterstriche. Keine E-Mail-Adressen, Telefonnummern, Links oder Namen, die nach dem WatchDive-Team aussehen.",
    nicknameHiddenNote: "Unser Team hat diesen Nickname ausgeblendet. Bitte wähle einen anderen.",
    leaderboardToggle: "Meinen Nickname in der Top-{winners}-Rangliste zeigen",
    noticesToggle: "Mir eine E-Mail schicken, wenn ein Freund dazukommt",
    save: "Speichern",
    saving: "Wird gespeichert…",
    saved: "Gespeichert",
    invalidLink: "Dieser Link ist ungültig. Öffne den Link aus deiner neuesten WatchDive-E-Mail.",
    errors: {
      too_short: "Verwende mindestens {min} Zeichen.",
      too_long: "Verwende höchstens {max} Zeichen.",
      contact_info: "Ein Nickname darf keine E-Mail-Adresse und keine Telefonnummer enthalten.",
      link: "Ein Nickname darf keinen Link enthalten.",
      reserved: "Bitte wähle einen anderen Nickname.",
      invalid_chars:
        "Erlaubt sind Buchstaben, Zahlen, Leerzeichen, Punkte, Bindestriche und Unterstriche – ohne lateinische mit kyrillischen oder griechischen Buchstaben zu mischen.",
      failed: "Speichern hat nicht geklappt. Bitte versuch es noch einmal.",
    },
  },
  shareCode: {
    mine: "Dein Empfehlungscode",
    copy: "Code kopieren",
    copied: "Code kopiert",
    claimSummary: "Wähl deinen eigenen Code",
    claimHelp:
      "{codeMin}–{codeMax} Buchstaben oder Zahlen. Du kannst ihn nur einmal festlegen. Keine E-Mail, keine Telefonnummer, kein Link und kein Name, der nach dem WatchDive-Team aussehen könnte.",
    claimPlaceholder: "ROTESMEER",
    claimButton: "Code speichern",
    claimSaving: "Wird gespeichert…",
    claimSaved: "Code gespeichert",
    lockedNote: "Mit diesem Code sind schon Freunde beigetreten, deshalb bleibt er so.",
    onceNote: "Das ist der Code, den du gewählt hast. Er bleibt so.",
    signupAsk: "Hast du einen Empfehlungscode?",
    signupPlaceholder: "Empfehlungscode",
    signupUnknown:
      "Diesen Code haben wir nicht gefunden, deshalb ist diese Anmeldung keinem Freund zugeordnet. Du stehst trotzdem auf der Liste.",
    errors: {
      too_short: "Nimm mindestens {codeMin} Zeichen.",
      too_long: "Nimm höchstens {codeMax} Zeichen.",
      invalid_chars: "Nur Buchstaben und Zahlen.",
      contact_info: "Ein Code darf keine E-Mail-Adresse und keine Telefonnummer enthalten.",
      link: "Ein Code darf keinen Link enthalten.",
      reserved: "Bitte wähl einen anderen Code.",
      profanity: "Bitte wähl einen anderen Code.",
      taken: "Dieser Code ist schon vergeben. Bitte wähl einen anderen.",
      locked: "Mit diesem Code sind schon Freunde beigetreten, deshalb bleibt er so.",
      already_claimed: "Du hast schon einen Code gewählt, und der bleibt so.",
      failed: "Der Code konnte nicht gespeichert werden. Bitte versuch es noch einmal.",
    },
  },
  mail: {
    eventHeading: "Die Aktion im Überblick",
    shareHeading: "Link zum Teilen · Empfehlungscode",
    conditions: [
      "Nur Freunde, die ihre E-Mail-Adresse bestätigen, zählen. Kein Kauf nötig.",
      "Tauchteam: Der private Link für {price} gilt während der laufenden Kampagne auf der Kickstarter-Website; ein Beitrag pro Mitglied; bitte teile ihn nicht.",
      "Unterwasserlampe im Wert von etwa {lightValue}: {stock} Stück, in der Reihenfolge, in der {count} erreicht werden.",
      "Die Top {winners} bei Schluss erhalten je ein WatchDive, auch wenn sich die Kampagne verspätet oder nicht stattfindet.",
      "Versand und Steuern tragen die Empfänger.",
    ],
    welcomeSubject: "Du bist auf der WatchDive-Warteliste — lade deine Buddys ein",
    welcomeHeading: "Du bist auf der WatchDive-Warteliste",
    welcomeIntro:
      "Deine E-Mail-Adresse ist bestätigt. Teile deinen persönlichen Einladungslink mit Tauchern, die du kennst. Jeder Freund, der seine E-Mail-Adresse bestätigt, bringt dich der nächsten Belohnung näher.",
    welcomeCode: "Dein Empfehlungscode:",
    welcomeTiersHeading: "Deine Belohnungen",
    welcomeButton: "Einladungslink teilen",
    welcomeFallback: "Oder kopiere diesen Link:",
    welcomeStatus: "Einladungen ansehen und Nickname für die Rangliste festlegen:",
    welcomeRules: "Teilnahmevoraussetzungen, Schlusszeit, Steuern und alle weiteren Bedingungen stehen in den offiziellen Teilnahmebedingungen.",
    welcomeOutro: "Wir schreiben dir, sobald WatchDive auf Kickstarter startet.",
    noticeSubject: "Ein Buddy ist über deinen Link dazugekommen (insgesamt {count})",
    noticeHeading: "Ein Buddy ist über deinen Link dazugekommen",
    noticeBody: "Freunde über deinen Link, die ihre E-Mail-Adresse bestätigt haben: {count}.",
    noticeTierReached: "Stufe erreicht – {tier}: {reward}",
    noticeNext: "Noch {remaining} bis {tier}.",
    noticeMax: "Alle Stufen erreicht. Jetzt geht’s um die Top {winners}.",
    noticeButton: "Meine Einladungen",
    noticeFooter: "Du kannst diese E-Mails auf deiner Einladungsseite ausschalten.",
  },
  rules: {
    title: "Teilnahmebedingungen der Buddy-Einladung",
    updated: "Zuletzt aktualisiert: 22. Oktober 2026",
    privacyLink: "Datenschutzerklärung",
    sections: [
      {
        heading: "Veranstalter",
        paragraphs: [
          "Veranstalter der Buddy-Einladung ist DIVEROID LTD, der Hersteller von WatchDive (Company No. 16343651, Office 12146, 182-184 High Street North, East Ham, London E6 2JA, Vereinigtes Königreich). Fragen: help@diveroid.com.",
        ],
      },
      {
        heading: "Wer teilnehmen kann",
        paragraphs: [
          "Du musst mindestens {ageOther} Jahre alt sein, in Südkorea mindestens {ageKr}, und an deinem Wohnort volljährig. Beschäftigte und Auftragnehmer von DIVEROID LTD und seinen Konzerngesellschaften, Personen, die an der Durchführung dieses Programms mitwirken, sowie ihre Haushaltsangehörigen können keine Sachpreise erhalten. Teilnehmen kannst du von überall, aber Tauchlampen und WatchDive-Gewinne können wir nur in Länder schicken, die die WatchDive-Kampagne auf Kickstarter beliefert. Diese Liste veröffentlichen wir vor dem Endzeitpunkt auf dieser Seite. Wohnst du woanders, bekommst du trotzdem die frühe Start-E-Mail und den Tauchteam-Link, der Sachpreis geht aber an die nächste Person in der Reihenfolge. Wo das Programm gesetzlich verboten ist, ist die Teilnahme ungültig.",
        ],
      },
      {
        heading: "Zeitraum",
        paragraphs: [
          "Das Programm beginnt am 22. Oktober 2026 und endet unmittelbar vor dem Start der WatchDive-Kampagne auf Kickstarter, der für den {launchDate} geplant ist, spätestens jedoch am {longStop}. Den genauen Endzeitpunkt geben wir mindestens {noticeDays} Tage vorher auf dieser Seite und per E-Mail bekannt.",
        ],
      },
      {
        heading: "So nimmst du teil",
        paragraphs: [
          "Trag dich auf die WatchDive-Warteliste ein und bestätige deine E-Mail-Adresse. Danach bekommst du deinen persönlichen Einladungslink und einen Empfehlungscode. Ein Freund zählt für dich, wenn er sich über deinen Link oder mit deinem Code einträgt und seine E-Mail-Adresse bestätigt.",
          "Für die Teilnahme und einen Gewinn ist weder ein Kauf noch eine Unterstützung auf Kickstarter nötig. Den Link zum Early-Bird-Preis nutzt du nur, wenn du dich entscheidest, die Kampagne zu unterstützen.",
        ],
      },
      {
        heading: "Was zählt",
        paragraphs: [
          "Es zählen nur Freunde, die ihre E-Mail-Adresse bestätigen, und jede Person zählt nur einmal. Meldet sich dieselbe Person erneut an, zählt sie nicht noch einmal – auch nicht mit demselben Postfach in anderer Schreibweise (zum Beispiel eine Gmail-Adresse mit Punkten oder einem +Zusatz oder derselbe Name bei icloud.com, me.com und mac.com). Deine eigene Adresse zählt nie für dich, und wer sich mit einer anderen eigenen Adresse selbst einlädt, verstößt gegen die Fair-Play-Regeln. Adressen bekannter Wegwerf-E-Mail-Dienste und als missbräuchlich markierte Anmeldungen zählen ebenfalls nicht.",
          "Ein Freund zählt für den Einladungslink oder den Empfehlungscode, über den er sich zum ersten Mal auf die Warteliste eingetragen hat. Trägt er sich über einen anderen Link oder Code erneut ein, zählt er weder für jemand anderen noch doppelt. Auch Freunde, die sich vor dem Programmstart am 22. Oktober 2026 über deinen Link eingetragen und ihre E-Mail-Adresse bestätigt haben, zählen.",
          "Pro Person werden höchstens {cap} Freunde pro Tag gezählt; maßgeblich ist der Tag, an dem der Freund bestätigt (koreanische Standardzeit). Freunde über diesem Limit werden nicht gezählt, auch nicht an einem späteren Tag. Freunde, die erst nach dem Endzeitpunkt bestätigen, zählen nicht.",
          "Die Zahlen werden zum Endzeitpunkt eingefroren. Ein bereits gezählter Freund, der sich später von den WatchDive-E-Mails abmeldet, zählt weiter. Wer uns bittet, seine Daten zu löschen, oder bei der Prüfung entfernt wird, zählt nicht mehr.",
          "Hast du eine Stufe erreicht und wir haben es dir mitgeteilt, behältst du sie – es sei denn, unsere Prüfung ergibt, dass die Freunde, mit denen du sie erreicht hast, gegen diese Bedingungen verstoßen haben. Meldest du dich selbst von den WatchDive-E-Mails ab, behältst du deine erreichten Belohnungen, wir können dir dann aber weder die frühe Start-E-Mail noch Benachrichtigungen schicken.",
        ],
      },
      {
        heading: "Fair Play",
        paragraphs: [
          "Pro Person ist nur eine Teilnahme erlaubt. Teile deinen Link nur mit Leuten, die du kennst und die von WatchDive hören möchten. Nicht erlaubt ist, andere ohne ihre Zustimmung anzumelden, Anmeldungen zu bezahlen oder mit Gegenleistungen zu belohnen, Massen- oder unerwünschte Nachrichten zu schicken, Empfehlungs-Tauschbörsen zu nutzen, den Link dort zu posten, wo Werbung nicht erlaubt ist (einschließlich Antworten oder Kommentare unter WatchDive-Anzeigen), oder Anzeigen mit deinem Link zu schalten. Freunde, die so dazukommen, zählen nicht. Wenn du den Link öffentlich postest, sag dazu, dass du eine Belohnung bekommst, wenn sich Leute anmelden.",
          "Jede Person und jeder Haushalt kann höchstens eine Tauchlampe und ein WatchDive als Gewinn erhalten; eine Person kann beides gewinnen. Das prüfen wir beim Versand anhand von Name, Adresse und Telefonnummer.",
        ],
      },
      {
        heading: "Belohnungen",
        paragraphs: [
          "1 Freund: die E-Mail zum Kickstarter-Start {hoursFirst} Stunde vor der allgemeinen Liste. Die allgemeine Liste sind alle auf der Warteliste, die noch keine Stufe der Buddy-Einladung erreicht haben.",
          "3 Freunde (Buddy): die Start-E-Mail {hoursBuddy} Stunden vor der allgemeinen Liste.",
          "5 Freunde (Tauchteam): Vor dem Start der Kampagne schicken wir dir per E-Mail einen privaten Kickstarter-Reward-Link zum Early-Bird-Preis von {price}. Du kannst ihn während der laufenden Kampagne auf der Kickstarter-Website nutzen (im Browser am Computer oder Smartphone, angemeldet), auch wenn die Plätze für die ersten {seats} Unterstützer schon vergeben sind. In der Kickstarter-App, bei Late Pledges und im Pledge Manager funktioniert er nicht. Eine Unterstützung pro Tauchteam-Mitglied; bitte gib den Link nicht weiter. Versand und Steuern werden wie bei anderen Unterstützern berechnet.",
          "10 Freunde (Teamleiter): eine Tauchlampe im Wert von rund {lightValue}. Wir haben {stock} Stück. Sie gehen an die ersten {stock} Personen, die 10 Freunde erreichen, in der Reihenfolge, in der sie das schaffen. Sind alle vergeben, steht das auf dieser Seite.",
          "Top {winners}: Die {winners} Personen mit den meisten gezählten Freunden zum Endzeitpunkt bekommen je ein WatchDive. Bei Gleichstand liegt vorn, wer die Zahl zuerst erreicht hat.",
          "Ein WatchDive-Gewinn ist ein WatchDive-Sensorgehäuse in der Version für Apple Watch oder Galaxy Watch nach Wahl des Gewinners, im Wert von {prizeValue} (geplanter regulärer Preis). Die Uhr ist nicht enthalten, und WatchDive funktioniert nur mit den unterstützten Uhrenmodellen, die auf unserer Website aufgeführt sind. Eine Barauszahlung ist nicht möglich.",
        ],
      },
      {
        heading: "Wenn sich die Kampagne verzögert oder nicht stattfindet",
        paragraphs: [
          "Ist die Kickstarter-Kampagne bis zum {longStop} nicht gestartet, endet das Programm trotzdem zu diesem Zeitpunkt. Einen angekündigten Endzeitpunkt verschieben wir höchstens einmal und nur mit einer E-Mail mindestens 48 Stunden vor dem ursprünglichen Zeitpunkt. Auch wenn die Kampagne ihr Ziel nicht erreicht, abgesagt wird oder sich verzögert, bekommen die Top {winners} je ein WatchDive. Beenden wir das Programm vorzeitig, ermitteln wir die Rangfolge nach den Zahlen zu diesem Zeitpunkt und vergeben die Gewinne der Top {winners} auf dieser Grundlage.",
        ],
      },
      {
        heading: "Prüfung und Ausschluss",
        paragraphs: [
          "Die Reihenfolge bei den Tauchlampen und die Rangliste sind bis zur Prüfung vorläufig. Bevor eine Lampe oder ein WatchDive verschickt wird, prüfen wir die gezählten Freunde. Wir können Freunde streichen, die gegen diese Bedingungen verstoßen, und alle ausschließen, die gefälschte oder automatisierte Anmeldungen nutzen oder gegen die Fair-Play-Regeln verstoßen. Gewinner benachrichtigen wir innerhalb von 14 Tagen nach dem Endzeitpunkt per E-Mail (Tauchlampen: innerhalb von 14 Tagen nach der Prüfung). Antwortet ein Gewinner nicht innerhalb von 14 Tagen oder kann er die Belohnung nach diesen Bedingungen nicht erhalten, geht die Lampe an den nächsten Teamleiter in der Reihenfolge, in der 10 Freunde erreicht wurden, und ein WatchDive an die nächste Person in der Rangliste.",
        ],
      },
      {
        heading: "Lieferung, Versand und Steuern",
        paragraphs: [
          "Empfänger tragen die Versandkosten sowie alle Zölle und Steuern. Wir versenden nur in Länder, die auch die WatchDive-Kampagne auf Kickstarter beliefert. Tauchlampen werden nach der Prüfung verschickt, alle Sachpreise vor {deliveryBy}.",
          "Für Gewinner mit Wohnsitz in Südkorea muss der Zahlende nach koreanischem Recht {taxRate} % Einkommensteuer (Steuer auf sonstige Einkünfte und lokale Einkommensteuer) auf Gewinne einbehalten, deren steuerpflichtiger Wert {taxFree} übersteigt. Das gilt für die Tauchlampe (Wert rund {lightValue}) ebenso wie für das WatchDive. Vor dem Versand nennen wir dir den Betrag und bitten dich, ihn an uns zu zahlen; wir melden und zahlen ihn dann an das Finanzamt. Dafür erfragen wir bei Gewinnern in Korea den amtlichen Namen, die koreanische Einwohnernummer und die Adresse. Wir nutzen sie nur für die Steuermeldung und bewahren sie nur so lange auf, wie das Steuerrecht es verlangt.",
        ],
      },
      {
        heading: "Rangliste und Datenschutz",
        paragraphs: [
          "Die Rangliste zeigt nur einen Nickname, den du selbst festlegst und anzeigen lässt. Deine E-Mail-Adresse wird nie angezeigt. Wer keinen Nickname anzeigen lässt, erscheint als „Anonymer Taucher“. Ein Nickname hat {min} bis {max} Zeichen: Buchstaben, Zahlen, Leerzeichen, Punkte, Bindestriche und Unterstriche, ohne lateinische mit kyrillischen oder griechischen Buchstaben zu mischen. Er darf weder eine E-Mail-Adresse noch eine Telefonnummer oder einen Link enthalten und nicht nach WatchDive, Kickstarter oder deren Team aussehen (etwa „admin“ oder „staff“). Beleidigende Nicknames oder solche, mit denen sich jemand als eine andere Person ausgibt, können wir ausblenden. Die Rangliste und die Zahlen auf deiner Einladungsseite werden alle paar Minuten aktualisiert; ein neuer Freund kann also ein paar Minuten brauchen, bis er erscheint.",
          "Wir sagen dir nie, welche Freunde dazugekommen sind, nur wie viele. Wie wir mit Wartelistendaten umgehen, steht in unserer Datenschutzerklärung.",
        ],
      },
      {
        heading: "Änderungen",
        paragraphs: [
          "Müssen wir das Programm ändern oder beenden, geben wir das vorher hier und per E-Mail bekannt. Eine Änderung nimmt dir nie eine bereits erreichte Belohnung und verringert nie die Gewinne der Top {winners}.",
        ],
      },
    ],
  },
};

const ptBR: ReferralCopy = {
  event: {
    label: "EVENT",
    headline: "Chame seus parceiros de mergulho. Descubra recompensas imperdíveis.",
    subline: "Comece com {count}. A cada amigo que confirma o e-mail, suas recompensas aumentam.",
    badges: { unit: "", one: "amigo convidado", other: "amigos convidados", top: "Ranking de convites" },
    reached: "Conquistado",
    next: "Próxima etapa",
    conditionsTitle: "Bom saber",
    earlyQualifier: "Antes da lista geral",
    conditions: {
      team: "Use seu link privado Dive Team de {price} no site do Kickstarter durante a campanha, mesmo depois que as {seats} vagas públicas early bird acabarem. Um apoio por membro; não compartilhe o link.",
      leader:
        "Lanterna de cerca de {lightValue}; {stock} unidades, por ordem de chegada ao nível. Frete e impostos ficam por conta de quem recebe.",
      top: "Os {winners} primeiros no encerramento recebem um WatchDive cada, mesmo se a campanha atrasar ou não acontecer. Frete e impostos ficam por conta de quem recebe.",
    },
    benefits: {
      first: "Aviso de lançamento {hoursFirst} hora antes",
      buddy: "Aviso de lançamento {hoursBuddy} horas antes",
      team: "Mantenha o preço early bird de {price}",
      leader: "Lanterna de mergulho · primeiros {stock}",
      top: "Receba um WatchDive",
    },
  },
  programName: "Convide seu parceiro",
  tiers: {
    first: {
      name: "Primeiro convite · 1 amigo",
      reward: "Receba o e-mail de lançamento no Kickstarter {hours} hora antes da lista geral.",
    },
    buddy: {
      name: "Parceiro · 3 amigos",
      reward: "Receba o e-mail de lançamento no Kickstarter {hours} horas antes da lista geral.",
    },
    team: {
      name: "Equipe de mergulho · 5 amigos",
      reward:
        "Ganhe um link de recompensa exclusivo no Kickstarter com o preço early bird de {price}. Ele funciona durante a campanha, no site do Kickstarter, mesmo depois que as vagas dos primeiros {seats} apoiadores acabarem. Um apoio por membro da Equipe de mergulho. Por favor, não compartilhe o link.",
    },
    leader: {
      name: "Líder de mergulho · 10 amigos",
      reward:
        "Ganhe uma lanterna de mergulho avaliada em cerca de {lightValue}. São {stock} unidades, entregues na ordem em que as pessoas chegam a 10 amigos. Frete e impostos por conta de quem recebe.",
    },
  },
  top: {
    name: "Top {winners} em convites",
    reward:
      "As {winners} pessoas com mais amigos verificados no horário de encerramento ganham um WatchDive cada, mesmo que a campanha atrase ou não aconteça. Frete e impostos por conta de quem recebe.",
  },
  countingNote: "Só contam os amigos que confirmam o e-mail.",
  card: {
    title: "Convide seus parceiros de mergulho",
    body: "Compartilhe seu link com mergulhadores que você conhece. Cada amigo que confirma o e-mail deixa você mais perto da próxima recompensa.",
    progress: "Amigos: {count} · mais {remaining} para {tier}",
    progressNone: "Nenhum amigo ainda · mais {remaining} para {tier}",
    progressMax: "Amigos: {count} · você chegou a todos os níveis. Agora é buscar o top {winners}.",
    statusLink: "Ver meus convites",
    rulesLink: "Regulamento oficial",
    invitedNote:
      "Você chegou pelo convite de um amigo. Quando confirmar seu e-mail, essa pessoa ganha o crédito de um amigo. Ela vê só o número, nunca o seu e-mail.",
  },
  leaderboard: {
    title: "Top {winners} · Convide seu parceiro",
    subtitle: "Só amigos verificados · atualizado em {time} · sujeito a análise",
    entry: "Amigos: {count}",
    privateDiver: "Mergulhador anônimo",
    empty: "Ainda não tem ninguém no ranking. Seu primeiro convite pode colocar você aqui.",
    closed: "O “Convide seu parceiro” foi encerrado. Estamos analisando os ganhadores.",
    rulesLink: "Regulamento oficial",
  },
  status: {
    title: "Meus convites",
    countLabel: "Amigos que entraram",
    tierLabel: "Nível atual",
    tierNone: "Nenhum ainda",
    rankLabel: "Posição no ranking",
    rankNone: "Ainda sem posição",
    earlyNotice:
      "Você vai receber o e-mail de lançamento no Kickstarter {hours} h antes da lista geral.",
    lightEligible:
      "Você está, provisoriamente, entre os primeiros {stock} a chegar a Líder de mergulho. Depois da nossa análise, vamos falar com você por e-mail sobre a sua lanterna de mergulho.",
    lightGone: "As {stock} lanternas de mergulho já foram todas distribuídas.",
    shareTitle: "Seu link de convite",
    nicknameLabel: "Apelido no ranking",
    nicknameHelp:
      "De {min} a {max} caracteres: letras, números, espaços, pontos, hifens ou sublinhados. Sem e-mails, telefones, links ou nomes que pareçam da equipe do WatchDive.",
    nicknameHiddenNote: "Nossa equipe ocultou este apelido. Escolha outro, por favor.",
    leaderboardToggle: "Mostrar meu apelido no ranking do top {winners}",
    noticesToggle: "Me avisar por e-mail quando um amigo entrar",
    save: "Salvar",
    saving: "Salvando…",
    saved: "Salvo",
    invalidLink: "Este link não é válido. Abra o link do e-mail mais recente do WatchDive.",
    errors: {
      too_short: "Use pelo menos {min} caracteres.",
      too_long: "Use no máximo {max} caracteres.",
      contact_info: "O apelido não pode ter endereço de e-mail nem telefone.",
      link: "O apelido não pode ter links.",
      reserved: "Escolha outro apelido, por favor.",
      invalid_chars:
        "Use só letras, números, espaços, pontos, hifens ou sublinhados, sem misturar letras latinas com cirílicas ou gregas.",
      failed: "Não foi possível salvar. Tente de novo.",
    },
  },
  shareCode: {
    mine: "Seu código de indicação",
    copy: "Copiar código",
    copied: "Código copiado",
    claimSummary: "Escolha seu código",
    claimHelp:
      "{codeMin}–{codeMax} letras ou números. Você só pode definir isso uma vez. Sem e-mail, telefone, link ou um nome que possa parecer de alguém da equipe do WatchDive.",
    claimPlaceholder: "FERNANDO",
    claimButton: "Salvar código",
    claimSaving: "Salvando…",
    claimSaved: "Código salvo",
    lockedNote: "Amigos já entraram com este código, então ele continua como está.",
    onceNote: "Este é o código que você escolheu. Ele continua como está.",
    signupAsk: "Você tem um código de indicação?",
    signupPlaceholder: "Código de indicação",
    signupUnknown:
      "Não encontramos esse código, então este cadastro não fica ligado a um amigo. Você continua na lista.",
    errors: {
      too_short: "Use pelo menos {codeMin} caracteres.",
      too_long: "Use no máximo {codeMax} caracteres.",
      invalid_chars: "Use só letras e números.",
      contact_info: "Um código não pode ter um e-mail nem um telefone.",
      link: "Um código não pode ter um link.",
      reserved: "Escolha outro código.",
      profanity: "Escolha outro código.",
      taken: "Esse código já está em uso. Escolha outro.",
      locked: "Amigos já entraram com este código, então ele continua como está.",
      already_claimed: "Você já escolheu um código, e ele continua como está.",
      failed: "Não foi possível salvar o código. Tente de novo.",
    },
  },
  mail: {
    eventHeading: "Sobre o evento",
    shareHeading: "Link para compartilhar · código",
    conditions: [
      "Só contam os amigos que confirmam o e-mail. Não é preciso comprar.",
      "Equipe de mergulho: o link privado de {price} funciona no site do Kickstarter durante a campanha; um apoio por membro; não compartilhe o link.",
      "Lanterna subaquática no valor aproximado de {lightValue}: {stock} unidades, por ordem de chegada a {count}.",
      "Os {winners} primeiros no encerramento recebem um WatchDive cada, mesmo se a campanha atrasar ou não acontecer.",
      "O frete e os impostos ficam por conta de quem recebe.",
    ],
    welcomeSubject: "Você está na lista de espera do WatchDive — convide seus parceiros",
    welcomeHeading: "Você está na lista de espera do WatchDive",
    welcomeIntro:
      "Seu e-mail foi confirmado. Compartilhe seu link de convite pessoal com mergulhadores que você conhece. Cada amigo que confirma o e-mail deixa você mais perto da próxima recompensa.",
    welcomeCode: "Seu código de indicação:",
    welcomeTiersHeading: "Recompensas por convite",
    welcomeButton: "Compartilhar meu link",
    welcomeFallback: "Ou copie este link:",
    welcomeStatus: "Veja seus convites e escolha um apelido para o ranking:",
    welcomeRules: "Os requisitos de participação, o horário de encerramento, os impostos e as demais condições estão no regulamento oficial.",
    welcomeOutro: "A gente avisa por e-mail assim que o WatchDive abrir no Kickstarter.",
    noticeSubject: "Um parceiro entrou pelo seu link ({count} no total)",
    noticeHeading: "Um parceiro entrou pelo seu link",
    noticeBody: "Amigos que entraram pelo seu link e confirmaram o e-mail: {count}.",
    noticeTierReached: "Você chegou a {tier}: {reward}",
    noticeNext: "Para {tier}: mais {remaining}.",
    noticeMax: "Você chegou a todos os níveis. Agora é buscar o top {winners}.",
    noticeButton: "Ver meus convites",
    noticeFooter: "Você pode desativar estes e-mails na sua página de convites.",
  },
  rules: {
    title: "Regulamento oficial do “Convide seu parceiro”",
    updated: "Última atualização: 22 de outubro de 2026",
    privacyLink: "política de privacidade",
    sections: [
      {
        heading: "Organizador",
        paragraphs: [
          "O “Convide seu parceiro” é realizado pela DIVEROID LTD, fabricante do WatchDive (empresa nº 16343651, Office 12146, 182-184 High Street North, East Ham, London E6 2JA, Reino Unido). Dúvidas: help@diveroid.com.",
        ],
      },
      {
        heading: "Quem pode participar",
        paragraphs: [
          "Você precisa ter pelo menos {ageOther} anos, ou {ageKr} se morar na Coreia do Sul, e ser maior de idade segundo a lei do lugar onde mora. Funcionários e prestadores de serviço da DIVEROID LTD e das empresas do seu grupo, pessoas que ajudam a conduzir este programa e quem mora com elas não podem receber prêmios físicos. Você pode participar de qualquer lugar, mas lanternas e prêmios WatchDive só podem ser enviados para países atendidos pela campanha do WatchDive no Kickstarter. Vamos publicar essa lista nesta página antes do horário de encerramento. Se você mora em outro país, continua recebendo o e-mail de lançamento antecipado e o link da Equipe de mergulho, mas o prêmio físico passa para a próxima pessoa na ordem. O programa não vale onde for proibido por lei.",
        ],
      },
      {
        heading: "Período",
        paragraphs: [
          "O programa começa em 22 de outubro de 2026 e termina imediatamente antes de a campanha do WatchDive abrir no Kickstarter, prevista para {launchDate}, e, no máximo, até {longStop}. Vamos anunciar o horário exato de encerramento nesta página e por e-mail com pelo menos {noticeDays} dias de antecedência.",
        ],
      },
      {
        heading: "Como participar",
        paragraphs: [
          "Entre na lista de espera do WatchDive e confirme seu e-mail para receber um link de convite pessoal e um código de indicação. Um amigo conta para você quando entra pelo seu link ou informa seu código, e depois confirma o e-mail.",
          "Não é preciso comprar nada nem apoiar a campanha no Kickstarter para participar ou ganhar. O link com o preço early bird só é usado se você decidir apoiar a campanha.",
        ],
      },
      {
        heading: "O que conta",
        paragraphs: [
          "Só contam os amigos que confirmam o e-mail, e cada pessoa conta uma única vez. Se a mesma pessoa se cadastrar de novo, ela não conta outra vez, mesmo usando a mesma caixa de entrada escrita de outro jeito (por exemplo, um endereço do Gmail com pontos ou com uma +etiqueta, ou o mesmo nome em icloud.com, me.com e mac.com). Seu próprio endereço nunca conta para você, e convidar a si mesmo com outro endereço descumpre as regras de jogo limpo. Também não contam endereços de serviços conhecidos de e-mail descartável nem cadastros marcados como abusivos.",
          "Cada amigo conta para o link de convite ou o código de indicação que usou na primeira vez que entrou na lista de espera. Se ele se cadastrar de novo por outro link ou código, não passa a contar para outra pessoa nem conta duas vezes. Amigos que entraram pelo seu link e confirmaram o e-mail antes do início do programa, em 22 de outubro de 2026, também contam.",
          "São contados no máximo {cap} amigos por pessoa por dia, pelo dia em que cada amigo confirma o e-mail (horário padrão da Coreia). Amigos acima desse limite não são contados, nem em dias seguintes. Amigos que confirmarem depois do horário de encerramento não contam.",
          "As contagens ficam congeladas no horário de encerramento. Um amigo já contado que depois cancelar a inscrição nos e-mails do WatchDive continua contando; ele deixa de contar se pedir que apaguemos os dados dele ou se for removido na análise.",
          "Depois que você alcança um nível e nós avisamos, ele continua seu, a menos que a análise mostre que os amigos que levaram você até lá descumpriram este regulamento. Se você cancelar a inscrição nos e-mails do WatchDive, mantém as recompensas já alcançadas, mas não poderemos mais enviar o e-mail de lançamento antecipado nem os avisos.",
        ],
      },
      {
        heading: "Jogo limpo",
        paragraphs: [
          "Cada pessoa pode participar uma única vez. Compartilhe seu link só com pessoas que você conhece e que queiram saber do WatchDive. Não é permitido cadastrar outras pessoas sem o consentimento delas, pagar ou oferecer vantagens em troca de cadastros, enviar mensagens em massa ou não solicitadas, usar sites de troca de indicações, publicar o link onde promoção não é permitida (incluindo respostas ou comentários dos anúncios do WatchDive) nem comprar anúncios com o seu link. Amigos conseguidos assim não contam. Se publicar o link em um lugar público, diga que você recebe uma recompensa quando alguém se cadastra.",
          "Cada pessoa e cada domicílio pode receber no máximo uma lanterna de mergulho e um WatchDive como prêmio; a mesma pessoa pode ganhar os dois. Conferimos isso no envio, por nome, endereço e telefone.",
        ],
      },
      {
        heading: "Recompensas",
        paragraphs: [
          "1 amigo: o e-mail de lançamento no Kickstarter {hoursFirst} hora antes da lista geral. A lista geral é todo mundo na lista de espera que ainda não alcançou um nível de Convide seu parceiro.",
          "3 amigos (Parceiro): o e-mail de lançamento {hoursBuddy} horas antes da lista geral.",
          "5 amigos (Equipe de mergulho): antes de a campanha abrir, enviamos por e-mail um link de recompensa exclusivo no Kickstarter com o preço early bird de {price}. Você pode usá-lo durante a campanha, no site do Kickstarter (navegador no computador ou no celular, com login feito), mesmo depois que as vagas dos primeiros {seats} apoiadores acabarem. Ele não funciona no app do Kickstarter, em apoios atrasados (late pledges) nem no pledge manager. Um apoio por membro da Equipe de mergulho; por favor, não compartilhe o link. Frete e impostos são cobrados como para os demais apoiadores.",
          "10 amigos (Líder de mergulho): uma lanterna de mergulho avaliada em cerca de {lightValue}. Temos {stock} unidades, que vão para as primeiras {stock} pessoas a chegar a 10 amigos, na ordem em que chegarem. Quando acabarem, avisaremos nesta página.",
          "Top {winners}: as {winners} pessoas com mais amigos contados no horário de encerramento ganham um WatchDive cada. Em caso de empate, fica na frente quem chegou primeiro àquele número.",
          "Um prêmio WatchDive é uma caixa com sensor WatchDive, na versão para Apple Watch ou Galaxy Watch à escolha de quem ganhar, avaliada em {prizeValue} (o preço público previsto). O relógio não está incluído, e o WatchDive só funciona com os modelos compatíveis listados no nosso site. Os prêmios não podem ser trocados por dinheiro.",
        ],
      },
      {
        heading: "Se a campanha atrasar ou não acontecer",
        paragraphs: [
          "Se a campanha no Kickstarter não tiver aberto até {longStop}, o programa termina nesse horário mesmo assim. Depois de anunciado, o horário de encerramento muda no máximo uma vez, com aviso por e-mail pelo menos 48 horas antes do horário original. Mesmo que a campanha não atinja a meta, seja cancelada ou atrase, as pessoas do top {winners} ganham um WatchDive cada. Se encerrarmos o programa antes, o ranking será definido pelas contagens daquele momento, e os prêmios do top {winners} serão entregues com base nele.",
        ],
      },
      {
        heading: "Análise e desclassificação",
        paragraphs: [
          "A ordem de entrega das lanternas e o ranking são provisórios até a análise. Antes de enviar qualquer lanterna ou WatchDive, analisamos os amigos contados. Podemos remover amigos que descumpram este regulamento e desclassificar quem usar cadastros falsos ou automatizados ou desrespeitar as regras de jogo limpo. Entramos em contato com os ganhadores por e-mail em até 14 dias após o encerramento (lanternas: em até 14 dias após a análise). Se um ganhador não responder em até 14 dias ou não puder receber a recompensa por este regulamento, a lanterna passa para o próximo Líder de mergulho na ordem de chegada a 10 amigos, e o prêmio WatchDive passa para a próxima pessoa do ranking.",
        ],
      },
      {
        heading: "Entrega, frete e impostos",
        paragraphs: [
          "Quem recebe paga o frete e quaisquer impostos ou taxas de importação. Só enviamos para os países atendidos pela campanha do WatchDive no Kickstarter. As lanternas são enviadas após a análise, e todos os prêmios físicos são enviados antes de {deliveryBy}.",
          "Para ganhadores que moram na Coreia do Sul, a lei coreana exige que quem paga o prêmio retenha {taxRate}% de imposto de renda (imposto sobre outros rendimentos e imposto local) sobre prêmios com valor tributável acima de {taxFree}. Isso vale tanto para a lanterna (avaliada em cerca de {lightValue}) quanto para o WatchDive. Antes do envio, informamos o valor e pedimos que você o pague a nós; nós declaramos e recolhemos o imposto. Para isso, pedimos aos ganhadores na Coreia o nome civil, o número de registro de residente e o endereço, usados só para a declaração fiscal e guardados apenas pelo prazo exigido pela lei tributária.",
        ],
      },
      {
        heading: "Ranking e privacidade",
        paragraphs: [
          "O ranking mostra apenas o apelido que você definiu e escolheu exibir. Seu e-mail nunca aparece. Quem não escolhe exibir um apelido aparece como “Mergulhador anônimo”. O apelido deve ter de {min} a {max} caracteres: letras, números, espaços, pontos, hifens e sublinhados, sem misturar letras latinas com cirílicas ou gregas. Ele não pode ter e-mail, telefone ou link, nem parecer um nome do WatchDive, do Kickstarter ou das suas equipes (como “admin” ou “staff”). Podemos ocultar apelidos ofensivos ou que se passem por outra pessoa. O ranking e as contagens da sua página de convites são atualizados a cada poucos minutos, então um amigo novo pode levar alguns minutos para aparecer.",
          "Nunca dizemos quais amigos entraram, só quantos. Veja nossa política de privacidade para saber como tratamos os dados da lista de espera.",
        ],
      },
      {
        heading: "Mudanças",
        paragraphs: [
          "Se precisarmos alterar ou encerrar o programa, vamos avisar antes, aqui e por e-mail. Nenhuma mudança tira uma recompensa que você já alcançou nem reduz os prêmios do top {winners}.",
        ],
      },
    ],
  },
};

const nl: ReferralCopy = {
  event: {
    label: "EVENT",
    headline: "Neem je buddy's mee. Ontgrendel beloningen die je niet wilt missen.",
    subline: "Begin met {count}. Beloningen groeien met elke vriend die zijn e-mail bevestigt.",
    badges: { unit: "", one: "buddy uitgenodigd", other: "buddies uitgenodigd", top: "Uitnodigingsrang" },
    reached: "Bereikt",
    next: "Hierna",
    conditionsTitle: "Goed om te weten",
    earlyQualifier: "Vóór de algemene lijst",
    conditions: {
      team: "Gebruik je privélink voor {price} van het Duikteam op de Kickstarter-website tijdens de live campagne, ook nadat de openbare {seats} plekken vol zijn. Eén bijdrage per lid; deel de link niet.",
      leader:
        "Onderwaterlamp van ongeveer {lightValue}; {stock} stuks, in de volgorde waarin het niveau wordt bereikt. Verzending en belastingen betaalt de ontvanger.",
      top: "De top {winners} bij het sluiten krijgen elk een WatchDive, ook als de campagne later is of niet doorgaat. Verzending en belastingen betaalt de ontvanger.",
    },
    benefits: {
      first: "Lanceermail {hoursFirst} uur eerder",
      buddy: "Lanceermail {hoursBuddy} uur eerder",
      team: "Houd de early-birdprijs van {price}",
      leader: "Onderwaterlamp · de eerste {stock}",
      top: "Ontvang een WatchDive",
    },
  },
  programName: "Buddy-uitnodiging",
  tiers: {
    first: {
      name: "Eerste uitnodiging · 1 vriend",
      reward: "Krijg de Kickstarter-lanceermail {hours} uur vóór de algemene lijst.",
    },
    buddy: {
      name: "Buddy · 3 vrienden",
      reward: "Krijg de Kickstarter-lanceermail {hours} uur vóór de algemene lijst.",
    },
    team: {
      name: "Duikteam · 5 vrienden",
      reward:
        "Krijg een privélink voor een Kickstarter-beloning tegen de early-birdprijs van {price}. Die werkt tijdens de live campagne op de Kickstarter-website, ook nadat de early-birdplekken voor de eerste {seats} backers op zijn. Eén bijdrage per Duikteamlid. Deel de link niet.",
    },
    leader: {
      name: "Duikleider · 10 vrienden",
      reward:
        "Krijg een onderwaterlamp van ongeveer {lightValue}. {stock} op voorraad, toegekend in de volgorde waarin mensen 10 bereiken. Verzending en belastingen betaalt de ontvanger.",
    },
  },
  top: {
    name: "Top {winners} uitnodigers",
    reward:
      "De {winners} mensen met de meeste bevestigde vrienden op het sluitmoment krijgen elk één WatchDive, ook als de campagne later is of niet doorgaat. Verzending en belastingen betaalt de ontvanger.",
  },
  countingNote: "Alleen vrienden die hun e-mail bevestigen, tellen mee.",
  card: {
    title: "Nodig je duikbuddy's uit",
    body: "Deel je link met duikers die je kent. Beloningen groeien met elke vriend die zijn e-mail bevestigt.",
    progress: "{count} meegedaan · nog {remaining} tot {tier}",
    progressNone: "Nog geen vrienden · nog {remaining} tot {tier}",
    progressMax: "{count} meegedaan · elk niveau bereikt. Ga voor de top {winners}.",
    statusLink: "Bekijk mijn uitnodigingen",
    rulesLink: "Officiële regels",
    invitedNote:
      "Je bent uitgenodigd door een vriend. Als je je e-mail bevestigt, telt dat voor die persoon als één vriend. Die ziet alleen het aantal, nooit je e-mail.",
  },
  leaderboard: {
    title: "Buddy-uitnodiging top {winners}",
    subtitle: "Alleen bevestigde vrienden · stand {time} · onder voorbehoud van controle",
    entry: "Meegedaan: {count}",
    privateDiver: "Privéduiker",
    empty: "Er staat nog niemand op het bord. Je eerste uitnodiging kan je hier zetten.",
    closed: "De Buddy-uitnodiging is gesloten. Winnaars worden gecontroleerd.",
    rulesLink: "Officiële regels",
  },
  status: {
    title: "Mijn Buddy-uitnodiging",
    countLabel: "Vrienden die meededen",
    tierLabel: "Huidig niveau",
    tierNone: "Nog geen",
    rankLabel: "Plek op de ranglijst",
    rankNone: "Nog niet gerangschikt",
    earlyNotice: "Je krijgt de Kickstarter-lanceermail {hours} u vóór de algemene lijst.",
    lightEligible:
      "Je zit voorlopig bij de eerste {stock} Duikleiders. Na onze controle mailen we je over je onderwaterlamp.",
    lightGone: "Alle {stock} onderwaterlampen zijn toegekend.",
    shareTitle: "Jouw uitnodigingslink",
    nicknameLabel: "Bijnaam voor de ranglijst",
    nicknameHelp:
      "{min}–{max} tekens: letters, cijfers, spaties, punten, koppeltekens of onderstrepingen. Geen e-mailadressen, telefoonnummers, links of namen die voor medewerkers van WatchDive kunnen doorgaan.",
    nicknameHiddenNote: "Deze bijnaam is door ons team verborgen. Kies een andere.",
    leaderboardToggle: "Toon mijn bijnaam op de top-{winners}-ranglijst",
    noticesToggle: "Mail me wanneer een vriend meedoet",
    save: "Opslaan",
    saving: "Opslaan…",
    saved: "Opgeslagen",
    invalidLink: "Deze link is niet geldig. Open de nieuwste link uit je WatchDive-e-mail.",
    errors: {
      too_short: "Gebruik minstens {min} tekens.",
      too_long: "Gebruik hoogstens {max} tekens.",
      contact_info: "Een bijnaam mag geen e-mailadres of telefoonnummer bevatten.",
      link: "Een bijnaam mag geen link bevatten.",
      reserved: "Kies een andere bijnaam.",
      invalid_chars:
        "Gebruik alleen letters, cijfers, spaties, punten, koppeltekens of onderstrepingen, en meng geen Latijnse letters met Cyrillische of Griekse letters.",
      failed: "Opslaan lukte niet. Probeer het opnieuw.",
    },
  },
  shareCode: {
    mine: "Jouw verwijscode",
    copy: "Code kopiëren",
    copied: "Code gekopieerd",
    claimSummary: "Kies je eigen code",
    claimHelp:
      "{codeMin}–{codeMax} letters of cijfers. Je kunt dit één keer instellen. Geen e-mail, telefoonnummer, link of een naam die voor medewerkers van WatchDive kan doorgaan.",
    claimPlaceholder: "NOORDZEE",
    claimButton: "Code opslaan",
    claimSaving: "Opslaan…",
    claimSaved: "Code opgeslagen",
    lockedNote: "Er zijn al vrienden meegekomen met deze code, dus die blijft zo.",
    onceNote: "Dit is de code die je hebt gekozen. Die blijft zo.",
    signupAsk: "Heb je een verwijscode?",
    signupPlaceholder: "Verwijscode",
    signupUnknown:
      "We konden die code niet vinden, dus deze aanmelding is niet aan een vriend gekoppeld. Je staat wel op de lijst.",
    errors: {
      too_short: "Gebruik minstens {codeMin} tekens.",
      too_long: "Gebruik hoogstens {codeMax} tekens.",
      invalid_chars: "Gebruik alleen letters en cijfers.",
      contact_info: "Een code mag geen e-mailadres of telefoonnummer bevatten.",
      link: "Een code mag geen link bevatten.",
      reserved: "Kies een andere code.",
      profanity: "Kies een andere code.",
      taken: "Die code is al in gebruik. Kies een andere.",
      locked: "Er zijn al vrienden meegekomen met deze code, dus die blijft zo.",
      already_claimed: "Je hebt al een code gekozen, en die blijft zo.",
      failed: "De code kon niet worden opgeslagen. Probeer het opnieuw.",
    },
  },
  mail: {
    eventHeading: "Overzicht van de actie",
    shareHeading: "Deellink · verwijscode",
    conditions: [
      "Alleen vrienden die hun e-mail bevestigen, tellen mee. Geen aankoop nodig.",
      "Duikteam: de privélink voor {price} werkt tijdens de live campagne op de Kickstarter-website; één bijdrage per lid; deel hem niet.",
      "Onderwaterlamp van ongeveer {lightValue}, {stock} stuks, in de volgorde waarin mensen {count} bereiken.",
      "De top {winners} bij het sluiten krijgen elk één WatchDive, ook als de campagne later is of niet doorgaat.",
      "Ontvangers betalen verzending en belastingen.",
    ],
    welcomeSubject: "Je staat op de WatchDive-wachtlijst — nodig je buddy's uit",
    welcomeHeading: "Je staat op de WatchDive-wachtlijst",
    welcomeIntro:
      "Je e-mail is bevestigd. Deel je persoonlijke uitnodigingslink met duikers die je kent. Beloningen groeien met elke vriend die zijn e-mail bevestigt.",
    welcomeCode: "Jouw verwijscode:",
    welcomeTiersHeading: "Beloningen van de Buddy-uitnodiging",
    welcomeButton: "Deel mijn uitnodigingslink",
    welcomeFallback: "Of kopieer deze link:",
    welcomeStatus: "Bekijk je uitnodigingen en stel een bijnaam voor de ranglijst in:",
    welcomeRules: "Deelname, sluitmoment, belastingen en alle andere voorwaarden staan in de officiële regels.",
    welcomeOutro: "We mailen je wanneer WatchDive live gaat op Kickstarter.",
    noticeSubject: "Een buddy deed mee via jouw link (tot nu toe {count})",
    noticeHeading: "Een buddy deed mee via jouw link",
    noticeBody: "Vrienden via jouw link die hun e-mail hebben bevestigd: {count}.",
    noticeTierReached: "Je bereikte {tier}: {reward}",
    noticeNext: "Nog {remaining} tot {tier}.",
    noticeMax: "Elk niveau bereikt. Ga door voor de top {winners}.",
    noticeButton: "Bekijk mijn uitnodigingen",
    noticeFooter: "Je kunt deze e-mails uitzetten op je uitnodigingspagina.",
  },
  rules: {
    title: "Officiële regels van de Buddy-uitnodiging",
    updated: "Laatst bijgewerkt: 22 oktober 2026",
    privacyLink: "privacyverklaring",
    sections: [
      {
        heading: "Organisator",
        paragraphs: [
          "De Buddy-uitnodiging wordt uitgevoerd door DIVEROID LTD, de maker van WatchDive (company no. 16343651, Office 12146, 182-184 High Street North, East Ham, London E6 2JA, Verenigd Koninkrijk). Vragen: help@diveroid.com.",
        ],
      },
      {
        heading: "Wie kan meedoen",
        paragraphs: [
          "Je moet {ageOther} of ouder zijn, of {ageKr} of ouder als je in Zuid-Korea woont, en minstens meerderjarig zijn waar je woont. Medewerkers en opdrachtnemers van DIVEROID LTD en de groepsmaatschappijen, mensen die dit programma helpen uitvoeren, en hun huisgenoten kunnen geen fysieke prijzen ontvangen. Je kunt van overal meedoen, maar onderwaterlampen en WatchDive-prijzen kunnen we alleen sturen naar een land waar de WatchDive-campagne op Kickstarter naartoe verzendt. Die lijst publiceren we op deze pagina vóór het sluitmoment. Woon je ergens anders, dan krijg je nog steeds de vroege lanceermail en de Duikteamlink, maar een fysieke prijs gaat naar de volgende persoon in de volgorde. Het programma is ongeldig waar de wet het verbiedt.",
        ],
      },
      {
        heading: "Periode",
        paragraphs: [
          "Het programma start op 22 oktober 2026 en sluit direct voordat de WatchDive-campagne op Kickstarter live gaat, en niet later dan {longStop}. De campagne is gepland voor {launchDate}. Het precieze sluitmoment kondigen we minstens {noticeDays} dagen van tevoren aan op deze pagina en per e-mail.",
        ],
      },
      {
        heading: "Hoe je meedoet",
        paragraphs: [
          "Meld je aan voor de WatchDive-wachtlijst en bevestig je e-mail. Daarna krijg je een persoonlijke uitnodigingslink en een verwijscode. Een vriend telt voor je mee wanneer die via jouw link meedoet of jouw code invult, en daarna de e-mail bevestigt.",
          "Er is geen aankoop of Kickstarter-bijdrage nodig om mee te doen of te winnen. De link voor de early-birdprijs gebruik je alleen als je ervoor kiest de campagne te steunen.",
        ],
      },
      {
        heading: "Wat telt",
        paragraphs: [
          "Alleen vrienden die hun e-mail bevestigen tellen mee, en elke persoon telt één keer. Een herhaalde aanmelding van dezelfde persoon telt niet opnieuw, ook niet als dezelfde mailbox anders is geschreven (bijvoorbeeld een Gmail-adres met punten of een +label, of dezelfde naam bij icloud.com, me.com en mac.com). Je eigen adres telt nooit voor jezelf, en jezelf uitnodigen met een ander adres is in strijd met de regels voor eerlijk spel. Adressen van bekende diensten voor wegwerp-e-mail en aanmeldingen die als misbruik zijn gemarkeerd, tellen ook niet.",
          "Een vriend telt voor de uitnodigingslink of de verwijscode waarmee die zich voor het eerst op de wachtlijst heeft aangemeld. Opnieuw meedoen via een andere link of code verplaatst die vriend niet naar een andere uitnodiger en telt niet dubbel. Vrienden die vóór de start van het programma op 22 oktober 2026 via jouw link zijn meegekomen en hun e-mail hebben bevestigd, tellen ook mee.",
          "Per persoon tellen hoogstens {cap} vrienden per dag mee, op de dag waarop elke vriend bevestigt (Koreaanse standaardtijd). Vrienden boven die limiet tellen niet mee, en ze schuiven niet door naar een latere dag. Vrienden die na het sluitmoment bevestigen, tellen niet mee.",
          "De tellingen worden bevroren op het sluitmoment. Een getelde vriend die zich later afmeldt voor WatchDive-e-mails, telt nog steeds mee. Een vriend die ons vraagt de gegevens te verwijderen, of die we bij de controle verwijderen, telt niet meer mee.",
          "Heb je een niveau bereikt en hebben we je dat verteld, dan houd je het, tenzij onze controle vindt dat de vrienden waarmee je het bereikte deze regels hebben overtreden. Meld je jezelf af voor WatchDive-e-mails, dan houd je de beloningen die je hebt bereikt, maar we kunnen je de vroege lanceermail of berichten niet meer sturen.",
        ],
      },
      {
        heading: "Eerlijk spel",
        paragraphs: [
          "Eén deelname per persoon. Deel je link alleen met mensen die je kent en die over WatchDive willen horen. Je mag andere mensen niet aanmelden zonder hun toestemming, niemand betalen of belonen om zich aan te melden, geen bulk- of ongevraagde berichten sturen, geen sites gebruiken waar verwijzingen worden geruild, je link niet plaatsen waar promotie niet is toegestaan (inclusief reacties of opmerkingen onder de eigen advertenties van WatchDive) en geen advertenties kopen die jouw link gebruiken. Vrienden die zo binnenkomen, tellen niet mee. Plaats je je link in het openbaar, zeg er dan bij dat je een beloning krijgt wanneer mensen meedoen.",
          "Elke persoon en elk huishouden kan hoogstens één onderwaterlamp en één WatchDive-prijs ontvangen; één persoon kan beide winnen. Dat controleren we bij de verzending aan de hand van naam, adres en telefoonnummer.",
        ],
      },
      {
        heading: "Beloningen",
        paragraphs: [
          "1 vriend: de Kickstarter-lanceermail {hoursFirst} uur vóór de algemene lijst. De algemene lijst is iedereen op de wachtlijst die nog geen niveau van de Buddy-uitnodiging heeft bereikt.",
          "3 vrienden (Buddy): de lanceermail {hoursBuddy} uur vóór de algemene lijst.",
          "5 vrienden (Duikteam): vóór de campagne live gaat, mailen we je een privélink voor een Kickstarter-beloning tegen de early-birdprijs van {price}. Je kunt die gebruiken zolang de campagne live is, op de Kickstarter-website (browser op computer of telefoon, ingelogd), ook nadat de early-birdplekken voor de eerste {seats} backers op zijn. Hij werkt niet in de Kickstarter-app, niet voor Late Pledges en niet in de Pledge Manager. Eén bijdrage per Duikteamlid; deel de link niet. Verzending en eventuele belastingen worden berekend zoals bij andere backers.",
          "10 vrienden (Duikleider): één onderwaterlamp van ongeveer {lightValue}. We hebben er {stock}. Ze gaan naar de eerste {stock} mensen die 10 vrienden bereiken, in de volgorde waarin ze dat halen. Zijn ze op, dan zeggen we dat op deze pagina.",
          "Top {winners}: de {winners} mensen met de meeste getelde vrienden op het sluitmoment krijgen elk één WatchDive. Hebben twee mensen dezelfde telling, dan staat degene die die telling het eerst bereikte hoger.",
          "Een WatchDive-prijs is één WatchDive-sensorbehuizing, in de Apple Watch- of Galaxy Watch-versie naar keuze van de winnaar, ter waarde van {prizeValue} (de geplande openbare prijs). Het horloge is niet inbegrepen, en WatchDive werkt alleen met de ondersteunde horlogemodellen die op onze site staan. Prijzen zijn niet inwisselbaar voor geld.",
        ],
      },
      {
        heading: "Als de campagne later is of niet doorgaat",
        paragraphs: [
          "Is de Kickstarter-campagne op {longStop} nog niet live, dan sluit het programma op dat moment toch. Hebben we het sluitmoment aangekondigd, dan verplaatsen we het hoogstens één keer, en alleen met een e-mail minstens 48 uur vóór het oorspronkelijke moment. Ook als de campagne het doel niet haalt, wordt geannuleerd of vertraagd, ontvangt de top {winners} nog steeds elk een WatchDive. Stoppen we het programma eerder, dan rangschikken we mensen op hun telling op dat moment en kennen we de prijzen van de top {winners} op die basis toe.",
        ],
      },
      {
        heading: "Controle en uitsluiting",
        paragraphs: [
          "De volgorde van de onderwaterlampen en de ranglijst zijn voorlopig tot de controle. Voordat een lamp of een WatchDive wordt verstuurd, controleren we de getelde vrienden. We kunnen vrienden schrappen die deze regels overtreden en iedereen uitsluiten die nepaanmeldingen of geautomatiseerde aanmeldingen gebruikt of de regels voor eerlijk spel overtreedt. We mailen winnaars binnen 14 dagen na het sluitmoment (lampen: binnen 14 dagen na de controle). Antwoordt een winnaar niet binnen 14 dagen, of kan die de beloning onder deze regels niet ontvangen, dan gaat de lamp naar de volgende Duikleider in de volgorde waarin 10 vrienden werden bereikt, en een WatchDive-prijs naar de volgende persoon op de ranglijst.",
        ],
      },
      {
        heading: "Levering, verzending en belastingen",
        paragraphs: [
          "Ontvangers betalen de verzending en eventuele invoerrechten of belastingen. We verzenden alleen naar landen waar de WatchDive-campagne op Kickstarter naartoe verzendt. Lampen gaan de deur uit na de controle, en alle fysieke prijzen worden verstuurd vóór {deliveryBy}.",
          "Voor winnaars die in Zuid-Korea wonen, vereist de Koreaanse wet dat de betaler {taxRate}% inkomstenbelasting inhoudt (belasting op overige inkomsten plus lokale inkomstenbelasting) op een prijs waarvan de belastbare waarde hoger is dan {taxFree}. Dit geldt voor zowel de onderwaterlamp (ongeveer {lightValue} waard) als de WatchDive. Vóór verzending noemen we je het bedrag en vragen we je het aan ons te betalen; we melden het en betalen het aan de belastingdienst. Daarvoor vragen we Koreaanse winnaars om hun officiële naam, hun Koreaanse registratienummer van de ingezetene en hun adres, alleen gebruikt voor de belastingmelding en alleen bewaard zo lang als de belastingwet het vereist.",
        ],
      },
      {
        heading: "Ranglijst en privacy",
        paragraphs: [
          "De ranglijst toont alleen een bijnaam die je zelf instelt en kiest om te tonen. Je e-mailadres wordt nooit getoond. Mensen die geen bijnaam kiezen om te tonen, verschijnen als „Privéduiker”. Een bijnaam heeft {min} tot {max} tekens: letters, cijfers, spaties, punten, koppeltekens en onderstrepingen, zonder Latijnse letters te mengen met Cyrillische of Griekse letters. Hij mag geen e-mailadres, telefoonnummer of link bevatten en niet lijken op een naam van WatchDive, Kickstarter of hun medewerkers (zoals „admin” of „staff”). We kunnen een bijnaam verbergen die beledigend is of waarin iemand zich als een ander voordoet. De ranglijst en de tellingen op je uitnodigingspagina worden om de paar minuten bijgewerkt, dus een nieuwe vriend kan een paar minuten nodig hebben om te verschijnen.",
          "We vertellen je nooit welke vrienden zijn meegekomen, alleen hoeveel. Zie onze privacyverklaring voor hoe we met wachtlijstgegevens omgaan.",
        ],
      },
      {
        heading: "Wijzigingen",
        paragraphs: [
          "Moeten we het programma wijzigen of stoppen, dan kondigen we dat eerst hier en per e-mail aan. Een wijziging neemt nooit een beloning weg die je al hebt bereikt en verlaagt nooit de prijzen voor de top {winners}.",
        ],
      },
    ],
  },
};

const it: ReferralCopy = {
  event: {
    label: "EVENT",
    headline: "Porta i tuoi compagni. Sblocca premi che non vuoi perdere.",
    subline: "Parti da {count}. I premi crescono con ogni amico che conferma l’email.",
    badges: { unit: "", one: "compagno invitato", other: "compagni invitati", top: "Classifica inviti" },
    reached: "Raggiunto",
    next: "Poi",
    conditionsTitle: "Buono a sapersi",
    earlyQualifier: "Prima della lista generale",
    conditions: {
      team: "Usa il tuo link privato da {price} del Dive Team sul sito Kickstarter durante la campagna live, anche dopo che i posti pubblici {seats} sono pieni. Un contributo per membro; non condividere il link.",
      leader:
        "Lampada del valore di circa {lightValue}; {stock} pezzi, nell’ordine in cui si raggiunge il livello. Spedizione e imposte le paga chi riceve.",
      top: "I primi {winners} alla chiusura ricevono ciascuno un WatchDive, anche se la campagna è in ritardo o non parte. Spedizione e imposte le paga chi riceve.",
    },
    benefits: {
      first: "Email di lancio {hoursFirst} ora prima",
      buddy: "Email di lancio {hoursBuddy} ore prima",
      team: "Tieni il prezzo early bird di {price}",
      leader: "Lampada subacquea · i primi {stock}",
      top: "Ricevi un WatchDive",
    },
  },
  programName: "Invito tra compagni",
  tiers: {
    first: {
      name: "Primo invito · 1 amico",
      reward: "Ricevi l’email di lancio su Kickstarter {hours} ora prima della lista generale.",
    },
    buddy: {
      name: "Buddy · 3 amici",
      reward: "Ricevi l’email di lancio su Kickstarter {hours} ore prima della lista generale.",
    },
    team: {
      name: "Dive Team · 5 amici",
      reward:
        "Ricevi un link privato per un premio Kickstarter al prezzo early bird di {price}. Funziona durante la campagna live sul sito Kickstarter, anche dopo che i posti early bird per i primi {seats} sostenitori sono finiti. Un contributo per membro del Dive Team. Non condividere il link.",
    },
    leader: {
      name: "Dive Leader · 10 amici",
      reward:
        "Ricevi una lampada subacquea del valore di circa {lightValue}. {stock} disponibili, assegnate nell’ordine in cui le persone arrivano a 10. Spedizione e imposte le paga chi riceve.",
    },
  },
  top: {
    name: "Primi {winners} invitanti",
    reward:
      "Le {winners} persone con più amici confermati al momento della chiusura ricevono ciascuna un WatchDive, anche se la campagna è in ritardo o non parte. Spedizione e imposte le paga chi riceve.",
  },
  countingNote: "Contano solo gli amici che confermano l’email.",
  card: {
    title: "Invita i tuoi compagni di immersione",
    body: "Condividi il link con subacquei che conosci. I premi crescono con ogni amico che conferma l’email.",
    progress: "{count} iscritti · ancora {remaining} per {tier}",
    progressNone: "Ancora nessun amico · ancora {remaining} per {tier}",
    progressMax: "{count} iscritti · ogni livello raggiunto. Punta ai primi {winners}.",
    statusLink: "Vedi i miei inviti",
    rulesLink: "Regole ufficiali",
    invitedNote:
      "Ti ha invitato un amico. Quando confermi l’email, per quella persona conta un amico. Vede solo il numero, mai la tua email.",
  },
  leaderboard: {
    title: "Invito tra compagni, primi {winners}",
    subtitle: "Solo amici confermati · aggiornato alle {time} · soggetto a controllo",
    entry: "Iscritti: {count}",
    privateDiver: "Subacqueo privato",
    empty: "Non c’è ancora nessuno in classifica. Il tuo primo invito può metterti qui.",
    closed: "L’Invito tra compagni è chiuso. I vincitori sono in controllo.",
    rulesLink: "Regole ufficiali",
  },
  status: {
    title: "Il mio Invito tra compagni",
    countLabel: "Amici che si sono iscritti",
    tierLabel: "Livello attuale",
    tierNone: "Ancora nessuno",
    rankLabel: "Posto in classifica",
    rankNone: "Non ancora in classifica",
    earlyNotice: "Riceverai l’email di lancio su Kickstarter {hours} h prima della lista generale.",
    lightEligible:
      "Per ora sei tra i primi {stock} Dive Leader. Dopo il controllo ti scriviamo per la lampada subacquea.",
    lightGone: "Tutte le {stock} lampade subacquee sono state assegnate.",
    shareTitle: "Il tuo link di invito",
    nicknameLabel: "Soprannome per la classifica",
    nicknameHelp:
      "{min}–{max} caratteri: lettere, numeri, spazi, punti, trattini o trattini bassi. Niente indirizzi email, numeri di telefono, link o nomi che possano sembrare dello staff di WatchDive.",
    nicknameHiddenNote: "Questo soprannome è stato nascosto dal nostro team. Scegline un altro.",
    leaderboardToggle: "Mostra il mio soprannome nella classifica dei primi {winners}",
    noticesToggle: "Scrivimi quando un amico si iscrive",
    save: "Salva",
    saving: "Salvataggio…",
    saved: "Salvato",
    invalidLink: "Questo link non è valido. Apri l’ultimo link dall’email di WatchDive.",
    errors: {
      too_short: "Usa almeno {min} caratteri.",
      too_long: "Usa al massimo {max} caratteri.",
      contact_info: "Un soprannome non può contenere un indirizzo email o un numero di telefono.",
      link: "Un soprannome non può contenere un link.",
      reserved: "Scegli un altro soprannome.",
      invalid_chars:
        "Usa solo lettere, numeri, spazi, punti, trattini o trattini bassi, e non mescolare lettere latine con lettere cirilliche o greche.",
      failed: "Salvataggio non riuscito. Riprova.",
    },
  },
  shareCode: {
    mine: "Il tuo codice di invito",
    copy: "Copia il codice",
    copied: "Codice copiato",
    claimSummary: "Scegli il tuo codice",
    claimHelp:
      "{codeMin}–{codeMax} lettere o numeri. Puoi impostarlo una volta sola. Niente email, numero di telefono, link o un nome che possa sembrare dello staff di WatchDive.",
    claimPlaceholder: "TIRRENO",
    claimButton: "Salva il codice",
    claimSaving: "Salvataggio…",
    claimSaved: "Codice salvato",
    lockedNote: "Degli amici sono già arrivati con questo codice, quindi resta così.",
    onceNote: "Questo è il codice che hai scelto. Resta così.",
    signupAsk: "Hai un codice di invito?",
    signupPlaceholder: "Codice di invito",
    signupUnknown:
      "Non abbiamo trovato quel codice, quindi questa iscrizione non è collegata a un amico. Sei comunque in lista.",
    errors: {
      too_short: "Usa almeno {codeMin} caratteri.",
      too_long: "Usa al massimo {codeMax} caratteri.",
      invalid_chars: "Usa solo lettere e numeri.",
      contact_info: "Un codice non può contenere un indirizzo email o un numero di telefono.",
      link: "Un codice non può contenere un link.",
      reserved: "Scegli un altro codice.",
      profanity: "Scegli un altro codice.",
      taken: "Quel codice è già in uso. Scegline un altro.",
      locked: "Degli amici sono già arrivati con questo codice, quindi resta così.",
      already_claimed: "Hai già scelto un codice, e resta così.",
      failed: "Il codice non si è potuto salvare. Riprova.",
    },
  },
  mail: {
    eventHeading: "Panoramica dell’iniziativa",
    shareHeading: "Link da condividere · codice di invito",
    conditions: [
      "Contano solo gli amici che confermano l’email. Nessun acquisto richiesto.",
      "Dive Team: il link privato per {price} funziona durante la campagna live sul sito Kickstarter; un contributo per membro; non condividerlo.",
      "Lampada subacquea di circa {lightValue}, {stock} pezzi, nell’ordine in cui le persone arrivano a {count}.",
      "I primi {winners} alla chiusura ricevono ciascuno un WatchDive, anche se la campagna è in ritardo o non parte.",
      "Chi riceve paga spedizione e imposte.",
    ],
    welcomeSubject: "Sei nella lista d’attesa WatchDive — invita i tuoi compagni",
    welcomeHeading: "Sei nella lista d’attesa WatchDive",
    welcomeIntro:
      "La tua email è confermata. Condividi il tuo link di invito personale con subacquei che conosci. I premi crescono con ogni amico che conferma l’email.",
    welcomeCode: "Il tuo codice di invito:",
    welcomeTiersHeading: "Premi dell’Invito tra compagni",
    welcomeButton: "Condividi il mio link di invito",
    welcomeFallback: "Oppure copia questo link:",
    welcomeStatus: "Vedi i tuoi inviti e imposta un soprannome per la classifica:",
    welcomeRules: "Partecipazione, chiusura, imposte e tutte le altre condizioni sono nelle regole ufficiali.",
    welcomeOutro: "Ti scriviamo quando WatchDive va online su Kickstarter.",
    noticeSubject: "Un compagno si è iscritto dal tuo link (finora {count})",
    noticeHeading: "Un compagno si è iscritto dal tuo link",
    noticeBody: "Amici dal tuo link che hanno confermato l’email: {count}.",
    noticeTierReached: "Hai raggiunto {tier}: {reward}",
    noticeNext: "Ancora {remaining} per {tier}.",
    noticeMax: "Ogni livello raggiunto. Continua per i primi {winners}.",
    noticeButton: "Vedi i miei inviti",
    noticeFooter: "Puoi spegnere queste email dalla tua pagina inviti.",
  },
  rules: {
    title: "Regole ufficiali dell’Invito tra compagni",
    updated: "Ultimo aggiornamento: 22 ottobre 2026",
    privacyLink: "informativa sulla privacy",
    sections: [
      {
        heading: "Organizzatore",
        paragraphs: [
          "L’Invito tra compagni è gestito da DIVEROID LTD, il produttore di WatchDive (company no. 16343651, Office 12146, 182-184 High Street North, East Ham, London E6 2JA, Regno Unito). Domande: help@diveroid.com.",
        ],
      },
      {
        heading: "Chi può partecipare",
        paragraphs: [
          "Devi avere almeno {ageOther} anni, oppure almeno {ageKr} anni se vivi in Corea del Sud, e comunque la maggiore età dove vivi. Dipendenti e collaboratori di DIVEROID LTD e delle società del gruppo, le persone che aiutano a gestire questo programma e chi vive con loro non possono ricevere premi fisici. Puoi partecipare da ovunque, ma lampade subacquee e premi WatchDive si spediscono solo in un paese verso cui la campagna WatchDive su Kickstarter spedisce. Pubblichiamo quell’elenco su questa pagina prima della chiusura. Se vivi altrove, ricevi comunque l’email di lancio anticipata e il link Dive Team, ma un premio fisico passa alla persona successiva nell’ordine. Il programma non vale dove la legge lo vieta.",
        ],
      },
      {
        heading: "Periodo",
        paragraphs: [
          "Il programma inizia il 22 ottobre 2026 e chiude subito prima che la campagna WatchDive su Kickstarter vada online, e non oltre {longStop}. La campagna è prevista per il {launchDate}. L’orario esatto di chiusura lo annunciamo almeno {noticeDays} giorni prima, su questa pagina e per email.",
        ],
      },
      {
        heading: "Come si partecipa",
        paragraphs: [
          "Iscriviti alla lista d’attesa WatchDive e conferma l’email. Poi ricevi un link di invito personale e un codice di invito. Un amico conta per te quando si iscrive dal tuo link o inserisce il tuo codice, e poi conferma l’email.",
          "Non serve un acquisto né un contributo su Kickstarter per partecipare o vincere. Il link per il prezzo early bird lo usi solo se scegli di sostenere la campagna.",
        ],
      },
      {
        heading: "Cosa conta",
        paragraphs: [
          "Contano solo gli amici che confermano l’email, e ogni persona conta una volta. Un’iscrizione ripetuta della stessa persona non conta di nuovo, anche se la stessa casella è scritta in modo diverso (per esempio un indirizzo Gmail con punti o un’etichetta +, oppure lo stesso nome su icloud.com, me.com e mac.com). Il tuo indirizzo non conta mai per te, e invitarti da solo con un altro indirizzo viola le regole di gioco corretto. Non contano nemmeno gli indirizzi di servizi noti di email usa e getta e le iscrizioni segnate come abuso.",
          "Un amico conta per il link di invito o il codice di invito con cui si è iscritto per la prima volta alla lista. Iscriversi di nuovo da un altro link o codice non sposta quell’amico a un altro invitante e non conta due volte. Gli amici arrivati dal tuo link prima dell’inizio del programma, il 22 ottobre 2026, e che hanno confermato l’email, contano anch’essi.",
          "Per persona contano al massimo {cap} amici al giorno, nel giorno in cui ogni amico conferma (ora solare coreana). Gli amici oltre quel limite non contano, e non slittano a un giorno successivo. Gli amici che confermano dopo la chiusura non contano.",
          "I conteggi si congelano al momento della chiusura. Un amico contato che più tardi si disiscrive dalle email di WatchDive conta ancora. Un amico che ci chiede di cancellare i dati, o che togliamo al controllo, non conta più.",
          "Se hai raggiunto un livello e te l’abbiamo detto, lo tieni, a meno che il controllo trovi che gli amici con cui l’hai raggiunto hanno violato queste regole. Se ti disiscrivi dalle email di WatchDive, tieni i premi che hai raggiunto, ma non possiamo più inviarti l’email di lancio anticipata o i messaggi.",
        ],
      },
      {
        heading: "Gioco corretto",
        paragraphs: [
          "Una partecipazione per persona. Condividi il link solo con persone che conosci e che vogliono sapere di WatchDive. Non puoi iscrivere altre persone senza il loro consenso, pagare o premiare qualcuno per iscriversi, inviare messaggi di massa o non richiesti, usare siti dove si scambiano inviti, pubblicare il link dove la promozione non è ammessa (incluse risposte o commenti sotto le pubblicità di WatchDive) né comprare pubblicità che usano il tuo link. Gli amici arrivati così non contano. Se pubblichi il link in pubblico, di’ che ricevi un premio quando le persone si iscrivono.",
          "Ogni persona e ogni nucleo familiare può ricevere al massimo una lampada subacquea e un premio WatchDive; una persona può vincere entrambi. Lo controlliamo alla spedizione in base a nome, indirizzo e numero di telefono.",
        ],
      },
      {
        heading: "Premi",
        paragraphs: [
          "1 amico: l’email di lancio su Kickstarter {hoursFirst} ora prima della lista generale. La lista generale è chiunque sia in lista d’attesa e non abbia ancora raggiunto un livello dell’Invito tra compagni.",
          "3 amici (Buddy): l’email di lancio {hoursBuddy} ore prima della lista generale.",
          "5 amici (Dive Team): prima che la campagna vada online, ti inviamo un link privato per un premio Kickstarter al prezzo early bird di {price}. Puoi usarlo finché la campagna è online, sul sito Kickstarter (browser su computer o telefono, con accesso effettuato), anche dopo che i posti early bird per i primi {seats} sostenitori sono finiti. Non funziona nell’app Kickstarter, non per i Late Pledges e non nel Pledge Manager. Un contributo per membro del Dive Team; non condividere il link. Spedizione ed eventuali imposte si calcolano come per gli altri sostenitori.",
          "10 amici (Dive Leader): una lampada subacquea di circa {lightValue}. Ne abbiamo {stock}. Vanno alle prime {stock} persone che raggiungono 10 amici, nell’ordine in cui ci arrivano. Se finiscono, lo diciamo su questa pagina.",
          "Primi {winners}: le {winners} persone con più amici contati al momento della chiusura ricevono ciascuna un WatchDive. Se due persone hanno lo stesso conteggio, sta più in alto chi ha raggiunto quel conteggio per primo.",
          "Un premio WatchDive è una custodia con sensore WatchDive, nella versione Apple Watch o Galaxy Watch scelta dal vincitore, del valore di {prizeValue} (il prezzo pubblico previsto). L’orologio non è incluso, e WatchDive funziona solo con i modelli di orologio supportati indicati sul nostro sito. I premi non si convertono in denaro.",
        ],
      },
      {
        heading: "Se la campagna è in ritardo o non parte",
        paragraphs: [
          "Se la campagna Kickstarter non è ancora online il {longStop}, il programma chiude comunque in quel momento. Se abbiamo annunciato l’orario di chiusura, lo spostiamo al massimo una volta, e solo con un’email almeno 48 ore prima dell’orario originario. Anche se la campagna non raggiunge l’obiettivo, viene annullata o ritarda, i primi {winners} ricevono comunque ciascuno un WatchDive. Se chiudiamo il programma prima, ordiniamo le persone sul conteggio di quel momento e assegniamo i premi dei primi {winners} su quella base.",
        ],
      },
      {
        heading: "Controllo ed esclusione",
        paragraphs: [
          "L’ordine delle lampade subacquee e la classifica sono provvisori fino al controllo. Prima di spedire una lampada o un WatchDive, controlliamo gli amici contati. Possiamo togliere gli amici che violano queste regole ed escludere chi usa iscrizioni false o automatiche o viola le regole di gioco corretto. Scriviamo ai vincitori entro 14 giorni dalla chiusura (lampade: entro 14 giorni dal controllo). Se un vincitore non risponde entro 14 giorni, o non può ricevere il premio secondo queste regole, la lampada passa al Dive Leader successivo nell’ordine in cui si sono raggiunti 10 amici, e un premio WatchDive alla persona successiva in classifica.",
        ],
      },
      {
        heading: "Consegna, spedizione e imposte",
        paragraphs: [
          "Chi riceve paga la spedizione ed eventuali dazi o imposte. Spediamo solo nei paesi verso cui la campagna WatchDive su Kickstarter spedisce. Le lampade partono dopo il controllo, e tutti i premi fisici si spediscono prima di {deliveryBy}.",
          "Per i vincitori che vivono in Corea del Sud, la legge coreana richiede che chi paga trattenga il {taxRate}% di imposta sul reddito (imposta sugli altri redditi più imposta locale sul reddito) su un premio il cui valore imponibile è superiore a {taxFree}. Vale sia per la lampada subacquea (valore di circa {lightValue}) sia per WatchDive. Prima della spedizione ti diciamo l’importo e ti chiediamo di pagarlo a noi; lo dichiariamo e lo versiamo all’autorità fiscale. Per questo chiediamo ai vincitori coreani il nome ufficiale, il numero di registrazione del residente coreano e l’indirizzo, usati solo per la dichiarazione fiscale e conservati solo per il tempo che la legge fiscale richiede.",
        ],
      },
      {
        heading: "Classifica e privacy",
        paragraphs: [
          "La classifica mostra solo un soprannome che imposti tu e che scegli di mostrare. Il tuo indirizzo email non viene mai mostrato. Chi non sceglie un soprannome da mostrare appare come “Subacqueo privato”. Un soprannome ha da {min} a {max} caratteri: lettere, numeri, spazi, punti, trattini e trattini bassi, senza mescolare lettere latine con lettere cirilliche o greche. Non può contenere un indirizzo email, un numero di telefono o un link e non può sembrare un nome di WatchDive, Kickstarter o del loro staff (come “admin” o “official”). Possiamo nascondere un soprannome offensivo o in cui qualcuno si finge un’altra persona. La classifica e i conteggi sulla tua pagina inviti si aggiornano ogni pochi minuti, quindi un nuovo amico può metterci qualche minuto a comparire.",
          "Non ti diciamo mai quali amici sono arrivati, solo quanti. Vedi la nostra informativa sulla privacy per come trattiamo i dati della lista d’attesa.",
        ],
      },
      {
        heading: "Modifiche",
        paragraphs: [
          "Se dobbiamo modificare o chiudere il programma, lo annunciamo prima qui e per email. Una modifica non toglie mai un premio che hai già raggiunto e non abbassa mai i premi per i primi {winners}.",
        ],
      },
    ],
  },
};

export const REFERRAL_COPY: Record<Locale, ReferralCopy> = {
  en,
  ko,
  "zh-CN": zhCN,
  "zh-TW": zhTW,
  ja,
  es,
  fr,
  de,
  "pt-BR": ptBR,
  nl,
  it,
};

export function referralCopy(locale: Locale): ReferralCopy {
  return REFERRAL_COPY[locale] ?? en;
}

/** Fill {placeholders}; unknown keys are left visible so tests catch them. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
