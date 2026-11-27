import { formatExactPrice } from "@reisinger/shared/utils";
import { calculateFlexPrice, calculateStandardPrice } from "@reisinger/shared/utils/pricing";
import { describe, expect, it } from "vitest";

import { flexEntry, standardExample } from "./homepage";
import { formatFlexPrice, formatStandardPrice, priceTokenResolvers, resolvePriceTokens } from "./price-display";

describe("price display", () => {
  it("derives both advertised amounts from the shared pricing functions", () => {
    expect(formatStandardPrice()).toBe(formatExactPrice(calculateStandardPrice(standardExample).finalPrice));
    expect(formatFlexPrice()).toBe(formatExactPrice(calculateFlexPrice(flexEntry)));
  });

  it("resolves FAQ price tokens to the calculator amounts", () => {
    const text = "Richtwert {{price:standard:richtwert}} für eine Stunde, Flex ab {{price:flex:ab}}.";
    expect(resolvePriceTokens(text)).toBe(
      `Richtwert ${formatStandardPrice()} für eine Stunde, Flex ab ${formatFlexPrice()}.`
    );
  });

  it("keeps every registered token resolvable", () => {
    for (const token of Object.keys(priceTokenResolvers)) {
      expect(resolvePriceTokens(`{{${token}}}`)).toMatch(/€/);
    }
  });

  it("fails loudly on an unknown token instead of shipping placeholder text", () => {
    expect(() => resolvePriceTokens("{{price:typo}}")).toThrow(/Unbekannter Preis-Token/);
  });
});
