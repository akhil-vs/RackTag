import crypto from "crypto";
import { ensureSchema, getOrganizationById, setOrganizationWebhookSecret, sql } from "./db";
import {
  assertSafeWebhookUrl,
  generateWebhookSecret,
  signWebhookBody,
} from "./security-node";

export async function ensureWebhookSecret(orgId: string) {
  const org = await getOrganizationById(orgId);
  if (org?.webhookSecret) return org.webhookSecret;
  const secret = generateWebhookSecret();
  await setOrganizationWebhookSecret(orgId, secret);
  return secret;
}

export async function dispatchWebhook(orgId: string, eventType: string, payload: Record<string, unknown>) {
  await ensureSchema();
  const org = await getOrganizationById(orgId);
  if (!org?.webhookUrl) return null;

  let webhookUrl: string;
  try {
    webhookUrl = await assertSafeWebhookUrl(org.webhookUrl);
  } catch {
    return { id: null, status: "failed", responseStatus: null };
  }

  const secret = org.webhookSecret ?? (await ensureWebhookSecret(orgId));
  const id = crypto.randomUUID();
  const body = JSON.stringify({
    id,
    type: eventType,
    created_at: new Date().toISOString(),
    data: payload,
  });
  const timestamp = Math.floor(Date.now() / 1000).toString();

  let responseStatus: number | null = null;
  let status = "failed";
  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "RackTag-Webhooks/1.0",
        "X-RackTag-Event": eventType,
        "X-RackTag-Timestamp": timestamp,
        "X-RackTag-Signature": `sha256=${signWebhookBody(body, timestamp, secret)}`,
      },
      body,
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    responseStatus = response.status;
    status = response.ok ? "delivered" : "failed";
  } catch {
    status = "failed";
  }

  await sql`
    INSERT INTO webhook_deliveries (id, org_id, event_type, payload, status, response_status)
    VALUES (${id}, ${orgId}, ${eventType}, ${body}::jsonb, ${status}, ${responseStatus})
  `;
  return { id, status, responseStatus };
}

export async function updateWebhookUrl(orgId: string, webhookUrl: string | null) {
  await ensureSchema();
  const safeUrl = webhookUrl ? await assertSafeWebhookUrl(webhookUrl) : null;
  await sql`UPDATE organizations SET webhook_url = ${safeUrl} WHERE id = ${orgId}`;
  if (safeUrl) await ensureWebhookSecret(orgId);
}

export async function listWebhookDeliveries(orgId: string, limit = 50) {
  await ensureSchema();
  const { rows } = await sql`
    SELECT id, event_type, status, response_status, created_at
    FROM webhook_deliveries
    WHERE org_id = ${orgId}
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;
  return rows.map((row) => ({
    id: String(row.id),
    eventType: String(row.event_type),
    status: String(row.status),
    responseStatus: row.response_status == null ? null : Number(row.response_status),
    createdAt: String(row.created_at),
  }));
}
