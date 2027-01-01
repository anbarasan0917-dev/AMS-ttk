import Link from "next/link";
import { LogIn, Wallet } from "lucide-react";
import { getBackgroundSettings } from "@/lib/websiteSettings";
import { BackgroundLayer } from "@/components/BackgroundLayer";
import { ContentOpacityVar } from "@/components/ContentOpacityVar";
import { ThemeToggle } from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const background = await getBackgroundSettings();

  return (
    <div className="relative flex min-h-screen flex-col">
      <ContentOpacityVar value={background.contentOpacity} />
      <BackgroundLayer settings={background} />
      <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-brand-foreground">
              <Wallet size={18} />
            </span>
            <span className="hidden sm:inline">Account Maintenance System</span>
            <span className="sm:hidden">AMS</span>
          </Link>
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface-alt hover:text-foreground"
            >
              Dashboard
            </Link>
            <Link
              href="/transactions"
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface-alt hover:text-foreground"
            >
              Transactions
            </Link>
            <Link
              href="/categories"
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface-alt hover:text-foreground"
            >
              Categories
            </Link>
            <ThemeToggle />
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-sm font-medium text-brand-foreground transition hover:opacity-90"
            >
              <LogIn size={15} />
              <span className="hidden sm:inline">Admin Login</span>
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      <footer className="border-t border-border px-4 py-4 text-center text-xs text-muted sm:px-6">
        Account Maintenance System &middot; Amounts shown in Indian Rupees (₹)
      </footer>
    </div>
  );
}
