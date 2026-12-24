import imageHosts from "../../image-hosts.json" with { type: "json" };

// The production image CDN is split across one Cloudflare Pages project per
// hash prefix (see image-hosts.json and docs/plans/image-hosting-split.md).
// An explicit PUBLIC_IMAGE_CDN_URL override (preview/staging) serves all
// variants from that base URL and disables the split, matching astro.config.mjs.
const explicitBaseUrl = import.meta.env.PUBLIC_IMAGE_CDN_URL ?? undefined;

const hostByPrefix = Object.values(imageHosts.groups as Record<string, { prefixes: string[]; host: string }>)
  .flatMap(group => group.prefixes.map(prefix => [prefix, group.host] as const))
  .sort((left, right) => right[0].length - left[0].length);

/**
 * Resolve the CDN origin for a variant file path (`<2hex>/<hash>_<width>.<ext>`).
 * Longest prefix wins. Unknown prefixes are an error: there is no fallback host.
 */
export function imageBaseUrl(file: string): string {
  if (explicitBaseUrl) return explicitBaseUrl;
  if (!import.meta.env.PROD) return "/imagedist";
  const match = hostByPrefix.find(([prefix]) => file.startsWith(prefix));
  if (!match) throw new Error(`image-config: no image host group for variant "${file}"`);
  return `https://${match[1]}`;
}

export function imageUrl(file: string): string {
  return `${imageBaseUrl(file)}/${file}`;
}
