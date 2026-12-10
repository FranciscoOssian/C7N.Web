import type { Metadata } from "next";
import { ThemeProviders } from "@/components/providers";
import { defaultLocale } from "@/lib/i18n/config";
import "./globals.css";

export const metadata: Metadata = {
  title: "C7N",
  description: "Visual editor for the C7N workflow engine",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={defaultLocale} suppressHydrationWarning>
      <body>
        <ThemeProviders>{children}</ThemeProviders>
      </body>
    </html>
  );
}
