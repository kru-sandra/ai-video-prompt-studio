import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const supabase=createClient('https://mcrqkinuaoyycrolqcpc.supabase.co','sb_publishable_VgyaodaqNjjO2OtcJjGBuw_9mDKGeTH');
const form=document.getElementById('login-form'),message=document.getElementById('message');
function show(text,type=''){message.textContent=text;message.className='auth-message '+type;}
form.addEventListener('submit',async event=>{
 event.preventDefault();const button=form.querySelector('button');button.disabled=true;show('กำลังตรวจสอบบัญชี...');
 const username=document.getElementById('username').value.trim(),password=document.getElementById('password').value;
 try{
  const {data,error}=await supabase.functions.invoke('username-login',{body:{username,password}});
  if(error){let detail=error.message;try{const p=await error.context.json();detail=(p.error||detail)+(p.diagnostic?' [รหัสตรวจสอบ: '+p.diagnostic+']':'')}catch{}throw new Error(detail)}
  if(!data?.session)throw new Error(data?.error||'เข้าสู่ระบบไม่สำเร็จ');
  const {error:setError}=await supabase.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
  if(setError)throw setError;
  const {data:{user}}=await supabase.auth.getUser();
  const {error:logError}=await supabase.from('usage_events').insert({user_id:user.id,event_type:'login',page_path:'/login.html'});
  if(logError)console.warn('Login event log failed',logError.message);
  show('เข้าสู่ระบบสำเร็จ กำลังเปิดคลัง eBook...','success');
  const next=new URLSearchParams(location.search).get('next')||'contents.html';
  const allowed=/^(contents|gallery|lessons|prompt)\.html(?:\?.*)?$/;
  location.replace(data.role==='admin'?'admin.html':(allowed.test(next)?next:'contents.html'));
 }catch(err){const detail=String(err?.message||err||'เข้าสู่ระบบไม่สำเร็จ');show(detail,'error');button.disabled=false;console.error('Login diagnostic:',err)}
});