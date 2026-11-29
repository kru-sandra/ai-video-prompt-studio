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
    const {data:profile,error:profileError}=await supabase.from('member_profiles')
      .select('role,status,force_password_change')
      .eq('user_id',data.user.id).maybeSingle();
    if(profileError) {
      await supabase.auth.signOut();
      throw new Error('เข้าสู่ระบบ Auth สำเร็จ แต่ฐานข้อมูลอ่านสิทธิ์สมาชิกไม่สำเร็จ ('+profileError.code+'): '+profileError.message);
    }
    if(!profile) {
      await supabase.auth.signOut();
      throw new Error('พบผู้ใช้ในระบบ Auth แต่ไม่พบแถวสมาชิกที่ผูกกับ User ID นี้ กรุณาตรวจสอบ user_id ใน member_profiles');
    }
    if(profile.status!=='active') {
      await supabase.auth.signOut();
      throw new Error('บัญชีนี้มีสถานะ '+profile.status+' จึงยังเข้าใช้งานไม่ได้ กรุณาติดต่อผู้ดูแล');
    }
    if(profile.force_password_change) {
      show('บัญชีนี้ต้องตั้งรหัสผ่านใหม่ก่อนใช้งาน กรุณาใช้เมนูตั้งรหัสผ่านใหม่','error');
      await supabase.auth.signOut();
      button.disabled=false;
      return;
    }
    const {error:logError}=await supabase.from('usage_events').insert({user_id:data.user.id,event_type:'login',page_path:'/login.html'});
    if(logError) console.warn('Usage event could not be recorded:',logError.message);
    show('เข้าสู่ระบบสำเร็จ กำลังเปิดคลัง Prompt...','success');
    const requested = new URLSearchParams(location.search).get('next') || 'contents.html';
    const allowed = /^(contents|gallery|lessons|prompt)\.html(?:\?.*)?$/;
    location.replace(profile.role === 'admin' ? 'admin.html' : (allowed.test(requested) ? requested : 'contents.html'));
  } catch(error) {
    show(error.message || 'เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบอีเมลและรหัสผ่าน','error');
    button.disabled=false;
  }
});