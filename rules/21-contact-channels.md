# Kontaktkanäle und Footer-Navigation

Scope: die kanonischen Kontaktdaten, ihre tracked Quelle und die Linkliste im
Footer (`src/components/Footer.astro`). Entscheidung aus Issue #69 (2026-11-28).

## Kontaktdaten

| Kanal | Wert |
|---|---|
| E-Mail | `florian@reisinger.pictures` |
| Telefon | `+43 670 201 77 10` (`tel:+436702017710`) |
| WhatsApp | `https://wa.me/message/WCWIDNQAIYSGE1` |

- Das Impressum (`src/content/simple/impressum.mdx`) ist **gitignored** und damit
  aus dem getrackten Repo nicht als Quelle referenzierbar (die Seite selbst
  wird natürlich ausgeliefert). Wo Kontaktangaben in getrackten Komponenten
  gebraucht werden, stehen sie als Konstanten im Component-Frontmatter
  (`src/components/AboutIntro.astro`) — kein zweiter Fließtext; die
  Telefonnummer steht zusätzlich noch als Literal in `SchemaOrg.astro`.
- Das Kontaktformular bleibt der Standardweg für Nachrichten auf der Website:
  `#kontakt` öffnet den Dialog `#contact_modal` aus `Footer.astro`.
  Inhaltliche CTAs nutzen `ContactCTA` (`packages/shared/components/ContactCTA.astro`);
  dessen `href` ist `#kontakt` ohne Prefill und `?…#kontakt` mit Prefill
  (`generateContactLink`). Header-CTA, Mobile-Menü-CTA und der schwebende
  Kontakt-Button in `Footer.astro` öffnen den Dialog weiterhin über eigene
  `onclick`-Attribute — bestehendes Verhalten, kein zweiter Dialog.

## Footer

Der Footer verlinkt nur noch **Kontakt, Impressum, Datenschutz, Instagram**.
Entfernt wurden TFP, WKO-Profil, Google-Bewertungen und LinkedIn (2026-11-28).
Instagram ist als einziger externer Link mit Instagram-Icon und
Extern-Link-Hinweis (`aria-label` inkl. „öffnet in neuem Tab") hervorgehoben.

- `/tfp/` ist damit aus der getrackten Navigation nicht mehr erreichbar; die
  Seite selbst bleibt unverändert bestehen. Ein neuer Einstieg ist eine
  bewusste Owner-Entscheidung, kein Nebeneffekt eines Footer-Umbaus.
- TFP stand zuvor ausschließlich im Footer (`rules/05-homepage-entry.md`); dort
  ist die alte Regel als überholt markiert.

## `/ueber-mich/`

`src/components/AboutIntro.astro` ersetzt für diese eine Route den `hero`-Slot
in `src/pages/[...simple].astro` (analog zur `editorialImage`-Sonderbehandlung
für `/personal-branding/`):

- Porträt-Slug `me` (derselbe quadratische Quellbild-Ausschnitt wie im
  Header-Avatar), per `ResponsiveImage` mit `fit="cover"` in einen Kreis
  geschnitten — keine neuen Assets, keine Crops.
- Kein eigenes `<h1>`: die Seite bringt ihres im Artikel mit, die Anrede ist ein
  typografisch hervorgehobener Absatz.
- Alle anderen `simple`-Routen behalten ihren bisherigen Hero.
