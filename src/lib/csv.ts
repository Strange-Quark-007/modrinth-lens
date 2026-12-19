export type CsvCell = string | number | boolean | null | undefined;

export interface CsvExportConfig {
  filename: string;
  headers: readonly string[];
  rows: ReadonlyArray<ReadonlyArray<CsvCell>>;
}

function escapeCsvCell(value: CsvCell): string {
  if (value === null || value === undefined) {
    return '';
  }
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Serialize rows as RFC-4180 CSV text. */
export function serializeCsv(config: CsvExportConfig): string {
  const lines = [
    config.headers.map(escapeCsvCell).join(','),
    ...config.rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  return lines.join('\r\n');
}

/** Serialize rows as UTF-8 CSV (with BOM for Excel) and trigger a browser download. */
export function downloadCsv(config: CsvExportConfig) {
  const blob = new Blob([`\uFEFF${serializeCsv(config)}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = config.filename.endsWith('.csv') ? config.filename : `${config.filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
