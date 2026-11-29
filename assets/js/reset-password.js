import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const supabase=createClient('https://mcrqkinuaoyycrolqcpc.supabase.co','sb_publishable_VgyaodaqNjjO2OtcJjGBuw_9mDKGeTH');
const message=document.getElementById('message');
const requestForm=document.getElementById('request-form');
const updateForm=document.getElementById('update-form');
const show=(text,type='')=>{message.textContent=text;message.className='auth-message '+type;};
const params=new URLSearchParams(location.search);
const hash=new URLSearchParams(location.hash.replace(/^#/,''));
const recovery=['recovery','invite'].includes(params.get('type'))||['recovery','invite'].includes(hash.get('type'));
if(recovery){
  requestForm.hidden=true;updateForm.hidden=false;
  document.getElementById('reset-intro').textContent='กำหนดรหัสผ่านใหม่สำหรับบัญชีของคุณ';
}
requestForm.addEventListener('submit',async e=>{
  e.preventDefault();const button=requestForm.querySelector('button');button.disabled=true;show('กำลังส่งลิงก์...');
  const email=document.getElementById('email').value.trim();
  const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname+'?type=recovery'});
  if(error){show(error.message,'error');button.disabled=false;}
  else{show('หากอีเมลนี้มีบัญชีสมาชิก ระบบจะส่งลิงก์ตั้งรหัสผ่านไปให้ กรุณาตรวจสอบกล่องจดหมายและ Spam','success');button.disabled=false;}
});
updateForm.addEventListener('submit',async e=>{
  e.preventDefault();const button=updateForm.querySelector('button');const password=document.getElementById('new-password').value;const confirm=document.getElementById('confirm-password').value;
  if(password!==confirm){show('รหัสผ่านทั้งสองช่องไม่ตรงกัน','error');return;}
  if(password.length<10){show('รหัสผ่านต้องมีอย่างน้อย 10 ตัวอักษร','error');return;}
  button.disabled=true;show('กำลังบันทึกรหัสผ่าน...');
  const {data,error}=await supabase.auth.updateUser({password});
  if(error){show(error.message,'error');button.disabled=false;}
  else{show('เปลี่ยนรหัสผ่านสำเร็จแล้ว คุณสามารถเข้าสู่ระบบได้','success');await supabase.auth.signOut();updateForm.hidden=true;}
});