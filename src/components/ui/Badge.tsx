import clsx from "clsx";

export function Badge({
  children,
  tone = "default",
}: {
  children: React.ReactNode;
  tone?: "income" | "expense" | "default" | "active" | "inactive" | "brand";
}) {
  const toneClasses: Record<string, string> = {
    default: "bg-surface-alt text-muted",
    income: "bg-income/10 text-income",
    expense: "bg-expense/10 text-expense",
    active: "bg-income/10 text-income",
    inactive: "bg-expense/10 text-expense",
    brand: "bg-brand/10 text-brand",
  };

  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
        toneClasses[tone]
      )}
    >
      {children}
    </span>
  );
}
