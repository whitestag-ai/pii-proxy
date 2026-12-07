import { describe, it, expect } from "vitest";
import { detectStrassenDe } from "../../src/detectors/strasse-de.js";

const values = (t: string) => detectStrassenDe(t).map((f) => f.value);

describe("detectStrassenDe", () => {
  it("findet zusammengeschriebene Straße mit Hausnummer", () => {
    const f = detectStrassenDe("Termin in der Musterstraße 12, 03046 Cottbus");
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ type: "ADRESSE", value: "Musterstraße 12", source: "regex" });
    expect("Termin in der Musterstraße 12, 03046 Cottbus".slice(f[0].start, f[0].end)).toBe(
      "Musterstraße 12",
    );
  });

  it("findet Schreibvarianten und Hausnummer-Zusätze", () => {
    expect(values("Musterstrasse 3a")).toEqual(["Musterstrasse 3a"]);
    expect(values("Musterstr. 1, 10115 Berlin")).toEqual(["Musterstr. 1"]);
    expect(values("Lindenweg 7-9")).toEqual(["Lindenweg 7-9"]);
    expect(values("Schillerplatz 4 b")).toEqual(["Schillerplatz 4 b"]);
    expect(values("Spreeufer 2")).toEqual(["Spreeufer 2"]);
  });

  it("findet Bindestrich-Straßen und zweiteilige Straßennamen", () => {
    expect(values("Karl-Marx-Straße 101")).toEqual(["Karl-Marx-Straße 101"]);
    expect(values("wohnt Berliner Straße 5 im Hinterhaus")).toEqual(["Berliner Straße 5"]);
    expect(values("Dresdener Str. 40")).toEqual(["Dresdener Str. 40"]);
  });

  it("ignoriert Straßennamen ohne Hausnummer", () => {
    expect(detectStrassenDe("Die Musterstraße ist gesperrt.")).toEqual([]);
  });

  it("ignoriert alleinstehende Gattungswörter", () => {
    expect(detectStrassenDe("Weg 3 der Analyse, Platz 2 im Ranking, Straße 5")).toEqual([]);
  });

  it("trennt -ring-Straßen von englischen -ing-Wörtern", () => {
    expect(values("Kaiserring 3")).toEqual(["Kaiserring 3"]);
    expect(values("Stadtring 12")).toEqual(["Stadtring 12"]);
    expect(detectStrassenDe("VP Engineering 968, GEO-Monitoring 5a, Clustering 2")).toEqual([]);
  });

  it("nimmt keine Dezimalzahlen als Hausnummer", () => {
    expect(detectStrassenDe("Ringstraße 3.5 Prozent")).toEqual([]);
  });
});
