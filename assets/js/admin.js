import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const supabase=createClient('https://mcrqkinuaoyycrolqcpc.supabase.co','sb_publishable_VgyaodaqNjjO2OtcJjGBuw_9mDKGeTH');
const $=id=>document.getElementById(id);
const message=(s,err=false)=>{$('message').textContent=s;$('message').className='dash-message'+(err?' error':'');};
async function guard(){
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user){location.replace('login.html');return null;}
 const {data:profile,error:pe}=await supabase.from('member_profiles').select('role,status').eq('user_id',user.id).maybeSingle();
 if(pe||!profile||profile.role!=='admin'||profile.status!=='active'){await supabase.auth.signOut();location.replace('login.html');return null;}
 $('admin-email').textContent='เข้าสู่ระบบในชื่อ '+user.email;
 return user;
}
async function loadEbooks(){const {data,error}=await supabase.from('ebooks').select('id,slug,title,is_published,created_at').order('created_at',{ascending:false});if(error){$('ebooks').innerHTML='<tr><td colspan="4">โหลด eBook ไม่สำเร็จ</td></tr>';return;}const rows=data||[];$('ebooks').innerHTML=rows.length?rows.map(x=>'<tr><td>'+escapeHtml(x.title)+'</td><td>'+escapeHtml(x.slug)+'</td><td>'+ (x.is_published?'เผยแพร่':'ยังไม่เผยแพร่')+'</td><td>'+new Date(x.created_at).toLocaleDateString('th-TH')+'</td></tr>').join(''):'<tr><td colspan="4">ยังไม่มี eBook</td></tr>';}
async function load(){
 message('กำลังโหลดข้อมูล...');
 const user=await guard();if(!user)return;
 const [membersRes,eventsRes]=await Promise.all([
  supabase.from('member_profiles').select('email,username,full_name,role,status,created_at').order('created_at',{ascending:false}),
  supabase.from('usage_events').select('user_id,event_type,page_path,created_at').order('created_at',{ascending:false}).limit(100)
 ]);
 if(membersRes.error||eventsRes.error){message('อ่านข้อมูลไม่สำเร็จ: '+(membersRes.error?.message||eventsRes.error?.message),true);return;}
 const members=membersRes.data||[],events=eventsRes.data||[];
 $('total-members').textContent=members.length;
 $('active-members').textContent=members.filter(x=>x.status==='active').length;
 $('unique-users').textContent=new Set(events.map(x=>x.user_id)).size;
 $('members').innerHTML=members.length?members.map(x=>'<tr><td>'+escapeHtml(x.username||'—')+'</td><td>'+escapeHtml(x.full_name||'—')+'</td><td>'+escapeHtml(x.email||'—')+'</td><td>'+escapeHtml(x.role)+'</td><td class="'+(x.status==='active'?'status-active':'status-suspended')+'">'+escapeHtml(x.status)+'</td><td>'+new Date(x.created_at).toLocaleDateString('th-TH')+'</td></tr>').join(''):'<tr><td colspan="6">ยังไม่มีสมาชิก</td></tr>';
 $('events').innerHTML=events.length?events.map(x=>'<tr><td>'+new Date(x.created_at).toLocaleString('th-TH')+'</td><td>'+escapeHtml(x.event_type)+'</td><td>'+escapeHtml(x.page_path||'—')+'</td></tr>').join(''):'<tr><td colspan="3">ยังไม่มีบันทึกการใช้งาน</td></tr>';
 await loadEbooks();message('อัปเดตข้อมูลล่าสุดแล้ว');
}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
$('refresh').addEventListener('click',load);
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

$('ebook-form').addEventListener('submit',async e=>{e.preventDefault();const b=$('ebook-submit'),m=$('ebook-message');b.disabled=true;m.textContent='กำลังเพิ่ม eBook...';try{const {error}=await supabase.from('ebooks').insert({title:$('ebook-title').value.trim(),slug:$('ebook-slug').value.trim().toLowerCase(),is_published:true});if(error)throw error;m.textContent='เพิ่ม eBook แล้ว';$('ebook-form').reset();await loadEbooks()}catch(err){m.textContent=err.message;m.className='dash-message error'}finally{b.disabled=false}});
$('grant-form').addEventListener('submit',async e=>{e.preventDefault();const b=$('grant-submit'),m=$('grant-message');b.disabled=true;m.textContent='กำลังมอบสิทธิ์...';try{const {data,error}=await supabase.functions.invoke('grant-ebook',{body:{username:$('grant-username').value.trim(),slug:$('grant-slug').value.trim()}});if(error){let d=error.message;try{d=(await error.context.json()).error||d}catch{}throw new Error(d)}if(data?.error)throw new Error(data.error);m.textContent='มอบสิทธิ์ eBook ตลอดชีพเรียบร้อย';$('grant-form').reset()}catch(err){m.textContent=err.message;m.className='dash-message error'}finally{b.disabled=false}});
