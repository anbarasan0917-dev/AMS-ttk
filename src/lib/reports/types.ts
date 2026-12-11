export interface ReportColumn {
  key: string;
  label: string;
  align?: "left" | "right";
}

export interface ReportResult {
  title: string;
  subtitle?: string;
  columns: ReportColumn[];
  rows: Record<string, string | number>[];
  totals?: Record<string, string | number>;
  generatedAt: Date;
}

export const REPORT_TYPES = [
  "overall",
  "member-income",
  "member-expense",
  "category-expense",
  "monthly-income",
  "monthly-expense",
  "yearly-summary",
  "date-wise",
] as const;

export type ReportType = (typeof REPORT_TYPES)[number];
