import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it("joins rows with CRLF and cells with commas", () => {
    expect(toCsv([["a", "b"], [1, null]])).toBe("a,b\r\n1,");
  });

  it("quotes cells containing commas, quotes, or newlines", () => {
    expect(toCsv([['say "hi"', "a,b", "two\nlines"]])).toBe(
      '"say ""hi""","a,b","two\nlines"'
    );
  });

  it("neutralizes cells that would be read as formulas", () => {
    expect(toCsv([["=SUM(A1:A9)", "+1", "-1", "@cmd", "\tx"]])).toBe(
      "'=SUM(A1:A9),'+1,'-1,'@cmd,'\tx"
    );
  });

  it("does not touch negative numbers passed as numbers", () => {
    expect(toCsv([[-5, "ok"]])).toBe("-5,ok");
  });
});
