import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { AdminTabs } from "@/components/admin/AdminTabs";

export const metadata: Metadata = {
  title: "GM MODE",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="pixel rounded-full bg-ink px-3 py-1.5 text-xs text-mc-yellow">GM MODE</span>
          <AdminTabs />
        </div>
        <div className="flex items-center gap-3 text-xs font-bold text-ink-soft">
          <span>
            GM: <span className="pixel text-ink">{session.sub}</span>
          </span>
          <a href="/api/auth/logout" className="btn-game bg-white px-3 py-1.5 text-xs text-candy-deep [--btn-ring:var(--color-candy-deep)]">
            ログアウト
          </a>
        </div>
      </div>
      {children}
    </div>
  );
}
