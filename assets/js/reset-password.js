import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const supabase=createClient('https://mcrqkinuaoyycrolqcpc.supabase.co','sb_publishable_VgyaodaqNjjO2OtcJjGBuw_9mDKGeTH');
const $=id=>document.getElementById(id);
const message=$('message'),requestForm=$('request-form'),otpForm=$('otp-form'),updateForm=$('update-form');
let email='';
const show=(text,type='')=>{message.textContent=text;message.className='auth-message '+type;};
requestForm.addEventListener('submit',async e=>{
 e.preventDefault();const button=requestForm.querySelector('button');button.disabled=true;
 email=$('email').value.trim().toLowerCase();show('กำลังขอรหัส OTP...');
 try{
  const {error}=await supabase.auth.signInWithOtp({email,options:{shouldCreateUser:false}});
  if(error)throw error;
  requestForm.hidden=true;otpForm.hidden=false;
  show('หากอีเมลนี้เป็นบัญชีสมาชิก ระบบจะส่งรหัส OTP ให้ กรุณาตรวจสอบ Inbox และ Spam','success');
 }catch(err){show(err.message||'ส่ง OTP ไม่สำเร็จ','error');}
 finally{button.disabled=false;}
});
otpForm.addEventListener('submit',async e=>{
 e.preventDefault();const button=otpForm.querySelector('button');button.disabled=true;show('กำลังตรวจสอบ OTP...');
 try{
  const token=$('otp').value.trim();
  const {data,error}=await supabase.auth.verifyOtp({email,token,type:'email'});
  if(error)throw error;
  if(!data.session)throw new Error('ยืนยัน OTP แล้วแต่ไม่พบ session กรุณาขอ OTP ใหม่');
  otpForm.hidden=true;updateForm.hidden=false;
  show('ยืนยันตัวตนสำเร็จ กรุณาตั้งรหัสผ่านใหม่','success');
 }catch(err){show(err.message||'รหัส OTP ไม่ถูกต้องหรือหมดอายุ','error');}
 finally{button.disabled=false;}
});
updateForm.addEventListener('submit',async e=>{
 e.preventDefault();const button=updateForm.querySelector('button');
 const password=$('new-password').value,confirm=$('confirm-password').value;
 if(password.length<10){show('รหัสผ่านต้องมีอย่างน้อย 10 ตัวอักษร','error');return;}
 if(password!==confirm){show('รหัสผ่านทั้งสองช่องไม่ตรงกัน','error');return;}
 button.disabled=true;show('กำลังบันทึกรหัสผ่านใหม่...');
 try{
  const {error}=await supabase.auth.updateUser({password});
  if(error)throw error;
  show('เปลี่ยนรหัสผ่านสำเร็จแล้ว คุณสามารถเข้าสู่ระบบด้วยรหัสผ่านใหม่ได้','success');
  updateForm.hidden=true;await supabase.auth.signOut();
 }catch(err){show(err.message||'เปลี่ยนรหัสผ่านไม่สำเร็จ','error');}
 finally{button.disabled=false;}
});