import { PublicTransactionsView } from "@/components/PublicTransactionsView";

export default function PublicTransactionsPage() {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Transaction History</h1>
        <p className="text-sm text-muted">Browse every income and expense recorded in the shared account.</p>
      </div>
      <PublicTransactionsView />
    </div>
  );
}
