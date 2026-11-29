# ตั้งค่าระบบเชิญสมาชิก (Admin)

ไฟล์ Edge Function: `supabase/functions/invite-member/index.ts`

## 1) เตรียม Supabase CLI
ติดตั้ง Supabase CLI และเข้าสู่ระบบ:
```bash
supabase login
supabase link --project-ref mcrqkinuaoyycrolqcpc
```

## 2) ตั้งค่า Secret ฝั่งเซิร์ฟเวอร์
คัดลอก **service_role key** จาก Supabase Dashboard → Project Settings → API Keys (หรือ Legacy API Keys หากหน้าโปรเจกต์ยังแสดงแบบเดิม) แล้วตั้งเป็น secret โดยตรงใน terminal:
```bash
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=วางค่า_SERVICE_ROLE_KEY_ตรงนี้
```
ห้ามใส่คีย์นี้ในไฟล์เว็บไซต์, GitHub, JavaScript ฝั่ง browser หรือส่งในแชต

## 3) Deploy ฟังก์ชัน
จากโฟลเดอร์รากของ repository:
```bash
supabase functions deploy invite-member
```
ไม่ต้องใช้ `--no-verify-jwt` เพราะ endpoint ต้องได้รับ access token จากผู้ใช้ที่ล็อกอิน และตัวฟังก์ชันตรวจสอบสิทธิ์ Admin ซ้ำอีกชั้น

## 4) ตรวจสอบค่าที่จำเป็น
- Supabase Auth → URL Configuration → Redirect URLs ต้องมี
  `https://kru-sandra.github.io/ai-video-prompt-studio/reset-password.html`
- ตาราง `public.member_profiles` ต้องมีคอลัมน์ `user_id` (unique หรือ primary key), `email`, `role`, `status`, `force_password_change`
- ค่า role ที่ใช้สำหรับสมาชิกคือ `member`; สถานะเริ่มต้นคือ `active`
- Email provider ต้องตั้งค่า SMTP/อีเมลให้ส่งคำเชิญได้จริง

## 5) วิธีใช้งาน
1. เปิดหน้า Admin: `https://kru-sandra.github.io/ai-video-prompt-studio/admin.html`
2. เข้าสู่ระบบด้วยบัญชี Admin
3. กรอกอีเมลสมาชิกแล้วกด “ส่งคำเชิญ”
4. สมาชิกเปิดอีเมลคำเชิญ แล้วตั้งรหัสผ่านผ่านหน้า reset-password
5. จากนั้นเข้าสู่ระบบที่หน้า Login ด้วยอีเมลและรหัสผ่าน เพื่อไปหน้า Contents

หากยังไม่ได้ Deploy Edge Function หรือยังไม่ได้ตั้ง Secret ปุ่มเชิญสมาชิกจะแจ้งข้อผิดพลาด และจะยังไม่มีการสร้างบัญชีใหม่

## ข้อควรระวัง
ฟังก์ชันนี้ใช้ service role key เฉพาะบนเซิร์ฟเวอร์ Supabase และตรวจสอบว่า caller เป็น Admin ที่ active ก่อนเชิญสมาชิก ห้ามนำ service role key ไปใส่ในหน้าเว็บโดยเด็ดขาด.
