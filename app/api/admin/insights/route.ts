import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getUsageInsights, listPilotLeads, upsertPilotLead } from "@/lib/db";
import { isValidEmail } from "@/lib/security-node";

export async function GET(request: NextRequest) {
  const days = Number(request.nextUrl.searchParams.get("days") ?? "30");
  try {
    const insights = await getUsageInsights(Number.isFinite(days) ? days : 30);
    const leads = await listPilotLeads();
    return NextResponse.json({ insights, leads, canManageLeads: true });
  } catch (error) {
    console.error("Insights failed", error);
    return NextResponse.json({ error: "Failed to load insights." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  let body: Record<string, string | null | undefined>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const companyName = body.companyName?.trim();
  if (!companyName || companyName.length > 160) {
    return NextResponse.json({ error: "companyName is required." }, { status: 400 });
  }
  const contactEmail = body.contactEmail?.trim() || null;
  if (contactEmail && !isValidEmail(contactEmail)) {
    return NextResponse.json({ error: "contactEmail is invalid." }, { status: 400 });
  }

  try {
    const id = typeof body.id === "string" && body.id ? body.id.slice(0, 64) : crypto.randomUUID();
    await upsertPilotLead({
      id,
      companyName,
      contactName: body.contactName?.slice(0, 120) ?? null,
      contactEmail,
      interviewDate: body.interviewDate ?? null,
      notes: body.notes?.slice(0, 4000) ?? null,
      willingnessToPay: body.willingnessToPay ?? null,
      estimatedBudget: body.estimatedBudget?.slice(0, 80) ?? null,
      status: body.status ?? "prospect",
    });
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("Pilot lead save failed", error);
    return NextResponse.json({ error: "Failed to save lead." }, { status: 500 });
  }
}
