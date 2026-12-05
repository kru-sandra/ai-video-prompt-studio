# AI Video Prompt Studio — Kru Sandra

คลัง eBook Prompt สำหรับสร้างวิดีโอด้วย **Gemini เท่านั้น** ออกแบบ Mobile-first

## Authentication / Membership UI (code committed; backend deployment required)\n- `login.html` — username/password login\n- `reset-password.html` — email OTP password reset\n- `account-settings.html` — change username/password\n- `admin.html` — member administration, eBook catalog and lifetime grants\n\n## โครงสร้าง
- `index.html` — หน้าแรก / ปก eBook
- `gallery.html` — คลัง Prompt แบ่ง 10 หน้า หน้าละ 10 รายการ (รวม 100 ช่อง)
- `prompt.html` — แม่แบบหน้ารายละเอียด พร้อมส่วน Prompt ภาษาไทยและภาษาอังกฤษ
- `assets/css/style.css` — รูปแบบหน้าจอและ Responsive design
- `assets/js/gallery.js` — ระบบเปลี่ยนหน้า
- `assets/js/detail.js` — ปุ่มคัดลอก Prompt

## สถานะเริ่มต้น
หน้าเว็บเป็นโครงสร้างพร้อมเติมเนื้อหา ยังไม่มีการใส่ Prompt หรือภาพตัวอย่าง รายการที่ไม่มีข้อมูลจะแสดงสถานะ “กำลังเพิ่ม” โดยไม่มีการสร้างเนื้อหาสมมติ

## เปิดใช้งาน GitHub Pages
1. ไปที่ **Settings → Pages**
2. ในส่วน **Build and deployment** เลือก **Deploy from a branch**
3. เลือก Branch `main` และ Folder `/ (root)`
4. กด **Save** แล้วรอ GitHub เผยแพร่เว็บไซต์

เมื่อเปิดใช้งานแล้ว URL จะเป็น `https://kru-sandra.github.io/ai-video-prompt-studio/`
