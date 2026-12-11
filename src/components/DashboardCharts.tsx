"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
} from "recharts";
import { formatINR } from "@/lib/money";

interface MonthlyPoint {
  month: string;
  income: number;
  expense: number;
  balance: number;
}

function monthLabel(key: string): string {
  const [year, month] = key.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
}

function CurrencyTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium text-foreground">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="font-medium">
          {p.name}: {formatINR(p.value)}
        </p>
      ))}
    </div>
  );
}

export function IncomeVsExpenseChart({ totalIncome, totalExpense }: { totalIncome: number; totalExpense: number }) {
  const data = [
    { name: "Income", value: totalIncome, fill: "var(--color-income)" },
    { name: "Expense", value: totalExpense, fill: "var(--color-expense)" },
  ];

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" vertical={false} />
        <XAxis dataKey="name" stroke="var(--color-chart-ink-secondary)" fontSize={12} tickLine={false} axisLine={{ stroke: "var(--color-chart-axis)" }} />
        <YAxis
          stroke="var(--color-chart-ink-secondary)"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => formatINR(v).replace(".00", "")}
          width={90}
        />
        <Tooltip content={<CurrencyTooltip />} cursor={{ fill: "var(--color-surface-alt)" }} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={80} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MonthlyOverviewChart({ data }: { data: MonthlyPoint[] }) {
  const chartData = data.map((d) => ({ ...d, label: monthLabel(d.month) }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" vertical={false} />
        <XAxis dataKey="label" stroke="var(--color-chart-ink-secondary)" fontSize={12} tickLine={false} axisLine={{ stroke: "var(--color-chart-axis)" }} />
        <YAxis
          stroke="var(--color-chart-ink-secondary)"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => formatINR(v).replace(".00", "")}
          width={90}
        />
        <Tooltip content={<CurrencyTooltip />} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="income" name="Income" stroke="var(--color-income)" strokeWidth={2} dot={{ r: 3 }} />
        <Line type="monotone" dataKey="expense" name="Expense" stroke="var(--color-expense)" strokeWidth={2} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
