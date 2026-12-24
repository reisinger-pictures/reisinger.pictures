import { formatExactPrice } from "@reisinger/shared/utils";
import { calculateFlexPrice, calculateStandardPrice, type FlexPriceInput } from "@reisinger/shared/utils/pricing";

import {
  flexEntry,
  flexEntryPrice,
  personalBrandingExamplePrice,
  standardExample,
  standardExamplePrice
} from "./homepage";

/**
 * Display layer for prices that appear in editorial copy and FAQ answers.
 *
 * All amounts come from the central pricing functions in
 * `packages/shared/utils/pricing.ts`. Nothing here stores a euro literal: the
 * same configurations as the homepage example are reused so that body copy,
 * FAQs, JSON-LD and the calculator can never drift apart.
 *
 * `Price.tsx` renders these values for MDX prose; `resolvePriceTokens`
 * resolves them inside the plain-string answers of the `faqs` collection
 * (`rules/20-faq-collection.md`), including the text emitted into FAQPage JSON-LD.
 */

export type PricingLocation = "indoor" | "outdoor";

/** Formatted Standard price for a given configuration. */
export function formatStandardPrice(
  hours: number = standardExample.hours,
  images: number = standardExample.images,
  location: PricingLocation = standardExample.location
): string {
  return formatExactPrice(calculateStandardPrice({ hours, images, location }).finalPrice);
}

/** Formatted Flex entry price (private creative sessions, website only). */
export function formatFlexPrice(
  setup: FlexPriceInput["setup"] = flexEntry.setup,
  extraImages: number = flexEntry.extraImages,
  isPrivacyOption: boolean = flexEntry.isPrivacyOption
): string {
  return formatExactPrice(calculateFlexPrice({ setup, extraImages, isPrivacyOption }));
}

/**
 * Tokens usable inside FAQ answer strings. Each resolver delegates to the
 * shared pricing helpers (and, for the two advertised examples, to the exact
 * same homepage functions), never to a literal.
 */
export const priceTokenResolvers: Record<string, () => string> = {
  "price:standard:richtwert": standardExamplePrice,
  "price:standard:personal-branding": personalBrandingExamplePrice,
  "price:flex:ab": flexEntryPrice
};

/**
 * Replace `{{price:...}}` placeholders in a plain-text FAQ answer with the
 * currently calculated amount. Unknown tokens fail loudly so a typo can never
 * ship as visible `{{...}}` text or into structured data.
 */
export function resolvePriceTokens(text: string): string {
  return text.replace(/\{\{([^}]+)\}\}/g, (match, token: string) => {
    const resolver = priceTokenResolvers[token.trim()];
    if (!resolver) {
      throw new Error(`Unbekannter Preis-Token: ${match}`);
    }
    return resolver();
  });
}
