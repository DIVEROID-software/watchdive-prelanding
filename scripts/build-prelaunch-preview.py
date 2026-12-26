#!/usr/bin/env python3
"""Build the additive /prelaunch-preview pages from captured Prelaunch HTML.

The captures are the inputs. This script does not contact Prelaunch, Stripe,
Cognito, or the WatchDive CRM. Re-running it rewrites only the preview pages,
CSS, and fonts.
"""

from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src/lib/prelaunchPreview/source"
PAGES = ROOT / "src/lib/prelaunchPreview/pages"
PUBLIC = ROOT / "public/prelaunch-preview"
CSS_DIR = PUBLIC / "css"
MEDIA_DIR = PUBLIC / "media"
CSS_ORIGIN = Path("/tmp/wdcss")

PROJECT = "/projects/watchdive-watchdive-turn-your-smartwatch-into-a-dive-computer"
PREVIEW = "/prelaunch-preview"

PROJECT_FAQ = [
    (
        "Can WatchDive be used as my primary dive computer?",
        "Yes. WatchDive can be used as your primary dive computer. As with any dive computer, you should still follow your training, plan your dives, monitor conditions, and follow the product’s operating instructions.",
    ),
    (
        "Which smartwatches are compatible with WatchDive?",
        "Apple Watch and Samsung Galaxy Watch support is confirmed. WatchDive fits compatible watch sizes from 41–49 mm. Support for additional smartwatch models is planned but not yet confirmed.",
    ),
    (
        "Does WatchDive require my phone underwater?",
        "No. WatchDive connects directly to your smartwatch, so your phone does not need to be part of the connection underwater. While diving with WatchDive, only the DIVEROID app can be used on the watch.",
    ),
    (
        "Does WatchDive require a subscription?",
        "No subscription is required for WatchDive’s essential dive features. Most DIVEROID app features are included for WatchDive owners. Cloud storage may require a subscription depending on how much storage you use.",
    ),
    (
        "What can I control with the physical button?",
        "Before diving, use the button to turn WatchDive on or off. During a dive, press and hold to open the compass. In compass view, briefly press the button to set a heading marker.",
    ),
    (
        "Does WatchDive have emergency or rescue features?",
        "WatchDive provides underwater alerts and guidance through the app. It does not currently contact emergency services, send rescue requests, or notify another person in an emergency.",
    ),
    (
        "How long does the battery last, and can it be replaced?",
        "The battery is designed to last up to 2 years or 1,000 dives, whichever comes first.<div>When it needs replacing, an authorized WatchDive service center can replace it to help preserve the housing’s waterproof integrity.</div>",
    ),
    (
        "What warranty does WatchDive include?",
        "WatchDive includes a 2-year warranty covering product defects. The battery is covered for 2 years or 1,000 dives, whichever comes first. If the battery runs out before either limit is reached, it will be replaced free of charge.",
    ),
]

def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    digest.update(path.read_bytes())
    return digest.hexdigest()


def strip_scripts(page: str) -> str:
    def keep(match: re.Match[str]) -> str:
        tag = match.group(0)
        if "application/ld+json" in tag[:180].lower():
            return tag
        return ""

    return re.sub(r"<script\b[^>]*>[\s\S]*?</script>", keep, page, flags=re.IGNORECASE)


def strip_enclosing_div(page: str, needle: str) -> str:
    start = page.find(needle)
    if start < 0:
        return page
    tag_start = page.rfind("<div", 0, start)
    if tag_start < 0:
        return page
    depth = 0
    for match in re.finditer(r"</?div\b[^>]*>", page[tag_start:], flags=re.IGNORECASE):
        token = match.group(0)
        depth += -1 if token.lower().startswith("</") else 1
        if depth == 0:
            end = tag_start + match.end()
            return page[:tag_start] + page[end:]
    return page


# Official files already published by this site. The wordmark is 1033×152;
# the 190 × 28 display size preserves its aspect ratio.
OFFICIAL_WORDMARK = "/brand/reservation/diveroid-wordmark-color-transparent.png"
OFFICIAL_MARK = "/favicon.png"
OFFICIAL_TOUCH = "/apple-touch-icon.png"


def replace_prelaunch_logo(page: str) -> str:
    """Swap the captured Prelaunch wordmark and tab icon only.

    The header is white, so this uses the color wordmark.
    """

    def logo_img(match: re.Match[str]) -> str:
        tag = match.group(0)
        tag = re.sub(r'\bsrc="[^"]+"', f'src="{OFFICIAL_WORDMARK}"', tag, count=1)
        if re.search(r'\balt="', tag):
            tag = re.sub(r'\balt="[^"]*"', 'alt="DIVEROID"', tag, count=1)
        else:
            tag = tag[:-1] + ' alt="DIVEROID">'
        tag = re.sub(r'\bwidth="\d+"', 'width="190"', tag, count=1)
        tag = re.sub(r'\bheight="\d+"', 'height="28"', tag, count=1)
        return tag

    page = re.sub(r"<img\b[^>]*logo\.svg[^>]*>", logo_img, page, flags=re.IGNORECASE)
    for old, new in (
        ("/app-assets/logo.svg", OFFICIAL_WORDMARK),
        ("https://www.prelaunch.com/app-assets/logo.svg", OFFICIAL_WORDMARK),
        ("/app-assets/favicon-32.png", OFFICIAL_MARK),
        ("https://www.prelaunch.com/app-assets/favicon-32.png", OFFICIAL_MARK),
        ("/app-assets/apple-touch-icon-256.png", OFFICIAL_TOUCH),
        ("https://www.prelaunch.com/app-assets/apple-touch-icon-256.png", OFFICIAL_TOUCH),
    ):
        page = page.replace(f'href="{old}"', f'href="{new}"')
    return page


def local_preview_images(page: str) -> str:
    """Use the same published WebP variants (1080px gallery, 384px logo)."""
    proxy = "https://www.prelaunch.com/_next/image?"
    # This captured preload is for the old offer, replaced by watchdive-black.webp.
    page = re.sub(r'<link\b[^>]*imagesrcset="' + re.escape(proxy) + r'[^>]*>', "", page, flags=re.I)

    def local_image(match: re.Match[str]) -> str:
        tag = match[0]
        if proxy not in tag:
            return tag
        # The gallery also uses each thumbnail's src for the full-size slide.
        tag = re.sub(r'\s+srcset="[^"]*"', "", tag, flags=re.I)
        asset = re.search(r'\bsrc="[^"]*?([a-f0-9]{12})\.png&amp;w=\d+[^"]*"', tag)
        if not asset or not (MEDIA_DIR / f"{asset[1]}.webp").is_file():
            raise ValueError("Missing local WatchDive gallery asset")
        return tag.replace(asset[0], f'src="{PREVIEW}/media/{asset[1]}.webp"')

    return re.sub(r"<img\b[^>]*>", local_image, page, flags=re.I)


def rewrite_assets(page: str) -> str:
    page = page.replace("https://www.prelaunch.com/_next/static/css/", "/prelaunch-preview/css/")
    page = page.replace("/_next/static/css/", "/prelaunch-preview/css/")
    page = page.replace("https://www.prelaunch.com/_next/static/media/", "/prelaunch-preview/media/")
    page = page.replace("/_next/static/media/", "/prelaunch-preview/media/")
    page = page.replace("/_next/", "https://www.prelaunch.com/_next/")
    page = page.replace("/app-assets/", "https://www.prelaunch.com/app-assets/")
    page = replace_prelaunch_logo(page)
    page = re.sub(
        r'<link\b[^>]*rel="(?:modulepreload|preload)"[^>]*as="script"[^>]*>',
        "",
        page,
        flags=re.IGNORECASE,
    )
    page = re.sub(r'<link\b[^>]*as="script"[^>]*>', "", page, flags=re.IGNORECASE)
    return page


def rewrite_links(page: str) -> str:
    page = page.replace(f'href="{PROJECT}/discussions"', f'href="{PREVIEW}/discussions"')
    page = page.replace(f'href="{PROJECT}"', f'href="{PREVIEW}"')
    page = page.replace('href="/"', f'href="{PREVIEW}"')
    board_url = f"{PREVIEW}/discussions"
    def account_action(match: re.Match[str]) -> str:
        if "Login to Comment" in match[0]:
            return f'<a class="font-semibold underline" href="{board_url}#ask">Ask a question</a>'
        return ""
    page = re.sub(r'<a\b[^>]*href="[^"]*/(?:dashboard/sign-in|auth/redirect)[^"]*"[^>]*>.*?</a>',
                  account_action, page, flags=re.DOTALL)
    page = re.sub(r'<button\b[^>]*aria-label="Open menu"[^>]*>.*?</button>',
                  f'<a class="text-sm font-semibold" href="{board_url}#ask">Discussions</a>', page, flags=re.DOTALL)
    page = re.sub(r'<button\b[^>]*aria-label="Reply"[^>]*>.*?</button>', "", page, flags=re.DOTALL)
    page = re.sub(r'<div role="tablist" aria-label="Sort comments"[^>]*>.*?</div>', "", page, flags=re.DOTALL)
    page = re.sub(r'<div class="py-4"><div[^>]*><span>Log in to join the discussion.</span>.*?</div></div>', "", page, flags=re.DOTALL)
    page = page.replace(
        ">5 Comments</h2></div>",
        '>Earlier discussions</h2></div><p class="mb-4 text-sm" data-wd-battery-spec="">'
        "Current WatchDive specification: battery life is up to 2 years or 1,000 dives, whichever comes first.</p>",
    )
    page = re.sub(r'(>Discussions)<span[^>]*>\(5\)</span>', r'\1', page)
    return page


def faq_panel(answer: str) -> str:
    return (
        '<div data-slot="accordion-content" hidden class="overflow-hidden text-sm">'
        '<div class="px-4 pb-4 text-sm leading-relaxed text-gray-800 [&amp;_a]:underline [&amp;_p+p]:mt-3">'
        f"{answer}</div></div>"
    )


def inject_project_faq(page: str) -> str:
    for question, answer in PROJECT_FAQ:
        position = page.find(question)
        if position < 0:
            raise SystemExit(f"missing FAQ question: {question}")
        end = page.find("</h3></div>", position)
        if end < 0:
            raise SystemExit(f"missing FAQ close: {question}")
        page = page[:end] + "</h3>" + faq_panel(answer) + "</div>" + page[end + len("</h3></div>") :]
    return page


def install_assets() -> None:
    CSS_DIR.mkdir(parents=True, exist_ok=True)
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    if not CSS_ORIGIN.is_dir():
        raise SystemExit(f"missing captured CSS in {CSS_ORIGIN}")
    font_urls: set[str] = set()
    for css_path in sorted(CSS_ORIGIN.glob("*.css")):
        css = css_path.read_text(encoding="utf-8")
        font_urls.update(re.findall(r"url\((/_next/static/media/[^)]+)\)", css))
        css = css.replace("url(/_next/static/media/", "url(/prelaunch-preview/media/")
        target_name = {
            "a.css": "3175ae48268517bf.css",
            "b.css": "3ba0d7ab4be6cc59.css",
            "c.css": "f376959bdd798fab.css",
            "d.css": "fc0487d90d196121.css",
        }.get(css_path.name)
        if not target_name:
            raise SystemExit(f"unexpected css file {css_path.name}")
        (CSS_DIR / target_name).write_text(css, encoding="utf-8")
    for url in sorted(font_urls):
        name = url.rsplit("/", 1)[-1]
        destination = MEDIA_DIR / name
        if destination.exists() and destination.stat().st_size > 0:
            continue
        raise ValueError(f"Missing checked-in preview font: {name}")


def strip_typeform_shell(page: str) -> str:
    """The captured popup shell has no Typeform script, so it only dims the page."""
    start = page.find('<div class="tf-v1-popup"')
    if start < 0:
        return page
    end = page.find("</body>", start)
    if end < 0:
        return page
    return page[:start] + page[end:]


def finish_document(page: str, *, project_faq: bool, reservation_offer: bool, discussions: bool = False) -> str:
    page = strip_enclosing_div(page, 'id="CybotCookiebotDialog"')
    # Drop the entire third-party recommendation grid, including its thumbnails.
    page = strip_enclosing_div(page, 'You May Also Like:</h2>')
    page = strip_scripts(page)
    # The imported fallback pixels fire on visits, including Lead on the offer
    # and Purchase on the thank-you page. Only WatchDive's consent-aware tags
    # and verified server events should report conversions.
    page = re.sub(r"<noscript\b[^>]*>.*?</noscript>", "", page, flags=re.DOTALL | re.IGNORECASE)
    page = re.sub(r'<iframe\b[^>]*class="CybotCookiebot[^"]*"[^>]*>.*?</iframe>', "", page, flags=re.DOTALL)
    page = re.sub(r'(<input type="checkbox")([^>]*>)\s*Get the latest innovations straight to your inbox',
                  r'\1 name="emailMarketingConsent"\2Email me WatchDive launch updates.', page)
    page = page.replace("Dive Computer. We'll be in touch soon.", "Dive Computer.")
    page = strip_typeform_shell(page)
    page = rewrite_assets(page)
    page = rewrite_links(page)
    page = re.sub(
        r"<footer\b[^>]*>.*?</footer>",
        '<footer class="border-t bg-zinc-50 mt-16">'
        '<nav aria-label="Legal" class="mx-auto flex max-w-[1200px] flex-wrap gap-4 px-5 py-6 text-sm">'
        '<span>WatchDive is operated by DIVEROID LTD.</span>'
        '<a href="/terms">Terms of Service</a><a href="/privacy">Privacy Policy</a>'
        '</nav></footer>',
        page, flags=re.DOTALL,
    )
    if discussions:
        section = '<section class="w-full" aria-labelledby="project-comments-title">'
        if section not in page:
            raise ValueError("Missing captured discussion section")
        board = (SOURCE / "discussion-board.html").read_text(encoding="utf-8")
        page = page.replace(section, board + section, 1)
    if project_faq:
        page = page.replace(
            "The WatchDive housing uses Bluetooth Low Energy (BLE) to minimize power consumption, enabling more than 500+ dives (or 2 years) without charging.",
            "The WatchDive housing uses Bluetooth Low Energy (BLE) to reduce power consumption. One battery lasts up to 2 years or 1,000 dives, whichever comes first.",
        )
        page = page.replace(
            "Up to 2 years or 500+ dives.",
            "Up to 2 years or 1,000 dives.",
        )
        page = inject_project_faq(page)
    if reservation_offer:
        offer = (SOURCE / "reservation-offer.html").read_text(encoding="utf-8").strip()
        page = re.sub(r"<main\b[^>]*>.*?</main>", lambda _: offer, page, count=1, flags=re.DOTALL)
        page = page.replace("<title>Prelaunch</title>", "<title>Reserve WatchDive in Black</title>")
    operator = "DIVEROID LTD"
    page = re.sub(r"<title>(.*?)</title>", lambda m:
        "<title>" + m[1].replace(" | Prelaunch", "").replace("Prelaunch", "WatchDive") +
        " | " + operator + "</title>", page, count=1)
    page_url = "https://watchdive.diveroid.com" + PREVIEW
    original_url = "https://www.prelaunch.com" + PROJECT
    page = page.replace(f'<link rel="canonical" href="{original_url}"', f'<link rel="canonical" href="{page_url}"')
    page = page.replace(f'property="og:url" content="{original_url}"', f'property="og:url" content="{page_url}"')
    page = page.replace('property="og:site_name" content="Prelaunch.com"', f'property="og:site_name" content="{operator}"')

    def update_website(match: re.Match[str]) -> str:
        schema = json.loads(match[1])
        if schema.get("@type") != "WebSite":
            return match[0]
        schema.update(url=page_url, discussionUrl=page_url + "/discussions",
                      publisher={"@type": "Organization", "name": operator})
        return '<script type="application/ld+json">' + json.dumps(schema, ensure_ascii=False) + '</script>'

    page = re.sub(r'<script type="application/ld\+json">(.*?)</script>', update_website, page, flags=re.DOTALL)
    if 'name="robots"' not in page:
        page = page.replace(
            "<head>",
            '<head><meta name="robots" content="noindex, nofollow"/>',
            1,
        )
    script = '<script src="/prelaunch-preview/behavior.js" defer></script>'
    if script not in page:
        page = page.replace("</body>", script + "</body>", 1)
    page = local_preview_images(page)
    if re.search(r'prelaunch\.com|href="/(?:projects|blog|dashboard|auth)/', page, re.I):
        raise ValueError("Unexpected marketplace destination in generated WatchDive HTML")
    return page


def write_manifest(files: dict[str, Path]) -> None:
    lines = ["# Prelaunch preview capture manifest", ""]
    for label, path in files.items():
        lines.append(f"- {label}: `{path.name}` sha256 `{sha256(path)}` bytes {path.stat().st_size}")
    lines.append("")
    lines.append("Generated pages are derived from these captures. The builder does not fetch them again.")
    (SOURCE / "MANIFEST.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    install_assets()
    PAGES.mkdir(parents=True, exist_ok=True)
    inputs = {
        "project": SOURCE / "project.html",
        "reservation": SOURCE / "reservation.html",
        "discussions": SOURCE / "discussions.html",
        "thank-you": SOURCE / "thank-you.html",
        "sign-in": SOURCE / "sign-in.html",
    }
    missing = [str(path) for path in inputs.values() if not path.exists()]
    if missing:
        raise SystemExit("missing captures:\n" + "\n".join(missing))
    (PAGES / "index.html").write_text(
        finish_document(inputs["project"].read_text(encoding="utf-8"), project_faq=True, reservation_offer=False),
        encoding="utf-8",
    )
    (PAGES / "reservation.html").write_text(
        finish_document(inputs["reservation"].read_text(encoding="utf-8"), project_faq=False, reservation_offer=True),
        encoding="utf-8",
    )
    (PAGES / "discussions.html").write_text(
        finish_document(inputs["discussions"].read_text(encoding="utf-8"), project_faq=False, reservation_offer=False, discussions=True),
        encoding="utf-8",
    )
    (PAGES / "thank-you.html").write_text(
        finish_document(inputs["thank-you"].read_text(encoding="utf-8"), project_faq=False, reservation_offer=False),
        encoding="utf-8",
    )
    write_manifest(inputs)
    for name in ["index.html", "reservation.html", "discussions.html", "thank-you.html"]:
        path = PAGES / name
        print(f"{name} {path.stat().st_size}")


if __name__ == "__main__":
    main()
