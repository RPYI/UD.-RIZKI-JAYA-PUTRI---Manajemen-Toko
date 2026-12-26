import { NextResponse, type NextRequest } from "next/server";

const COOKIE_SESI = "ts_uid";

/** Guard optimistis: cek ada/tidaknya cookie sesi. Validasi role tetap di layout + page. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const adaSesi = Boolean(request.cookies.get(COOKIE_SESI)?.value);

  if (!adaSesi && pathname !== "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (adaSesi && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/dasbor";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
