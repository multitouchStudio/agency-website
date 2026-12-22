const CATEGORIES=[["performance","Performance"],["accessibility","Accessibility"],["seo","SEO"],["best-practices","Best practices"]];
const METRICS=[["largest-contentful-paint","Largest Contentful Paint","ms",1000,"s",2],["total-blocking-time","Total Blocking Time","ms",1,"ms",0],["cumulative-layout-shift","Cumulative Layout Shift","unitless",1,"",3],["first-contentful-paint","First Contentful Paint","ms",1000,"s",2]];
const CHECKS=[
 [["render-blocking-insight","render-blocking-resources"],"Review render-blocking resources","Inspect which theme or app scripts and styles delay initial rendering; test a targeted change on a duplicate theme."],
 [["image-delivery-insight","uses-optimized-images","uses-responsive-images","modern-image-formats","offscreen-images"],"Review image delivery","Inspect image dimensions, compression and loading behavior; keep the prominent above-the-fold image readily available."],
 [["largest-contentful-paint"],"Investigate slow loading of the largest element","Use the full Lighthouse diagnostic to identify the largest visible element before deciding whether images, fonts, scripts or server response contribute."],
 [["unused-javascript","third-parties-insight","bootup-time","total-blocking-time"],"Investigate JavaScript cost","Review third-party scripts and theme code; measure the impact of a change before removing any app."],
 [["cumulative-layout-shift","layout-shifts-insight","unsized-images"],"Investigate layout shifts","Check image dimensions and late-loading banners, widgets or fonts that may cause content to move."],
 [["color-contrast"],"Review color contrast","Check text and controls against their actual backgrounds, including hover and focus states."],
 [["image-alt"],"Review alternative text","Add useful alt text to meaningful images and correctly mark purely decorative images."],
 [["button-name","link-name","input-button-name","label"],"Review accessible control names","Ensure buttons, links and inputs have meaningful accessible names and test with keyboard and assistive technology."],
 [["document-title","meta-description"],"Review SEO page titles and descriptions","Use an accurate, unique title and description reflecting this page’s actual content."],
 [["is-crawlable","crawlable-anchors"],"Review crawlability","Check index directives and crawlable navigation; verify intended indexing in Search Console."],
 [["errors-in-console","deprecations"],"Investigate browser warnings","Reproduce the observed problem and inspect theme/app code in a safe preview before making changes."],
 [["is-on-https"],"Review HTTPS setup","Verify secure storefront resources and resolve insecure requests without exposing private details."]
];
const PUBLIC_PATH=/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/?(?:\/)?|(?:(?:[a-z]{2}(?:-[a-z]{2})?)\/)?(?:products|collections|pages|blogs)(?:\/[a-z0-9]+(?:[-_][a-z0-9]+)*){1,3}\/?|collections\/?)?$/i;
function normalizeStore(raw){
  if(typeof raw!=="string"||raw.length>300||/\s|\\/.test(raw.trim()))return null;
  try{
    const url=new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw.trim())?raw.trim():"https://"+raw.trim());
    const host=url.hostname;
    if(url.protocol!=="https:"||url.username||url.password||url.port||host.length>253||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(host)||
      /\.(?:localhost|local|internal|test|invalid|example|onion|home|lan|corp)$/i.test(host)||
      !PUBLIC_PATH.test(url.pathname)||url.pathname.length>160) return null;
    // Reject routes that commonly refer to private or transactional destinations,
    // even if mixed into otherwise public-looking paths.
    if(url.pathname.split("/").some(s=>/^(?:admin|account|checkout|checkouts|orders?|password|cart|challenge|auth|login|preview)$/i.test(s)))return null;
    url.search="";url.hash="";return url.href;
  }catch{return null;}
}

const ORIGINS=new Set(["https://multitouch.studio","https://www.multitouch.studio"]);
const HOSTS=new Set(["multitouch.studio","www.multitouch.studio"]);
const FIELDS=["Performance","Accessibility","SEO","Best practices"];
const CONSENT_VERSION="2026-12-22-v1";
const BASE="appAGPZeb0bj9KuUp",TABLE="tblxjblzAJHfgl8vB";
const respond=(origin,status,data)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store","Access-Control-Allow-Origin":origin,"Vary":"Origin","X-Content-Type-Options":"nosniff"}});
async function readLimited(request){
  if(!request.body)throw Error("Missing body");
  const reader=request.body.getReader();let total=0;const chunks=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>12000){await reader.cancel();throw Error("Too large");}chunks.push(value);}}
  finally{reader.releaseLock();}
  const body=new Uint8Array(total);let offset=0;for(const c of chunks){body.set(c,offset);offset+=c.length;}return JSON.parse(new TextDecoder().decode(body));
}
export function validate(p){
  if(!p||typeof p.email!=="string"||p.email.length>254||! /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(p.email)||typeof p.marketingConsent!=="boolean"||typeof p.token!=="string"||!p.token||p.token.length>2048)return null;
  const r=p.report;
  if(!r||!["Mobile","Desktop"].includes(r.device)||!Array.isArray(r.scores)||r.scores.length!==4||!Array.isArray(r.metrics)||r.metrics.length!==4||!Array.isArray(r.findings)||r.findings.length>4||typeof r.warning!=="boolean")return null;
  const target=normalizeStore(r.target),final=normalizeStore(r.final);
  if(!target||!final)return null;
  const scores=CATEGORIES.map(([id,label])=>{const s=r.scores.filter(x=>x?.id===id);if(s.length!==1)return undefined;const n=s[0].value;return n===null||(Number.isInteger(n)&&n>=0&&n<=100)?n:undefined;});
  if(scores.includes(undefined)||scores.every(n=>n===null))return null;
  const metrics=METRICS.map(([id,label,unit,divisor,suffix,digits])=>{
    const m=r.metrics.filter(x=>x?.label===label);if(m.length!==1)return undefined;
    const v=m[0].value;if(v===null)return {label,value:null};
    if(typeof v!=="string"||v.length>22||! /^\d{1,10}(?:\.\d{1,3})?(?: s| ms)?$/.test(v)||((suffix&&!v.endsWith(" "+suffix))||(!suffix&&v.includes(" "))))return undefined;
    return {label,value:v};
  });
  if(metrics.includes(undefined))return null;
  const titles=new Set(r.findings.map(f=>f?.title));if(titles.size!==r.findings.length)return null;
  const findings=r.findings.map(f=>{const c=CHECKS.find(x=>x[1]===f?.title);return c&&{title:c[1],advice:c[2]};});
  if(findings.includes(undefined))return null;
  return {email:p.email.toLowerCase(),marketingConsent:p.marketingConsent,token:p.token,target,final,device:r.device,scores,metrics,findings,warning:r.warning};
}
export function reportText(r,defang=false){
  const display=u=>defang?u.replace("https://","").replaceAll(".","[.]"):u;
  return ["Multitouch | Store Health Check","Tested page: "+display(r.final),...(r.final!==r.target?["Requested page: "+display(r.target)]:[]),"Device: "+r.device+" — single Lighthouse lab run",...FIELDS.map((f,i)=>f+": "+(r.scores[i]===null?"Not available":r.scores[i]+"/100")), "", "Lab measurements:",...r.metrics.map(m=>m.label+": "+(m.value??"Not available")),"","Suggested checks:",...(r.findings.length?r.findings.map(f=>f.title+": "+f.advice):["No supported priority checks were identified. Review the complete Lighthouse report and test key store journeys manually."]),...(r.warning?["Google reported warnings; results may be incomplete."]:[]),"","Automated, browser-submitted result for one public page. Not an independently verified audit, accessibility certification or sales prediction.","You requested this email from Multitouch. If you didn't request it, ignore this message."].join("\n");
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
export function reportHtml(r){
  const e=escapeHtml,display=u=>e(u.replace("https://","").replaceAll(".","[.]"));
  const scoreRows=FIELDS.map((label,i)=>{const n=r.scores[i],color=n===null?"#69544d":n>=90?"#176442":n>=50?"#92550a":"#a4341c";return '<tr><td style="padding:10px 0;border-bottom:1px solid #e8d6c9">'+e(label)+'</td><td align="right" style="font-weight:bold;color:'+color+';border-bottom:1px solid #e8d6c9">'+(n===null?"Not available":n+"/100")+'</td></tr>';}).join("");
  const metricRows=r.metrics.map(m=>'<tr><td style="padding:8px 0;border-bottom:1px solid #e8d6c9">'+e(m.label)+'</td><td align="right" style="border-bottom:1px solid #e8d6c9">'+e(m.value??"Not available")+'</td></tr>').join("");
  const checks=r.findings.length?'<ol style="padding-left:22px">'+r.findings.map(f=>'<li style="margin-bottom:13px"><strong>'+e(f.title)+'</strong><br>'+e(f.advice)+'</li>').join("")+'</ol>':'<p>No supported priority checks were identified. Review the complete Lighthouse diagnostic and test key store journeys manually.</p>';
  const classification=classify(r.scores);
  const next=classification.priority==="Low"?"Your available scores do not indicate a major category-level problem. Test key shopping journeys manually before prioritizing changes.":"A useful starting point is "+classification.service.toLowerCase()+". Investigate the underlying diagnostics before committing to changes.";
  return '<!doctype html><html lang="en"><body style="margin:0;background:#ffefe6;color:#35231d;font-family:Arial,sans-serif;font-size:15px;line-height:1.55"><table role="presentation" width="100%" cellspacing="0" cellpadding="16"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="22" style="max-width:600px;background:#fffaf5;border:1px solid #b98f7d;border-radius:16px"><tr><td><p style="font-weight:800;letter-spacing:2px;color:#744831">MULTITOUCH</p><h1 style="font-size:28px;line-height:1.2;margin:12px 0">Your Shopify Store Health Check</h1><p style="overflow-wrap:anywhere">Tested page: '+display(r.final)+'<br>'+(r.final!==r.target?'Requested page: '+display(r.target)+'<br>':'')+e(r.device)+' · single Lighthouse lab run</p>'+(r.warning?'<p style="background:#fff3d5;padding:12px">Google reported warnings; results may be incomplete.</p>':'')+'<h2 style="font-size:20px;margin-top:24px">Category scores</h2><table width="100%" cellspacing="0" cellpadding="0">'+scoreRows+'</table><h2 style="font-size:20px;margin-top:24px">Lab measurements</h2><p>Simulated lab conditions, not actual shopper data.</p><table width="100%" cellspacing="0" cellpadding="0">'+metricRows+'</table><h2 style="font-size:20px;margin-top:24px">Suggested checks</h2>'+checks+'<h2 style="font-size:20px;margin-top:24px">Where to start</h2><p>'+e(next)+'</p><p>Want a developer’s perspective? Reply to this email to discuss your results with Elli.</p><p><a href="mailto:elli@multitouch.studio" style="display:inline-block;padding:12px 18px;background:#603b2f;color:#fffaf5;border-radius:8px;text-decoration:none;font-weight:bold">Discuss my results</a></p><hr style="border:0;border-top:1px solid #e8d6c9"><p style="font-size:12px;color:#69544d">Automated, browser-submitted result for one public page. Not an independently verified audit, accessibility certification or sales prediction. You requested this report; if you didn’t, ignore this message.</p></td></tr></table></td></tr></table></body></html>';
}
export function classify(scores){
  const services=["Shopify speed optimization","Accessibility review","Technical SEO review","Theme quality review"];
  let min=101,index=-1;scores.forEach((n,i)=>{if(n!==null&&n<min){min=n;index=i;}});
  return {service:min<90?services[index]:"General storefront review",priority:min<50?"High":min<90?"Medium":"Low"};
}
async function fetchWithTimeout(url,init){return fetch(url,{...init,signal:AbortSignal.timeout(10000)});}
async function hashEmail(email,secret){
  const enc=new TextEncoder(),key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode(email))),x=>x.toString(16).padStart(2,"0")).join("");
}
async function airtable(env,method,fields,id){
  const url="https://api.airtable.com/v0/"+BASE+"/"+TABLE+(id?"/"+id:"");
  return fetchWithTimeout(url,{method,headers:{Authorization:"Bearer "+env.AIRTABLE_TOKEN,"Content-Type":"application/json"},body:JSON.stringify({fields})});
}

// Audits use their own quota table, independent of report-email reservations.
// No audit URL or raw IP is stored in D1. Google's successful JSON is streamed
// to the original caller; the browser extracts only its supported audit data.
export function validateAudit(p){
  if(!p||typeof p.token!=="string"||!p.token||p.token.length>2048||!["mobile","desktop"].includes(p.device))return null;
  const target=normalizeStore(p.target);return target?{target,device:p.device,token:p.token}:null;
}
function googleAuditURL(target,device,key){
  const url=new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  url.searchParams.set("url",target);url.searchParams.set("strategy",device);url.searchParams.set("locale","en");
  for(const [category] of CATEGORIES)url.searchParams.append("category",category);
  url.searchParams.set("key",key);return url;
}
async function audit(req,env,origin){
  if(!env.PAGESPEED_API_KEY||!env.TURNSTILE_SECRET||!env.LIMITS)return respond(origin,503,{ok:false,code:"audit_unconfigured"});
  let r;try{r=validateAudit(await readLimited(req));}catch{}
  if(!r)return respond(origin,400,{ok:false,code:"invalid_request"});
  try{
    const ip=req.headers.get("CF-Connecting-IP");
    if(!ip)return respond(origin,403,{ok:false,code:"verification_required"});
    const verify=await fetchWithTimeout("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({secret:env.TURNSTILE_SECRET,response:r.token,remoteip:ip})});
    if(!verify.ok)return respond(origin,503,{ok:false,code:"verification_unavailable"});
    const v=await verify.json();
    if(!v.success||!HOSTS.has(v.hostname)||v.action!=="health_check")return respond(origin,400,{ok:false,code:"verification_required"});
    const day=new Date().toISOString().slice(0,10),month=day.slice(0,7);
    const visitor=await hashEmail("audit-ip:"+day+":"+ip,env.TURNSTILE_SECRET),id=await hashEmail("audit-token:"+r.token,env.TURNSTILE_SECRET);
    // The single atomic INSERT counts all attempts, including provider errors;
    // identical tokens cannot reserve twice even if Siteverify accepts a replay.
    const lim=await env.LIMITS.prepare("INSERT OR IGNORE INTO audit_reservations (id,day,month,visitor) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM audit_reservations WHERE day=?) < 40 AND (SELECT COUNT(*) FROM audit_reservations WHERE month=?) < 300 AND (SELECT COUNT(*) FROM audit_reservations WHERE day=? AND visitor=?) < 5").bind(id,day,month,visitor,day,month,day,visitor).run();
    if(lim.meta.changes!==1)return respond(origin,429,{ok:false,code:"audit_limit"});
    let upstream;
    try{upstream=await fetch(googleAuditURL(r.target,r.device,env.PAGESPEED_API_KEY),{headers:{Accept:"application/json"},redirect:"error",signal:AbortSignal.timeout(115000)});}
    catch{return respond(origin,504,{ok:false,code:"audit_timeout"});}
    // Do not expose upstream errors, auth headers, URLs containing keys or raw logs.
    if(!upstream.ok){await upstream.body?.cancel().catch(()=>{});return respond(origin,upstream.status===429?429:502,{ok:false,code:upstream.status===429?"provider_limit":upstream.status===403||upstream.status===401?"provider_access":"provider_error"});}
    if(!upstream.headers.get("Content-Type")?.includes("application/json")){await upstream.body?.cancel().catch(()=>{});return respond(origin,502,{ok:false,code:"provider_error"});}
    // Streaming avoids parsing large Lighthouse responses in the Free Worker CPU budget.
    return new Response(upstream.body,{status:200,headers:{"Content-Type":"application/json","Cache-Control":"no-store","Access-Control-Allow-Origin":origin,"Vary":"Origin","X-Content-Type-Options":"nosniff"}});
  }catch{return respond(origin,503,{ok:false,code:"audit_unavailable"});}
}

export default {async fetch(req,env){
  const origin=req.headers.get("Origin");
  if(!ORIGINS.has(origin))return new Response("Forbidden",{status:403});
  const route=new URL(req.url).pathname;
  if(!["/report","/audit"].includes(route))return respond(origin,404,{ok:false});
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"600","Vary":"Origin"}});
  if(req.method!=="POST"||!req.headers.get("Content-Type")?.startsWith("application/json"))return respond(origin,405,{ok:false});
  if(route==="/audit")return audit(req,env,origin);
  if(!env.AIRTABLE_TOKEN||!env.RESEND_API_KEY||!env.TURNSTILE_SECRET||!env.EMAIL_FROM||!env.LIMITS)return respond(origin,503,{ok:false});
  let r;try{r=validate(await readLimited(req));}catch{}
  if(!r)return respond(origin,400,{ok:false});
  try{
    const verify=await fetchWithTimeout("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({secret:env.TURNSTILE_SECRET,response:r.token})});
    if(!verify.ok)return respond(origin,503,{ok:false});
    const v=await verify.json();if(!v.success||!HOSTS.has(v.hostname)||v.action!=="health_report")return respond(origin,400,{ok:false});
    const now=new Date().toISOString(),day=now.slice(0,10),month=day.slice(0,7);
    const hash=await hashEmail(r.email,env.TURNSTILE_SECRET),id=crypto.randomUUID();
    // One statement, atomic across requests. Reserve budget before any Airtable or email call.
    // A failed request counts toward the cap deliberately, so failures cannot be exploited.
    const lim=await env.LIMITS.prepare("INSERT OR IGNORE INTO reservations (id,day,month,recipient) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM reservations WHERE day=?) < 10 AND (SELECT COUNT(*) FROM reservations WHERE month=?) < 100").bind(id,day,month,hash,day,month).run();
    if(lim.meta.changes!==1)return respond(origin,429,{ok:false});
    const c=classify(r.scores),fields={"Request ID":id,Email:r.email,"Store URL":r.final,Device:r.device,Report:reportText(r),"Potential service":c.service,Priority:c.priority,"Marketing consent":r.marketingConsent,"Consent version":CONSENT_VERSION,"Requested at":now,"Email status":"Pending","Lead status":"Report requested — email unverified"};
    FIELDS.forEach((f,i)=>{if(r.scores[i]!==null)fields[f]=r.scores[i];});
    const saved=await airtable(env,"POST",fields);
    if(!saved.ok)return respond(origin,503,{ok:false});
    const record=await saved.json();if(!/^rec[a-zA-Z0-9]{14}$/.test(record.id||""))return respond(origin,503,{ok:false});
    let status="Not confirmed",messageId="";
    try{
      const sent=await fetchWithTimeout("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"health-report/"+id},body:JSON.stringify({from:env.EMAIL_FROM,to:[r.email],reply_to:"elli@multitouch.studio",subject:"Your Shopify Store Health Check | Multitouch",text:reportText(r,true),html:reportHtml(r)})});
      if(sent.ok){const data=await sent.json();if(typeof data.id==="string"&&data.id){messageId=data.id;status="Accepted by provider";}}
      else status="Provider rejected";
    }catch{}
    // Email may have been accepted even if the status write fails; never re-send automatically.
    try{await airtable(env,"PATCH",{"Email status":status,...(messageId?{"Provider message ID":messageId}:{})},record.id);}catch{}
    return status==="Accepted by provider"?respond(origin,200,{ok:true}):respond(origin,502,{ok:false,code:"saved_not_sent"});
  }catch{return respond(origin,503,{ok:false});}
},
async scheduled(event,env){await env.LIMITS.prepare("DELETE FROM reservations WHERE day < date('now','-40 days')").run();await env.LIMITS.prepare("DELETE FROM audit_reservations WHERE day < date('now','-40 days')").run();}
};
