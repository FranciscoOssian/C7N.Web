import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, detectLocale, isLocale, locales } from "@/lib/i18n/config";

/**
 * Redireciona qualquer rota sem prefixo de idioma para /en/... ou /pt-BR/...
 * (cookie NEXT_LOCALE > Accept-Language > "en").
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return NextResponse.next();

  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(cookie) ? cookie : detectLocale(request.headers.get("accept-language"));

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
