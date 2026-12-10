"use client";

import { Badge } from "@/components/ui/badge";
import type { NodeExecutionStatus } from "@/lib/api/types";
import type { DictKey } from "@/lib/i18n/dictionaries";
import { useT } from "@/lib/i18n/provider";

const VARIANT = {
  Pending: "outline",
  Ready: "outline",
  Running: "running",
  Completed: "success",
  Failed: "destructive",
  Cancelled: "default",
} as const;

export function StatusBadge({ status, className }: { status: NodeExecutionStatus; className?: string }) {
  const t = useT();
  return <Badge variant={VARIANT[status]} className={className}>{t(`status.${status}` as DictKey)}</Badge>;
}
