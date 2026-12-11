"use client";

import { useState } from "react";
import useSWR from "swr";
import { FileDown, FileSpreadsheet } from "lucide-react";
import { fetcher } from "@/lib/fetcher";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui/formStyles";
import type { ReportType } from "@/lib/reports/types";

const REPORT_OPTIONS: { value: ReportType; label: string }[] = [
  { value: "overall", label: "Overall Account Statement" },
  { value: "member-income", label: "Member-wise Income Report" },
  { value: "member-expense", label: "Member-wise Expense Report" },
  { value: "category-expense", label: "Category-wise Expense Report" },
  { value: "monthly-income", label: "Monthly Income Report" },
  { value: "monthly-expense", label: "Monthly Expense Report" },
  { value: "yearly-summary", label: "Yearly Financial Summary" },
  { value: "date-wise", label: "Date-wise Transaction Report" },
];

interface ReportResponse {
  report: {
    title: string;
    subtitle?: string;
    columns: { key: string; label: string; align?: string }[];
    rows: Record<string, string | number>[];
    totals?: Record<string, string | number>;
    generatedAt: string;
  };
}

export default function AdminReportsPage() {
  const [type, setType] = useState<ReportType>("overall");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const params = new URLSearchParams({ type });
  if (from) params.set("from", from);
  if (to) params.set("to", to);

  const { data, error, isLoading } = useSWR<ReportResponse>(
    `/api/admin/reports?${params.toString()}`,
    fetcher
  );

  function exportUrl(format: "pdf" | "excel") {
    const p = new URLSearchParams({ type, format });
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    return `/api/admin/reports?${p.toString()}`;
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Reports</h1>
        <p className="text-sm text-muted">Generate and export financial reports.</p>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Report Type</label>
          <select value={type} onChange={(e) => setType(e.target.value as ReportType)} className={`${inputClass} min-w-60`}>
            {REPORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass}>From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass}>To</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} />
        </div>
        <a href={exportUrl("pdf")} className={secondaryButtonClass}>
          <FileDown size={16} /> Export PDF
        </a>
        <a href={exportUrl("excel")} className={primaryButtonClass}>
          <FileSpreadsheet size={16} /> Export Excel
        </a>
      </div>

      {isLoading && <LoadingState label="Generating report..." />}
      {error && <ErrorState description="Could not generate report." />}

      {data && (
        <div className="rounded-xl border border-border bg-surface p-5">
          <h2 className="text-base font-semibold text-foreground">{data.report.title}</h2>
          {data.report.subtitle && <p className="text-sm text-muted">{data.report.subtitle}</p>}

          {data.report.rows.length === 0 ? (
            <div className="mt-4">
              <EmptyState title="No data for the selected filters" />
            </div>
          ) : (
            <div className="mt-4 max-h-[60vh] overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 border-b border-border bg-surface text-xs uppercase tracking-wide text-muted">
                  <tr>
                    {data.report.columns.map((c) => (
                      <th key={c.key} className={`px-3 py-2 ${c.align === "right" ? "text-right" : ""}`}>
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.report.rows.map((row, i) => (
                    <tr key={i}>
                      {data.report.columns.map((c) => (
                        <td key={c.key} className={`px-3 py-2 ${c.align === "right" ? "text-right" : ""}`}>
                          {row[c.key]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {data.report.totals && (
            <div className="mt-4 flex flex-wrap gap-4 border-t border-border pt-4">
              {Object.entries(data.report.totals).map(([key, value]) => (
                <div key={key} className="text-sm">
                  <span className="text-muted">{key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}: </span>
                  <span className="font-semibold text-foreground">₹{value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
