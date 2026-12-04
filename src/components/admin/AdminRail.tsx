"use client";

import { useEffect, useRef, type ComponentType } from "react";
import { useAdminCounts } from "@/components/admin/admin-counts";
import {
  ProjectIcon,
  BadgeIcon,
  ImageIcon,
  ChatIcon,
  InboxIcon,
  LayoutIcon,
  ChartIcon,
  BriefcaseIcon,
  QuoteIcon,
  CloseIcon,
} from "@/components/admin/icons";

export type TabKey =
  | "messages"
  | "analytics"
  | "site"
  | "experience"
  | "testimonials"
  | "projects"
  | "certifications"
  | "gallery"
  | "comments";

type Item = {
  key: TabKey;
  label: string;
  Icon: ComponentType<{ className?: string }>;
};

type Group = {
  label: string;
  items: Item[];
};

export const RAIL_GROUPS: Group[] = [
  {
    label: "Masuk",
    items: [
      { key: "messages", label: "Pesan", Icon: InboxIcon },
      { key: "comments", label: "Komentar", Icon: ChatIcon },
    ],
  },
  {
    label: "Konten",
    items: [
      { key: "site", label: "Konten situs", Icon: LayoutIcon },
      { key: "experience", label: "Pengalaman", Icon: BriefcaseIcon },
      { key: "testimonials", label: "Testimoni", Icon: QuoteIcon },
      { key: "projects", label: "Proyek", Icon: ProjectIcon },
    ],
  },
  {
    label: "Pustaka",
    items: [
      { key: "certifications", label: "Sertifikasi", Icon: BadgeIcon },
      { key: "gallery", label: "Galeri", Icon: ImageIcon },
      { key: "analytics", label: "Statistik", Icon: ChartIcon },
    ],
  },
];

export const ALL_TABS: TabKey[] = RAIL_GROUPS.flatMap((g) =>
  g.items.map((i) => i.key),
);

export function isTabKey(value: string): value is TabKey {
  return (ALL_TABS as string[]).includes(value);
}

export function tabLabel(key: TabKey): string {
  for (const group of RAIL_GROUPS) {
    const found = group.items.find((i) => i.key === key);
    if (found) return found.label;
  }
  return key;
}

function RailLink({
  item,
  active,
  badge,
  onNavigate,
}: {
  item: Item;
  active: boolean;
  badge?: number;
  onNavigate: (key: TabKey) => void;
}) {
  const { key, label, Icon } = item;
  return (
    <a
      href={`#${key}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        onNavigate(key);
      }}
      aria-current={active ? "page" : undefined}
      className="a-rail-link"
    >
      <Icon className="h-4 w-4 shrink-0 opacity-75" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span
          className="a-data shrink-0 rounded-full px-1.5 py-0.5 text-[0.625rem] font-semibold leading-none"
          style={{
            backgroundColor: "var(--color-a-accent)",
            color: "var(--color-a-on-accent)",
          }}
          aria-label={`${badge} menunggu`}
        >
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </a>
  );
}

function RailBody({
  tab,
  onNavigate,
}: {
  tab: TabKey;
  onNavigate: (key: TabKey) => void;
}) {
  const { messages, comments } = useAdminCounts();

  const badgeFor = (key: TabKey): number | undefined => {
    if (key === "messages") return messages;
    if (key === "comments") return comments;
    return undefined;
  };

  return (
    <nav aria-label="Seksi panel admin" className="flex flex-col">
      {RAIL_GROUPS.map((group) => (
        <div key={group.label} className="a-nav-group">
          <span className="a-nav-label">{group.label}</span>
          <div className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <RailLink
                key={item.key}
                item={item}
                active={tab === item.key}
                badge={badgeFor(item.key)}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <span className="a-brand">
      AU<span className="text-[var(--color-a-accent)]">ROSE</span>
    </span>
  );
}

export default function AdminRail({
  tab,
  onNavigate,
  open,
  onClose,
}: {
  tab: TabKey;
  onNavigate: (key: TabKey) => void;
  open: boolean;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  function navigate(key: TabKey) {
    onNavigate(key);
    onClose();
  }

  return (
    <>
      <aside className="a-sidebar">
        <div className="a-sidebar-head">
          <Brand />
          <span className="ml-auto a-key">Admin</span>
        </div>
        <div className="a-sidebar-body">
          <RailBody tab={tab} onNavigate={navigate} />
        </div>
        <div className="a-sidebar-foot">
          <p className="a-micro text-[var(--color-a-faint)]">
            portofolio v2 · panel internal
          </p>
        </div>
      </aside>

      {open && (
        <div className="lg:hidden">
          <div className="a-veil" onClick={onClose} role="presentation" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu panel admin"
            className="a-mdrawer"
          >
            <div className="a-sidebar-head">
              <Brand />
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Tutup menu"
                className="a-icon-btn ml-auto"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <div className="a-sidebar-body">
              <RailBody tab={tab} onNavigate={navigate} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
