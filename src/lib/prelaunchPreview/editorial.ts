import { parse, parseFragment, serialize, type DefaultTreeAdapterTypes } from "parse5";
import ko from "./translations/ko.ts";
import ja from "./translations/ja.ts";
import zhTW from "./translations/zh-TW.ts";
import { eastAsianForms, isEastAsianLocale } from "./translations/eastAsia.ts";
import fr from "./translations/fr.ts";
import it from "./translations/it.ts";
import es from "./translations/es.ts";
import { applySignupCopy } from "./copy.ts";
import type { PreviewLocale } from "./locale.ts";
import type { PrelaunchPreviewPage } from "./paths.ts";

type Language = Exclude<PreviewLocale, "en">;
type Element = DefaultTreeAdapterTypes.Element;
const dictionaries: Record<Language, Record<string, string>> = { fr, it, es, ko, ja, "zh-TW": zhTW };
const translatedAttributes = new Set(["alt", "title", "aria-label", "placeholder"]);
const boardMessages = [
  "Load more questions", "No public questions yet.", "Questions could not be loaded.", "Try again",
  "Enter your question.", "Posting…", "Please wait 30 seconds before posting another question.",
  "Your question is public.", "We could not confirm your post. Please try again.",
];

function translate(value: string, language: Language): string {
  const key = value.trim().replace(/\s+/g, " ");
  const dictionary = dictionaries[language];
  return Object.hasOwn(dictionary, key)
    ? value.replace(/\S[\s\S]*\S|\S/, () => dictionary[key])
    : value;
}

function setAttribute(node: Element, name: string, value: string) {
  const existing = node.attrs.find(attr => attr.name === name);
  if (existing) existing.value = value;
  else node.attrs.push({ name, value });
}

// The original battery illustration has an English badge baked into the photograph.
const batteryCaption = {
  "ko": eastAsianForms["ko"].labels.batteryCaption,
  "ja": eastAsianForms["ja"].labels.batteryCaption,
  "zh-TW": eastAsianForms["zh-TW"].labels.batteryCaption,
  fr: "Autonomie testée par le fabricant · 1 000 plongées",
  it: "Autonomia verificata dal produttore · 1.000 immersioni",
  es: "Autonomía probada por el fabricante · 1.000 inmersiones",
};
const batteryAlt = {
  "ko": eastAsianForms["ko"].labels.batteryAlt,
  "ja": eastAsianForms["ja"].labels.batteryAlt,
  "zh-TW": eastAsianForms["zh-TW"].labels.batteryAlt,
  fr: "Boîtier WatchDive noir", it: "Custodia WatchDive nera", es: "Carcasa WatchDive negra",
};

function localizeTree(node: DefaultTreeAdapterTypes.Node, language: Language) {
  if ("value" in node) {
    node.value = translate(node.value, language);
    return;
  }
  if ("tagName" in node) {
    if (node.tagName === "script" && node.attrs.some(a => a.name === "type" && a.value === "application/ld+json")) {
      const text = node.childNodes[0];
      if (text && "value" in text) {
        const metadata = JSON.parse(text.value);
        metadata.name = translate(metadata.name, language);
        metadata.description = translate(metadata.description, language);
        metadata.inLanguage = language;
        metadata.url += "?lang=" + language;
        metadata.discussionUrl += "?lang=" + language;
        text.value = JSON.stringify(metadata).replaceAll("<", "\\u003c");
      }
      return;
    }
    if (["script", "style", "svg"].includes(node.tagName)) return;
    if (node.tagName === "meta" && node.attrs.some(a => a.name === "property" && a.value === "og:url")) {
      const content = node.attrs.find(a => a.name === "content");
      if (content) content.value += "?lang=" + language;
    }
    if (node.tagName === "html" || node.tagName === "iframe") setAttribute(node, "lang", language);
    for (const attr of node.attrs) {
      if (translatedAttributes.has(attr.name) || (node.tagName === "meta" && attr.name === "content")) {
        attr.value = translate(attr.value, language);
      } else if (node.tagName === "iframe" && attr.name === "srcdoc") {
        const frame = parse(attr.value);
        localizeTree(frame, language);
        attr.value = serialize(frame);
      } else if (attr.name === "id" && attr.value === "question-form") {
        const messages = Object.fromEntries(boardMessages.map(key => [key, translate(key, language)]));
        setAttribute(node, "data-messages", JSON.stringify(messages));
      }
    }
    if (node.tagName === "figure" && node.attrs.some(a => a.value === "wd-battery__visual")) {
      const contents = parseFragment(node, `<img width="600" height="580" loading="lazy" src="/prelaunch-preview/media/watchdive-black.webp" alt="${batteryAlt[language]}"><figcaption style="text-align:center">${batteryCaption[language]}</figcaption>`, {});
      setAttribute(node, "style", "flex-direction:column;align-items:center");
      node.childNodes = contents.childNodes;
      for (const child of node.childNodes) child.parentNode = node;
    }
  }
  if ("childNodes" in node) for (const child of node.childNodes) localizeTree(child, language);
}

export function applyPreviewCopy(html: string, locale: PreviewLocale, page: Exclude<PrelaunchPreviewPage, "sign-in">) {
  const base = applySignupCopy(html, locale, page)
    .replace(/aria-label="View image (\d+)"/g, 'data-wd-image="$1" aria-label="View image $1"')
    .replace(">Let Us Know</button>", " data-wd-discussion-cta>Let Us Know</button>");
  if (locale === "en") return base;
  const document = parse(base);
  if (isEastAsianLocale(locale)) {
    const root = document.childNodes.find(node => "tagName" in node && node.tagName === "html");
    if (root && "tagName" in root) setAttribute(root, "data-wd-ui", JSON.stringify(eastAsianForms[locale].browserCopy));
  }
  localizeTree(document, locale);
  return serialize(document);
}
