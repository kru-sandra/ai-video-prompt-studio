import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const supabase=createClient('https://mcrqkinuaoyycrolqcpc.supabase.co','sb_publishable_VgyaodaqNjjO2OtcJjGBuw_9mDKGeTH');
const $=id=>document.getElementById(id);
const EVENTS_PER_PAGE=20;let eventsPage=1;let eventsTotal=0;
const message=(s,err=false)=>{$('message').textContent=s;$('message').className='dash-message'+(err?' error':'');};
async function guard(){
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user){location.replace('login.html');return null;}
 const {data:profile,error:pe}=await supabase.from('member_profiles').select('role,status').eq('user_id',user.id).maybeSingle();
 if(pe||!profile||profile.role!=='admin'||profile.status!=='active'){await supabase.auth.signOut();location.replace('login.html');return null;}
 $('admin-email').textContent='เข้าสู่ระบบในชื่อ '+user.email;
 return user;
}
async function load(){
 message('กำลังโหลดข้อมูล...');
 const user=await guard();if(!user)return;
 const cutoff=new Date();cutoff.setDate(cutoff.getDate()-30);const cutoffISO=cutoff.toISOString();
 const from=(eventsPage-1)*EVENTS_PER_PAGE,to=from+EVENTS_PER_PAGE-1;
 const [membersRes,eventsRes,recentUsersRes]=await Promise.all([
  supabase.from('member_profiles').select('user_id,email,username,full_name,role,status,created_at').order('created_at',{ascending:false}),
  supabase.from('usage_events').select('user_id,event_type,page_path,created_at',{count:'exact'}).gte('created_at',cutoffISO).order('created_at',{ascending:false}).range(from,to),
  supabase.from('usage_events').select('user_id').gte('created_at',cutoffISO).order('created_at',{ascending:false}).limit(100)
 ]);
 if(membersRes.error||eventsRes.error||recentUsersRes.error){message('อ่านข้อมูลไม่สำเร็จ: '+(membersRes.error?.message||eventsRes.error?.message||recentUsersRes.error?.message),true);return;}
 const members=membersRes.data||[],events=eventsRes.data||[];eventsTotal=eventsRes.count||0;
 const totalPages=Math.max(1,Math.ceil(eventsTotal/EVENTS_PER_PAGE));if(eventsPage>totalPages){eventsPage=totalPages;return load();}
 $('total-members').textContent=members.length;$('active-members').textContent=members.filter(x=>x.status==='active').length;
 $('unique-users').textContent=new Set((recentUsersRes.data||[]).map(x=>x.user_id)).size;
 $('members').innerHTML=members.length?members.map(x=>'<tr><td>'+escapeHtml(x.username||'—')+'</td><td>'+escapeHtml(x.full_name||'—')+'</td><td>'+escapeHtml(x.email||'—')+'</td><td>'+escapeHtml(x.role)+'</td><td class="'+(x.status==='active'?'status-active':'status-suspended')+'">'+escapeHtml(x.status)+'</td><td>'+new Date(x.created_at).toLocaleDateString('th-TH')+'</td><td><a class="secondary-btn" href="member-detail.html?user_id='+encodeURIComponent(x.user_id)+'">ดู / แก้ไข</a></td></tr>').join(''):'<tr><td colspan="6">ยังไม่มีสมาชิก</td></tr>';
 $('events').innerHTML=events.length?events.map(x=>'<tr><td>'+new Date(x.created_at).toLocaleString('th-TH')+'</td><td>'+escapeHtml(x.event_type)+'</td><td>'+escapeHtml(x.page_path||'—')+'</td></tr>').join(''):'<tr><td colspan="3">ไม่มีบันทึกการใช้งานใน 30 วันล่าสุด</td></tr>';
 renderEventsPagination(totalPages);message('อัปเดตข้อมูลล่าสุดแล้ว · บันทึกย้อนหลัง 30 วัน');
}
function renderEventsPagination(totalPages){
 const box=$('events-pagination');box.replaceChildren();const info=document.createElement('span');info.textContent=eventsTotal+' รายการ · หน้า '+eventsPage+' / '+totalPages;box.append(info);
 const prev=document.createElement('button');prev.type='button';prev.textContent='← ก่อนหน้า';prev.disabled=eventsPage<=1;prev.addEventListener('click',()=>{if(eventsPage>1){eventsPage--;load()}});box.append(prev);
 const next=document.createElement('button');next.type='button';next.textContent='ถัดไป →';next.disabled=eventsPage>=totalPages;next.addEventListener('click',()=>{if(eventsPage<totalPages){eventsPage++;load()}});box.append(next);
}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
$('refresh').addEventListener('click',()=>{eventsPage=1;load();});
$('logout').addEventListener('click',async()=>{await supabase.auth.signOut();location.replace('login.html');});
load();
$('invite-form').addEventListener('submit',async(event)=>{
 event.preventDefault();
 const email=$('invite-email').value.trim();
 const username=$('invite-username').value.trim();
 const full_name=$('invite-full-name').value.trim();
 const password=$('invite-password').value;
 const button=$('invite-submit'), output=$('invite-message');
 button.disabled=true;output.textContent='กำลังสร้างบัญชีสมาชิก...';output.className='dash-message';
 try{
  const {data,error}=await supabase.functions.invoke('invite-member',{body:{email,username,full_name,password}});
  if(error){
   let detail=error.message||'สร้างบัญชีไม่สำเร็จ';
   try{const payload=await error.context.json();detail=payload.detail||payload.error||detail;}catch{}
   throw new Error(detail);
  }
  if(data?.error) throw new Error(data.error);
  output.textContent=data.message||'สร้างบัญชีสมาชิกแล้ว';output.className='dash-message';
  $('invite-email').value='';$('invite-username').value='';$('invite-full-name').value='';$('invite-password').value='';
  await load();
 }catch(error){output.textContent=error.message;output.className='dash-message error';}
 finally{button.disabled=false;}
});

