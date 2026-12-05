import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"https://kru-sandra.github.io","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const enc=new TextEncoder();async function hash(s:string){const b=await crypto.subtle.digest("SHA-256",enc.encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 const out=(b:unknown,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{...cors,"Content-Type":"application/json"}});
 if(req.method!=="POST")return out({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,key=Deno.env.get("APP_SERVICE_ROLE_KEY");if(!key)return out({error:"Server configuration missing"},500);
 let body:{username?:string;password?:string};try{body=await req.json()}catch{return out({error:"Invalid JSON"},400)}
 const username=String(body.username||"").trim().toLowerCase(),password=String(body.password||"");
 if(!/^[a-z0-9._-]{3,32}$/.test(username)||!password)return out({error:"ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง"},400);
 const admin=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const keyHash=await hash("username|"+username);
 const {data:allowed,error:limErr}=await admin.rpc("member_login_rate_limit",{p_key:keyHash,p_max_attempts:8,p_window_seconds:60});
 if(limErr)return out({error:"ระบบตรวจสอบความถี่ไม่พร้อม กรุณาลองภายหลัง"},503);
 if(allowed!==true)return out({error:"พยายามเข้าสู่ระบบหลายครั้งเกินไป กรุณารอ 1 นาที"},429);
 const {data:p,error:pe}=await admin.from("member_profiles").select("user_id,email,role,status,force_password_change").eq("username",username).maybeSingle();
 if(pe||!p||!p.user_id||p.status!=="active")return out({error:"ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง"},401);
 // Resolve the canonical email from Supabase Auth by the linked UUID, not the editable profile email.
 const {data:authUser,error:authUserError}=await admin.auth.admin.getUserById(p.user_id);
 const canonicalEmail=authUser?.user?.email?.trim().toLowerCase();
 if(authUserError||!canonicalEmail||authUser.user?.id!==p.user_id)return out({error:"บัญชีสมาชิกเชื่อมกับ Auth ไม่สมบูรณ์ กรุณาติดต่อผู้ดูแล"},503);
 if(String(p.email||"").trim().toLowerCase()!==canonicalEmail){
  await admin.from("member_profiles").update({email:canonicalEmail}).eq("user_id",p.user_id);
 }
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await auth.auth.signInWithPassword({email:canonicalEmail,password});
 if(error||!data.session){console.error("username-login auth rejection",{code:error?.code,status:error?.status,message:error?.message,profileUserId:p.user_id,authEmail:canonicalEmail});return out({error:"ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง",diagnostic:error?.code||"AUTH_REJECTED"},401);}
 await admin.from("member_audit_events").insert({actor_user_id:data.user.id,subject_user_id:data.user.id,event_type:"member_login",details:{method:"username"}});
 return out({session:data.session,role:p.role,force_password_change:p.force_password_change});
});