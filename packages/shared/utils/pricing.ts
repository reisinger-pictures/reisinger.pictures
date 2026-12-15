import { portalLicenseTerms } from "../data/portal-license-terms";
import { roundToPsychologicalValue } from "./index";

// The public website must represent the portal's live settings. The nine
// owner-confirmed fields are imported explicitly into the checked-in snapshot
// (`portal-license-terms.ts`); these constants are DERIVED from it, never
// duplicated. Money arrives in integer cents and is converted here.
const portal = portalLicenseTerms.terms;
const centsToEuro = (cents: string) => Number(cents) / 100;

const config = {
  basePrice: centsToEuro(portal.calc_base_price),
  hourlyRate: centsToEuro(portal.calc_hourly_rate),
  imagesPerHour: {
    indoor: Number(portal.calc_images_per_hour),
    outdoor: Number(portal.calc_outdoor_images_per_hour)
  }
};

export const basePrice = config.basePrice;
export const hourlyRate = config.hourlyRate;
// Student = exactly one third off (portal discount `'33'`, owner-confirmed
// 2026-10-18); friend = 50 %. The package is rounded first, the discount is
// applied to that rounded package, then the result is rounded again.
const studentDiscountMultiplier = 2 / 3;
const friendDiscountMultiplier = 0.5;

// Flex-Tarif (B2C). The 15 included images and the 1.5–2 h session are the
// retained owner offer (2026-10-18) and are NOT portal settings; the portal's
// "extra images" are counted beyond these 15.
const flexBasePrice = centsToEuro(portal.srp_base_price);
export const flexImagesIncluded = 15;
export const flexImagePrice = centsToEuro(portal.srp_extra_image_fee);
export const flexSetupSurcharge = centsToEuro(portal.srp_setup_fee);
export const flexPrivacyBase = centsToEuro(portal.srp_privacy_fee);

// ---------------------------------------------------------------------------
// Configurator arithmetic (shared single source of truth)
//
// The `/preise/` Solid islands delegate to these functions so the website and
// its tests can never drift from one another. Values are owner-confirmed
// against the portal on 2026-10-18.
// ---------------------------------------------------------------------------

export interface StandardPriceInput {
  /** Shooting duration in hours (the public slider works in hours). */
  hours: number;
  images: number;
  location: "indoor" | "outdoor";
  isStudent?: boolean;
  /** Only pass `true` when the friend discount is actually unlocked. */
  isFriend?: boolean;
}

interface PriceBreakdown {
  /** Pre-discount package price (already psychologically rounded). */
  packagePrice: number;
  /** Final price (rounded again only when a discount applied). */
  finalPrice: number;
}

/**
 * Standard tariff price in euros.
 *
 * Mirrors the portal rule (owner-confirmed 2026-10-18): the raw package is
 * psychologically rounded FIRST, the discount is applied to that rounded
 * package, and the discounted result is psychologically rounded again. Without
 * a discount the package price is already final.
 */
export function calculateStandardPrice(input: StandardPriceInput): PriceBreakdown {
  const imagesPerHour = config.imagesPerHour[input.location];
  const rawTotal =
    config.basePrice + input.hours * config.hourlyRate + input.images * (config.hourlyRate / imagesPerHour);
  const packagePrice = roundToPsychologicalValue(rawTotal);

  const multiplier =
    (input.isStudent ? studentDiscountMultiplier : 1) * (input.isFriend ? friendDiscountMultiplier : 1);

  return {
    packagePrice,
    finalPrice: multiplier === 1 ? packagePrice : roundToPsychologicalValue(packagePrice * multiplier)
  };
}

// Legacy share-ticket valuations, kept only so the `/share/` ticket amounts
// stay computed from the current base rates (formerly the derived
// `maxReductionNext` / `maxPriceImage5` exports) instead of hard-coded copy.
function studentSaving(input: StandardPriceInput): number {
  const { packagePrice, finalPrice } = calculateStandardPrice({ ...input, isStudent: true });
  return packagePrice - finalPrice;
}

/** Maximum student-discount saving over the two former n*xt examples. */
export function nextSpecialMaxStudentSaving(): number {
  return Math.max(
    studentSaving({ hours: 1.5, images: 15, location: "indoor" }),
    studentSaving({ hours: 1.5, images: 20, location: "outdoor" })
  );
}

/** Former `image5Indoor` formula, kept only as the share-ticket valuation. */
export function fiveExtraImagesTicketValue(): number {
  return (config.hourlyRate / config.imagesPerHour.indoor) * 5 * 1.5;
}

export interface FlexPriceInput {
  extraImages: number;
  setup: "outdoor" | "outdoor_flash" | "indoor";
  /** The Act & Boudoir online-prohibition option (only offered for `akt`). */
  isPrivacyOption: boolean;
}

/**
 * Flex tariff price in euros.
 *
 * Intended shared rule (owner-confirmed 2026-10-18): the raw sum is
 * psychologically rounded ONCE — on the final total. Setup, extra-image and
 * privacy amounts stay raw; only the sum is rounded (e.g. 164 → 165). With the
 * current 149 € base the plain setup totals are already round (149, 199, 399).
 *
 * Note: the portal's `calculateB2CFlexPrice` currently returns the raw sum
 * WITHOUT this rounding. That is a known portal defect awaiting its own fix —
 * it is not the reference behaviour.
 */
export function calculateFlexPrice(input: FlexPriceInput): number {
  let total = flexBasePrice;
  if (input.setup === "outdoor_flash" || input.setup === "indoor") total += flexSetupSurcharge;
  total += input.extraImages * flexImagePrice;
  if (input.isPrivacyOption) total += flexPrivacyBase;
  return roundToPsychologicalValue(total);
}
