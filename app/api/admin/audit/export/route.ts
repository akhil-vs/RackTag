import { NextResponse } from "next/server";
import { getAuditEvents, getDefaultOrganization } from "@/lib/db";

function csvEscape(value: unknown) {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export async function GET() {
  try {
    const org = await getDefaultOrganization();
    const rows = await getAuditEvents(org?.id ?? null);
    const header = [
      "created_at",
      "event_type",
      "tab",
      "label_code",
      "sheet_count",
      "user_email",
      "user_name",
    ];
    const lines = [
      header.join(","),
      ...rows.map((row) =>
        header.map((key) => csvEscape(row[key as keyof typeof row])).join(","),
      ),
    ];
    return new NextResponse(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="racktag-audit.csv"`,
      },
    });
  } catch (error) {
    console.error("Audit export failed", error);
    return NextResponse.json({ error: "Export failed." }, { status: 500 });
  }
}
