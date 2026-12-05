import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json"};
const reply=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers:cors});
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply(405,{error:"POST required"});
 const authorization=req.headers.get("Authorization");
 if(!authorization?.startsWith("Bearer "))return reply(401,{error:"Sign in required"});
 const url=Deno.env.get("SUPABASE_URL"),anonKey=Deno.env.get("SUPABASE_ANON_KEY");
 if(!url||!anonKey)return reply(500,{error:"Backend configuration missing"});
 const supabase=createClient(url,anonKey,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:authorization}}});
 const {data:userData,error:authError}=await supabase.auth.getUser();
 if(authError||!userData.user)return reply(401,{error:"Invalid or expired session"});
 let body:Record<string,unknown>;
 try{body=await req.json();if(!body||typeof body!=="object"||Array.isArray(body))throw new Error()}catch{return reply(400,{error:"Invalid JSON body"})}
 if(body.action==="queue_join"){
  const mode=body.mode,mapKey=body.map_key,region=body.region??"asia";
  if(mode!=="battle_royale"&&mode!=="clash_squad")return reply(400,{error:"Invalid mode"});
  if(typeof mapKey!=="string"||mapKey.length>48)return reply(400,{error:"Invalid map"});
  if(typeof region!=="string"||region.length<2||region.length>24)return reply(400,{error:"Invalid region"});
  const {data,error}=await supabase.rpc("join_matchmaking_queue",{p_mode:mode,p_map_key:mapKey,p_region:region});
  if(error)return reply(400,{error:error.message});
  return reply(200,{ok:true,action:body.action,queue_id:data,state:"searching"});
 }
 if(body.action==="queue_leave"){
  const {data,error}=await supabase.rpc("leave_matchmaking_queue");
  if(error)return reply(400,{error:error.message});
  return reply(200,{ok:true,action:body.action,cancelled:data});
 }
 if(body.action==="squad_start"){
  const {data,error}=await supabase.rpc("create_match_from_ready_squad");
  if(error)return reply(400,{error:error.message});
  return reply(200,{ok:true,action:body.action,squad_id:data,state:"queued"});
 }
 if(body.action==="queue_status"){
  const {data,error}=await supabase.rpc("get_my_matchmaking_status");
  if(error)return reply(400,{error:error.message});
  return reply(200,{ok:true,action:body.action,status:data});
 }
 if(body.action==="process_matchmaking"){
  const mode=body.mode,mapKey=body.map_key,region=body.region??"asia";
  if(mode!=="battle_royale"&&mode!=="clash_squad")return reply(400,{error:"Invalid mode"});
  if(typeof mapKey!=="string"||mapKey.length>48)return reply(400,{error:"Invalid map"});
  if(typeof region!=="string"||region.length<2||region.length>24)return reply(400,{error:"Invalid region"});
  const {data,error}=await supabase.rpc("process_matchmaking_queue",{p_mode:mode,p_map_key:mapKey,p_region:region});
  if(error)return reply(400,{error:error.message});
  return reply(200,{ok:true,action:body.action,result:data});
 }
 return reply(400,{error:"Unsupported action"});
});