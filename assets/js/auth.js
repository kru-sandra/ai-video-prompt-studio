import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const supabase = createClient('https://mcrqkinuaoyycrolqcpc.supabase.co', 'sb_publishable_VgyaodaqNjjO2OtcJjGBuw_9mDKGeTH');
const form = document.getElementById('login-form');
const message = document.getElementById('message');
function show(text, type=''){ message.textContent=text; message.className='auth-message '+type; }
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button=form.querySelector('button');
  button.disabled=true; show('กำลังตรวจสอบบัญชี...');
  const email=document.getElementById('email').value.trim();
  const password=document.getElementById('password').value;
  try {
    const {data,error}=await supabase.auth.signInWithPassword({email,password});
    if(error) throw error;
    const {data:profile,error:profileError}=await supabase.from('member_profiles').select('role,status').eq('user_id',data.user.id).maybeSingle();
    if(profileError || !profile || profile.status!=='active'){
      await supabase.auth.signOut();
      throw new Error('บัญชีนี้ยังไม่มีสิทธิ์ใช้งาน หรือถูกระงับ กรุณาติดต่อผู้ดูแล');
    }
    await supabase.from('usage_events').insert({user_id:data.user.id,event_type:'login',page_path:'/login.html'});
    show('เข้าสู่ระบบสำเร็จ กำลังเปิดคลัง Prompt...','success');
    location.replace(profile.role==='admin'?'admin.html':'gallery.html');
  } catch(error) {
    show(error.message || 'เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบอีเมลและรหัสผ่าน','error');
    button.disabled=false;
  }
});