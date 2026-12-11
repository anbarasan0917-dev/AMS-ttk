import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/session";
import { handleApiError, KnownApiError } from "@/lib/apiHelpers";
import { generateReport } from "@/lib/reports/generate";
import { renderReportPdf } from "@/lib/reports/pdf";
import { renderReportExcel } from "@/lib/reports/excel";
import { REPORT_TYPES, type ReportType } from "@/lib/reports/types";

export async function GET(request: NextRequest) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(request.url);

    const type = searchParams.get("type") as ReportType | null;
    if (!type || !REPORT_TYPES.includes(type)) {
      throw new KnownApiError(`Invalid report type. Must be one of: ${REPORT_TYPES.join(", ")}`, 400);
    }

    const format = searchParams.get("format") ?? "json";
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");

    const report = await generateReport(type, {
      from: fromParam ? new Date(fromParam) : undefined,
      to: toParam ? new Date(toParam) : undefined,
    });

    if (format === "pdf") {
      const buffer = await renderReportPdf(report);
      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${type}-report.pdf"`,
        },
      });
    }

    if (format === "excel") {
      const buffer = await renderReportExcel(report);
      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${type}-report.xlsx"`,
        },
      });
    }

    return NextResponse.json({ report });
  } catch (error) {
    return handleApiError(error);
  }
}
