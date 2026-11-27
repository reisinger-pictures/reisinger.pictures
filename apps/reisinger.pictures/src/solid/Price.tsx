import { formatFlexPrice, formatStandardPrice, type PricingLocation } from "../data/price-display";

export type PriceProps = {
  tariff?: "standard" | "flex";
  /** Standard: shooting duration in hours (defaults to the published example). */
  hours?: number;
  /** Standard: number of edited images (defaults to the published example). */
  images?: number;
  /** Standard: indoor (6 images/h) or outdoor (8 images/h). */
  location?: PricingLocation;
  /** Flex: setup of the session. */
  setup?: "outdoor" | "outdoor_flash" | "indoor";
  /** Flex: images beyond the included 15. */
  extraImages?: number;
  /** Flex: Act & Boudoir online-prohibition option. */
  isPrivacyOption?: boolean;
};

/**
 * Inline price display for editorial copy.
 *
 * Amounts are derived from `packages/shared/utils/pricing.ts`, which reads the
 * portal terms snapshot imported live on every build (`prebuild`). This is the
 * same calculation path as the `/preise/` Solid calculators, so a portal price
 * change flows into body copy and FAQs without touching any content file.
 *
 * No client directive is used: the component is server-rendered into the static
 * HTML and ships no JavaScript. Only interactive calculators are hydrated.
 */
export default function Price(props: PriceProps) {
  const price = () =>
    props.tariff === "flex"
      ? formatFlexPrice(props.setup, props.extraImages, props.isPrivacyOption)
      : formatStandardPrice(props.hours, props.images, props.location);

  return <span class="whitespace-nowrap">{price()}</span>;
}
