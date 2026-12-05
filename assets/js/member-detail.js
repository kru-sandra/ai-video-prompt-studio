import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const supabase=createClient('https://mcrqkinuaoyycrolqcpc.supabase.co','sb_publishable_VgyaodaqNjjO2OtcJjGBuw_9mDKGeTH');
const $=id=>document.getElementById(id), msg=(s,e=false)=>{$('page-message').textContent=s;$('page-message').className='msg'+(e?' error':'');};
const params=new URLSearchParams(location.search), memberId=params.get('user_id');
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
async function init(){
 const {data:{user},error}=await supabase.auth.getUser(); if(error||!user){location.replace('login.html');return;}
 const {data:admin,error:ae}=await supabase.from('member_profiles').select('role,status').eq('user_id',user.id).maybeSingle();
 if(ae||!admin||admin.role!=='admin'||admin.status!=='active'){await supabase.auth.signOut();location.replace('login.html');return;}
 if(!memberId){msg('ไม่พบรหัสสมาชิกใน URL',true);return;}
 const {data:profile,error:pe}=await supabase.from('member_profiles').select('user_id,username,full_name,email,role,status,created_at').eq('user_id',memberId).maybeSingle();
 if(pe||!profile){msg('โหลดข้อมูลสมาชิกไม่สำเร็จ: '+(pe?.message||'ไม่พบสมาชิก'),true);return;}
 $('username').value=profile.username||'';$('full-name').value=profile.full_name||'';$('email').value=profile.email||'';
 $('role').value=profile.role||'';$('status').value=profile.status||'';$('created').value=profile.created_at?new Date(profile.created_at).toLocaleString('th-TH'):'—';
 $('profile-form').hidden=false;msg('โหลดข้อมูลสมาชิกแล้ว');
 await loadUsageHistory();
 $('profile-form').addEventListener('submit',async ev=>{
  ev.preventDefault();const btn=$('save');btn.disabled=true;msg('กำลังบันทึก...');
  const patch={username:$('username').value.trim(),full_name:$('full-name').value.trim(),email:$('email').value.trim()};
  const {error}=await supabase.from('member_profiles').update(patch).eq('user_id',memberId);
  if(error){msg('บันทึกไม่สำเร็จ: '+error.message,true);}else msg('บันทึกข้อมูลสมาชิกเรียบร้อย');
  btn.disabled=false;
 });
}

async function loadUsageHistory(){
 const status=$('usage-message'), count=$('usage-count'), last=$('usage-last');
 status.textContent='กำลังดึงสถิติการใช้งาน…';
 const [countRes,lastRes]=await Promise.all([
  supabase.from('usage_events').select('id',{count:'exact',head:true}).eq('user_id',memberId),
  supabase.from('usage_events').select('created_at').eq('user_id',memberId).order('created_at',{ascending:false}).limit(1).maybeSingle()
 ]);
 if(countRes.error||lastRes.error){
  const err=countRes.error||lastRes.error;
  status.textContent='โหลดสถิติไม่สำเร็จ: '+err.message;status.className='msg error';
  count.value='ไม่สามารถโหลดได้';last.value='ไม่สามารถโหลดได้';return;
 }
 count.value=String(countRes.count??0)+' ครั้ง';
 last.value=lastRes.data?.created_at?new Date(lastRes.data.created_at).toLocaleString('th-TH'):'ยังไม่มีข้อมูล';
 status.textContent='โหลดสถิติเรียบร้อย';
}

init();
