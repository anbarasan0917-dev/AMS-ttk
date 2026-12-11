import ExcelJS from "exceljs";
import type { ReportResult } from "@/lib/reports/types";

export async function renderReportExcel(report: ReportResult): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Account Maintenance System";
  workbook.created = report.generatedAt;

  const sheet = workbook.addWorksheet(report.title.slice(0, 31));

  sheet.mergeCells(1, 1, 1, report.columns.length);
  sheet.getCell(1, 1).value = report.title;
  sheet.getCell(1, 1).font = { bold: true, size: 14 };
  sheet.getCell(1, 1).alignment = { horizontal: "center" };

  if (report.subtitle) {
    sheet.mergeCells(2, 1, 2, report.columns.length);
    sheet.getCell(2, 1).value = report.subtitle;
    sheet.getCell(2, 1).alignment = { horizontal: "center" };
  }

  sheet.mergeCells(3, 1, 3, report.columns.length);
  sheet.getCell(3, 1).value = `Generated on ${report.generatedAt.toLocaleString("en-IN")}`;
  sheet.getCell(3, 1).font = { italic: true, size: 9, color: { argb: "FF888888" } };
  sheet.getCell(3, 1).alignment = { horizontal: "center" };

  const headerRowIndex = 5;
  const headerRow = sheet.getRow(headerRowIndex);
  report.columns.forEach((col, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = col.label;
    cell.font = { bold: true };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
    cell.alignment = { horizontal: col.align === "right" ? "right" : "left" };
  });

  report.rows.forEach((row, rowIdx) => {
    const sheetRow = sheet.getRow(headerRowIndex + 1 + rowIdx);
    report.columns.forEach((col, colIdx) => {
      const cell = sheetRow.getCell(colIdx + 1);
      const value = row[col.key];
      cell.value = typeof value === "number" ? value : String(value ?? "");
      cell.alignment = { horizontal: col.align === "right" ? "right" : "left" };
    });
  });

  if (report.totals) {
    let totalsRowIndex = headerRowIndex + report.rows.length + 2;
    Object.entries(report.totals).forEach(([key, value]) => {
      const label = key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
      const row = sheet.getRow(totalsRowIndex);
      row.getCell(1).value = label;
      row.getCell(1).font = { bold: true };
      row.getCell(2).value = `₹${value}`;
      row.getCell(2).font = { bold: true };
      totalsRowIndex += 1;
    });
  }

  report.columns.forEach((col, i) => {
    const maxLen = Math.max(
      col.label.length,
      ...report.rows.map((r) => String(r[col.key] ?? "").length)
    );
    sheet.getColumn(i + 1).width = Math.min(40, Math.max(12, maxLen + 2));
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
