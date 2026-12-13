export type ReportCell = string | number | null | undefined;

export type ReportTable = {
  headers: string[];
  rows: ReportCell[][];
};

export function formatReportCsv({ headers, rows }: ReportTable) {
  const encodeCell = (value: ReportCell) => {
    let text = String(value ?? "");
    if (
      typeof value === "string" &&
      /^(?:\s*[=+\-@＝＋－＠]|[\t\r\n])/u.test(text)
    ) {
      text = "'" + text;
    }
    return '"' + text.replace(/"/g, '""') + '"';
  };

  return [headers, ...rows]
    .map((row) => row.map(encodeCell).join(","))
    .join("\r\n");
}

export function downloadReportCsv(table: ReportTable, filename: string) {
  const blob = new Blob(["\uFEFF", formatReportCsv(table)], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function printReport(title: string, { headers, rows }: ReportTable) {
  const preview = window.open("", "_blank");
  if (!preview) throw new Error("The browser blocked the print window.");

  try {
    preview.opener = null;
    const doc = preview.document;
    doc.title = title;
    const styles = doc.createElement("style");
    styles.textContent = `
      body { font: 14px system-ui, sans-serif; padding: 24px; }
      table { border-collapse: collapse; width: 100%; }
      th, td { border-bottom: 1px solid #ccc; padding: 8px; text-align: left; }
      tr { break-inside: avoid; }
    `;
    doc.head.append(styles);

    const heading = doc.createElement("h1");
    heading.textContent = title;
    const table = doc.createElement("table");
    const header = table.createTHead().insertRow();
    for (const label of headers) {
      const cell = doc.createElement("th");
      cell.scope = "col";
      cell.textContent = label;
      header.append(cell);
    }

    const body = table.createTBody();
    for (const row of rows) {
      const element = body.insertRow();
      for (const value of row) {
        element.insertCell().textContent = String(value ?? "");
      }
    }

    doc.body.replaceChildren(heading, table);
    preview.focus();
    preview.print();
  } catch (error) {
    preview.close();
    throw error;
  }
}
