import React from "react";
import { ChevronRight, Home } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface BreadcrumbItem {
  label: string;
  path?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  /** When set, replaces the home icon with a text link (e.g. Workspaces). */
  rootLink?: { label: string; path: string };
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({ items, rootLink }) => {
  const navigate = useNavigate();

  return (
    <nav
      aria-label="Breadcrumb"
      className="mb-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-slate-500 dark:text-slate-400"
    >
      {rootLink ? (
        <button
          type="button"
          onClick={() => navigate(rootLink.path)}
          className="shrink-0 rounded p-0.5 text-slate-500 transition-colors hover:text-slate-900 hover:underline dark:hover:text-slate-100"
        >
          {rootLink.label}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => navigate("/workspaces")}
          className="flex shrink-0 items-center rounded p-0.5 text-slate-500 transition-colors hover:text-slate-900 hover:underline dark:hover:text-slate-100"
          title="Workspaces"
          aria-label="Workspaces home"
        >
          <Home size={14} strokeWidth={2} aria-hidden />
        </button>
      )}

      {items.map((item, index) => (
        <React.Fragment key={index}>
          <ChevronRight
            size={14}
            strokeWidth={2}
            className="shrink-0 text-slate-300 dark:text-slate-600"
            aria-hidden
          />
          {item.path ? (
            <button
              type="button"
              onClick={() => navigate(item.path!)}
              className="min-w-0 max-w-[min(280px,55vw)] truncate text-left text-slate-500 transition-colors hover:text-slate-900 hover:underline dark:hover:text-slate-100"
            >
              {item.label}
            </button>
          ) : (
            <span
              className="min-w-0 max-w-[min(280px,55vw)] truncate font-medium text-slate-900 dark:text-slate-100"
              aria-current="page"
            >
              {item.label}
            </span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
};
