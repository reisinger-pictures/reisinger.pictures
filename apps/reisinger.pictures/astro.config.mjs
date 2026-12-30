import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import solidJs from "@astrojs/solid-js";
import astroImageCdn from "@all-the.rest/astro-image-cdn";
import { createLoopbackDevIntegration } from "@all-the.rest/astro-visual-cms/integration";
import editorConfig from "./avcms-editor.json" with { type: "json" };
import imageCdnOptions from "./image-cdn-options.json" with { type: "json" };
import imageHosts from "./image-hosts.json" with { type: "json" };
import imageMetaPlugin from "./vite-plugin-image-meta.mjs";
import containerSizesPlugin from "./vite-plugin-container-sizes.mjs";

// Single source of truth for the image pipeline: the prebuild script
// (packages/tools/scripts/process-images.mjs) reads the same file, so the
// fingerprints written to .imagedist cannot drift from the integration's.
const SITE_URL = "https://reisinger.pictures";
const { dangerouslyProcessSVG, ...astroImageCdnOptions } = imageCdnOptions;
const imageCdnBaseUrl = process.env.PUBLIC_IMAGE_CDN_URL || SITE_URL;

const imageHostGroups = Object.values(imageHosts.groups);
const missingHashPrefixes = Array.from(
  { length: 256 },
  (_, index) => index.toString(16).padStart(2, "0")
).filter(prefix => !imageHostGroups.some(group => group.prefixes.some(groupPrefix => prefix.startsWith(groupPrefix))));

if (missingHashPrefixes.length > 0) {
  throw new Error(`image-hosts.json has no host group for hash prefixes: ${missingHashPrefixes.join(", ")}`);
}

// https://astro.build/config
export default defineConfig({
  image: {
    dangerouslyProcessSVG
  },
  // DELIBERATELY DUPLICATED with `public/_redirects` → `dist/_redirects`:
  // both point to the same target. Cloudflare's server-side 302 takes
  // precedence in production; this Astro redirect is the fallback for
  // dev/preview and migration (a static meta-refresh, not an HTTP 302).
  // Keep both targets in sync. Owner decision 2026-12-24.
  // Legacy redirects (/live, /privat/preise, /tfp/resident-model) were removed
  // on 2026-12-24 because they are no longer needed.
  redirects: {
    "/preise/friends": "/preise/?tarif=flex&code=friend&friend=true"
  },
  site: SITE_URL,
  cacheDir: "./.cache",
  // Unpublished originals are for the local editor preview only.
  server: { host: "127.0.0.1" },
  devToolbar: {
    enabled: false
  },
  build: {
    concurrency: 4
  },
  vite: {
    cacheDir: ".cache/.vite",
    // The editor preview expects the dev server on exactly 127.0.0.1:4321
    // (avcms-editor.json `sitePort`). Without `strictPort`, Vite silently moves
    // to the next free port — potentially 4323, which the editor occupies.
    server: {
      strictPort: true
    },
    plugins: [containerSizesPlugin(), tailwindcss(), imageMetaPlugin()],
    optimizeDeps: {
      include: [
        "astro/virtual-modules/transitions-router.js",
        "astro/virtual-modules/transitions-types.js",
        "astro/virtual-modules/transitions-events.js",
        "astro/virtual-modules/transitions-swap-functions.js",
        "photoswipe/lightbox",
        "photoswipe"
      ]
    }
  },
  integrations: [mdx(), solidJs(), astroImageCdn({
    baseUrl: imageCdnBaseUrl,
    // Split image hosting: image-hosts.json maps each hash prefix to its CDN
    // host and is shared with the deploy scripts (packages/tools/scripts).
    // Every two-character hash prefix is covered, so generated variants never
    // use the required baseUrl above. An explicit PUBLIC_IMAGE_CDN_URL
    // override (preview/staging) serves everything from that one base URL.
    ...(imageCdnBaseUrl === SITE_URL
      ? {
          baseUrlGroups: imageHostGroups.map(({ prefixes, host }) => ({
            prefixes,
            baseUrl: `https://${host}`
          }))
        }
      : {}),
    ...astroImageCdnOptions
  }), sitemap({
    serialize(item) {
      // Prioritize key pages for crawlers.
      if (!item.url.endsWith("/")) return item;
      const path = new URL(item.url).pathname;
      if (path === "/") item.priority = 1.0;
      else if (path === "/personal-branding/" || path === "/eventfotografie/") item.priority = 0.9;
      else if (path.startsWith("/shootings/")) item.priority = 0.8;
      else if (path.startsWith("/portfolio/")) item.priority = 0.7;
      else if (path.startsWith("/tfp/") || path.startsWith("/testimonials/")) item.priority = 0.7;
      else if (path === "/preise/" || path === "/ueber-mich/") item.priority = 0.8;
      else if (path === "/portal/") item.priority = 0.7;
      else if (path === "/impressum/" || path === "/dsb/") item.priority = 0.3;
      return item;
    }
  }),
  // Dev-only visual editor boundary: the integration registers its bridge and
  // toolbar (when the Astro dev toolbar is enabled) only for `astro dev`, never
  // for build/preview. The route catalog is shared with the standalone editor
  // server in `avcms-editor.json` so both halves stay in sync. See
  // rules/16-astro-visual-cms.md.
  createLoopbackDevIntegration({
    editorPort: editorConfig.port,
    previewRoutes: editorConfig.previewRoutes
  })]
});
