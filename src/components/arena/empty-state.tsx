import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: { href: "/consoles"; label: string };
}) {
  return (
    <div className="rise-in flex flex-col items-center gap-3 px-6 pt-24 text-center">
      {Icon && (
        <span className="mb-2 flex size-14 items-center justify-center rounded-2xl bg-card">
          <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
        </span>
      )}
      <h2 className="text-xl font-bold text-balance">{title}</h2>
      <p className="max-w-sm text-sm leading-relaxed text-muted-foreground text-pretty">
        {description}
      </p>
      {action && (
        <Link
          to={action.href}
          className="mt-4 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 transition hover:brightness-110"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
