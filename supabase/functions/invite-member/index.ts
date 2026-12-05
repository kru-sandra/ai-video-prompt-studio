import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://kru-sandra.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const respond = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  if (req.method !== "POST") return respond({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("APP_SERVICE_ROLE_KEY");
  if (!serviceKey) return respond({ error: "Server configuration missing APP_SERVICE_ROLE_KEY" }, 500);

  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return respond({ error: "กรุณาเข้าสู่ระบบ Admin" }, 401);
  const token = auth.slice(7);
  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await userClient.auth.getUser(token);
  if (authError || !authData.user) return respond({ error: "Session ไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่" }, 401);

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: profile, error: profileCheck } = await admin.from("member_profiles").select("role,status").eq("user_id", authData.user.id).maybeSingle();
  if (profileCheck || profile?.role !== "admin" || profile?.status !== "active") {
    return respond({ error: "ไม่มีสิทธิ์ เฉพาะ Admin active เท่านั้น", detail: profileCheck?.message }, 403);
  }

  let body: { email?: string; username?: string; full_name?: string; password?: string };
  try { body = await req.json(); } catch { return respond({ error: "JSON request ไม่ถูกต้อง" }, 400); }
  const email = String(body.email || "").trim().toLowerCase();
  const username = String(body.username || "").trim().toLowerCase();
  const fullName = String(body.full_name || "").trim();
  const password = String(body.password || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return respond({ error: "กรุณากรอกอีเมลให้ถูกต้อง" }, 400);
  if (email === authData.user.email?.toLowerCase()) return respond({ error: "อีเมลนี้เป็นบัญชี Admin อยู่แล้ว" }, 400);
  if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username)) return respond({ error: "Username ต้องยาว 3-32 ตัว ใช้ a-z, 0-9, จุด ขีด หรือ underscore" }, 400);
  if (!fullName) return respond({ error: "กรุณากรอกชื่อลูกค้า" }, 400);
  if (password.length < 10) return respond({ error: "รหัสผ่านเริ่มต้นต้องมีอย่างน้อย 10 ตัวอักษร" }, 400);
  const { data: nameTaken, error: nameCheck } = await admin.from("member_profiles").select("user_id").eq("username", username).maybeSingle();
  if (nameCheck) return respond({ error: "ตรวจสอบ Username ไม่สำเร็จ: " + nameCheck.message }, 500);
  if (nameTaken) return respond({ error: "Username นี้ถูกใช้แล้ว" }, 409);

  const { data: created, error: createError } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { provisioned_by: "admin", full_name: fullName, username } });
  if (createError || !created.user) return respond({ error: createError?.message || "สร้างบัญชีไม่สำเร็จ" }, 400);

  const { error: upsertError } = await admin.from("member_profiles").upsert({
    user_id: created.user.id, email, username, full_name: fullName, role: "member", status: "active", force_password_change: false,
  }, { onConflict: "user_id" });
  if (upsertError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return respond({ error: "สร้าง Auth user แล้วแต่บันทึกโปรไฟล์ไม่สำเร็จ: " + upsertError.message }, 500);
  }
  await admin.from("member_audit_events").insert({ actor_user_id: authData.user.id, subject_user_id: created.user.id, event_type: "member_created", details: { username, full_name: fullName } });
  return respond({ ok: true, username, email, message: "สร้างบัญชีสมาชิกแล้ว กรุณาส่ง Username และ Password ให้ลูกค้าผ่านช่องทางที่ปลอดภัย" });
});