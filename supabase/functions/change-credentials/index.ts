import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"https://kru-sandra.github.io","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 const out=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
 if(req.method!=="POST")return out({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("APP_SERVICE_ROLE_KEY");
 if(!service)return out({error:"Server configuration missing"},500);
 const bearer=req.headers.get("Authorization");if(!bearer?.startsWith("Bearer "))return out({error:"Unauthorized"},401);
 const token=bearer.slice(7),userClient=createClient(url,anon,{global:{headers:{Authorization:"Bearer "+token}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:u,error:ue}=await userClient.auth.getUser(token);if(ue||!u.user)return out({error:"Invalid session"},401);
 let body:{old_password?:string;new_username?:string;new_password?:string;confirm_password?:string};try{body=await req.json()}catch{return out({error:"Invalid JSON"},400)}
 const old=String(body.old_password||""),newUsername=String(body.new_username||"").trim().toLowerCase(),newPassword=String(body.new_password||"");
 if(!old)return out({error:"กรุณายืนยันรหัสผ่านเดิม"},400);
 if(!newUsername&&!newPassword)return out({error:"กรุณาระบุ Username หรือ Password ใหม่"},400);
 if(newUsername&&!/^[a-zA-Z0-9._-]{3,32}$/.test(newUsername))return out({error:"Username ต้องยาว 3-32 ตัว ใช้ a-z, 0-9, จุด ขีด หรือ underscore"},400);
 if(newPassword&&(newPassword.length<10||newPassword!==String(body.confirm_password||"")))return out({error:"รหัสผ่านใหม่ต้องอย่างน้อย 10 ตัวและยืนยันให้ตรงกัน"},400);
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:p,error:pe}=await admin.from("member_profiles").select("email,username,role,status").eq("user_id",u.user.id).maybeSingle();
 if(pe||!p||p.status!=="active")return out({error:"บัญชีไม่พร้อมใช้งาน"},403);
 const verify=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {error:ve}=await verify.auth.signInWithPassword({email:u.user.email||p.email,password:old});
 if(ve)return out({error:"รหัสผ่านเดิมไม่ถูกต้อง"},401);
 if(newUsername&&newUsername.toLowerCase()!==String(p.username||"").toLowerCase()){
  const {data:taken,error:te}=await admin.from("member_profiles").select("user_id").eq("username",newUsername).neq("user_id",u.user.id).maybeSingle();
  if(te)return out({error:"ตรวจสอบ Username ไม่สำเร็จ"},500);if(taken)return out({error:"Username นี้ถูกใช้แล้ว"},409);
 }
 const usernameChanged=!!newUsername&&newUsername!==String(p.username||"").toLowerCase();
 if(usernameChanged){const {error:up}=await admin.from("member_profiles").update({username:newUsername}).eq("user_id",u.user.id);if(up)return out({error:up.code==="23505"?"Username นี้ถูกใช้แล้ว":"เปลี่ยน Username ไม่สำเร็จ",},up.code==="23505"?409:500);}
 if(newPassword){const {error:up}=await admin.auth.admin.updateUserById(u.user.id,{password:newPassword});if(up){if(usernameChanged)await admin.from("member_profiles").update({username:p.username}).eq("user_id",u.user.id);return out({error:"เปลี่ยน Password ไม่สำเร็จ; คืน Username เดิมแล้ว"},500);}}
 await admin.from("member_audit_events").insert({actor_user_id:u.user.id,subject_user_id:u.user.id,event_type:"credentials_changed",details:{username_changed:!!newUsername,password_changed:!!newPassword}});
 return out({ok:true,message:"อัปเดตข้อมูลเข้าสู่ระบบสำเร็จ"});
});
