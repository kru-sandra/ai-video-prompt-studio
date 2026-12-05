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

  let body: { email?: string; password?: string };
  try { body = await req.json(); } catch { return respond({ error: "JSON request ไม่ถูกต้อง" }, 400); }
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return respond({ error: "กรุณากรอกอีเมลให้ถูกต้อง" }, 400);
  if (email === authData.user.email?.toLowerCase()) return respond({ error: "อีเมลนี้เป็นบัญชี Admin อยู่แล้ว" }, 400);
  if (password.length < 10) return respond({ error: "รหัสผ่านเริ่มต้นต้องมีอย่างน้อย 10 ตัวอักษร" }, 400);

  const { data: created, error: createError } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { provisioned_by: "admin" } });
  if (createError || !created.user) return respond({ error: createError?.message || "สร้างบัญชีไม่สำเร็จ" }, 400);

  const { error: upsertError } = await admin.from("member_profiles").upsert({
    user_id: created.user.id, email, role: "member", status: "active", force_password_change: false,
  }, { onConflict: "user_id" });
  if (upsertError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return respond({ error: "สร้าง Auth user แล้วแต่บันทึกโปรไฟล์ไม่สำเร็จ: " + upsertError.message }, 500);
  }
  return respond({ ok: true, email, message: "สร้างบัญชีสมาชิกแล้ว กรุณาส่งข้อมูลเข้าสู่ระบบให้ลูกค้าผ่านช่องทางที่ปลอดภัย" });
});