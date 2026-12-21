/**
 * Minimal CSV writer with RFC 4180 quoting.
 *
 * Cells that a spreadsheet would interpret as a formula (leading =, +, -, @,
 * tab, or carriage return) are prefixed with a single quote so user-entered
 * names cannot execute as formulas when the export is opened.
 */
export function toCsv(rows: (string | number | null)[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          let s = cell === null ? "" : String(cell);
          if (typeof cell === "string" && /^[=+\-@\t\r]/.test(s)) {
            s = `'${s}`;
          }
          return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(",")
    )
    .join("\r\n");
}
