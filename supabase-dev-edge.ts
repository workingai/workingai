import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const base = Deno.env.get("SUPABASE_URL")!;
const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default;
const encoder = new TextEncoder();
const hex=(b:ArrayBuffer)=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
async function hash(value:string) { return hex(await crypto.subtle.digest("SHA-256",encoder.encode(value))); }
async function fingerprint(value:string) {
  const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return hex(await crypto.subtle.sign("HMAC",key,encoder.encode(value)));
}
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"content-type, authorization, apikey","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"};
const reply=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{...cors,"Content-Type":"application/json"}});
async function rpc(name:string,body:unknown) {
  const r=await fetch(base+"/rest/v1/rpc/"+name,{method:"POST",headers:{"Content-Type":"application/json","apikey":secret,"Authorization":"Bearer "+secret},body:JSON.stringify(body)});
  if(!r.ok) throw new Error("Database request failed");
  return await r.json();
}
Deno.serve(async (req:Request)=>{
  if(req.method==="OPTIONS") return new Response(null,{status:204,headers:cors});
  if(req.method!=="POST")return reply({success:false,message:"POST only"},405);
  try {
    if(!secret)return reply({success:false,message:"Server unavailable"},503);
    const raw=await req.text();
    if(raw.length>4096)return reply({success:false,message:"Invalid request"},400);
    const b=JSON.parse(raw);
    if(b.action==="status") return reply({success:true,environment:"workingai-dev",apiVersion:1});
    if(b.action==="session"||b.action==="logout"){
      if(typeof b.token!=="string" || !/^[a-f0-9]{64}$/.test(b.token)) return reply({success:false,message:"Invalid session"},401);
      return reply(await rpc("wa_test_session",{p_token_hash:await hash(b.token),p_logout:b.action==="logout"}));
    }
    if(!["login","register"].includes(b.action))return reply({success:false,message:"Invalid action"},400);
    const classCode=typeof b.classId==="string"?b.classId.trim().toLowerCase():"";
    const code=typeof b.code==="string"?b.code.trim():"";
    if(!/^test-(biz|mkt)-\d{2}$/.test(classCode)||code.length<12||code.length>72)return reply({success:false,message:"테스트 클래스 ID와 12자 이상 개인접속코드를 입력해 주세요."},400);
    const ip=req.headers.get("x-forwarded-for")?.split(",")[0].trim()||"unknown";
    const token=hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
    const result=await rpc("wa_test_auth",{p_action:b.action,p_class:classCode,p_code_hash:await fingerprint("login:"+code),p_token_hash:await hash(token),p_bucket:await fingerprint("rate:"+ip)});
    if(result.success)return reply({...result,token});
    return reply(result);
  } catch {return reply({success:false,message:"테스트 서버 요청을 처리하지 못했습니다."},500);}
});