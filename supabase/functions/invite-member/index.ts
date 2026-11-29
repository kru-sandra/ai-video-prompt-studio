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
  const serviceRoleKey = Deno.env.get("APP_SERVICE_ROLE_KEY");
  if (!serviceRoleKey) return respond({ error: "Server is not configured: APP_SERVICE_ROLE_KEY is missing" }, 500);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return respond({ error: "กรุณาเข้าสู่ระบบ Admin" }, 401);
  const token = authHeader.slice(7);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return respond({ error: "Session ไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่" }, 401);

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: adminProfile, error: adminError } = await adminClient
    .from("member_profiles").select("role,status")
    .eq("user_id", userData.user.id).maybeSingle();
  if (adminError || adminProfile?.role !== "admin" || adminProfile?.status !== "active") {
    return respond({
      error: "ไม่มีสิทธิ์ดำเนินการ เฉพาะ Admin ที่ใช้งานได้เท่านั้น",
      detail: adminError?.message || "ไม่พบโปรไฟล์ Admin ที่ตรงกับบัญชีที่เข้าสู่ระบบ หรือสถานะ/role ไม่ถูกต้อง",
      diagnostic: { authUserId: userData.user.id, profileFound: !!adminProfile, role: adminProfile?.role ?? null, status: adminProfile?.status ?? null },
    }, 403);
  }

  let body: { email?: string };
  try { body = await req.json(); } catch { return respond({ error: "ข้อมูลคำขอไม่ถูกต้อง" }, 400); }
  const email = String(body.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return respond({ error: "กรุณากรอกอีเมลให้ถูกต้อง" }, 400);
  if (email === userData.user.email?.toLowerCase()) return respond({ error: "อีเมลนี้เป็นบัญชี Admin อยู่แล้ว" }, 400);

  const redirectTo = "https://kru-sandra.github.io/ai-video-prompt-studio/reset-password.html";
  const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, { redirectTo });
  if (inviteError || !invited.user) {
    return respond({ error: inviteError?.message || "ส่งคำเชิญไม่สำเร็จ" }, 400);
  }

  const { error: profileError } = await adminClient.from("member_profiles").upsert({
    user_id: invited.user.id, email, role: "member", status: "active", force_password_change: false,
  }, { onConflict: "user_id" });

  if (profileError) {
    await adminClient.auth.admin.deleteUser(invited.user.id);
    return respond({ error: "สร้างบัญชีได้ แต่บันทึกสิทธิ์สมาชิกไม่สำเร็จ: " + profileError.message }, 500);
  }

  return respond({ ok: true, email, message: "ส่งคำเชิญไปยัง " + email + " แล้ว" });
});
