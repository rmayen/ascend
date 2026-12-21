// pdf-lib's standard fonts encode WinAnsi (CP1252) only. Any other character
// in a course or assignment name would make the whole export throw, so text
// is sanitized first: decomposable characters lose their diacritics, and
// anything still outside CP1252 becomes "?".

const CP1252_EXTRAS = new Set(
  "\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178"
);

function encodable(ch: string): boolean {
  const code = ch.codePointAt(0)!;
  return (
    (code >= 0x20 && code <= 0x7e) ||
    (code >= 0xa0 && code <= 0xff) ||
    CP1252_EXTRAS.has(ch)
  );
}

export function sanitizeWinAnsi(text: string): string {
  let out = "";
  for (const ch of text) {
    if (encodable(ch)) {
      out += ch;
      continue;
    }
    // Try to strip diacritics: é stays é (already CP1252), but ā -> a.
    const stripped = ch.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
    if (stripped.length > 0 && [...stripped].every(encodable)) {
      out += stripped;
    } else {
      out += "?";
    }
  }
  return out;
}
