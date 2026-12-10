import type { Metadata } from "next";
import { LandingPage } from "@/components/marketing/landing-page";
import { isLocale } from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/dictionaries";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const dict = dictionaries[isLocale(locale) ? locale : "en"];
  return { title: dict["landing.meta.title"], description: dict["landing.meta.description"] };
}

export default function Page() {
  return <LandingPage />;
}
