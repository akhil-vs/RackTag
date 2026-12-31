import { NextRequest, NextResponse } from "next/server";
import { createApiKey, deleteApiKey, listApiKeys } from "@/lib/api-keys";
import { dispatchWebhook, listWebhookDeliveries, updateWebhookUrl } from "@/lib/webhooks";
import {
  getDefaultOrganization,
  updateOrganizationSso,
  updateOrganizationTemplates,
} from "@/lib/db";
import { isValidSsoDomain } from "@/lib/security-node";
import { type LabelTemplateConfig } from "@/lib/templates";

function publicOrg(org: Awaited<ReturnType<typeof getDefaultOrganization>>) {
  if (!org) return null;
  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    plan: org.plan,
    monthlyLabelLimit: org.monthlyLabelLimit,
    customTemplates: org.customTemplates,
    subscriptionStatus: org.subscriptionStatus,
    webhookUrl: org.webhookUrl,
    webhookSecret: org.webhookSecret,
    ssoProvider: org.ssoProvider,
    ssoDomain: org.ssoDomain,
  };
}

export async function GET() {
  try {
    const org = await getDefaultOrganization();
    if (!org) {
      return NextResponse.json({ org: null, keys: [], deliveries: [] });
    }
    const keys = await listApiKeys(org.id);
    const deliveries = await listWebhookDeliveries(org.id);
    return NextResponse.json({ org: publicOrg(org), keys, deliveries });
  } catch (error) {
    console.error("Settings load failed", error);
    return NextResponse.json({ error: "Failed to load settings." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const org = await getDefaultOrganization();
  if (!org) {
    return NextResponse.json({ error: "No organization configured." }, { status: 503 });
  }

  let body: {
    action?: string;
    webhookUrl?: string | null;
    templates?: LabelTemplateConfig;
    apiKeyName?: string;
    apiKeyId?: string;
    ssoProvider?: string | null;
    ssoDomain?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  try {
    if (body.action === "create_api_key") {
      const name = (body.apiKeyName?.trim() || "Default").slice(0, 80);
      const key = await createApiKey(org.id, name);
      return NextResponse.json({ ok: true, apiKey: key });
    }

    if (body.action === "delete_api_key" && body.apiKeyId) {
      await deleteApiKey(org.id, body.apiKeyId);
      return NextResponse.json({ ok: true });
    }

    if (body.action === "update_webhook") {
      try {
        await updateWebhookUrl(org.id, body.webhookUrl ?? null);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Webhook URL is invalid.";
        return NextResponse.json({ error: message }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    if (body.action === "test_webhook") {
      const result = await dispatchWebhook(org.id, "webhook.test", {
        message: "RackTag webhook test",
        orgId: org.id,
      });
      return NextResponse.json({ ok: true, result });
    }

    if (body.action === "update_templates" && body.templates) {
      await updateOrganizationTemplates(org.id, body.templates);
      return NextResponse.json({ ok: true });
    }

    if (body.action === "update_sso") {
      const domain = body.ssoDomain?.trim().toLowerCase() || null;
      if (domain && !isValidSsoDomain(domain)) {
        return NextResponse.json({ error: "SSO domain is invalid." }, { status: 400 });
      }
      await updateOrganizationSso(org.id, body.ssoProvider ?? null, domain);
      return NextResponse.json({ ok: true });
    }

    if (body.action === "activate_pilot") {
      return NextResponse.json(
        { error: "Pilot activation is handled by RackTag support." },
        { status: 403 },
      );
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    console.error("Settings update failed", error);
    return NextResponse.json({ error: "Update failed." }, { status: 500 });
  }
}
