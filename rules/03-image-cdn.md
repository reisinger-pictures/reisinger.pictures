# Regel 03 – Bild-CDN (Cloudflare Pages)

## Kontext
Bilder werden im Astro-Build nach `.imagedist/` geschrieben und über 16
hash-präfix-getrennte Cloudflare-Pages-Projekte ausgeliefert: `image-hosts.json` ordnet jeden
Zwei-Zeichen-Präfix einer Gruppe (`<x>.images.reisinger.pictures`, Projekt `reisinger-images-<x>`)
zu; `astro.config.mjs` gibt die Gruppen via `baseUrlGroups` an `@all-the.rest/astro-image-cdn`,
`src/images/image-config.ts` löst sie für `resolveCdnImage()` auf. Jeder Hex-Präfix ist einer
Gruppe zugeordnet; der Build bricht ab, wenn eine Gruppe fehlt. `image-config.ts` wirft bei
unbekanntem Präfix statt auf einen anderen Host zurückzufallen. Die `baseUrl` der Integration
ist die Website-Origin (`https://reisinger.pictures`, Pflichtfeld der Library) und wird für
keine Varianten-URL verwendet; ein explizites `PUBLIC_IMAGE_CDN_URL` (Preview/Staging) schaltet
die Gruppen auf diese eine Basis-URL um, im Dev-Server kommen die Bilder aus `/imagedist`.
Deployment über `apps/reisinger.pictures/scripts/deploy-pages.sh` (`pnpm run deploy`): geänderte
Bildgruppen vor der Website, lokaler Zustand `.imagecache/pages-hosts.json`. Es gibt keinen
VPS- oder Legacy-Host-Fallback.

## Geltungsregeln
- **Formate & Qualität:** `image-cdn-options.json` erzeugt pro Breite **AVIF zuerst
  und WebP danach** (`formats: ["avif", "webp"]`, `quality: 80`). `ResponsiveImage.astro`
  delegiert das `<picture>` an `CdnImage` aus `@all-the.rest/astro-image-cdn`
  (≥ 0.5.1): AVIF-`<source>`, dann WebP-`<source>`, dann `<img>` als WebP-Fallback.
  Attribute (`class`, `loading`, `decoding`, `data-*`) reicht `CdnImage` an das
  `<img>` weiter, Layout-Klassen an das `<picture>` via `pictureClass="contents"`.
  Breiten, Formate, Qualität und Efforts kommen ausschließlich aus
  `image-cdn-options.json`; die Integration stellt sie als `imageConfig.service.config`
  bereit. `ResponsiveImage` hat deshalb keinen `widths`-Prop und keine eigene
  srcset-/Varianten-Logik; direkte `getImage`-Aufrufe für Raster/SVG gibt es im
  Projekt nicht mehr. `resolveCdnImage()` bleibt bewusst bei WebP (Social-Meta und
  andere Verbraucher ohne `<picture>`).
  q75 erzeugte bei dunklen Gradienten sichtbares Banding; q80 behebt das.
  **Gemessener Preis:** die Bibliothek nutzt eine globale Qualität für beide
  Formate; AVIF q80 ist bei Fotos im Mittel ~1,65× größer als WebP q80. Da der
  Browser die erste supported Quelle nimmt, läuft der Hauptpfad über die
  größere Datei. Der Owner hat AVIF zuerst ausdrücklich gewünscht; die
  Mehrebytes sind daher bewusst akzeptiert. AVIF q65–70 wäre kleiner, würde
  aber eine getrennte AVIF-Qualität in der Bibliothek erfordern.
  `avifEffort: 0` hält die Kodierung bei ~15.000 Varianten praktikabel
  (~104 ms statt ~635 ms pro 1200er-Variante bei Effort 4); der Effort
  beeinflusst Rechenzeit und Dateigröße (+18–31 % gegenüber Effort 4), nicht
  die visuelle Qualität.
- **Caching:** `stage-image-hosts.mjs` schreibt pro Gruppe eine `_headers`-Datei,
  die alle Bildassets (`.webp`, `.avif`, `.jpg`, `.jpeg`, `.png`, `.gif`, `.svg`)
  mit `public, max-age=31536000, immutable` ausliefert; die Website setzt dieselben
  Header für `/_astro/*` in `public/_headers`.
- **Kein Cache:** `.html`, Root (`/`) und 404-Antworten erhalten `no-cache`,
  `no-store`, `must-revalidate` (über `public/_headers`).
- **404-Verhalten bei direkten Zugriffen:** Reines `404` ohne Redirect. Ein CDN liefert
  keine schöne 404-Seite aus – Bilder werden ohnehin nur per Hash-URL referenziert.

## SVG-Unterstützung (Vereins-Logos)
Die Bild-Pipeline unterstützt seit 2026-08 auch SVG-Quellen (z. B. Vereins-Logos):
- **Slug-Map:** `apps/reisinger.pictures/vite-plugin-image-meta.mjs` (`IMAGE_RE`) enthält `.svg` → SVG-Dateien mit Companion-YAML-Slug werden wie Rasterbilder in `virtual:image-slug-map` registriert.
- **Dev:** Astro rasiert SVG via Sharp-Dienst (`dangerouslyProcessSVG` aus `image-cdn-options.json`, von `astro.config.mjs` in `image.dangerouslyProcessSVG` gesetzt) zu AVIF und WebP. Der Dev-Server lauscht standardmäßig nur auf Loopback (`127.0.0.1`); geänderte Bildgruppen blockieren Cloudflare-Preview-Deployments.
- **Build/CDN:** `packages/tools/scripts/process-images.mjs` ist ein dünner Wrapper um `processImages()` aus `@all-the.rest/astro-image-cdn` (keine eigene Bildlogik mehr). Prebuild und Integration lesen dieselbe `apps/reisinger.pictures/image-cdn-options.json`; nur so können Breiten/Formate/Efforts/`autoRotate`/SVG-Verarbeitung nicht auseinanderlaufen und abweichende Fingerprints erzeugen. `dangerouslyProcessSVG` steuert dort Astros `image.dangerouslyProcessSVG`, nicht ein Integrationsoption. Das Manifest ist pfad-keyed und privat (`.astro-image-cdn/manifest.json`); `src/images/image-manifest.ts` löst Slug → Pfad über `virtual:image-slug-map` auf. Im Build baut `ResponsiveImage` aus diesem Eintrag ein synthetisches `ImageMetadata` (Pfad, `fsPath`, Maße, Quellformat) als `CdnImage`-Quelle; `CdnImage` erzeugt die URLs aus dem Manifest der Library, `SchemaOrg` nutzt `variants[].file`. In `.imagedist/` liegen nur Varianten, kein öffentliches Manifest. `data-pswp-width`/`-height` setzt `ResponsiveImage` auf die größte konfigurierte Breite ≤ Quellbreite.
- **Warm-Lauf:** Das Manifest enthält Quell-Stat und Varianten-Stat; unveränderte Bilder werden ohne Sharp-Aufruf übersprungen. Die frühere Slug-Migration mit Profil-String entfällt — sie lief nur, weil das lokale Tool den Reuse-Zustand nicht selbst pflegte und das Manifest erst am Ende schrieb.
- **Scope:** `sources: ["src"]` lässt die Library **alle** Bilder unter `src/` verarbeiten, nicht nur die mit Slug-Sidecar (aktuell 7 Bilder ohne Sidecar in einem Event-Ordner). Sie stehen im Manifest und werden deshalb von Prune und Deployment mitgenommen; wer das nicht will, muss sie aus `src/` entfernen oder die Library-Scope-Frage dort lösen.
- **Variant validation:** A variant is reused only when the library's recorded size/mtime (or, on mismatch, its digest) still matches; corrupt outputs are encoded again.
- **Cleanup:** Image and CDN handling belongs entirely to the library. `packages/tools/scripts/prune-images.mjs` is a thin wrapper around `pruneImages()` (@all-the.rest/astro-image-cdn ≥ 0.4.1): it reads the shared options, validates manifest and referenced files, removes unreferenced variants and a leftover legacy `.imagedist/manifest.json` under the library's writer lock, and reports counts/bytes. Dry run from the app directory: `node ../../packages/tools/scripts/prune-images.mjs --dry-run` (it still creates missing output/cache directories and takes the writer lock).
- **Deploy ordering:** `apps/reisinger.pictures/scripts/deploy-pages.sh` staged `.imagedist/` in
  Hardlink-Bäume pro Gruppe, prüft jede Gruppen-Bild-URL bzw. URL mit CDN-Variantendateiname (`<SHA256>_<width>.<format>`) in `dist/` gegen die Staging-Dateien (normale externe Links bleiben unberücksichtigt) und
  fails on missing files or non-group hosts, deployt geänderte Gruppen (Fingerprint aus Variantenpfaden, `_headers`, Host und Projekt; komplette Snapshots
  mit `immutable`-`_headers`) und speichert den Gruppen-Zustand in
  `.imagecache/pages-hosts.json`, bevor die Website deployed wird.

## Deployment / Validierung
- `pnpm run deploy:split:dry-run` (aus dem Repo-Root) baut, staged und verifiziert alle
  Bildgruppen ohne zu deployen; `verify-image-hosts.mjs` muss `0 missing` und `0 unknown host(s)`
  melden.
