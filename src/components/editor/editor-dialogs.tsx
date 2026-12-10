"use client";

import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { DictKey } from "@/lib/i18n/dictionaries";
import { useT } from "@/lib/i18n/provider";
import { useEditorStore } from "@/stores/editor";
import { useUiStore } from "@/stores/ui";
import { useAddNode } from "./use-add-node";
import { useWorkflowActions } from "./use-workflow-actions";

const SHORTCUTS: [string[], DictKey][] = [
  [["Ctrl", "S"], "shortcuts.save"],
  [["Ctrl", "Enter"], "shortcuts.run"],
  [["Ctrl", "Z"], "shortcuts.undo"],
  [["Ctrl", "Y"], "shortcuts.redo"],
  [["Ctrl", "C"], "shortcuts.copy"],
  [["Ctrl", "V"], "shortcuts.paste"],
  [["Ctrl", "D"], "shortcuts.duplicate"],
  [["Ctrl", "A"], "shortcuts.selectAll"],
  [["Delete"], "shortcuts.delete"],
  [["Shift", "Click"], "shortcuts.multiSelect"],
  [["Space", "Drag"], "shortcuts.pan"],
  [["N"], "shortcuts.addNode"],
  [["Double click"], "shortcuts.inspect"],
  [["?"], "shortcuts.help"],
];

export function ShortcutsDialog() {
  const t = useT();
  const open = useUiStore((s) => s.shortcutsOpen);
  const setOpen = useUiStore((s) => s.setShortcutsOpen);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("shortcuts.title")}</DialogTitle>
          <DialogDescription>{t("shortcuts.mac")}</DialogDescription>
        </DialogHeader>
        <ul className="divide-y text-sm">
          {SHORTCUTS.map(([keys, desc]) => (
            <li key={desc} className="flex items-center justify-between gap-3 py-2">
              <span>{t(desc)}</span>
              <span className="flex shrink-0 gap-1">
                {keys.map((k) => (
                  <kbd key={k} className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                    {k}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

/** A Engine exige um ManualTriggerNode: avisa antes de executar e oferece criar um. */
export function NoTriggerDialog() {
  const t = useT();
  const open = useUiStore((s) => s.noTriggerOpen);
  const setOpen = useUiStore((s) => s.setNoTriggerOpen);
  const add = useAddNode();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("noTrigger.title")}</DialogTitle>
          <DialogDescription>{t("noTrigger.description")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={() => {
              add("ManualTriggerNode");
              setOpen(false);
              toast.info(t("noTrigger.added"));
            }}
          >
            {t("noTrigger.add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Troca de tela dentro do app com alterações não salvas. */
export function LeaveDialog() {
  const t = useT();
  const router = useRouter();
  const pending = useUiStore((s) => s.pendingNav);
  const setPending = useUiStore((s) => s.setPendingNav);
  const { save } = useWorkflowActions();

  const leave = () => {
    if (!pending) return;
    useEditorStore.getState().discardChanges();
    setPending(null);
    router.push(pending);
  };
  const saveAndLeave = async () => {
    if (!pending) return;
    if (await save()) {
      setPending(null);
      router.push(pending);
    }
  };

  return (
    <Dialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("leave.title")}</DialogTitle>
          <DialogDescription>{t("leave.description")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setPending(null)}>
            {t("leave.stay")}
          </Button>
          <Button variant="outline" onClick={leave}>
            {t("leave.discard")}
          </Button>
          <Button onClick={saveAndLeave}>{t("leave.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
