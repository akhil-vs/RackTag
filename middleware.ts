import { NextRequest, NextResponse } from "next/server";
import { isCsrfExemptPath, isMutatingMethod, isSameOriginRequest } from "@/lib/security";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (path.startsWith("/api/") && isMutatingMethod(request.method) && !isCsrfExemptPath(path)) {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico)$).*)"],
};
