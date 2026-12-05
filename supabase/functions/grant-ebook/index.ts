import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"https://kru-sandra.github.io","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 const out=(b:unknown,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{...cors,"Content-Type":"application/json"}});
 const bearer=req.headers.get("Authorization");if(!bearer?.startsWith("Bearer "))return out({error:"Unauthorized"},401);
 const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,key=Deno.env.get("APP_SERVICE_ROLE_KEY");if(!key)return out({error:"Server config missing"},500);
 const token=bearer.slice(7),client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:u,error:ue}=await client.auth.getUser(token);if(ue||!u.user)return out({error:"Unauthorized"},401);
 const admin=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:ap}=await admin.from("member_profiles").select("role,status").eq("user_id",u.user.id).maybeSingle();if(ap?.role!=="admin"||ap.status!=="active")return out({error:"Admin only"},403);
 let body:{username?:string;slug?:string};try{body=await req.json()}catch{return out({error:"Invalid JSON"},400)}
 const username=String(body.username||"").trim().toLowerCase(),slug=String(body.slug||"").trim();
 const {data:m,error:me}=await admin.from("member_profiles").select("user_id,username,status").eq("username",username).maybeSingle();if(me||!m)return out({error:"ไม่พบ Username สมาชิก"},404);if(m.status!=="active")return out({error:"สมาชิกไม่ได้อยู่สถานะ Active"},400);
 const {data:e,error:ee}=await admin.from("ebooks").select("id,slug,title").eq("slug",slug).maybeSingle();if(ee||!e)return out({error:"ไม่พบ eBook slug นี้"},404);
 const {error:ins}=await admin.from("member_ebooks").insert({member_user_id:m.user_id,ebook_id:e.id,grant_source:"purchase"});if(ins?.code==="23505")return out({error:"สมาชิกมีสิทธิ์ eBook นี้อยู่แล้ว"},409);if(ins)return out({error:"บันทึกสิทธิ์ไม่สำเร็จ"},500);
 await admin.from("member_audit_events").insert({actor_user_id:u.user.id,subject_user_id:m.user_id,event_type:"lifetime_ebook_granted",details:{ebook_id:e.id,slug:e.slug,title:e.title}});
 return out({ok:true,message:"Granted lifetime access"});
});
