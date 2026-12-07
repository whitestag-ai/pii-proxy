import type { Finding } from "../types.js";

// Straße + Hausnummer. Der Classifier kennt nur PERSON/FIRMA/ORT; ohne diesen
// Detektor ging eine Anschrift wie "Musterstraße 12" im Klartext durch.
//
// Erkannt wird nur mit Hausnummer: ein Straßenname allein ist selten personenbezogen,
// und ohne Nummer wären Fehltreffer ("Arbeitsweg", "Marktplatz") die Regel.
// Ein Gattungswort allein ("Weg 3", "Platz 2", "Straße 5") zählt nicht — vor dem
// Suffix muss mindestens ein Namensteil stehen.
// "-ring" nur nach Konsonant: Kaiserring, Stadtring — nicht Engineering, Monitoring
// (englische -ing-Wörter mit Vokal davor kamen in echten Texten mit Nummern vor).
const SUFFIX =
  "(?:[Ss]tra(?:ß|ss)e|[Ss]tr\\.|[Ww]eg|[Aa]llee|[Pp]latz|[Gg]asse|(?<![aeiouyäöü])ring|-Ring|[Dd]amm|[Uu]fer|[Cc]haussee|[Pp]romenade)";

// Ein Wort, das auf den Suffix endet: Musterstraße, Lindenweg, Karl-Marx-Straße.
const ONE_WORD = `[A-ZÄÖÜ][A-Za-zÄÖÜäöüß-]*?[a-zäöüß-]${SUFFIX}`;
// Adjektiv auf -er + eigenständiges Gattungswort: Berliner Straße, Dresdener Str.
const TWO_WORD =
  "[A-ZÄÖÜ][a-zäöüß]+er\\s(?:Straße|Strasse|Str\\.|Weg|Allee|Platz|Ring|Damm|Chaussee)";

// Hausnummer mit optionalem Buchstaben und Bereich (7-9, 12/14); keine Dezimalzahl.
const NUMBER = "\\d{1,4}(?:\\s?[a-zA-Z]\\b)?(?:\\s?[-–/]\\s?\\d{1,4}[a-zA-Z]?)?(?![\\d]|[.,]\\d)";

const STRASSE_RE = new RegExp(
  `(?<![A-Za-zÄÖÜäöüß-])(?:${TWO_WORD}|${ONE_WORD})\\s${NUMBER}`,
  "g",
);

export function detectStrassenDe(text: string): Finding[] {
  const findings: Finding[] = [];
  for (const m of text.matchAll(STRASSE_RE)) {
    const start = m.index ?? 0;
    findings.push({
      type: "ADRESSE",
      value: m[0],
      start,
      end: start + m[0].length,
      confidence: "high",
      source: "regex",
    });
  }
  return findings;
}
