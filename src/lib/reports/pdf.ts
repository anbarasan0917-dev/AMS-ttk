import PDFDocument from "pdfkit";
import type { ReportResult } from "@/lib/reports/types";

export async function renderReportPdf(report: ReportResult): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: "A4" });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.font("Helvetica-Bold").fontSize(18).text("Account Maintenance System", { align: "center" });
    doc.font("Helvetica-Bold").fontSize(14).text(report.title, { align: "center" });
    if (report.subtitle) {
      doc.font("Helvetica").fontSize(10).fillColor("#555").text(report.subtitle, { align: "center" });
    }
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor("#888")
      .text(`Generated on ${report.generatedAt.toLocaleString("en-IN")}`, { align: "center" });
    doc.moveDown(1);
    doc.fillColor("#000");

    const columnCount = report.columns.length;
    const tableWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const colWidth = tableWidth / columnCount;
    const startX = doc.page.margins.left;
    let y = doc.y;
    const rowHeight = 28;
    const cellPaddingTop = 9;

    function drawRow(values: string[], options: { bold?: boolean; bg?: string; divider?: boolean } = {}) {
      if (y > doc.page.height - doc.page.margins.bottom - rowHeight) {
        doc.addPage();
        y = doc.page.margins.top;
      }
      if (options.bg) {
        doc.rect(startX, y, tableWidth, rowHeight).fill(options.bg);
        doc.fillColor("#000");
      }
      doc.font(options.bold ? "Helvetica-Bold" : "Helvetica").fontSize(9);
      values.forEach((value, i) => {
        const align = report.columns[i]?.align === "right" ? "right" : "left";
        doc.text(value, startX + i * colWidth + 8, y + cellPaddingTop, { width: colWidth - 16, align });
      });
      if (options.divider !== false) {
        doc
          .moveTo(startX, y + rowHeight)
          .lineTo(startX + tableWidth, y + rowHeight)
          .lineWidth(0.5)
          .strokeColor("#e2e2e2")
          .stroke();
      }
      y += rowHeight;
    }

    drawRow(report.columns.map((c) => c.label), { bold: true, bg: "#e5e7eb", divider: false });

    if (report.rows.length === 0) {
      doc.font("Helvetica").fontSize(9).text("No records found for the selected filters.", startX, y + cellPaddingTop);
      y += rowHeight;
    } else {
      report.rows.forEach((row, index) => {
        drawRow(report.columns.map((c) => String(row[c.key] ?? "")), {
          bg: index % 2 === 1 ? "#f7f7f8" : undefined,
        });
      });
    }

    if (report.totals) {
      y += 24;
      if (y > doc.page.height - doc.page.margins.bottom - rowHeight * 2) {
        doc.addPage();
        y = doc.page.margins.top;
      }
      doc
        .moveTo(startX, y)
        .lineTo(startX + tableWidth, y)
        .lineWidth(1)
        .strokeColor("#111827")
        .stroke();
      y += 16;

      const totalsRowHeight = 22;
      doc.font("Helvetica-Bold").fontSize(10).fillColor("#111827");
      Object.entries(report.totals).forEach(([key, value]) => {
        if (y > doc.page.height - doc.page.margins.bottom - totalsRowHeight) {
          doc.addPage();
          y = doc.page.margins.top;
        }
        const label = key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
        doc.text(label, startX, y, { width: tableWidth * 0.6, align: "left" });
        doc.text(`₹${value}`, startX + tableWidth * 0.6, y, { width: tableWidth * 0.4, align: "right" });
        y += totalsRowHeight;
      });
    }

    doc.end();
  });
}
