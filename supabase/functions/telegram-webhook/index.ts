import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Telegram-Bot-Api-Secret-Token",
};
const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;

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

function constantTimeEquals(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index++) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

async function telegramApi(token: string, method: string, payload: Record<string, unknown>) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error("Telegram API request failed");
  return result;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ ok: false, error: "Method not allowed" }, 405);

  try {
    const webhookSecret = requiredEnv("TELEGRAM_WEBHOOK_SECRET");
    const suppliedSecret = req.headers.get("x-telegram-bot-api-secret-token") ?? "";
    if (!constantTimeEquals(suppliedSecret, webhookSecret)) {
      return jsonResponse({ ok: false, error: "Unauthorized" }, 401);
    }

    const body = await req.json();
    const message = body?.message;
    if (!message) return jsonResponse({ ok: true });

    const messageText = typeof message.text === "string" ? message.text : "";
    const fromId = Number(message.from?.id);
    const fromName = typeof message.from?.first_name === "string" ? message.from.first_name.slice(0, 128) : "";
    if (!Number.isSafeInteger(fromId) || fromId <= 0) return jsonResponse({ ok: true });

    const match = messageText.match(/^\/start\s+([A-HJ-NP-Z2-9]{6})$/);
    if (!match) return jsonResponse({ ok: true });
    const code = match[1];
    if (!CODE_PATTERN.test(code)) return jsonResponse({ ok: true });

    const supabase = createClient(requiredEnv("SUPABASE_URL"), requiredEnv("SUPABASE_SERVICE_ROLE_KEY"));
    const { data: session, error } = await supabase
      .from("telegram_sessions")
      .select("status, expires_at")
      .eq("code", code)
      .maybeSingle();
    if (error) throw new Error("Unable to read verification session");
    if (!session || session.status !== "pending") return jsonResponse({ ok: true });

    if (!session.expires_at || Date.parse(session.expires_at) <= Date.now()) {
      await supabase.from("telegram_sessions")
        .update({ status: "expired", updated_at: new Date().toISOString() })
        .eq("code", code)
        .eq("status", "pending");
      return jsonResponse({ ok: true });
    }

    const token = requiredEnv("TELEGRAM_BOT_TOKEN");
    const groupId = Deno.env.get("TELEGRAM_GROUP_ID")?.trim() || "@gadrat_990";
    const membership = await telegramApi(token, "getChatMember", {
      chat_id: groupId,
      user_id: fromId,
    });
    const memberStatus = String(membership.result?.status ?? "left");
    const isMember = ["member", "creator", "administrator"].includes(memberStatus);
    const newStatus = isMember ? "verified" : "not_member";

    const { data: updated, error: updateError } = await supabase
      .from("telegram_sessions")
      .update({
        status: newStatus,
        telegram_user_id: fromId,
        telegram_first_name: fromName,
        updated_at: new Date().toISOString(),
      })
      .eq("code", code)
      .eq("status", "pending")
      .gt("expires_at", new Date().toISOString())
      .select("id")
      .maybeSingle();
    if (updateError) throw new Error("Unable to update verification session");
    if (!updated) return jsonResponse({ ok: true });

    await telegramApi(token, "sendMessage", {
      chat_id: fromId,
      text: isMember
        ? "✅ تم التحقق من عضويتك بنجاح! يمكنك الآن العودة للموقع — سيتم إنشاء جدولك تلقائياً."
        : "❌ لم نجد عضويتك في المجموعة. يرجى الانضمام للمجموعة أولاً ثم أعد إرسال /start مع الرمز.\n\nرابط المجموعة: https://t.me/gadrat_990",
    });

    return jsonResponse({ ok: true });
  } catch {
    return jsonResponse({ ok: false, error: "Webhook processing failed" }, 500);
  }
});
