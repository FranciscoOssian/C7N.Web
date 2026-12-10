"use client";

import { useRef, useState } from "react";
import { FileUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import type { Workflow } from "@/lib/api/types";
import { useT } from "@/lib/i18n/provider";
import type { DictKey } from "@/lib/i18n/dictionaries";
import { parseWorkflowJson } from "@/lib/workflow-io";

export function ImportDialog({
  open,
  onOpenChange,
  onImport,
  busy,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (wf: Workflow) => void | Promise<void>;
  busy?: boolean;
}) {
  const t = useT();
  const [text, setText] = useState("");
  const [error, setError] = useState<DictKey | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const submit = () => {
    try {
      setError(null);
      void onImport(parseWorkflowJson(text));
    } catch (e) {
      setError(((e as Error).message as DictKey) || "import.invalidJson");
    }
  };

  const onFile = async (file?: File) => {
    if (!file) return;
    setText(await file.text());
    setError(null);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setText("");
          setError(null);
        }
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("import.title")}</DialogTitle>
          <DialogDescription>{t("import.description")}</DialogDescription>
        </DialogHeader>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'{ "name": "My workflow", "nodes": [], "connections": [] }'}
          className="h-64 resize-none"
          spellCheck={false}
        />
        {error && <p className="text-sm text-destructive">{t(error)}</p>}
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        <DialogFooter className="sm:justify-between">
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <FileUp /> {t("import.chooseFile")}
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={submit} disabled={!text.trim() || busy}>
              {t("import.submit")}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
