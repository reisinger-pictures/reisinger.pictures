**Status:** Empfehlung, nicht implementiert

# Booking.com-Aktivitäten: Vergleich und angepasste Angebote für Florian Reisinger

Recherche am 27.11.2026. Ziel: prüfen, ob Booking.com ein Kanal für Foto-Aktivitäten
ist, vergleichbare Angebote finden und sie auf die echte Positionierung von
reisinger.pictures anpassen. Es wurde **nichts auf Booking.com geändert oder veröffentlicht**.

## 1. Befund Booking.com

### 1.1 Kein eigener Eintrag

- Suche nach „Reisinger", „reisinger.pictures" und Foto-Aktivitäten in Linz:
  kein Eintrag gefunden. Die Booking.com-„Things to do"-Seite für Linz führt unter
  den Top-10 Bootstouren, Audio-Guides und Walking Tours – **keine Foto-Aktivität**.
- Zum Vergleich Wien: dort sind bei der Suche nach „Fotoshooting" mehr als zwölf
  Foto-Aktivitäten gelistet. Linz ist also ein Leerfeld, Wien ist gesättigt.

### 1.2 Es gibt keinen direkten Anbieter-Signup für Aktivitäten

Die öffentliche Partner-Registrierung von Booking.com ist für **Unterkünfte**
(Hotels, Ferienwohnungen). Für Touren/Aktivitäten gibt es kein Formular:

- Booking.com hat direkte Verträge mit Touren-/Attraktionsanbietern 2020
  beendet und bezieht den Großteil des Inventars über Musement (TUI), Viator,
  Klook und FareHarbor; inzwischen werden wieder einzelne Großanbieter direkt
  per API angebunden, aber keine kleine Anbieter ohne Anbindung.
- Kleine Anbieter kommen über diese Zwischenhändler auf Booking.com. Musement
  empfiehlt Produkte an Booking.com, Booking.com entscheidet über die Listung.
- Laut Branchenquellen liegen die Provisionen der Zwischenhändler bei ca.
  20–35 % (Musement), ca. 20–30 % (Viator) bzw. variabel (Klook); Booking.com
  selbst hat mit dem Anbieter keinen direkten Vertrag. Diese Zahlen sind nicht
  offiziell bestätigt.
- FareHarbor nimmt aktuell keine neuen Booking.com-Anbindungen auf.

**Konsequenz:** Ein „Eintrag auf Booking.com" ist nur indirekt über Musement,
Klook oder Viator (oder über einen API-fähigen Channel Manager wie Ventrata,
Palisis, PrioTicket) erreichbar. Das ist eine commercial decision mit Provision,
kein technisches Website-Thema.

## 2. Vergleichbare Foto-Aktivitäten (recherchiert)

Quellen: Booking.com-Produktseiten, Website `/things-to-do/city/at/linz.de.html`
und die Wien-Suche `booking.com/attractions/searchresults.de.html?dest_id=-1995499&query=Fotoshooting`.

| Aktivität | Stadt | Dauer | Preis | Inhalt (gekürzt) |
| --- | --- | --- | --- | --- |
| [30-minütiges Express-Fotoshooting](https://www.booking.com/attractions/at/pr5jnnymklv9-30-minute-express-photoshoot-in-vienna.de.html) | Wien | 30 Min | ab **153 €** | Privates Shooting, 10 bearbeitete Fotos, kostenlose Stornierung bis 24 h vorher |
| [Private Vacation Photography Session mit lokalem Fotografen](https://www.booking.com/attractions/at/prl6oarbyue1-private-vacation-photography-session-with-local-photographer-in-vie.de.html) | Wien | 1 Std | ab **296,15 €** | 20–65 hochauflösende Fotos je Paket, Online-Galerie innerhalb 5 Tagen, alle Steuern/Gebühren/Bearbeitung, für Einzelpersonen/Paare/Familien |
| [Privater professioneller Foto-Spaziergang durch die Altstadt](https://www.booking.com/attractions/at/prffthxgizqo-private-old-town-professional-photo-walk-in-vienna.de.html) | Wien | 30 Min | ab **124,45 €** | Digital hochauflösende, professionell bearbeitete Bilder |
| [Barock Beauty Professional Fotoshooting in der Karlskirche](https://www.booking.com/attractions/at/prhq1kkicair-baroque-beauty-professional-photoshoot-at-karlskirche-vienna.de.html) | Wien | 30/60/90/120 Min | dynamisch | 25/35/45/55 bearbeitete Bilder, Download-Link, professioneller Fotograf |
| [Vienna at Night – exklusiver Fotoworkshop](https://www.booking.com/attractions/at/prmqpkcnttvz-vienna-at-night-exclusive-photo-workshop-on-the-most-beautiful-buil.de.html) | Wien | Workshop | dynamisch | Nachtfotografie, Gebäude/Architektur |
| „Streetphotography Wien", „Street Photography Workshop", „Familiensightseeing Fotoshooting", „Meisterkurs Fotografie – Privatunterricht", „Weihnachtsmarkt-Fotoshooting" | Wien | 30–120 Min | dynamisch | gleiches Muster: kurzes privates Shooting, bearbeitete Downloads |
| „Innsbruck Altstadt und Alpen Fotoshooting" | Innsbruck | – | dynamisch | einzige vergleichbare Foto-Aktivität außerhalb Wiens in der Stichprobe |

**Muster der Mitbewerber:** kurze, klar benannte Sessions (30–60 Min), eine
konkrete Bildanzahl, „professionell bearbeitet", Online-Galerie/Download,
kostenlose Stornierung 24 h, „privat", Orts-/Locationbezug im Titel.

## 3. Angepasste Angebote für Florian Reisinger

Positivdefinition laut [`rules/18-geo-fokus.md`](../../rules/18-geo-fokus.md):
**Privat** (Beauty/Portrait, Paare, Akt/Boudoir) → **Personal Branding**
(Einzelporträts, im Aufbau) → **Sport** (Eishockey, Fußball, American Football).
Mobil in **Linz und Wien**. Keine Bewerbungsfotos, keine Mitarbeiter-/Teamfotos,
kein Studio als Verkaufsargument, kein Pressezugang behaupten.

Preise stammen aus `packages/shared/utils/pricing.ts` und
`packages/shared/data/portal-license-terms.ts` (Live-Import im `prebuild`): Basis
50 €, Stundensatz 100 €, 6 Bilder/Stunde indoor bzw. 8 outdoor. Für Angebote
außerhalb der Website gilt **nur der Normaltarif**: 1 h / 15 Bilder =
**399 € indoor** bzw. **339 € outdoor**. Flex (149 €) ist website-exklusiv.
Keine erfundenen Preise.

### Angebot A – Privates Portrait-/Beauty-Shooting in Linz (Hauptangebot)

- **Titel (DE):** „Privates Portrait- und Beauty-Shooting in Linz – Florian Reisinger"
- **Kurzbeschreibung:** „Natürliche, professionell bearbeitete Portraits mit einem
  Linzer Fotografen. Wir treffen uns an einem Ort deiner Wahl in Linz oder Wien –
  kein Studiozwang, kein Zeitdruck, kein gestelltes Lächeln."
- **Dauer / Preis:** 1 Stunde, 15 bearbeitete Bilder, **Normaltarif 339 €**
  (outdoor; indoor 399 €). Kein Flex-Tarif.
- **Inbegriffen:** Privates Shooting, 15 professionell bearbeitete Bilder,
  private Online-Galerie, Nutzungsrecht für private Zwecke.
- **Nicht inbegriffen:** Make-up, Requisiten, Transport, weitere Bilder (individuell).
- **Warum buchen:** Ortsbezug im Titel, klare Bildanzahl, „natürlich statt 0815",
  mobil in Linz und Wien.
- **Vorbild:** Wien „Private Vacation Photography Session" und „Express-Fotoshooting";
  unsere Bildanzahl ist kleiner, dafür ist der Preis ein echter Richtwert.

### Angebot B – Paar-Shooting in Linz oder Wien

- **Titel:** „Ungestelltes Paar-Fotoshooting in Linz oder Wien"
- **Kurzbeschreibung:** „Eure Liebesgeschichte in echten Bildern – ohne Posing,
  kein steifes Grinsen. Ich bleibe im Hintergrund, damit echte Momente entstehen."
- **Dauer / Preis:** 1 Stunde / 15 bearbeitete Bilder, **Normaltarif 339 €**
  (outdoor; indoor 399 €).
- **Inbegriffen:** 15 bearbeitete Bilder, private Online-Galerie, Veröffentlichung
  nur mit Freigabe.
- **Vorbild:** „Geführtes Fotoshooting-Erlebnis in Wien", „30 Minuten privates
  Fotoshooting in Schönbrunn".

### Angebot C – Foto-Spaziergang durch Linz

- **Titel:** „Foto-Spaziergang durch Linz mit einem professionellen Fotografen"
- **Kurzbeschreibung:** „Hauptplatz, Neuer Dom, Schlossberg oder Pöstlingberg –
  ich zeige dir die schönsten Ecken und fotograf dich dabei. Mobil, ohne Studio,
  mit sofortiger Bildauswahl in der Online-Galerie."
- **Dauer / Preis:** 1 Stunde / 15 bearbeitete Bilder, **Normaltarif 339 €**
  (outdoor; indoor 399 €). Kein Flex-Tarif.
- **Inbegriffen:** Geführter Walk, 15 bearbeitete Bilder, Online-Galerie.
- **Nicht inbegriffen:** Eintrittstickets, Verpflegung.
- **Vorbild:** Wiener Altstadt-Foto-Spaziergang (124,45 €/30 Min) und
  „Streetphotography Wien" – wir setzen auf Linz statt Wien.
- **Hinweis:** Linz hat aktuell **keine** Foto-Aktivität auf Booking.com; das ist
  das eigentliche Leerfeld.

### Angebot D – Personal-Branding-Portrait für Selbstständige (im Aufbau)

- **Titel:** „Business-Portrait für Selbstständige in Linz oder Wien"
- **Kurzbeschreibung:** „Dein Gesicht als Marke – authentische Einzelporträts für
  Website, LinkedIn und Bühne. Kein 0815-Passfoto. Dieser Bereich wird gerade
  ausgebaut; wir besprechen den Umfang individuell."
- **Dauer / Preis:** 2 Stunden, 12 Indoor-/24 Outdoor-Bilder laut Website;
  für das Activity-Paket 1 Stunde / 15 Bilder zum **Normaltarif 339 €**
  (outdoor; indoor 399 €) anbieten.
- **Ausschluss:** Keine Bewerbungsfotos, keine Mitarbeiter- oder Teamfotos.
- **Vorbild:** „Meisterkurs Fotografie – Privatunterricht" (Wien), aber als
  Ergebnis-Porträt statt Unterricht.

### Optional, nicht im Kern – Sport

„Action-Portrait am Spieltag (Eishockey/Fußball/American Football, Linz oder
Wien)" wäre ein Pilot, kein Standardprodukt. Keine Presse-/Redaktionszugänge
behaupten; Nutzungsrechte und Vereinsfreigaben vorab klären. Preis individuell.

## 3b. Wirtschaftlichkeit (Normaltarif, keine Flex)

Klärung vom 27.11.2026: **Flex (149 €) ist ausschließlich über die Website verfügbar**
und darf nicht in Booking.com-/Musement-Angebote übernommen werden. Dort gilt nur
der **Normaltarif** aus `packages/shared/utils/pricing.ts`.

| Normaltarif | Brutto | Netto 20 % | Netto 25 % | Netto 30 % | Netto 35 % |
| --- | --- | --- | --- | --- | --- |
| 1 h / 15 Bilder, indoor | **399 €** | 319,20 € | **299,25 €** | 279,30 € | 259,35 € |
| 1 h / 15 Bilder, outdoor | **339 €** | 271,20 € | 254,25 € | 237,30 € | 220,35 € |
| 0,5 h / 10 Bilder, indoor | **265 €** | 212,00 € | 198,75 € | 185,50 € | 172,25 € |

Die Provision ist **nicht** eine direkt an Booking.com gezahlte Gebühr: Der
Anbieter zahlt sie an Musement/Viator/Klook; deren Vertrag mit Booking.com ist
separat. 20–35 % sind Branchenwerte, keine offiziellen Booking.com-Konditionen.
Bei direkt angebundenen Großanbietern sind die Konditionen nicht öffentlich.

**Einordnung:** Die Wiener Vergleichsobjekte liegen bei 124–296 € Kundenpreis.
Unser Normaltarif liegt mit 339 € (outdoor) bzw. 399 € (indoor) im oberen
Bereich; nach 25 % Provision bleiben ~254 € bzw. ~299 € – etwa so viel wie der
beste Wiener Vergleichsanbieter brutto verlangt. Das passt für
**inkrementelle Touristenbuchungen**, nicht aber für einen Preiswettbewerb.
Unter den Normaltarif zu gehen würde das eigene Preisniveau unterlaufen.
Wenn die Plattform einen niedrigeren Einstieg braucht: 0,5 h / 10 Bilder zum
Normaltarif von 265 € anbieten (netto ~199 € bei 25 %), nicht den Standard
rabattieren.

**Bereinigt am 27.11.2026:** Die Website schrieb früher „399 € … (Outdoor)".
Alle Preise werden jetzt über die Solid-Komponente `src/solid/Price.tsx` und die
FAQ-Tokens aus der zentralen Preislogik berechnet; der Outdoor-Richtwert zeigt
daher korrekt **339 €** (8 statt 6 Bilder/Stunde). Siehe `rules/19-price-display.md`.

## 3c. Umsatzsteuer als österreichischer Kleinunternehmer

**Keine Steuerberatung – nur Recherche.** Florian ist Kleinunternehmer nach
§ 6 Abs. 1 Z 27 UStG (Grenze seit 2025: 55.000 € brutto/Jahr): Er stellt
**keine Umsatzsteuer** in Rechnung, gibt keine UVA ab und hat in der Regel
**keine UID**. Auf Rechnungen gehört der Hinweis „Kein Ausweis von Umsatzsteuer
gemäß § 6 Abs. 1 Z 27 UStG" (bzw. „umsatzsteuerfrei nach Kleinunternehmerregelung").

**Fotoshooting für Tourist:innen in Österreich:** Leistungsort ist Österreich;
als Kleinunternehmer wird keine USt ausgewiesen. Das bleibt auch auf Booking.com
so, sofern die Plattform den Anbieter nicht anders behandelt.

**Kann man das bei Booking.com eingeben?**

- **Eigene Steuer-Einstellungen:** Im Unterkunfts-Extranet unter *Unterkunft →
  MwSt/Steuer/Gebühren* sind sie **sichtbar, aber nicht selbst änderbar**.
  Änderungen laufen über *Posteingang → Kommunikation mit Booking.com →
  Kontaktmöglichkeiten → Unterkunftsinformationen → MwSt.*
- **UID-Feld:** *Finanzen → Finanzeinstellungen → MwSt.-Details → Details
  bearbeiten*. Nur mit einer gültigen, EU-weiten UID (VIES-Prüfung). Als
  Kleinunternehmer hat man sie üblicherweise nicht; beanstragen wäre sie nur
  für innergemeinschaftliche B2B-Fälle/Reverse Charge (Formular U15).
- **Ohne UID:** Booking.com weist Umsatzsteuer auf der **Provisionsrechnung**
  aus; bei „Payments by Booking.com" mit Netto-Banküberweisung werden
  Provision, Zahlungsgebühr und diese USt vom Auszahlbetrag abgezogen. Das ist
  ein zusätzlicher Kostenfaktor, den ein Kleinunternehmer nicht als Vorsteuer
  ziehen kann.
- **Aktivitäten:** Es gibt dafür kein öffentliches Booking.com-Formular. Bei
  Musement/Klook/Viator wird die Steuerbehandlung im jeweiligen
  Anbieter-Onboarding erfasst (USt-Status, UID; Viator verlangt ggf. US-Steuerformulare).
  Dort ist „Kleinunternehmer, keine USt, keine UID" anzugeben.

**Rechenbeispiel (Normalpreis 399 €):** 25 % Provision = 99,75 €; kommt darauf
20 % USt der Plattform-Rechnung dazu (≈ 19,95 €), sinkt der Nettoerlös von
299,25 € auf **≈ 279,30 €**. Der genaue Steuersatz hängt von Booking.com bzw.
dem Zwischenhändler ab – mit dem Steuerberater klären.

## 4. Empfehlung

1. **Zuerst Angebot A und C** als Musement-/Klook-Angebot vorbereiten (Linz).
   Booking.com übernimmt nur, was ein Zwischenhändler einliefert.
2. **Titel mit Stadt + Ergebnis** („… in Linz", „15 bearbeitete Bilder") – das
   kopiert die KI aus den Mitbewerbern.
3. **Preis nicht künstlich drücken:** Nur den Normaltarif anbieten
   (399 € indoor / 339 € outdoor für 1 h und 15 Bilder). Flex 149 € bleibt
   website-exklusiv und kommt nicht in die Plattform.
4. **Kein Studio in den Vordergrund, kein Wien-only:** Linz zuerst, Wien als
   zweite Stadt im Angebot.
5. Vor Veröffentlichung: Freigabe durch Florian einholen; Verträge/Provision
   mit Musement bzw. Klook klären. Keine Veröffentlichung ohne Freigabe.

## 5. Quellen

- Booking.com Wien-Suche: `https://www.booking.com/attractions/searchresults.de.html?dest_id=-1995499&query=Fotoshooting`
- Booking.com Linz Things-to-do: `https://www.booking.com/things-to-do/city/at/linz.de.html`
- Produktseiten wie in der Tabelle verlinkt.
- Partner-/Supply-Realität:
  - `https://www.sambahq.com/ota-supplier-guide/booking-com-supplier` (Branchenguide, 2026)
  - `https://arival.travel/article/bookings-quiet-return-to-tours-attractions/` (2026)
  - `https://bookingkit.com/de/presse/bookingkit-integration-mit-musement-ermoeglicht-listung-auf-booking-com`
  - `https://news.booking.com/de/bookingcom-erweitert-sein-angebot-an-globalen-attraktionen-und-erlebnissen--durch-eine-neue-partnerschaft-mit-klook`
- Eigene Preisquelle: `packages/shared/utils/pricing.ts`, `packages/shared/data/portal-license-terms.ts`.
