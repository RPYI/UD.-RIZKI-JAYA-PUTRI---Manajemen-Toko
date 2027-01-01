import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const COOKIE_SESI = "ts_uid";

/**
 * Guard optimistis: cek sesi lalu redirect.
 * Mode local: cookie ts_uid. Mode supabase: user dari Supabase Auth + refresh token.
 * Validasi role tetap di layout + page.
 */
export async function proxy(request: NextRequest) {
  if (process.env.DATA_MODE === "supabase") return proxySupabase(request);

  const { pathname } = request.nextUrl;
  const adaSesi = Boolean(request.cookies.get(COOKIE_SESI)?.value);
  if (!adaSesi && pathname !== "/login") return pindah(request, "/login");
  if (adaSesi && pathname === "/login") return pindah(request, "/admin");
  return NextResponse.next();
}

async function proxySupabase(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;

  const sb = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await sb.auth.getUser();

  const { pathname } = request.nextUrl;
  if (!user && pathname !== "/login") return pindah(request, "/login");
  if (user && pathname === "/login") return pindah(request, "/admin");
  return response;
}

function pindah(request: NextRequest, ke: string) {
  const url = request.nextUrl.clone();
  url.pathname = ke;
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
