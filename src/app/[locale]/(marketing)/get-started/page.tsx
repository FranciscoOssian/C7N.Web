import type { Metadata } from "next";
import { GetStartedPage } from "@/components/marketing/get-started-page";
import { isLocale } from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/dictionaries";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const dict = dictionaries[isLocale(locale) ? locale : "en"];
  return { title: dict["landing.gs.meta.title"], description: dict["landing.gs.meta.description"] };
}

export default function Page() {
  return <GetStartedPage />;
}
