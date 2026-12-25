/** Comparison isolation. Pins real approved sources, not copied snapshots of output. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const read = (name: string) => readFileSync(new URL(`../src/components/segments/${name}`, import.meta.url), "utf8");
const sha = (source: string) => createHash("sha256").update(source).digest("hex");
const production126bb825 = {
  "SegmentLanding.tsx": "726f3a63c3fb46f801aafa729a34491562cbc3564b607328cc96596af877919a",
  // 2026-12-01: same 126bb825 control hero, plus the Italian pause label.
  "SegmentHeroMedia.tsx": "0a16969a1a504af25af05c642a9a3d8880f77628f44d6296311f9a3ef116611b",
  "SegmentHeroJump.tsx": "cff160d25c03f20ebe63571fa05e7fcc204fe501e320be6cdc9c5178242271fe",
  "heroVideoPolicy.ts": "62a9e7a438e16e143630cbfd29ce616aa05cd50325176a00346bf46ac16af0b7"
};

test("control landing, jump and mobile hero preserve production 126bb825 with the Kickstarter countdown added", () => {
  const updatedLanding = read("SegmentLanding.tsx");
  assert.match(updatedLanding, /<LaunchNotice className="my-4" \/>/);
  const landing = updatedLanding
    .replace("import { LaunchNotice } from '../launch-notice';\n", "")
    .replace('          <LaunchNotice className="my-4" />\n', "")
    // 2026-12-23: default-off paid first screen, one import and one element.
    .replace("import { PaidArrivalHero } from './PaidArrivalHero';\n", "")
    .replace("          <PaidArrivalHero locale={locale} segment={segment} cta={c.signupCta} />\n", "")
    // Removed first, so the import lines below sit together again.
    .replace("import { earlyBirdRace } from '@/lib/earlyBirdRace';\n", "")
    // 2026-12-23: the price terms carry the invite-reward exception while it is on.
    .replace("import { useConversionCopy, useCurrentLocale,", "import { useCurrentLocale,")
    .replace("import { segmentCopy, type DiveSegment } from '@/lib/segments/copy';\nimport { legacyHomeAnchor } from '@/lib/segments/canonical-entry';\n", "$&import { conversionCopy } from '@/lib/conversionCopy';\n")
    .replace("  // Carries the invite-reward exception while that program is on (price-claim.ts).\n  const priceTerms = useConversionCopy(locale).terms;\n", "")
    .replace("{priceTerms}", "{conversionCopy[locale].terms}")
    // 2026-12-23: with invites on, the hero price line is the approved race sentence.
    .replace(", useLandingPriceClaim }", " }")
    .replace(/  \/\/ With invites on[^\n]*\n  const inviteOn = [^\n]*\n/, "")
    .replace(/            \{inviteOn\n              \? [^\n]*\n              : (<div className="wd-segment-hero-offer">[^\n]*<\/div>)\}\n/, "            $1\n")
    .replace("from './ControlHeroMedia'", "from './SegmentHeroMedia'")
    .replace("from './ControlHeroJump'", "from './SegmentHeroJump'");
  assert.equal(sha(landing), production126bb825["SegmentLanding.tsx"]);
  assert.equal(sha(read("ControlHeroMedia.tsx").replace("from './controlHeroVideoPolicy'", "from './heroVideoPolicy'")), production126bb825["SegmentHeroMedia.tsx"]);
  assert.equal(sha(read("ControlHeroJump.tsx")), production126bb825["SegmentHeroJump.tsx"]);
  assert.equal(sha(read("controlHeroVideoPolicy.ts")), production126bb825["heroVideoPolicy.ts"]);
  assert.match(landing, /<AcquisitionTools compatibility=\{false\} \/>/);
  assert.doesNotMatch(landing, /capture="none"|socialAfterEmail|wd-segment-airy|airy\.css/);
});

test("launch design remains approved 5470cbc except its exported name and variant mode links", () => {
  const airy = read("AirySegmentLanding.tsx")
    .replace("export function AirySegmentLanding(", "export function SegmentLanding(")
    // 2026-12-23: the price terms carry the invite-reward exception while it is on.
    .replace("import { useConversionCopy, useCurrentLocale,", "import { useCurrentLocale,")
    .replace("from '@/lib/segments/canonical-entry';\n", "$&import { conversionCopy } from '@/lib/conversionCopy';\n")
    .replace("const conversion = useConversionCopy(locale);", "const conversion = conversionCopy[locale];")
    .replace("localizePath(`/launch/${mode}`, locale)", "localizePath(`/${mode}`, locale)")
    .replace("localizePath(`/launch/${alternate}`, locale)", "localizePath(`/${alternate}`, locale)");
  assert.equal(sha(airy), "f1d70e250df54393eb2e376b612db4e70f3a1e7e5f9292e94b7674128580dc17");
});
