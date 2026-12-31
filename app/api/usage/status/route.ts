import { NextResponse } from "next/server";
import { getUsageStatus } from "@/lib/usage";

export async function GET() {
  try {
    const status = await getUsageStatus();
    return NextResponse.json(status);
  } catch (error) {
    console.error("Usage status failed", error);
    return NextResponse.json({ allowed: true, used: 0, limit: 500, plan: "free" });
  }
}
