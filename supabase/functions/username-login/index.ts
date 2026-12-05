import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const corsHeaders={ "Access-Control-Allow-Origin":"https://kru-sandra.github.io","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS" };
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS") return new Response("ok",{headers:corsHeaders});
 const respond=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,"Content-Type":"application/json"}});
 if(req.method!=="POST") return respond({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("APP_SERVICE_ROLE_KEY");
 if(!service) return respond({error:"Server config missing APP_SERVICE_ROLE_KEY"},500);
 let body:{username?:string;password?:string};try{body=await req.json()}catch{return respond({error:"Invalid JSON"},400)}
 const username=String(body.username||"").trim().toLowerCase(),password=String(body.password||"");
 if(!/^[a-zA-Z0-9._-]{3,32}$/.test(username)||password.length<1) return respond({error:"ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง"},400);
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:profile,error:pErr}=await admin.from("member_profiles").select("user_id,email,username,role,status,force_password_change").eq("username",username).maybeSingle();
 if(pErr||!profile||!profile.email||profile.status!=="active") return respond({error:"ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง"},401);
 const authClient=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await authClient.auth.signInWithPassword({email:profile.email,password});
 if(error||!data.session) return respond({error:"ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง"},401);
 return respond({session:data.session,role:profile.role,force_password_change:profile.force_password_change});
});
