import { NextResponse } from "next/server";
import { getDefaultOrganization, getOrgTemplates } from "@/lib/db";
import { DEFAULT_TEMPLATES } from "@/lib/templates";

export async function GET() {
  try {
    const org = await getDefaultOrganization();
    if (!org) {
      return NextResponse.json({ templates: DEFAULT_TEMPLATES });
    }
    const templates = await getOrgTemplates(org.id);
    return NextResponse.json({ templates });
  } catch (error) {
    console.error("Org config failed", error);
    return NextResponse.json({ templates: DEFAULT_TEMPLATES });
  }
}
