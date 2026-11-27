# Fokus für GEO/Profile (Stand 27.11.2026)

Dieses File hält fest, **welche Bereiche der Website** bei der Optimierung und in
externen Profilen (WKO Firmen A-Z, allefotografen.at) im Vordergrund stehen.
Grundlage: Abstimmung mit Florian Reisinger am 27.11.2026 plus die live
veröffentlichten Seiten. Es ist bewusst **nicht** eine Kopie des Wiener
Sportfotografen-Profils: Wir sind kein reiner Sportfotograf.

## Primärer Fokus

### 1. Privat (stärkster Bereich)

- **Beauty & Portrait** – `/shootings/beauty/`: natürliche Portraits, mobil
  unterwegs in Linz und Wien, Outdoor. Studio ist eine Option, kein Argument.
- **Paare** – `/shootings/couples/`: ungestellte Pärchen-Shootings in Linz und
  Wien.
- **Akt & Boudoir / Fine Art** – `/shootings/akt/`: kunstvolle Körperporträts,
  Grundsatz „Dein Körper, deine Regeln".

### 2. Sport

- **Eishockey / ICE Hockey League** – Steinbach Black Wings Linz, Steel Wings,
  Spiele gegen Vienna Capitals.
- **Fußball / ADMIRAL Bundesliga & ÖFB** – LASK, FC Blau-Weiß Linz,
  ÖFB-Länderspiele.
- **American Football** – Danube Dragons, Vienna Vikings, ACSL/AFL.
- **Interesse, aber noch kein Schwerpunkt:** Einzelathleten und TFP-/Model-Shootings
  (`/tfp/`). Erste TFP-Formate sind ausgeschrieben; es gibt noch keine
  nennenswerte Einzelathleten-Kundenschaft.
- Sekundär (weiter auf der Website, aber nicht im Fokus): Basketball, Volleyball.
- **Presse:** Es gibt ein Foto-Portal mit IPTC-Metadaten und Batch-Download,
  aber **keinen direkten Zugang zu Zeitungsredaktionen**. Nicht als
  „Pressefotograf mit Medienzugang" positionieren.

### 3. Personal Branding / Business

- **Einzelporträts** für Selbstständige, Führungskräfte und Speaker – „Dein
  Gesicht als Marke" (`/personal-branding/`), Einsatz Website, LinkedIn, Presse.
- **Speaker auf der Bühne** ist im Text ausdrücklich genannt.
- **Ehrliche Positionierung:** „im Aufbau" – es gibt noch wenig Erfahrung und
  keine großen Business-Referenzen. Keine Übertreibung.

## Standort & Erreichbarkeit

- Florian ist **öffentlich unterwegs** – Shootings finden mobil statt, er ist
  nicht an ein Studio gebunden.
- **Linz und Wien** sind die bevorzugten Schwerpunkte. „Ganz Oberösterreich"
  oder „österreichweit" sind zu breit und werden nicht als Kern positioniert.
- Das Studio wird **nicht offensiv beworben**: der Ausbau braucht erst eine
  Person. Es bleibt eine mögliche Location, kein Buchungsversprechen.
- Robert-Stolz-Straße 8, 4020 Linz ist der **Firmensitz**, kein Studio-Verkaufsargument.

## Sekundär / Capabilities, nicht im Fokus

- **Eventfotografie** – `/eventfotografie/` und das Reisinger Foto-Portal mit
  Live-Delivery, IPTC, Batch-Download. Das Portal existiert, wird aber **kaum
  genutzt**; daher nur als mögliche Leistung erwähnen, nicht als Kernversprechen.
- **TFP / Modelle** – `/tfp/`: Interesse und ausgeschriebene Shootings, aber kein
  Schwerpunkt.
- **Basketball/Volleyball** – auf den Sport-Hubs vorhanden, nicht priorisiert.

## Ausschlüsse (ausdrücklich vom Inhaber bestätigt)

- **Keine Bewerbungsfotos** – die provisorisch angelegte Seite
  `src/content/simple/bewerbungsfoto.mdx` wurde wieder entfernt; alle
  Erwähnungen in Texten, Profilen und Issue #61 sind zu streichen.
- **Keine Mitarbeiter- und Teamfotos** – aus `personal-branding.mdx`, Schema und
  Profilen entfernen.
- **Studio nicht in den Vordergrund stellen** – kein „Studio Linz" als
  Hauptaussage in Profilen, FAQ oder Preisblöcken.
- Kein „Wir fotografieren für Zeitungen" – presseseitig fehlt der Zugang.
- Kein KI-/SEO-Theater ohne echten Inhalt: `llms.txt` ist Hygiene, kein Hebel.

## Konsequenzen für externe Profile

| Feld | Fokus-Text |
| --- | --- |
| Geschäftsbezeichnung / Profilname | „Fotograf Florian Reisinger – Portrait, Business & Sport Linz & Wien" |
| Kurzbeschreibung | Menschen zuerst (Beauty, Paare, Akt/Boudoir), dann Personal Branding (Einzelporträts, im Aufbau), dann Sport (Eishockey, Fußball, American Football); mobil in Linz und Wien |
| Kategorien (allefotografen.at) | Beauty, Portrait, Paare, Akt, Sport, Imagefotos – **keine** Kategorie „Bewerbung" |
| Social | Instagram `reisinger.pictures`, LinkedIn `reisi007`, Website `reisinger.pictures` |
| Standort | Linz & Wien (mobil unterwegs); Robert-Stolz-Straße 8, 4020 Linz nur als Firmensitz |

**Edge case WKO:** Das Feld „Geschäftsbezeichnung" erlaubt nur 60 Zeichen. Dort
wird daher „Fotograf Reisinger – Portrait, Business & Sport Linz/Wien" (57
Zeichen) verwendet; allefotografen.at nutzt die Langform aus der Tabelle.

## Navigation

Owner-Entscheidung 27.11.2026: Die Hauptnavigation bündelt alle Shootings unter
einem Punkt „Shootings" (Akt & Boudoir, Beauty & Portrait, Pärchen, Personal
Branding). „Sport" ist ein Dropdown mit „Alle Sportarten" plus den fünf
vorhandenen Sportseiten (Eishockey, Fußball, American Football, Basketball,
Volleyball). Kein eigener Top-Level-Punkt für Personal Branding, damit die
obere Leiste auch bei 1024 px nicht überläuft.

## Quellen

- Abstimmung mit dem Inhaber, 27.11.2026 (Prioritäten: Privat / Sport /
  Personal Branding; Ausschlüsse Bewerbungsfotos, Mitarbeiterfotos;
  TFP kein Schwerpunkt; Portal kaum genutzt; Presse kompliziert; Studio nicht
  offensiv bewerben; Linz und Wien statt ganz OÖ).
- Live-Inhalte: `/shootings/beauty/`, `/shootings/couples/`, `/shootings/akt/`,
  `/personal-branding/`, `/shootings/sport/`, `/eventfotografie/`, `/tfp/`.
- Analyse und Umsetzungsplan: `docs/plans/geo-ki-sichtbarkeit-linz.md`, Issue #61.
