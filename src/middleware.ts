import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { COOKIE_ACESSO, loginExigido, segredoIgual, tokenDeAcesso } from "@/server/acesso";

const LIVRES = new Set(["/login", "/api/v1/sessao", "/api/v1/saude"]);

function autenticado(request: NextRequest) {
  const token = tokenDeAcesso();
  if (!token) return !loginExigido();
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";
  const cookie = request.cookies.get(COOKIE_ACESSO)?.value ?? "";
  return segredoIgual(bearer, token) || segredoIgual(cookie, token);
}

export function middleware(request: NextRequest) {
  if (!loginExigido() || request.method === "OPTIONS" || LIVRES.has(request.nextUrl.pathname)) {
    return NextResponse.next();
  }
  if (autenticado(request)) return NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "Informe a chave de acesso." },
      { status: 401, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, Authorization" } },
    );
  }
  const login = new URL("/login", request.url);
  const destino = request.nextUrl.pathname;
  if (destino !== "/" && /^\/(?!\/)/.test(destino)) login.searchParams.set("voltar", destino);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
