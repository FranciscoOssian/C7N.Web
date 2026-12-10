"use client";

import { PanelLeftClose, PanelLeftOpen, Workflow as WorkflowIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LocaleSwitcher } from "@/components/common/locale-switcher";
import { Logo } from "@/components/common/logo";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { Link } from "@/lib/i18n/link";
import { useT } from "@/lib/i18n/provider";
import { usePersistentBool } from "@/lib/use-persistent-bool";
import { cn } from "@/lib/utils";

export function AppSidebar() {
  const t = useT();
  const [collapsed, setCollapsed] = usePersistentBool("c7n.home.sidebar", () => window.innerWidth < 768);

  return (
    <aside className={cn("glass z-10 flex shrink-0 flex-col shadow-[0.5px_0_0_var(--border)] transition-[width] duration-300 ease-[var(--ease-spring)]", collapsed ? "w-16" : "w-60")}>
      <div className={cn("flex h-16 items-center gap-2.5 px-5", collapsed && "justify-center px-0")}>
        <Logo className="size-6 shrink-0" />
        {!collapsed && <span className="text-[16px] font-semibold tracking-[-0.02em]">C7N</span>}
      </div>

      <nav className="flex-1 px-3">
        <Link
          href="/workflows"
          title={t("nav.workflows")}
          className={cn("flex items-center gap-2.5 rounded-[10px] bg-accent px-3 py-2 text-[14px] font-medium", collapsed && "justify-center px-0")}
        >
          <WorkflowIcon className="size-[18px] shrink-0 text-primary" />
          {!collapsed && t("nav.workflows")}
        </Link>
      </nav>

      <div className={cn("flex gap-1 p-3", collapsed ? "flex-col items-center" : "items-center")}>
        <ThemeToggle />
        <LocaleSwitcher />
        <Button
          variant="ghost"
          size="icon-sm"
          className={cn(!collapsed && "ml-auto")}
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? t("sidebar.expand") : t("sidebar.collapse")}
          title={collapsed ? t("sidebar.expand") : t("sidebar.collapse")}
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </Button>
      </div>
    </aside>
  );
}
