import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"https://kru-sandra.github.io","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 const out=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
 const auth=req.headers.get("Authorization");if(!auth?.startsWith("Bearer "))return out({error:"Unauthorized"},401);
 const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("APP_SERVICE_ROLE_KEY");
 if(!service)return out({error:"Server configuration missing"},500);
 const token=auth.slice(7),userClient=createClient(url,anon,{global:{headers:{Authorization:"Bearer "+token}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await userClient.auth.getUser(token);if(error||!data.user)return out({error:"Invalid session"},401);
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:profile,error:pErr}=await admin.from("member_profiles").select("role,status,force_password_change").eq("user_id",data.user.id).maybeSingle();
 if(pErr||!profile)return out({error:"Member profile unavailable"},403);
 return out({role:profile.role,status:profile.status,force_password_change:profile.force_password_change});
});
