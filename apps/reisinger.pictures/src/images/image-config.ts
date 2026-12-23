import imageHosts from "../../image-hosts.json" with { type: "json" };

// The production image CDN is split across one Cloudflare Pages project per
// hash prefix (see image-hosts.json and docs/plans/image-hosting-split.md).
// An explicit PUBLIC_IMAGE_CDN_URL pointing anywhere else (preview/staging)
// disables the split, matching astro.config.mjs.
const PRODUCTION_IMAGE_CDN_URL = "https://images.reisinger.pictures";
const configuredBaseUrl = import.meta.env.PUBLIC_IMAGE_CDN_URL ?? "/imagedist";

export const IMAGE_BASE_URL = configuredBaseUrl;

const hostByPrefix = Object.values(imageHosts.groups as Record<string, { prefixes: string[]; host: string }>)
  .flatMap(group => group.prefixes.map(prefix => [prefix, group.host] as const))
  .sort((left, right) => right[0].length - left[0].length);

/**
 * Resolve the CDN origin for a variant file path (`<2hex>/<hash>_<width>.<ext>`).
 * Longest prefix wins; the configured base URL is the fallback.
 */
export function imageBaseUrl(file: string): string {
  if (configuredBaseUrl !== PRODUCTION_IMAGE_CDN_URL) return configuredBaseUrl;
  const match = hostByPrefix.find(([prefix]) => file.startsWith(prefix));
  return match ? `https://${match[1]}` : configuredBaseUrl;
}

export function imageUrl(file: string): string {
  return `${imageBaseUrl(file)}/${file}`;
}
