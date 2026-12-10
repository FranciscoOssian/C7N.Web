"use client";

import { useEffect, useRef, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import { useTheme } from "next-themes";
import {
  ChevronLeft,
  Download,
  Eraser,
  FileUp,
  History,
  Keyboard,
  Loader2,
  MoreHorizontal,
  Play,
  Redo2,
  Square,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { ImportDialog } from "@/components/common/import-dialog";
import { LOCALE_NAMES, useChangeLocale } from "@/components/common/locale-switcher";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tip } from "@/components/ui/tooltip";
import { useNodeCatalog } from "@/lib/api/hooks";
import { downloadJson, safeFilename } from "@/lib/download";
import { locales } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/provider";
import { useGuardedNavigate } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { graphToWorkflow } from "@/lib/workflow-io";
import { useEditorStore } from "@/stores/editor";
import { selectIsRunning, useExecutionStore } from "@/stores/execution";
import { useUiStore } from "@/stores/ui";
import { useWorkflowActions } from "./use-workflow-actions";

function InlineName() {
  const { t } = useI18n();
  const name = useEditorStore((s) => s.name);
  const dirty = useEditorStore((s) => s.dirty);
  const setName = useEditorStore((s) => s.setName);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) ref.current?.select();
  }, [editing]);

  const commit = () => {
    const v = draft.trim();
    if (v && v !== name) setName(v);
    setEditing(false);
  };

  return (
    <div className="flex min-w-0 items-center justify-center gap-2">
      {editing ? (
        <input
          ref={ref}
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") setEditing(false);
          }}
          aria-label={t("topbar.rename")}
          className="h-8 w-56 rounded-lg bg-input px-2 text-center text-[14px] font-semibold outline-none ring-2 ring-ring/50 sm:w-72"
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            setDraft(name);
            setEditing(true);
          }}
          title={t("topbar.rename")}
          className="min-w-0 max-w-[16rem] truncate rounded-lg px-2 py-1 text-[14px] font-semibold tracking-[-0.01em] transition-colors hover:bg-accent sm:max-w-sm"
        >
          {name || t("workflow.untitled")}
        </button>
      )}
      {dirty && (
        <span className="flex shrink-0 items-center gap-1.5 text-[12px] text-muted-foreground" title={t("topbar.unsaved")}>
          <span className="size-1.5 rounded-full bg-warning" />
          <span className="hidden md:inline">{t("topbar.edited")}</span>
        </span>
      )}
    </div>
  );
}

export function Topbar() {
  const { t, locale } = useI18n();
  const rf = useReactFlow();
  const { go } = useGuardedNavigate();
  const { save, execute, cancel, clear } = useWorkflowActions();
  const catalog = useNodeCatalog().data;
  const { theme, setTheme } = useTheme();
  const changeLocale = useChangeLocale();

  const dirty = useEditorStore((s) => s.dirty);
  const canUndo = useEditorStore((s) => s.past.length > 0);
  const canRedo = useEditorStore((s) => s.future.length > 0);
  const running = useExecutionStore(selectIsRunning);
  const cancelling = useExecutionStore((s) => s.cancelling);
  const hasExecutionId = useExecutionStore((s) => !!s.executionId);
  const hasExecution = useExecutionStore((s) => s.status !== null);

  const [saving, setSaving] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const doSave = async () => {
    setSaving(true);
    await save();
    setSaving(false);
  };

  const doExport = () => {
    const s = useEditorStore.getState();
    if (!s.workflowId) return;
    downloadJson(safeFilename(s.name), graphToWorkflow({ workflowId: s.workflowId, name: s.name, nodes: s.nodes, edges: s.edges }, catalog));
  };

  return (
    <header className="glass relative z-20 grid h-[52px] shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-3 shadow-[0_0.5px_0_var(--border)]">
      <div className="flex min-w-0 items-center">
        <button
          type="button"
          onClick={() => go("/workflows")}
          className="flex items-center gap-0.5 rounded-lg py-1.5 pl-1 pr-2 text-[14px] font-medium text-primary transition-opacity hover:opacity-70"
        >
          <ChevronLeft className="size-5" strokeWidth={2.25} />
          <span className="hidden sm:inline">{t("topbar.workflows")}</span>
        </button>
      </div>

      <InlineName />

      <div className="flex min-w-0 items-center justify-end gap-1">
        <Tip label={`${t("topbar.undo")} (Ctrl+Z)`}>
          <Button variant="ghost" size="icon-sm" disabled={!canUndo} onClick={() => useEditorStore.getState().undo()} aria-label={t("topbar.undo")}>
            <Undo2 />
          </Button>
        </Tip>
        <Tip label={`${t("topbar.redo")} (Ctrl+Y)`}>
          <Button variant="ghost" size="icon-sm" disabled={!canRedo} onClick={() => useEditorStore.getState().redo()} aria-label={t("topbar.redo")}>
            <Redo2 />
          </Button>
        </Tip>

        <Tip label={t("history.title")}>
          <Button variant="ghost" size="icon-sm" onClick={() => useUiStore.getState().setHistoryOpen(true)} aria-label={t("history.title")}>
            <History />
          </Button>
        </Tip>

        {hasExecution && !running && (
          <Tip label={t("run.clearHint")}>
            <Button variant="secondary" size="sm" className="animate-[c7n-rise_200ms_var(--ease-spring)]" onClick={clear}>
              <Eraser /> <span className="hidden lg:inline">{t("run.clear")}</span>
            </Button>
          </Tip>
        )}

        <Tip label={`${t("common.save")} (Ctrl+S)`}>
          <Button variant="secondary" size="sm" disabled={!dirty || saving} className={cn(dirty && "text-primary")} onClick={doSave}>
            {saving && <Loader2 className="animate-spin" />}
            {t("common.save")}
          </Button>
        </Tip>
        {running ? (
          hasExecutionId ? (
            <Tip label={cancelling ? t("run.cancelling") : t("run.cancel")}>
              <Button
                size="sm"
                variant="secondary"
                disabled={cancelling || saving}
                aria-label={cancelling ? t("run.cancelling") : t("run.cancel")}
                onClick={() => void cancel()}
              >
                {cancelling ? <Loader2 className="animate-spin" /> : <Square className="size-3 fill-current" />}
                <span className="hidden sm:inline">{cancelling ? t("run.cancelling") : t("run.cancel")}</span>
              </Button>
            </Tip>
          ) : (
            <Tip label={t("run.running")}>
              <Button size="sm" disabled aria-label={t("run.running")}>
                <Loader2 className="animate-spin" />
                <span className="hidden sm:inline">{t("run.running")}</span>
              </Button>
            </Tip>
          )
        ) : (
          <Tip label={`${t("run.execute")} (Ctrl+Enter)`}>
            <Button size="sm" disabled={saving} aria-label={t("run.execute")} onClick={() => void execute()}>
              <Play className="size-3.5 fill-current" />
              <span className="hidden sm:inline">{t("run.execute")}</span>
            </Button>
          </Tip>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={t("topbar.more")}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={doExport}>
              <Download /> {t("topbar.export")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setImportOpen(true)}>
              <FileUp /> {t("topbar.import")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => useUiStore.getState().setShortcutsOpen(true)}>
              <Keyboard /> {t("shortcuts.title")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>{t("topbar.appearance")}</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={theme ?? "system"} onValueChange={setTheme}>
              <DropdownMenuRadioItem value="light">{t("theme.light")}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark">{t("theme.dark")}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system">{t("theme.system")}</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>{t("topbar.language")}</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={locale} onValueChange={changeLocale}>
              {locales.map((l) => (
                <DropdownMenuRadioItem key={l} value={l}>
                  {LOCALE_NAMES[l]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onImport={(wf) => {
          useEditorStore.getState().replaceGraph(wf);
          setImportOpen(false);
          toast.success(t("toast.imported"));
          setTimeout(() => rf.fitView({ padding: 0.25, maxZoom: 1, duration: 300 }), 50);
        }}
      />
    </header>
  );
}
