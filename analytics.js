/* Optional GA4 analytics. No Google tag loads before explicit analytics consent. */
(function () {
  "use strict";
  const ID = "G-095VKRWWBT";
  const KEY = "multitouch.analytics.consent.v1";
  const EVENTS = new Set(["contact_cta_click","fix_finder_open","inquiry_draft_open","inquiry_copy_intent","direct_email_click","fix_symptom_select","health_check_open","health_check_start","health_check_complete","health_check_contact_intent","health_check_results_open","health_check_report_requested"]);
  const SOURCES = new Set(["google","bing","duckduckgo","yahoo","linkedin","reddit","shopify-community","email","referral","unknown","chatgpt","chatgpt.com","chat.openai.com","perplexity","perplexity.ai","www.perplexity.ai","gemini","gemini.google.com","copilot","copilot.microsoft.com","claude","claude.ai"]);
  const MEDIA = new Set(["organic_social","email","organic","referral"]);
  const ROUTE = /^\/(?:blog\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)?|services\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)?|contact\/|shopify-fix\/|shopify-health-check\/|about\/|privacy\/|terms\/)?$/;
  const DENIED = {analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"};

  // Only known campaign values; never send arbitrary query strings, fragments or form values.
  function safeLocation(href) {
    const u = new URL(href);
    if (u.origin !== "https://multitouch.studio" || !ROUTE.test(u.pathname) || u.pathname.length > 160) return null;
    const result = new URL(u.pathname,u.origin);
    const source = u.searchParams.get("utm_source");
    const medium = u.searchParams.get("utm_medium");
    if (SOURCES.has(source)) result.searchParams.set("utm_source",source);
    if (MEDIA.has(medium)) result.searchParams.set("utm_medium",medium);
    // Prevent the provider from reading arbitrary raw URL campaign fields.
    for (const [k,v] of u.searchParams) {
      if (k==="utm_source" && SOURCES.has(v)) continue;
      if (k==="utm_medium" && MEDIA.has(v)) continue;
      if (k==="mt_source" && SOURCES.has(v)) continue;
      if (k==="mt_landing" && ROUTE.test(v) && v.length<=160) continue;
      return null;
    }
    if (u.hash && !/^#(?:main|choose|request|services|title|health-check)$/.test(u.hash)) return null;
    return result.href;
  }
  function safeReferrer(raw) {
    try {
      const u = new URL(raw);
      if (!["http:","https:"].includes(u.protocol)||u.username||u.password) return "";
      if (u.origin==="https://multitouch.studio") return ROUTE.test(u.pathname)?u.origin+u.pathname:"";
      // Only the origin for known acquisition platforms, never paths or search terms.
      const host=u.hostname.toLowerCase();
      if (/^(?:www\.)?google\.(?:com|ca|co\.uk|com\.tr|de|fr|es|com\.au|co\.in|nl|ie|it|co\.jp)$/.test(host) ||
          /^(?:[a-z0-9-]+\.)?(?:bing\.com|duckduckgo\.com|linkedin\.com|reddit\.com)$/.test(host) ||
          ["search.yahoo.com","lnkd.in","community.shopify.com","chatgpt.com","chat.openai.com","perplexity.ai","www.perplexity.ai","gemini.google.com","copilot.microsoft.com","claude.ai"].includes(host)) return u.origin+"/";
      return "";
    } catch { return ""; }
  }
  function classifyLink(raw,current) {
    try {
      if (/^mailto:elli@multitouch\.studio(?:\?|$)/i.test(raw) && ["/contact/","/shopify-fix/"].includes(new URL(current).pathname)) return "direct_email_click";
      const u=new URL(raw,current), here=new URL(current);
      if (u.origin!==here.origin) return null;
      if (u.pathname==="/contact/" && here.pathname!=="/contact/") return "contact_cta_click";
      if (u.pathname==="/shopify-fix/" && here.pathname!=="/shopify-fix/") return "fix_finder_open";
      if (u.pathname==="/shopify-health-check/" && here.pathname!=="/shopify-health-check/") return "health_check_open";
      if (u.pathname==="/" && u.hash==="#health-check") return "health_check_open";
    } catch {}
    return null;
  }
  if(typeof module!=="undefined" && module.exports) module.exports={safeLocation,safeReferrer,classifyLink,EVENTS};
  if(typeof document==="undefined") return;
  let choice=null, started=false, ready=false;
  try {const value=localStorage.getItem(KEY);if(value==="allow"||value==="decline") choice=value;} catch {}
  const page=safeLocation(location.href);
  function send(name) {
    if(choice!=="allow" || !started || !ready || !EVENTS.has(name)) return;
    window.gtag("event",name,{send_to:ID});
  }
  window.multitouchAnalytics=Object.freeze({event:send});
  function start() {
    if(started || choice!=="allow" || !page) return;
    started=true;
    window["ga-disable-"+ID]=false;
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){window.dataLayer.push(arguments);};
    window.gtag("consent","default",DENIED);
    window.gtag("consent","update",{...DENIED,analytics_storage:"granted"});
    window.gtag("set",{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:page,page_referrer:safeReferrer(document.referrer),page_title:document.title});
    window.gtag("js",new Date());
    window.gtag("config",ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
    window.gtag("event","page_view",{send_to:ID,page_location:page,page_referrer:safeReferrer(document.referrer)});
    const script=document.createElement("script");
    script.async=true;script.src="https://www.googletagmanager.com/gtag/js?id="+ID;
    script.addEventListener("load",()=>{ready=choice==="allow";});
    document.head.append(script);
  }
  function persist(value) {
    choice=value;
    try {localStorage.setItem(KEY,value);} catch {}
  }
  function removeAnalyticsCookies() {
    for (const c of document.cookie.split(";")) {
      const name=c.split("=")[0].trim();
      if (!/^_ga(?:_[A-Za-z0-9]+)?$/.test(name)) continue;
      document.cookie=name+"=; Max-Age=0; Path=/; Secure; SameSite=Lax";
      document.cookie=name+"=; Max-Age=0; Path=/; Domain=multitouch.studio; Secure; SameSite=Lax";
    }
  }
  function init() {
    const region=document.createElement("section");
    region.className="mt-analytics-banner";region.setAttribute("aria-labelledby","mt-analytics-title");
    region.hidden=true;
    region.innerHTML='<h2 id="mt-analytics-title">Optional website analytics</h2><p>Allow Google Analytics to help us understand which pages are useful? No inquiry details are sent by our tracking events. You can change your choice at any time. <a href="/privacy/">Privacy policy</a></p><div class="mt-analytics-actions"><button type="button" data-consent="decline">Decline</button><button type="button" data-consent="allow">Allow analytics</button></div>';
    const preference=document.createElement("button");
    preference.type="button";preference.className="mt-analytics-preferences";preference.textContent="Analytics preferences";
    preference.setAttribute("aria-expanded","false");region.id="mt-analytics-banner";preference.setAttribute("aria-controls",region.id);
    const footer=document.querySelector(".footer-links")||document.querySelector("footer");
    (footer||document.body).append(preference);
    document.body.append(region);
    let manual=false;
    function show(fromButton) {
      manual=fromButton;region.hidden=false;preference.setAttribute("aria-expanded","true");
      if(fromButton) region.querySelector("button").focus();
    }
    function hide() {
      region.hidden=true;preference.setAttribute("aria-expanded","false");
      if(manual) preference.focus();
      manual=false;
    }
    preference.addEventListener("click",()=>{if(region.hidden) show(true);else hide();});
    region.addEventListener("click",e=>{
      const button=e.target.closest("button[data-consent]");
      if(!button) return;
      const value=button.dataset.consent;
      if(value!=="allow"&&value!=="decline") return;
      const clear=started&&value==="decline";
      persist(value);hide();
      if(value==="allow") start();
      else {
        window["ga-disable-"+ID]=true;ready=false;
        removeAnalyticsCookies();
        // Reload to discard the already initialized tag; subsequent loads stay blocked.
        if(clear) location.reload();
      }
    });
    document.addEventListener("click",e=>{
      if(!(e.target instanceof Element)) return;
      const link=e.target.closest("a[href]");
      const name=link&&classifyLink(link.getAttribute("href"),location.href);
      if(name) send(name);
    });
    if(choice==="allow") start();
    else if(choice!=="decline") show(false);
    window.addEventListener("storage",e=>{
      if(e.key!==KEY && e.key!==null) return;
      if(started && e.newValue!=="allow"){
        choice="decline";ready=false;window["ga-disable-"+ID]=true;removeAnalyticsCookies();location.reload();
      }
    });
    window.addEventListener("pageshow",e=>{
      if(!e.persisted || !started) return;
      try {
        if(localStorage.getItem(KEY)!=="allow"){
          choice="decline";ready=false;window["ga-disable-"+ID]=true;removeAnalyticsCookies();location.reload();
        }
      } catch {}
    });
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();
