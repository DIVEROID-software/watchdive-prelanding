#!/usr/bin/env python3
"""Build the additive /prelaunch-preview pages from captured Prelaunch HTML.

The captures are the inputs. This script does not contact Prelaunch, Stripe,
Cognito, or the WatchDive CRM. Re-running it rewrites only the preview pages,
CSS, and fonts.
"""

from __future__ import annotations

import hashlib
import html
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src/lib/prelaunchPreview/source"
PAGES = ROOT / "src/lib/prelaunchPreview/pages"
PUBLIC = ROOT / "public/prelaunch-preview"
CSS_DIR = PUBLIC / "css"
FONT_DIR = PUBLIC / "media"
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
        "The battery is designed to last up to 2 years or 500+ dives.<div>When it needs replacing, an authorized WatchDive service center can replace it to help preserve the housing’s waterproof integrity.</div>",
    ),
    (
        "What warranty does WatchDive include?",
        "WatchDive includes a 2-year warranty covering product defects. The battery is covered for 2 years or 1,000 dives, whichever comes first. If the battery runs out before either limit is reached, it will be replaced free of charge.",
    ),
]

RESERVATION_FAQ = {
    "What is the reservation deposit?": "By leaving a small deposit (typically 1-5% of the product's price), you reserve the right to buy this product at a discount if it launches.\nThis is a binding agreement between you and the product creator, held by Prelaunch.com until successful delivery and protected at all times by the Prelaunch Refund Guarantee.",
    "When can I get my product?": "During a Prelaunch, product creators offer you the lowest ever exclusive price when you reserve. This is not yet a full purchase, and it's up to you to cancel or proceed with the purchase later.\nProduct launch and delivery timelines are somewhat unpredictable. Where possible, creators offer estimates. And if you don't receive the product within 2 years, you'll get a full automatic refund.",
    "How can I claim a refund?": 'Claiming a refund is easy. Just email <a href="mailto:support@prelaunch.com"><u>support@prelaunch.com</u></a> from the email you used to reserve the discount. Remember to mention which product you\'d like to get a refund for. We\'ll process it on the same day, no questions asked!',
    "Where can I get more information about this product?": "For any questions regarding the product, feel free to ask on the product's discussions tab (access it via the tab underneath the main image). This is where the Creator and the Prelaunch Community hang out.",
}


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


def strip_element_by_id(page: str, element_id: str) -> str:
    needle = f'id="{element_id}"'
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

    Product photos, the hero GIF, and every other image stay on their
    original URLs. The header is white, so this uses the color wordmark.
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
    # Login, register, and comment actions stay on the official Prelaunch flow.
    page = re.sub(
        r'href="(/(?:dashboard/sign-in|auth/redirect)[^"]*)"',
        r'href="https://www.prelaunch.com\1"',
        page,
    )

    def externalize(match: re.Match[str]) -> str:
        href = match.group(1)
        if href.startswith(PREVIEW):
            return match.group(0)
        if href.startswith(("/projects", "/blog", "/dashboard", "/auth")):
            return f'href="https://www.prelaunch.com{html.escape(href, quote=True)}"'
        return match.group(0)

    page = re.sub(r'href="(/[^"]*)"', externalize, page)
    page = page.replace('href="/"', f'href="{PREVIEW}"')
    page = page.replace(">Discussions</a>", '>Discussions<span class="ml-2 inline-flex">(5)</span></a>')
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


def format_reservation_answer(answer: str) -> str:
    if "<" in answer:
        return answer
    parts = [html.escape(part.strip()) for part in answer.split("\n") if part.strip()]
    return "".join(f"<p>{part}</p>" for part in parts)


def inject_reservation_faq(page: str) -> str:
    def replace(match: re.Match[str]) -> str:
        question = match.group(1)
        answer = RESERVATION_FAQ.get(question)
        if not answer or "data-wd-faq-answer" in match.group(0):
            return match.group(0)
        panel = (
            '<div data-wd-faq-answer hidden class="pb-4 text-sm leading-relaxed text-zinc-600">'
            f"{format_reservation_answer(answer)}</div>"
        )
        return match.group(0) + panel

    return re.sub(
        r'<button class="flex w-full items-center justify-between[^"]*"><span>(.*?)</span>[\s\S]*?</button>',
        replace,
        page,
    )


def install_assets() -> None:
    CSS_DIR.mkdir(parents=True, exist_ok=True)
    FONT_DIR.mkdir(parents=True, exist_ok=True)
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
        destination = FONT_DIR / name
        if destination.exists() and destination.stat().st_size > 0:
            continue
        urllib.request.urlretrieve("https://www.prelaunch.com" + url, destination)


def strip_typeform_shell(page: str) -> str:
    """The captured popup shell has no Typeform script, so it only dims the page."""
    start = page.find('<div class="tf-v1-popup"')
    if start < 0:
        return page
    end = page.find("</body>", start)
    if end < 0:
        return page
    return page[:start] + page[end:]


def finish_document(page: str, *, project_faq: bool, reservation_faq: bool) -> str:
    page = strip_element_by_id(page, "CybotCookiebotDialog")
    page = strip_scripts(page)
    page = strip_typeform_shell(page)
    page = rewrite_assets(page)
    page = rewrite_links(page)
    page = re.sub(
        r"<footer\b[^>]*>.*?</footer>",
        '<footer class="border-t bg-zinc-50 mt-16">'
        '<nav aria-label="Legal" class="mx-auto flex max-w-[1200px] flex-wrap gap-4 px-5 py-6 text-sm">'
        '<a href="/terms">Terms of Service</a><a href="/privacy">Privacy Policy</a>'
        '</nav></footer>',
        page, flags=re.DOTALL,
    )
    if project_faq:
        page = inject_project_faq(page)
    if reservation_faq:
        page = inject_reservation_faq(page)
    if 'name="robots"' not in page:
        page = page.replace(
            "<head>",
            '<head><meta name="robots" content="noindex, nofollow"/>',
            1,
        )
    script = '<script src="/prelaunch-preview/behavior.js" defer></script>'
    if script not in page:
        page = page.replace("</body>", script + "</body>", 1)
    return page


def build_sign_in(source: Path) -> str:
    page = source.read_text(encoding="utf-8")
    page = strip_scripts(page)
    page = re.sub(r'<input\b[^>]*name="_csrf"[^>]*>', "", page)
    page = re.sub(r"\saction=\"[^\"]*\"", "", page)
    page = re.sub(r'\smethod="POST"', "", page)
    page = re.sub(r"\sonsubmit=\"[^\"]*\"", "", page)
    page = re.sub(r"\sonclick=\"[^\"]*\"", "", page)
    page = page.replace('name="cognitoSignInForm"', 'data-wd-signin="true" autocomplete="off"')
    page = page.replace('name="username"', 'autocomplete="off"')
    page = page.replace('name="password"', 'autocomplete="off"')
    page = page.replace('name="cognitoAsfData"', 'disabled')
    page = re.sub(r'href="/(?:forgotPassword|signup)\?[^"]*"', 'href="#preview-account" data-wd-no-account="true"', page)
    page = re.sub(
        r'(<button name="googleSignUpButton")',
        r'\1 type="button" data-wd-no-account="true"',
        page,
    )
    page = re.sub(
        r'(<button name="facebookSignUpButton")',
        r'\1 type="button" data-wd-no-account="true"',
        page,
    )
    note = (
        '<p data-wd-preview-note hidden tabindex="-1" role="note" '
        'style="margin:16px auto;max-width:720px;padding:12px 16px;border:1px solid #cbd5e1;'
        'background:#fff;color:#18181b;font:16px/1.45 system-ui,sans-serif">'
        "This preview does not create an account or send what you type.</p>"
    )
    page = page.replace("<body", note + "<body", 1) if "<body" in page else note + page
    # The note must be inside the body.
    page = page.replace(note + "<body", "<body", 1)
    page = page.replace("<body spellcheck=\"false\">", "<body spellcheck=\"false\">" + note, 1)
    if 'name="robots"' not in page:
        page = page.replace("<head>", '<head><meta name="robots" content="noindex, nofollow"/>', 1)
    script = '<script src="/prelaunch-preview/behavior.js" defer></script>'
    if "</body>" in page and script not in page:
        page = page.replace("</body>", script + "</body>", 1)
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
        finish_document(inputs["project"].read_text(encoding="utf-8"), project_faq=True, reservation_faq=False),
        encoding="utf-8",
    )
    (PAGES / "reservation.html").write_text(
        finish_document(inputs["reservation"].read_text(encoding="utf-8"), project_faq=False, reservation_faq=True),
        encoding="utf-8",
    )
    (PAGES / "discussions.html").write_text(
        finish_document(inputs["discussions"].read_text(encoding="utf-8"), project_faq=False, reservation_faq=False),
        encoding="utf-8",
    )
    (PAGES / "thank-you.html").write_text(
        finish_document(inputs["thank-you"].read_text(encoding="utf-8"), project_faq=False, reservation_faq=False),
        encoding="utf-8",
    )
    (PAGES / "sign-in.html").write_text(build_sign_in(inputs["sign-in"]), encoding="utf-8")
    write_manifest(inputs)
    for name in ["index.html", "reservation.html", "discussions.html", "thank-you.html", "sign-in.html"]:
        path = PAGES / name
        print(f"{name} {path.stat().st_size}")


if __name__ == "__main__":
    main()
