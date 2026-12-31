// The text of the CSV file. The mark at the start makes Excel read Hindi and Telugu names correctly.
// A quote in front of = + - @ stops Excel from running a name or title as a formula.
export function csvText(rows) {
  const cell = (value) => {
    let text = String(value ?? '');
    if (/^\s*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  return '\ufeff' + rows.map((row) => row.map(cell).join(',')).join('\r\n');
}
