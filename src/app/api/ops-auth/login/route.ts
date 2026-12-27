import { NextRequest, NextResponse } from "next/server";
import {
  getMasterAdminCredentials,
  getModerators,
  verifyOpsPassword,
  setOpsSessionCookie,
  DEFAULT_MODERATOR_PAGES,
  sanitizeAllowedPages,
} from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const loginId = String(body.loginId || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!loginId || !password) {
      return NextResponse.json(
        { error: "Login ID and password are required." },
        { status: 400 }
      );
    }

    // 1. Check Master Admin credentials
    const master = getMasterAdminCredentials();
    if (loginId === master.loginId && password === master.password) {
      const actor = {
        id: "master-admin",
        loginId: master.loginId,
        name: "Master Admin",
        role: "admin" as const,
      };
      await setOpsSessionCookie(actor);
      return NextResponse.json({ success: true, actor });
    }

    // 2. Check Moderator accounts created by Admin
    const mods = await getModerators();
    const match = mods.find(
      (m) => m.loginId.toLowerCase() === loginId && m.isActive
    );
    if (match && verifyOpsPassword(password, match.passwordHash)) {
      const allowedPages =
        Array.isArray(match.allowedPages) && match.allowedPages.length > 0
          ? sanitizeAllowedPages(match.allowedPages)
          : DEFAULT_MODERATOR_PAGES;
      const actor = {
        id: match.id,
        loginId: match.loginId,
        name: match.name,
        role: "moderator" as const,
        allowedPages,
      };
      await setOpsSessionCookie(actor);
      return NextResponse.json({ success: true, actor });
    }

    return NextResponse.json(
      { error: "Invalid credentials or account disabled." },
      { status: 401 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Authentication failed." },
      { status: 500 }
    );
  }
}
