import { resolvePriceTokens } from "./price-display";

/**
 * Central FAQ content model.
 *
 * Every question lives once in the `faqs` collection and is rendered only on
 * the matching offer page (`FaqSection`). The category ids double as the entry
 * ids of the private offers and the sport overview, so a page can render "its"
 * FAQ by its own slug.
 *
 * Answers are a deliberately small Markdown subset (see
 * `rules/20-faq-collection.md`): price tokens, `[label](href)` links and
 * `**bold**`. Everything else is escaped, so content can never inject HTML.
 */

export const FAQ_CATEGORY_IDS = ["beauty", "couples", "akt", "tfp", "personal-branding", "sport"] as const;

export type FaqCategory = (typeof FAQ_CATEGORY_IDS)[number];

export function isFaqCategory(value: string): value is FaqCategory {
  return (FAQ_CATEGORY_IDS as readonly string[]).includes(value);
}

/**
 * Entries sort by their per-category `order`, with the question as a stable
 * tiebreaker for entries that share an order.
 */
export function sortFaqEntries<T extends { data: { order: number; question: string } }>(entries: T[]): T[] {
  return [...entries].sort(
    (a, b) => a.data.order - b.data.order || a.data.question.localeCompare(b.data.question, "de")
  );
}

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;"
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>"]/g, (char) => HTML_ESCAPES[char] ?? char);
}

const markdownLink = /\[([^\]]+)\]\(([^\s)]+)\)/g;

/** Only site-relative paths and absolute http(s) URLs may become anchors. */
function isLinkHref(href: string): boolean {
  // A leading `//` is protocol-relative and would point to another host.
  return /^\/(?!\/)/.test(href) || /^https?:\/\//.test(href);
}

function anchor(href: string, label: string): string {
  return `<a href="${escapeHtml(href)}" class="link link-primary">${label}</a>`;
}

/** `preise`, `preise/` and `preise:` at a word boundary (see rules/20). */
const barePricePath = /\/preise\/?(?=[\s.,;:!?)\]–—]|$)/g;

function renderParagraph(paragraph: string): string {
  // Pull Markdown links out before escaping so their labels are escaped once
  // and their targets never get linkified a second time by the bare-path rule.
  // Private-use sentinels survive HTML escaping and match no Markdown syntax.
  const links: string[] = [];
  const withPlaceholders = paragraph.replace(markdownLink, (match, label: string, href: string) => {
    if (!isLinkHref(href)) return match;
    links.push(anchor(href, escapeHtml(label)));
    return `\uE000${links.length - 1}\uE001`;
  });

  const rendered = escapeHtml(withPlaceholders)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(barePricePath, () => anchor("/preise/", "/preise/"))
    .replace(/\uE000(\d+)\uE001/g, (_, index: string) => links[Number(index)] ?? "");

  return `<p class="m-0">${rendered}</p>`;
}

/**
 * Render one answer (Markdown subset) to HTML for the visible FAQ list.
 * Blank lines separate paragraphs; every paragraph becomes `<p class="m-0">`.
 */
export function renderFaqAnswer(answer: string): string {
  const text = resolvePriceTokens(answer.trim());

  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s*\n\s*/g, " ").trim())
    .filter((paragraph) => paragraph.length > 0)
    .map(renderParagraph)
    .join("\n");
}

/** Plain text of an answer for JSON-LD: tokens resolved, no Markdown syntax. */
export function faqAnswerText(answer: string): string {
  return resolvePriceTokens(answer)
    .replace(markdownLink, "$1")
    .replace(/\*\*/g, "")
    // Collapse formatting whitespace but keep the non-breaking space inside
    // formatted amounts, so structured data matches the visible price.
    .replace(/[ \t\r\n\f\v]+/g, " ")
    .trim();
}
