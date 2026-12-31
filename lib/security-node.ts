import crypto from "crypto";
import dns from "node:dns/promises";
import net from "node:net";

const BLOCKED_HOSTS = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata.google.com",
]);

export function timingSafeEqualString(left: string, right: string) {
  const leftBuf = Buffer.from(left);
  const rightBuf = Buffer.from(right);
  if (leftBuf.length !== rightBuf.length) {
    crypto.timingSafeEqual(leftBuf, leftBuf);
    return false;
  }
  return crypto.timingSafeEqual(leftBuf, rightBuf);
}

function ipv4ToInt(ip: string) {
  return ip.split(".").reduce((acc, octet) => (acc << 8) + Number(octet), 0) >>> 0;
}

function mappedIpv4(ip: string) {
  const normalized = ip.toLowerCase();
  if (!normalized.startsWith("::ffff:")) return null;
  const mapped = normalized.slice("::ffff:".length);
  return net.isIP(mapped) === 4 ? mapped : null;
}

function isPrivateIp(ip: string) {
  const ipv4 = net.isIP(ip) === 4 ? ip : mappedIpv4(ip);
  if (ipv4) {
    const value = ipv4ToInt(ipv4);
    const ranges: Array<[number, number]> = [
      [ipv4ToInt("0.0.0.0"), ipv4ToInt("0.255.255.255")],
      [ipv4ToInt("10.0.0.0"), ipv4ToInt("10.255.255.255")],
      [ipv4ToInt("100.64.0.0"), ipv4ToInt("100.127.255.255")],
      [ipv4ToInt("127.0.0.0"), ipv4ToInt("127.255.255.255")],
      [ipv4ToInt("169.254.0.0"), ipv4ToInt("169.254.255.255")],
      [ipv4ToInt("172.16.0.0"), ipv4ToInt("172.31.255.255")],
      [ipv4ToInt("192.168.0.0"), ipv4ToInt("192.168.255.255")],
      [ipv4ToInt("198.18.0.0"), ipv4ToInt("198.19.255.255")],
    ];
    return ranges.some(([start, end]) => value >= start && value <= end);
  }

  if (net.isIP(ip) === 6) {
    const normalized = ip.toLowerCase();
    return (
      normalized === "::1" ||
      normalized === "::" ||
      normalized.startsWith("fc") ||
      normalized.startsWith("fd") ||
      normalized.startsWith("fe80:")
    );
  }

  return true;
}

function isBlockedHostname(hostname: string) {
  const host = hostname.replace(/\.$/, "").toLowerCase();
  if (BLOCKED_HOSTS.has(host)) return true;
  if (host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    return true;
  }
  if (net.isIP(host) && isPrivateIp(host)) return true;
  return false;
}

export async function assertSafeWebhookUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Webhook URL is invalid.");
  }

  if (url.protocol !== "https:") {
    throw new Error("Webhook URL must use HTTPS.");
  }
  if (url.username || url.password) {
    throw new Error("Webhook URL must not include credentials.");
  }
  if (isBlockedHostname(url.hostname)) {
    throw new Error("Webhook URL host is not allowed.");
  }

  const records = await dns.lookup(url.hostname, { all: true });
  if (!records.length || records.some((record) => isPrivateIp(record.address))) {
    throw new Error("Webhook URL host is not allowed.");
  }

  return url.toString();
}

export function generateWebhookSecret() {
  return `whsec_${crypto.randomBytes(24).toString("hex")}`;
}

export function signWebhookBody(body: string, timestamp: string, secret: string) {
  return crypto.createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
}

export function isValidOrgSlug(value: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length >= 2 && value.length <= 64;
}

export function isValidSsoDomain(value: string) {
  return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(value) && value.length <= 253;
}
