"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ProjectsManager from "@/components/admin/ProjectsManager";
import CertificationsManager from "@/components/admin/CertificationsManager";
import GalleryManager from "@/components/admin/GalleryManager";
import CommentsManager from "@/components/admin/CommentsManager";
import MessagesManager from "@/components/admin/MessagesManager";
import SiteContentManager from "@/components/admin/SiteContentManager";
import ExperienceManager from "@/components/admin/ExperienceManager";
import TestimonialsManager from "@/components/admin/TestimonialsManager";
import AnalyticsPanel from "@/components/admin/AnalyticsPanel";
import AdminRail, {
  isTabKey,
  tabLabel,
  type TabKey,
} from "@/components/admin/AdminRail";
import { AdminCountsProvider } from "@/components/admin/admin-counts";
import { EmptyState } from "@/components/admin/ui";
import {
  ExternalIcon,
  SignOutIcon,
  LockIcon,
  MenuIcon,
} from "@/components/admin/icons";

export default function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("messages");
  const [navOpen, setNavOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

  useEffect(() => {
    function syncFromHash() {
      const raw = window.location.hash.replace(/^#/, "");
      if (isTabKey(raw)) setTab(raw);
    }
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  const navigate = useCallback((key: TabKey) => {
    setTab(key);
    setNavOpen(false);
    window.history.replaceState(null, "", `#${key}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  async function signOut() {
    setSigningOut(true);
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  if (!configured) {
    return (
      <div className="admin-scale a-shell min-h-[100dvh] px-5 py-10 text-[var(--color-a-text)]">
        <div className="mx-auto flex w-full max-w-md items-start justify-center">
          <div className="a-panel w-full p-7 text-center">
            <span className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-a-line)] text-[var(--color-a-accent)]">
              <LockIcon className="h-4 w-4" />
            </span>
            <p className="a-key mb-1.5">Konfigurasi</p>
            <h1 className="a-title mb-2 text-xl">Belum siap dipakai</h1>
            <p className="mb-5 text-[0.8125rem] leading-relaxed text-[var(--color-a-dim)]">
              Variabel lingkungan Supabase belum ada. Tambahkan{" "}
              <code className="a-data text-[var(--color-a-accent)]">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              dan{" "}
              <code className="a-data text-[var(--color-a-accent)]">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{" "}
              ke <code className="a-data">.env.local</code>, lalu jalankan ulang
              server.
            </p>
            <Link href="/" className="a-btn a-btn-ghost">
              Kembali ke situs
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminCountsProvider>
      <div className="admin-scale a-shell text-[var(--color-a-text)]">
        <AdminRail
          tab={tab}
          onNavigate={navigate}
          open={navOpen}
          onClose={() => setNavOpen(false)}
        />

        <div className="a-main">
          <header className="a-topbar">
            <button
              type="button"
              onClick={() => setNavOpen(true)}
              aria-label="Buka menu seksi"
              className="a-icon-btn lg:hidden"
            >
              <MenuIcon className="h-4 w-4" />
            </button>

            <div className="a-crumb min-w-0">
              <span className="hidden shrink-0 sm:inline">Panel admin</span>
              <span className="a-crumb-sep hidden shrink-0 sm:inline">/</span>
              <span className="a-crumb-current">{tabLabel(tab)}</span>
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="a-btn a-btn-ghost"
              >
                <ExternalIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Lihat situs</span>
              </a>
              <button
                type="button"
                onClick={signOut}
                disabled={signingOut}
                aria-label="Keluar dari panel admin"
                title="Keluar"
                className="a-icon-btn a-icon-btn-danger"
              >
                <SignOutIcon className="h-4 w-4" />
              </button>
            </div>
          </header>

          <main className="a-page">
            <div key={tab} className="admin-fade-up">
              {tab === "messages" && <MessagesManager />}
              {tab === "analytics" && <AnalyticsPanel />}
              {tab === "site" && <SiteContentManager />}
              {tab === "experience" && <ExperienceManager />}
              {tab === "testimonials" && <TestimonialsManager />}
              {tab === "projects" && <ProjectsManager />}
              {tab === "certifications" && <CertificationsManager />}
              {tab === "gallery" && <GalleryManager />}
              {tab === "comments" && <CommentsManager />}
              {!isTabKey(tab) && (
                <EmptyState
                  icon={LockIcon}
                  title="Seksi tidak ditemukan"
                  hint="Pilih seksi lain dari menu di samping."
                />
              )}
            </div>
          </main>
        </div>
      </div>
    </AdminCountsProvider>
  );
}
