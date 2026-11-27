import { describe, expect, it } from "vitest";

import { FAQ_CATEGORY_IDS, faqAnswerText, isFaqCategory, renderFaqAnswer, sortFaqEntries } from "./faq";
import { formatFlexPrice, formatStandardPrice } from "./price-display";

describe("FAQ answer rendering", () => {
  it("resolves price tokens before rendering", () => {
    const html = renderFaqAnswer("Richtwert {{price:standard:richtwert}}, Flex ab {{price:flex:ab}}.");
    expect(html).toBe(`<p class="m-0">Richtwert ${formatStandardPrice()}, Flex ab ${formatFlexPrice()}.</p>`);
    expect(html).not.toContain("{{");
  });

  it("converts Markdown links into primary-styled anchors", () => {
    expect(renderFaqAnswer("Preis im [Konfigurator](/preise/).")).toBe(
      '<p class="m-0">Preis im <a href="/preise/" class="link link-primary">Konfigurator</a>.</p>'
    );
    expect(renderFaqAnswer("Mehr auf [Preise](https://reisinger.pictures/preise/).")).toBe(
      '<p class="m-0">Mehr auf <a href="https://reisinger.pictures/preise/" class="link link-primary">Preise</a>.</p>'
    );
  });

  it("keeps protocol-relative link targets as text", () => {
    expect(renderFaqAnswer("Siehe [extern](//evil.example/x).")).toBe(
      '<p class="m-0">Siehe [extern](//evil.example/x).</p>'
    );
  });

  it("linkifies a bare price path with and without trailing slash", () => {
    const linkified = '<a href="/preise/" class="link link-primary">/preise/</a>';
    expect(renderFaqAnswer("Der Preis steht auf /preise/.")).toBe(`<p class="m-0">Der Preis steht auf ${linkified}.</p>`);
    expect(renderFaqAnswer("Als Orientierung dienen die Preise unter /preise: der Richtwert.")).toBe(
      `<p class="m-0">Als Orientierung dienen die Preise unter ${linkified}: der Richtwert.</p>`
    );
  });

  it("escapes HTML in answers instead of emitting it", () => {
    const html = renderFaqAnswer('<script>alert("x")</script> & <b>fett</b>');
    expect(html).toBe(
      '<p class="m-0">&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &lt;b&gt;fett&lt;/b&gt;</p>'
    );
  });

  it("converts bold and keeps non-link Markdown targets as text", () => {
    expect(renderFaqAnswer("Das ist **wichtig**.")).toBe('<p class="m-0">Das ist <strong>wichtig</strong>.</p>');
    expect(renderFaqAnswer("Schreib an [mich](mailto:florian@reisinger.pictures).")).toBe(
      '<p class="m-0">Schreib an [mich](mailto:florian@reisinger.pictures).</p>'
    );
  });

  it("renders blank-line separated paragraphs as separate paragraphs", () => {
    const html = renderFaqAnswer("Erster Absatz.\n\nZweiter Absatz.");
    expect(html).toBe('<p class="m-0">Erster Absatz.</p>\n<p class="m-0">Zweiter Absatz.</p>');
  });

  it("returns an empty string for an empty answer", () => {
    expect(renderFaqAnswer("   ")).toBe("");
  });
});

describe("FAQ plain text", () => {
  it("resolves tokens and strips Markdown for JSON-LD", () => {
    const text = faqAnswerText(
      "Der Preis im [Konfigurator](/preise/) liegt bei {{price:standard:richtwert}}.\n\nDas ist **wichtig**."
    );
    expect(text).toBe(`Der Preis im Konfigurator liegt bei ${formatStandardPrice()}. Das ist wichtig.`);
  });

  it("linkifies nothing and keeps a bare path readable as text", () => {
    expect(faqAnswerText("Alle Preise auf /preise/.")).toBe("Alle Preise auf /preise/.");
  });
});

describe("FAQ categories", () => {
  it("accepts every declared id and rejects everything else", () => {
    for (const id of FAQ_CATEGORY_IDS) expect(isFaqCategory(id)).toBe(true);
    for (const value of ["", "Beauty", "sport/lask", "personalbranding", "faq"]) {
      expect(isFaqCategory(value)).toBe(false);
    }
  });

  it("sorts entries by order and uses the question as tiebreaker", () => {
    const sorted = sortFaqEntries([
      { data: { order: 2, question: "B" } },
      { data: { order: 1, question: "C" } },
      { data: { order: 1, question: "A" } }
    ]);
    expect(sorted.map((entry) => entry.data.question)).toEqual(["A", "C", "B"]);
  });
});
