import { NextResponse } from "next/server";
import { clearOpsSessionCookie } from "@/lib/admin-auth";

export async function POST() {
  await clearOpsSessionCookie();
  return NextResponse.json({ success: true });
}
