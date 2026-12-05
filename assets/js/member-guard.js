import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const supabase=createClient('https://mcrqkinuaoyycrolqcpc.supabase.co','sb_publishable_VgyaodaqNjjO2OtcJjGBuw_9mDKGeTH');
const current=new URL(location.href),requested=current.pathname.split('/').pop()||'contents.html';
try{
 const {data:{session},error:se}=await supabase.auth.getSession();if(se)throw se;
 if(!session){location.replace('login.html?next='+encodeURIComponent(requested+current.search))}
 else{
  const {data:check,error}=await supabase.functions.invoke('member-session-check');
  if(error||!check)throw error||new Error('ตรวจสอบสถานะสมาชิกไม่สำเร็จ');
  if(check.status!=='active'){await supabase.auth.signOut();location.replace('login.html')}
  else if(check.force_password_change){location.replace('reset-password.html')}
  else if(check.role==='admin'){location.replace('admin.html')}
  else{
   document.documentElement.style.visibility='visible';
   const {error:logError}=await supabase.from('usage_events').insert({user_id:session.user.id,event_type:'page_view',page_path:current.pathname});
   if(logError)console.warn('Activity could not be recorded:',logError.message);
  }
 }
}catch(error){console.error('Member access check failed:',error);document.body.innerHTML='<main style="max-width:560px;margin:12vh auto;padding:24px;font-family:sans-serif;color:#49352c"><h1>ตรวจสอบสิทธิ์ไม่สำเร็จ</h1><p>กรุณาลองเข้าสู่ระบบอีกครั้ง หากยังพบปัญหา โปรดติดต่อผู้ดูแลระบบ</p><a href="login.html">กลับไปหน้าเข้าสู่ระบบ</a></main>';document.documentElement.style.visibility='visible'}
