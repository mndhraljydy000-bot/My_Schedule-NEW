import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;
const SESSION_TTL_MS = 10 * 60 * 1000;

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function requiredEnv(name: string): string {
  const value = Deno.env.get(name)?.trim();
  if (!value) throw new Error("Required function configuration is missing");
  return value;
}

function generateCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => CODE_ALPHABET[byte & 31]).join("");
}

async function telegramApi(token: string, method: string, payload: Record<string, unknown>) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok || !result.ok) {
    throw new Error("Telegram API request failed");
  }
  return result;
}


const TOKEN_TTL_SECONDS = 24 * 60 * 60;
const encoder = new TextEncoder();

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value: string): Uint8Array | null {
  try {
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const binary = atob(padded);
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  } catch {
    return null;
  }
}

async function getVerificationKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(requiredEnv("TELEGRAM_VERIFICATION_SECRET")),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function createVerificationToken(telegramUserId: number): Promise<string> {
  const payload = {
    sub: telegramUserId,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  };
  const payloadPart = encodeBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await getVerificationKey();
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadPart));
  return payloadPart + "." + encodeBase64Url(new Uint8Array(signature));
}

async function verifyVerificationToken(token: string): Promise<number | null> {
  if (token.length > 4096) return null;
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;

  const payloadBytes = decodeBase64Url(parts[0]);
  const signatureBytes = decodeBase64Url(parts[1]);
  if (!payloadBytes || !signatureBytes) return null;

  let payload: { sub?: unknown; exp?: unknown };
  try {
    payload = JSON.parse(new TextDecoder().decode(payloadBytes));
  } catch {
    return null;
  }

  const userId = Number(payload.sub);
  const expiresAt = Number(payload.exp);
  const now = Math.floor(Date.now() / 1000);
  if (
    !Number.isSafeInteger(userId) ||
    userId <= 0 ||
    !Number.isSafeInteger(expiresAt) ||
    expiresAt <= now ||
    expiresAt > now + TOKEN_TTL_SECONDS + 60
  ) {
    return null;
  }

  const key = await getVerificationKey();
  const valid = await crypto.subtle.verify("HMAC", key, signatureBytes, encoder.encode(parts[0]));
  return valid ? userId : null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    const action = body?.action;
    const supabaseUrl = requiredEnv("SUPABASE_URL");
    const serviceRoleKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    if (action === "create") {
      for (let attempt = 0; attempt < 6; attempt++) {
        const code = generateCode();
        const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
        const { data, error } = await supabase
          .from("telegram_sessions")
          .insert({ code, status: "pending", expires_at: expiresAt })
          .select("code")
          .single();

        if (!error && data) {
          return jsonResponse({
            ok: true,
            code: data.code,
            deepLink: `https://t.me/Jadwaly111_bot?start=${data.code}`,
          });
        }
        if (error?.code !== "23505") throw new Error("Unable to create verification session");
      }
      return jsonResponse({ ok: false, error: "Unable to create a unique verification session" }, 503);
    }

    if (action === "poll") {
      const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
      if (!CODE_PATTERN.test(code)) return jsonResponse({ ok: false, error: "Invalid code" }, 400);

      const { data: session, error } = await supabase
        .from("telegram_sessions")
        .select("status, expires_at, telegram_user_id")
        .eq("code", code)
        .maybeSingle();
      if (error) throw new Error("Unable to read verification session");
      if (!session) return jsonResponse({ ok: false, error: "Session not found" }, 404);

      const expired = !session.expires_at || Date.parse(session.expires_at) <= Date.now();
      if (session.status === "pending" && expired) {
        await supabase.from("telegram_sessions")
          .update({ status: "expired", updated_at: new Date().toISOString() })
          .eq("code", code)
          .eq("status", "pending");
        return jsonResponse({ ok: true, status: "expired" });
      }

      const verificationToken = session.status === "verified" && session.telegram_user_id
        ? await createVerificationToken(Number(session.telegram_user_id))
        : null;
      return jsonResponse({
        ok: true,
        status: session.status,
        verificationToken,
      });
    }

    if (action === "check") {
      const verificationToken = typeof body.verificationToken === "string" ? body.verificationToken : "";
      const telegramUserId = await verifyVerificationToken(verificationToken);
      if (!telegramUserId) {
        return jsonResponse({ ok: false, error: "Invalid or expired verification token" }, 401);
      }
      const token = requiredEnv("TELEGRAM_BOT_TOKEN");
      const groupId = Deno.env.get("TELEGRAM_GROUP_ID")?.trim() || "@gadrat_990";
      const result = await telegramApi(token, "getChatMember", {
        chat_id: groupId,
        user_id: telegramUserId,
      });
      const status = String(result.result?.status ?? "left");
      const isMember = ["member", "creator", "administrator"].includes(status);
      return jsonResponse({ ok: true, status, isMember });
    }

    return jsonResponse({ ok: false, error: "Unknown action" }, 400);
  } catch {
    return jsonResponse({ ok: false, error: "Verification service is temporarily unavailable" }, 500);
  }
});
