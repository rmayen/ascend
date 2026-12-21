import { describe, expect, it } from "vitest";
import { sanitizeWinAnsi } from "./pdfText";

describe("sanitizeWinAnsi", () => {
  it("passes plain ASCII and Latin-1 through", () => {
    expect(sanitizeWinAnsi("Café — 100% (A)")).toBe("Café — 100% (A)");
  });

  it("keeps CP1252 punctuation like dashes and curly quotes", () => {
    expect(sanitizeWinAnsi("\u201Cquoted\u201D \u2013 ok\u2026")).toBe(
      "\u201Cquoted\u201D \u2013 ok\u2026"
    );
  });

  it("strips diacritics that CP1252 cannot carry", () => {
    expect(sanitizeWinAnsi("Māori Łódź")).toBe("Maori ?ódz");
  });

  it("replaces unencodable characters instead of throwing", () => {
    expect(sanitizeWinAnsi("数据结构")).toBe("????");
    expect(sanitizeWinAnsi("CS 341 データ")).toBe("CS 341 ???");
  });
});
