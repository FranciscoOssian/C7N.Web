"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock, Eye, History, Layers, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ApiError } from "@/lib/api/client";
import { useT } from "@/lib/i18n/provider";
import type { RunRecord } from "@/lib/layout-db";
import { loadRuns, removeRun } from "@/lib/runs";
import { clearExecution } from "@/lib/execution";
import { errorMessage } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor";
import { selectIsRunning, useExecutionStore } from "@/stores/execution";
import { useUiStore } from "@/stores/ui";
import { StatusBadge } from "./status-badge";

const duration = (r: RunRecord) => {
  if (!r.finishedAt) return null;
  const ms = r.finishedAt - r.startedAt;
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(2)}s`;
};

/**
 * Histórico LOCAL (IndexedDB, últimas {MAX} execuções por workflow). Não é histórico do servidor:
 * a API ainda não persiste execuções.
 */
export function HistoryDrawer() {
  const t = useT();
  const open = useUiStore((s) => s.historyOpen);
  const setOpen = useUiStore((s) => s.setHistoryOpen);
  const workflowId = useEditorStore((s) => s.workflowId);
  const running = useExecutionStore(selectIsRunning);
  const currentId = useExecutionStore((s) => s.executionId);
  const execStatus = useExecutionStore((s) => s.status);
  const viewing = useExecutionStore((s) => s.viewingRunId);
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [activeServerIds, setActiveServerIds] = useState<Set<string>>(new Set());
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [serverOk, setServerOk] = useState(true);

  const load = useCallback(async () => {
    if (!workflowId) return;
    setLoading(true);
    const res = await loadRuns(workflowId);
    setRuns(res.runs);
    setActiveServerIds(new Set(res.activeServerIds));
    setServerOk(res.serverOk);
    setLoading(false);
  }, [workflowId]);

  useEffect(() => {
    if (open) void load();
  }, [open, load, execStatus, currentId]);

  const isActive = (r: RunRecord) => (r.id === currentId && running) || activeServerIds.has(r.id);
  const isInterrupted = (r: RunRecord) =>
    (r.status === "Running" || r.status === "Pending") && !isActive(r);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="left-auto right-0 top-0 h-dvh max-h-dvh w-full translate-x-0 translate-y-0 grid-rows-[auto_1fr] gap-3 rounded-none border-y-0 border-r-0 p-0 sm:max-w-md">
        <div className="border-b p-4 pr-12">
          <DialogTitle className="flex items-center gap-2">
            <History className="size-4" /> {t("history.title")}
            <Badge>{runs.length}</Badge>
            {loading && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs">{serverOk ? t("history.note") : t("history.noteOffline")}</DialogDescription>
        </div>

        <ul className="flex flex-col gap-2 overflow-y-auto p-4 pt-1">
          {runs.length === 0 && !loading && <li className="py-10 text-center text-sm text-muted-foreground">{t("history.empty")}</li>}
          {runs.map((r, i) => (
            <li key={r.id} className="rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{t("history.run", { n: runs.length - i })}</span>
                {isInterrupted(r) ? <Badge variant="outline">{t("history.interrupted")}</Badge> : <StatusBadge status={r.status} />}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="ml-auto text-muted-foreground hover:text-destructive"
                  disabled={isActive(r) || deletingId === r.id}
                  title={isActive(r) ? t("history.deleteActive") : t("common.delete")}
                  aria-label={t("common.delete")}
                  onClick={async () => {
                    setDeletingId(r.id);
                    try {
                      await removeRun(r.id);
                      if (viewing === r.id) clearExecution();
                      void load();
                    } catch (e) {
                      if (e instanceof ApiError && e.status === 409) {
                        toast.error(t("toast.runDeleteActive"));
                        void load();
                      } else {
                        toast.error(t("toast.runDeleteFailed"), { description: errorMessage(e) });
                      }
                    } finally {
                      setDeletingId(null);
                    }
                  }}
                >
                  {deletingId === r.id ? <Loader2 className="animate-spin" /> : <Trash2 />}
                </Button>
              </div>
              <div className="mt-1.5 flex items-center gap-3 font-mono text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="size-3" /> {r.startedAt ? new Date(r.startedAt).toLocaleString() : "—"}
                  {duration(r) && ` (${duration(r)})`}
                </span>
                <span className="flex items-center gap-1">
                  <Layers className="size-3" /> {t("history.nodes", { count: Object.keys(r.nodes).length })}
                </span>
              </div>
              {r.status === "Failed" && r.error && (
                <p className="mt-2 whitespace-pre-wrap break-words rounded bg-destructive/10 p-2 font-mono text-[11px] text-destructive">
                  {r.error}
                </p>
              )}
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                disabled={running || viewing === r.id}
                onClick={() => {
                  useExecutionStore.getState().viewRun(r);
                  setOpen(false);
                }}
              >
                <Eye /> {viewing === r.id ? t("history.displayed") : t("history.view")}
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
