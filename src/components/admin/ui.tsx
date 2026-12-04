"use client";

import { createPortal } from "react-dom";
import { useEffect, type ComponentType, type ReactNode } from "react";
import {
  AlertIcon,
  CheckIcon,
  CloseIcon,
  InfoIcon,
} from "@/components/admin/icons";

type ButtonVariant = "primary" | "ghost" | "quiet" | "danger";

export function Button({
  variant = "ghost",
  icon: Icon,
  children,
  className = "",
  type = "button",
  ...rest
}: {
  variant?: ButtonVariant;
  icon?: ComponentType<{ className?: string }>;
  children?: ReactNode;
  className?: string;
  type?: "button" | "submit";
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const variantClass = {
    primary: "a-btn-primary",
    ghost: "a-btn-ghost",
    quiet: "a-btn-quiet",
    danger: "a-btn-ghost a-btn-danger",
  }[variant];

  return (
    <button
      type={type}
      className={`a-btn ${variantClass} ${className}`}
      {...rest}
    >
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {children}
    </button>
  );
}

export function IconButton({
  icon: Icon,
  label,
  danger = false,
  className = "",
  ...rest
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  danger?: boolean;
  className?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`a-icon-btn ${danger ? "a-icon-btn-danger" : ""} ${className}`}
      {...rest}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

export type ChipTone = "neutral" | "accent" | "ok" | "warn";

export function Chip({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: ChipTone;
  children: ReactNode;
  className?: string;
}) {
  return <span className={`a-chip a-chip-${tone} ${className}`}>{children}</span>;
}

export function PanelHeader({
  title,
  description,
  meta,
  actions,
}: {
  title: string;
  description?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="a-page-head">
      <div className="a-page-intro">
        <h1 className="a-title">{title}</h1>
        {description && <p className="a-sub">{description}</p>}
        {meta && <div className="a-page-meta">{meta}</div>}
      </div>
      {actions && <div className="a-page-actions">{actions}</div>}
    </header>
  );
}

type NoticeTone = "ok" | "error" | "info" | "warn";

const NOTICE_ICON: Record<NoticeTone, ComponentType<{ className?: string }>> = {
  ok: CheckIcon,
  error: AlertIcon,
  warn: AlertIcon,
  info: InfoIcon,
};

const NOTICE_COLOR: Record<NoticeTone, string> = {
  ok: "var(--color-a-ok)",
  error: "var(--color-a-danger)",
  warn: "var(--color-a-warn)",
  info: "var(--color-a-dim)",
};

export function Notice({
  tone = "info",
  children,
  onDismiss,
}: {
  tone?: NoticeTone;
  children: ReactNode;
  onDismiss?: () => void;
}) {
  const Icon = NOTICE_ICON[tone];
  const color = NOTICE_COLOR[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className="mb-4 flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-[0.8125rem] leading-relaxed"
      style={{
        borderColor: `color-mix(in srgb, ${color} 38%, transparent)`,
        backgroundColor: `color-mix(in srgb, ${color} 8%, transparent)`,
        color,
      }}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup pesan"
          className="-mr-1 -mt-0.5 shrink-0 rounded p-1 opacity-70 transition-opacity hover:opacity-100"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  hint,
  action,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  hint?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[var(--color-a-line-2)] px-6 py-10 text-center">
      <span className="mb-1 flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-a-line)] bg-[var(--color-a-surface)] text-[var(--color-a-faint)]">
        <Icon className="h-4 w-4" />
      </span>
      <p className="text-sm font-medium text-[var(--color-a-text)]">{title}</p>
      {hint && (
        <p className="max-w-md text-xs leading-relaxed text-[var(--color-a-dim)]">
          {hint}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="a-list">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex items-center gap-3.5 border-b border-[var(--color-a-line)] px-3.5 py-3.5"
        >
          <div className="a-skel h-9 w-9 shrink-0 rounded-md" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="a-skel h-3" style={{ width: `${52 - i * 5}%` }} />
            <div className="a-skel h-2.5" style={{ width: `${34 - i * 3}%` }} />
          </div>
          <div className="a-skel h-8 w-16 shrink-0 rounded-md" />
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      aria-hidden="true"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-xl border border-[var(--color-a-line)]"
        >
          <div className="a-skel aspect-[4/3] w-full rounded-none" />
          <div className="flex flex-col gap-2 p-3">
            <div className="a-skel h-3 w-2/3" />
            <div className="a-skel h-2.5 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function FormActions({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[var(--color-a-line)] pt-4">
      {children}
    </div>
  );
}

export function SegmentedFilter<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { key: T; label: string; count?: number }[];
  value: T;
  onChange: (key: T) => void;
}) {
  return (
    <>
      <div
        className="a-seg hidden sm:inline-flex"
        role="group"
        aria-label={label}
      >
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            onClick={() => onChange(o.key)}
            aria-pressed={value === o.key}
            className="a-tab"
          >
            {o.label}
            {o.count !== undefined && (
              <span className="a-data ml-1.5 opacity-70">{o.count}</span>
            )}
          </button>
        ))}
      </div>

      <div className="relative w-full sm:hidden">
        <label className="sr-only" htmlFor={`seg-${label}`}>
          {label}
        </label>
        <select
          id={`seg-${label}`}
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
          className="w-full appearance-none rounded-lg border border-[var(--color-a-line-2)] bg-[var(--color-a-surface)] px-3 py-2.5 pr-9 text-xs font-medium text-[var(--color-a-text)] outline-none transition-colors focus:border-[var(--color-a-accent)]"
        >
          {options.map((o) => (
            <option key={o.key} value={o.key}>
              {o.label}
              {o.count !== undefined ? ` (${o.count})` : ""}
            </option>
          ))}
        </select>
        <svg
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-a-faint)]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
    </>
  );
}

export function Drawer({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  const overlay = (
    <div
      className="a-drawer-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="a-drawer-panel"
      >
        <div className="a-drawer-head">
          <div className="min-w-0">
            <h2 className="a-title">{title}</h2>
            {subtitle && (
              <p className="mt-1 text-xs leading-relaxed text-[var(--color-a-dim)]">
                {subtitle}
              </p>
            )}
          </div>
          <IconButton
            icon={CloseIcon}
            label="Tutup panel"
            onClick={onClose}
            autoFocus
          />
        </div>
        <div className="a-drawer-body">{children}</div>
        {footer && <div className="a-drawer-foot">{footer}</div>}
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(overlay, document.body);
}
