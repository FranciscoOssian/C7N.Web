"use client";

import NextLink from "next/link";
import { useLocalePath } from "./provider";

export function Link({ href, ...props }: React.ComponentProps<typeof NextLink>) {
  const lp = useLocalePath();
  return <NextLink href={typeof href === "string" && href.startsWith("/") ? lp(href) : href} {...props} />;
}
