import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://kru-sandra.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const enc = new TextEncoder();
async function hash(s: string) {
  const b = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const out = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  if (req.method !== "POST") return out({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  // Prefer Supabase standard service-role env; keep the legacy project secret name as fallback.
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("APP_SERVICE_ROLE_KEY");
  if (!url || !anon || !key) {
    console.error("username-login configuration missing", {
      url: !!url, anon: !!anon, serviceRole: !!key,
      serviceRoleEnv: !!Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ? "SUPABASE_SERVICE_ROLE_KEY" : (!!Deno.env.get("APP_SERVICE_ROLE_KEY") ? "APP_SERVICE_ROLE_KEY" : "missing"),
    });
    return out({ error: "Server configuration missing", diagnostic: "SERVER_CONFIG_MISSING" }, 500);
  }

  let body: { username?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return out({ error: "Invalid JSON" }, 400);
  }

  const username = String(body.username || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!/^[a-z0-9._-]{3,32}$/.test(username) || !password) {
    return out({ error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" }, 400);
  }

  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const keyHash = await hash("username|" + username);
  const { data: allowed, error: limErr } = await admin.rpc("member_login_rate_limit", {
    p_key: keyHash, p_max_attempts: 8, p_window_seconds: 60,
  });
  if (limErr) {
    console.error("username-login rate limit RPC failed", limErr.message);
    return out({ error: "ระบบตรวจสอบความถี่ไม่พร้อม กรุณาลองภายหลัง", diagnostic: "RATE_LIMIT_RPC_FAILED" }, 503);
  }
  if (allowed !== true) {
    return out({ error: "พยายามเข้าสู่ระบบหลายครั้งเกินไป กรุณารอ 1 นาที" }, 429);
  }

  const { data: p, error: profileError } = await admin
    .from("member_profiles")
    .select("user_id,email,role,status,force_password_change")
    .eq("username", username)
    .maybeSingle();

  // Do not disguise a database/query failure as a bad password: it made the
  // previous version return an indistinguishable 401 and blocked diagnosis.
  if (profileError) {
    console.error("username-login profile query failed", {
      code: profileError.code, message: profileError.message,
    });
    return out({ error: "ตรวจสอบข้อมูลสมาชิกไม่สำเร็จ กรุณาลองใหม่", diagnostic: "PROFILE_QUERY_FAILED" }, 503);
  }
  if (!p || !p.user_id || p.status !== "active") {
    console.warn("username-login profile unavailable", {
      found: !!p, hasUserId: !!p?.user_id, status: p?.status,
    });
    return out({ error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง", diagnostic: "PROFILE_NOT_FOUND_OR_INACTIVE" }, 401);
  }

  const { data: authUser, error: authUserError } = await admin.auth.admin.getUserById(p.user_id);
  if (authUserError) {
    console.error("username-login Auth user lookup failed", {
      code: authUserError.code, message: authUserError.message,
    });
    return out({ error: "ตรวจสอบบัญชี Auth ไม่สำเร็จ กรุณาติดต่อผู้ดูแล", diagnostic: "AUTH_USER_LOOKUP_FAILED" }, 503);
  }

  const canonicalEmail = authUser?.user?.email?.trim().toLowerCase();
  if (!canonicalEmail || authUser?.user?.id !== p.user_id) {
    console.error("username-login Auth/profile linkage invalid", {
      hasCanonicalEmail: !!canonicalEmail, idMatches: authUser?.user?.id === p.user_id,
    });
    return out({ error: "บัญชีสมาชิกเชื่อมกับ Auth ไม่สมบูรณ์ กรุณาติดต่อผู้ดูแล", diagnostic: "AUTH_PROFILE_LINK_INVALID" }, 503);
  }

  if (String(p.email || "").trim().toLowerCase() !== canonicalEmail) {
    const { error: emailSyncError } = await admin.from("member_profiles")
      .update({ email: canonicalEmail }).eq("user_id", p.user_id);
    if (emailSyncError) {
      console.warn("username-login profile email sync failed", emailSyncError.message);
    }
  }

  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await auth.auth.signInWithPassword({ email: canonicalEmail, password });
  if (error || !data.session) {
    console.error("username-login Auth password rejection", {
      code: error?.code, status: error?.status, message: error?.message,
      hasSession: !!data?.session,
    });
    return out({
      error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง",
      diagnostic: error?.code || (error?.status ? "AUTH_HTTP_" + error.status : "AUTH_REJECTED"),
    }, 401);
  }

  const { error: auditError } = await admin.from("member_audit_events").insert({
    actor_user_id: data.user.id,
    subject_user_id: data.user.id,
    event_type: "member_login",
    details: { method: "username" },
  });
  if (auditError) console.warn("username-login audit insert failed", auditError.message);

  return out({ session: data.session, role: p.role, force_password_change: p.force_password_change });
});
