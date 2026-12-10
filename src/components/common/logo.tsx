import { cn } from "@/lib/utils";

/** Porta AND (corpo em "D") com um token na saída — referência a portas lógicas + Redes de Petri. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={cn("size-6", className)} aria-hidden>
      <path d="M3 5h7a7 7 0 0 1 0 14H3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M17 12h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="9" cy="12" r="2" fill="currentColor" />
    </svg>
  );
}
