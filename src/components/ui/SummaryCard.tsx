import type { LucideIcon } from "lucide-react";
import clsx from "clsx";

interface SummaryCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  tone?: "default" | "income" | "expense" | "brand";
}

const toneClasses: Record<string, string> = {
  default: "bg-surface-alt text-foreground",
  income: "bg-income/10 text-income",
  expense: "bg-expense/10 text-expense",
  brand: "bg-brand/10 text-brand",
};

export function SummaryCard({ label, value, icon: Icon, tone = "default" }: SummaryCardProps) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted">{label}</span>
        <span className={clsx("flex h-9 w-9 items-center justify-center rounded-lg", toneClasses[tone])}>
          <Icon size={18} />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{value}</p>
    </div>
  );
}
