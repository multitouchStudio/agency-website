/* Public single-page Lighthouse check. Public check; optional consent-based report request. */
(function(){
"use strict";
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
function requestURL(target,device){
  const u=new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  u.searchParams.set("url",target);u.searchParams.set("strategy",device==="desktop"?"desktop":"mobile");
  u.searchParams.set("locale","en");
  for(const [category] of CATEGORIES)u.searchParams.append("category",category);
  return u.href;
}
function validScore(x){return typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=1;}
function scoreLabel(n){return n===null?"Not available":n>=90?"Good":n>=50?"Needs improvement":"Poor";}
function extract(data,target,device){
  const l=data?.lighthouseResult;
  if(!l||l.runtimeError||!l.categories||!l.audits)throw new Error("Google could not complete the test for this page.");
  const rawFinal=l.finalDisplayedUrl||l.finalUrl;
  const final=normalizeStore(rawFinal);
  if(!final)throw new Error("The test ended on a page that does not look like a public storefront. Check that the store is publicly accessible.");
  const scores=CATEGORIES.map(([id,label])=>({id,label,value:validScore(l.categories[id]?.score)?Math.round(l.categories[id].score*100):null}));
  if(scores.every(s=>s.value===null))throw new Error("Google returned no usable category scores for this page.");
  const metrics=METRICS.map(([id,label,unit,divisor,suffix,digits])=>{
    const a=l.audits[id];const v=a?.numericValue;
    const knownUnit=unit==="ms"?["ms","millisecond"].includes(a?.numericUnit):a?.numericUnit===unit;
    const available=knownUnit&&!["manual","notApplicable","not_applicable","error"].includes(a?.scoreDisplayMode);
    const value=available&&typeof v==="number"&&Number.isFinite(v)&&v>=0?(v/divisor).toFixed(digits)+(suffix?" "+suffix:""):null;
    return {label,value};
  });
  const findings=[];
  for(const [ids,title,advice] of CHECKS){
    const failures=ids.map(id=>l.audits[id]).filter(a=>a&&validScore(a.score)&&a.score<.9&&!["manual","notApplicable","not_applicable","informative","error"].includes(a.scoreDisplayMode));
    if(failures.length)findings.push({title,advice,rank:Math.min(...failures.map(a=>a.score))});
  }
  findings.sort((a,b)=>a.rank-b.rank);
  // Do not expose raw Lighthouse URLs, audit descriptions, DOM snippets or provider error messages.
  return {target,final,device:device==="desktop"?"Desktop":"Mobile",scores,metrics,findings:findings.slice(0,4),
    warning:Array.isArray(l.runWarnings)&&l.runWarnings.length>0};
}
function reportText(report,attribution=[]){
  return ["Shopify Store Health Check — Multitouch", "Tested page: "+report.final,
    ...(report.target!==report.final?["Requested page: "+report.target]:[]),
    "Device: "+report.device+" — single Lighthouse lab run",
    ...report.scores.map(s=>s.label+": "+(s.value===null?"Not available":s.value+"/100")),
    ...report.metrics.map(m=>m.label+": "+(m.value||"Not available")),
    ...(report.findings.length?["Suggested checks:",...report.findings.map(f=>"- "+f.title+": "+f.advice)]:["No supported priority checks identified; review the full Lighthouse report."]),
    ...(report.warning?["Lighthouse reported warnings; results may be incomplete."]:[]),
    "Automated single-page check; not a full audit or sales forecast.", ...attribution].join("\n");
}
if(typeof module!=="undefined"&&module.exports){module.exports={normalizeStore,requestURL,extract,reportText,scoreLabel};}
if(typeof document==="undefined")return;
const $=id=>document.getElementById(id);
const form=$("health-form"),controls=$("health-controls"),input=$("store-url"),run=$("health-run"),cancel=$("health-cancel");
const failure=$("health-failure"),status=$("health-status"),results=$("health-results");
let controller=null,lastTarget="",report=null,lastRun=0,timeout=null,cancelled=false;
const cfg=window.multitouchHealthReport||{},dialog=$("health-email-dialog"),emailForm=$("health-email-form"),emailSend=$("health-email-send"),emailStatus=$("health-email-status");
let emailToken="",widget=null,widgetLoad=null,emailBusy=false,modalReport=null,emailDone=false;
const auditEnabled=typeof cfg.auditEndpoint==="string"&&cfg.auditEndpoint.startsWith("https://")&&typeof cfg.siteKey==="string"&&cfg.siteKey.length>0;
let auditWidget=null;
const emailEnabled=typeof cfg.endpoint==="string"&&cfg.endpoint.startsWith("https://")&&typeof cfg.siteKey==="string"&&cfg.siteKey.length>0&&typeof dialog?.showModal==="function";
function removeAuditChallenge(){
  if(auditWidget!==null){window.turnstile?.remove(auditWidget);auditWidget=null;}
  $("health-audit-challenge").hidden=true;
}
async function auditChallenge(signal){
  await loadChallenge();
  if(signal.aborted)throw new DOMException("Check cancelled","AbortError");
  const el=$("health-audit-challenge");el.hidden=false;
  return new Promise((resolve,reject)=>{
    const abort=()=>reject(new DOMException("Check cancelled","AbortError"));
    const fail=(code)=>{signal.removeEventListener("abort",abort);const safeCode=/^\d{6}$/.test(String(code))?" (code "+code+")":"";reject(new Error("The verification could not be completed"+safeCode+". Please try again."));return true;};
    signal.addEventListener("abort",abort,{once:true});
    try{auditWidget=window.turnstile.render("#health-audit-challenge",{sitekey:cfg.siteKey,action:"health_check",size:"flexible",callback:token=>{signal.removeEventListener("abort",abort);resolve(token);},"error-callback":fail,"expired-callback":fail});}
    catch{fail();}
  });
}
function resetChallenge(){emailToken="";emailSend.disabled=true;if(widget!==null)window.turnstile?.reset(widget);}
function loadChallenge(){
  if(widgetLoad)return widgetLoad;
  if(typeof window.turnstile?.render==="function")return Promise.resolve();
  // Cloudflare's explicit-render onload callback fires when its API is ready.
  // Do not require turnstile.ready(): the script can expose render before ready.
  widgetLoad=new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    let settled=false;
    function finish(){
      if(settled||typeof window.turnstile?.render!=="function")return;
      settled=true;clearTimeout(timer);script.onerror=null;resolve();
    }
    function fail(message){
      if(settled)return;
      settled=true;clearTimeout(timer);script.remove();
      widgetLoad=null;reject(new Error(message));
    }
    window.multitouchTurnstileLoaded=finish;
    script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=multitouchTurnstileLoaded";
    script.async=true;
    const timer=setTimeout(()=>fail("The verification timed out while loading. Try opening this page in a regular browser or a different network."),30000);
    script.onload=finish;
    script.onerror=()=>fail("The verification script could not be reached. Check content blockers or try a different browser or network.");
    document.head.append(script);
  });
  return widgetLoad;
}
$("health-email-open").addEventListener("click",async()=>{
  if(!report||!emailEnabled||emailBusy)return;
  modalReport=report;emailDone=false;emailForm.reset();emailStatus.textContent="";emailSend.disabled=true;emailToken="";
  dialog.showModal();$("health-email-address").focus();
  try{await loadChallenge();if(!dialog.open)return;if(widget!==null){window.turnstile.remove(widget);widget=null;}
    widget=window.turnstile.render("#health-turnstile",{sitekey:cfg.siteKey,action:"health_report",size:"flexible",callback:token=>{emailToken=token;emailSend.disabled=emailBusy||emailDone;},
      "expired-callback":()=>{emailToken="";emailSend.disabled=true;},"error-callback":code=>{emailToken="";emailSend.disabled=true;const safeCode=/^\d{6}$/.test(String(code))?" (code "+code+")":"";emailStatus.textContent="The verification could not load"+safeCode+". Close and reopen to try again.";return true;}});
  }catch(error){emailStatus.textContent=error instanceof Error&&error.message.startsWith("The verification")?error.message:"Verification could not load. Close and reopen to try again.";}
});
$("health-email-close").addEventListener("click",()=>dialog.close());
dialog.addEventListener("close",()=>{if(widget!==null){window.turnstile?.remove(widget);widget=null;}emailToken="";emailSend.disabled=true;});
emailForm.addEventListener("submit",async e=>{
  e.preventDefault();if(!modalReport||!emailToken||emailBusy||emailDone||!emailEnabled)return;
  emailBusy=true;emailSend.disabled=true;emailStatus.textContent="Requesting your report…";
  const token=emailToken;emailToken="";
  try{
    const payload={email:$("health-email-address").value.trim(),marketingConsent:$("health-email-consent").checked,token,report:modalReport};
    const resp=await fetch(cfg.endpoint,{method:"POST",credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(30000)});
    const result=await resp.json();
    if(!resp.ok||result.ok!==true){emailStatus.textContent=resp.status===429?"Report requests are temporarily limited. You can still copy your report.":result.code==="saved_not_sent"?"Your request was saved, but we couldn’t confirm email sending. You can copy the report instead.":"We couldn’t complete the request. Try again or copy your report.";if(result.code==="saved_not_sent")emailDone=true;return;}
    emailDone=true;emailStatus.textContent="Your report was accepted for sending. Check your inbox and spam folder.";
  }catch{emailStatus.textContent="We couldn’t confirm the request. You can still copy your report.";}
  finally{emailBusy=false;if(!emailDone&&dialog.open)resetChallenge();else emailSend.disabled=true;}
});
function metricEvent(name){window.multitouchAnalytics?.event(name);}
function create(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;}
function render(r){
  report=r;results.hidden=false;$("health-email-callout").hidden=!emailEnabled;
  $("health-tested").textContent=r.final+(r.target===r.final?"":" (redirected from "+r.target+")");
  $("health-test-meta").textContent=r.device+" · Lighthouse lab test";
  $("health-warning").hidden=!r.warning;
  $("health-warning").textContent=r.warning?"Google reported warnings during the test. The scores may not represent a normal storefront visit. Review the full report before making changes.":"";
  const scores=$("health-scores");scores.replaceChildren();
  for(const s of r.scores){
    const tone=s.value===null?"unknown":s.value>=90?"good":s.value>=50?"medium":"poor";
    const card=create("div","health-score "+tone);card.append(create("h3","",s.label));
    card.append(create("p","health-score-value",s.value===null?"—":String(s.value)+"/100"));
    const track=create("div","health-score-track");track.setAttribute("aria-hidden","true");
    const bar=create("span");bar.style.width=(s.value??0)+"%";track.append(bar);card.append(track,create("p","small",scoreLabel(s.value)));scores.append(card);
  }
  const metrics=$("health-metrics");metrics.replaceChildren();
  for(const m of r.metrics){const div=create("div");div.append(create("dt","",m.label),create("dd","",m.value||"Not available"));metrics.append(div);}
  const list=$("health-recommendations");list.replaceChildren();
  if(!r.findings.length)list.append(create("li","","No supported priority checks were identified. Review the complete Lighthouse report and test key store journeys manually."));
  for(const f of r.findings){const li=create("li");li.append(create("strong","",f.title),create("p","",f.advice));list.append(li);}
  const body=reportText(r,window.multitouchAttribution?.lines()||["Landing page: https://multitouch.studio"+(location.pathname==="/"?"/":"/shopify-health-check/")]);
  $("health-mail").href="mailto:elli@multitouch.studio?subject="+encodeURIComponent("Shopify Store Health Check inquiry")+"&body="+encodeURIComponent("Hi Elli,\n\nI'd like to discuss the following report and what to prioritize.\n\n"+body);
  $("health-copy-box").hidden=true;$("health-report-status").textContent="";
  $("health-result-heading").focus({preventScroll:false});
}
function setBusy(b){
  run.disabled=b;cancel.hidden=!b;input.readOnly=b;
  for(const el of form.querySelectorAll("input[type=radio]"))el.disabled=b;
  results.setAttribute("aria-busy",String(b));
}
function showError(message){
  failure.hidden=false;$("health-error").textContent=message;status.textContent="No report was generated.";
}
input.addEventListener("input",()=>input.setCustomValidity(""));
form.addEventListener("submit",async e=>{
  e.preventDefault();if(controller)return;
  const target=normalizeStore(input.value);
  if(!target){input.setCustomValidity("Enter a public HTTPS storefront homepage, product, collection, page or blog URL.");input.reportValidity();return;}
  input.setCustomValidity("");
  if(Date.now()-lastRun<15000){status.textContent="Please wait a few seconds before running another check.";return;}
  const device=new FormData(form).get("device")==="desktop"?"desktop":"mobile";
  lastRun=Date.now();lastTarget=target;report=null;if(dialog.open)dialog.close();failure.hidden=true;results.hidden=true;cancelled=false;
  controller=new AbortController();setBusy(true);
  status.textContent="Verifying your request…";
  metricEvent("health_check_start");
  timeout=setTimeout(()=>controller?.abort(),180000);
  try{
    if(!auditEnabled)throw new Error("The test is temporarily unavailable. Use the official checker.");
    const token=await auditChallenge(controller.signal);
    removeAuditChallenge();
    if(controller.signal.aborted)return;
    status.textContent="Google is running the check. This may take up to two minutes.";
    const res=await fetch(cfg.auditEndpoint,{method:"POST",signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({target,device,token})});
    if(!res.ok){
      let code="";try{code=(await res.json()).code;}catch{}
      if(code==="audit_limit")throw new Error("The check has reached its usage limit. Try again later or use Google directly.");
      if(code==="provider_limit")throw new Error("Google is temporarily rate-limiting audits. Please try again later or use the official checker.");
      if(code==="provider_access"||code==="audit_unconfigured")throw new Error("The test provider is temporarily unavailable. Use the official checker.");
      if(code==="verification_required"||code==="verification_unavailable")throw new Error("The verification could not be completed. Please try again.");
      if(code==="audit_timeout")throw new Error("The test timed out. Try the official checker.");
      throw new Error("Google could not run this check. Verify that the store is public and try again, or use the official checker.");
    }
    const data=await res.json();
    if(controller.signal.aborted)return;
    const r=extract(data,target,device);
    render(r);metricEvent("health_check_complete");status.textContent="Your health check is ready.";
  }catch(error){
    if(controller.signal.aborted){
      if(cancelled){status.textContent="Check cancelled. No report generated.";}
      else showError("The check timed out. Google may be busy; try the official checker.");
    }else if(error instanceof TypeError){showError("The Health Check service could not be reached. Try the official checker.");}
    else if(error instanceof Error&&/^(?:Google |The check |The verification |The test )/.test(error.message)){showError(error.message);}
    else showError("The check could not be completed. Try the official checker.");
  }finally{clearTimeout(timeout);removeAuditChallenge();controller=null;setBusy(false);}
});
cancel.addEventListener("click",()=>{if(controller){cancelled=true;controller.abort();}});
async function copy(text,fallback,feedback=status){
  try{await navigator.clipboard.writeText(text);feedback.textContent="Copied to clipboard.";}
  catch{fallback();}
}
$("health-copy-url").addEventListener("click",()=>copy(lastTarget,()=>{input.focus();input.select();status.textContent="Copy your storefront URL and paste it into Google PageSpeed Insights.";}));
$("health-mail").addEventListener("click",()=>{if(report)metricEvent("health_check_contact_intent");});
$("health-copy-report").addEventListener("click",()=>{if(!report)return;copy(reportText(report,window.multitouchAttribution?.lines()||[]),()=>{
  $("health-copy-box").hidden=false;$("health-copy-text").value=reportText(report,window.multitouchAttribution?.lines()||[]);$("health-copy-text").focus();$("health-copy-text").select();$("health-report-status").textContent="Report text is ready to copy.";
},$("health-report-status"));});
controls.disabled=false;
})();
