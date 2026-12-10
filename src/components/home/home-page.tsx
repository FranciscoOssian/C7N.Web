"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, FileUp, Loader2, Plus, RefreshCw, Search, Trash2, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { AppSidebar } from "@/components/home/app-sidebar";
import { ImportDialog } from "@/components/common/import-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api, ApiError, API_URL } from "@/lib/api/client";
import { createWorkflowWithFreshId } from "@/lib/api/create";
import { queryKeys, useWorkflows } from "@/lib/api/hooks";
import type { Workflow, WorkflowSummary } from "@/lib/api/types";
import { Link } from "@/lib/i18n/link";
import { useLocalePath, useT } from "@/lib/i18n/provider";
import { deleteLayout, deleteRunsFor } from "@/lib/layout-db";
import { errorMessage } from "@/lib/utils";

export function HomePage() {
  const t = useT();
  const router = useRouter();
  const lp = useLocalePath();
  const qc = useQueryClient();
  const { data, isLoading, error, refetch, isFetching } = useWorkflows();

  const [query, setQuery] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [toDelete, setToDelete] = useState<WorkflowSummary | null>(null);

  const open = (id: string) => router.push(lp(`/workflows/${id}`));

  const create = useMutation({
    mutationFn: (seed: Omit<Workflow, "id">) => createWorkflowWithFreshId(seed),
    onSuccess: (wf) => {
      void qc.invalidateQueries({ queryKey: queryKeys.workflows });
      setImportOpen(false);
      open(wf.id);
    },
    onError: (e) => toast.error(t("toast.createFailed"), { description: errorMessage(e) }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await api.deleteWorkflow(id);
      await deleteLayout(id); // também limpa as posições salvas no IndexedDB
      await deleteRunsFor(id); // e o histórico local de execuções
    },
    onSuccess: () => {
      toast.success(t("toast.deleted", { name: toDelete?.name ?? "" }));
      setToDelete(null);
      void qc.invalidateQueries({ queryKey: queryKeys.workflows });
    },
    onError: (e) => toast.error(t("toast.deleteFailed"), { description: errorMessage(e) }),
  });

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...(data ?? [])]
      .filter((w) => !q || w.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [data, query]);

  const unreachable = error instanceof ApiError && error.status === 0;

  return (
    <div className="flex h-dvh">
      <AppSidebar />
      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-background">
        <div className="mx-auto w-full max-w-3xl flex-1 px-5 pb-16 pt-12 sm:px-8">
          <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
            <div className="mr-auto">
              <h1 className="text-[34px] font-bold leading-none tracking-[-0.03em]">{t("home.title")}</h1>
              {data && <p className="mt-2 text-[14px] text-muted-foreground">{t("home.count", { count: data.length })}</p>}
            </div>
            <Button variant="secondary" onClick={() => setImportOpen(true)}>
              <FileUp /> {t("home.import")}
            </Button>
            <Button onClick={() => create.mutate({ name: t("workflow.defaultName"), nodes: [], connections: [] })} disabled={create.isPending}>
              {create.isPending ? <Loader2 className="animate-spin" /> : <Plus strokeWidth={2.5} />} {t("home.new")}
            </Button>
          </div>

          <div className="relative mt-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("home.search")}
              aria-label={t("home.search")}
              className="h-10 rounded-full pl-10 text-[15px]"
            />
          </div>

          <div className="mt-6">
            {isLoading ? (
              <div className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> {t("common.loading")}
              </div>
            ) : error ? (
              <div className="py-16 text-center">
                <WifiOff className="mx-auto mb-3 size-7 text-muted-foreground" />
                <p className="text-[17px] font-semibold tracking-[-0.01em]">{unreachable ? t("home.unreachable", { url: API_URL }) : t("home.loadFailed")}</p>
                <p className="mt-1 text-[13px] text-muted-foreground">{errorMessage(error)}</p>
                {unreachable && <p className="mx-auto mt-2 max-w-md text-[12px] text-muted-foreground">{t("home.corsHint")}</p>}
                <Button variant="secondary" className="mt-5" onClick={() => refetch()} disabled={isFetching}>
                  <RefreshCw className={isFetching ? "animate-spin" : ""} /> {t("common.retry")}
                </Button>
              </div>
            ) : items.length === 0 ? (
              <div className="py-20 text-center">
                <p className="text-[22px] font-semibold tracking-[-0.02em]">{query ? t("home.noResults") : t("home.empty")}</p>
                {!query && <p className="mx-auto mt-1.5 max-w-xs text-[14px] text-muted-foreground">{t("home.emptyHint")}</p>}
              </div>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-[18px] bg-card shadow-[var(--shadow-card)]">
                {items.map((w) => (
                  <li key={w.id} className="group relative flex items-center transition-colors hover:bg-accent/60">
                    <Link href={`/workflows/${w.id}`} className="flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-5 pr-3">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[15px] font-medium tracking-[-0.01em]">{w.name || t("workflow.untitled")}</div>
                        <div className="truncate text-[12px] text-muted-foreground">{w.id}</div>
                      </div>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="mr-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
                      onClick={() => setToDelete(w)}
                      aria-label={t("common.delete")}
                      title={t("common.delete")}
                    >
                      <Trash2 />
                    </Button>
                    <ChevronRight className="mr-4 size-4 shrink-0 text-muted-foreground/60" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </main>

      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        busy={create.isPending}
        onImport={(wf) => create.mutate({ name: wf.name, nodes: wf.nodes, connections: wf.connections })}
      />

      <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("delete.title")}</DialogTitle>
            <DialogDescription>{t("delete.description", { name: toDelete?.name ?? "" })}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setToDelete(null)}>
              {t("common.cancel")}
            </Button>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => toDelete && remove.mutate(toDelete.id)}>
              {remove.isPending && <Loader2 className="animate-spin" />} {t("common.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
