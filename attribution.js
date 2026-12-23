/* First-entry attribution: no cookies, storage, identifiers or network requests. */
(function () {
  "use strict";
  const SOURCE = new Set(["google","bing","duckduckgo","yahoo","linkedin","reddit","shopify-community","email","referral","unknown","chatgpt","perplexity","gemini","copilot","claude"]);
  const AI_HOSTS = new Map([["chatgpt.com","chatgpt"],["chat.openai.com","chatgpt"],["perplexity.ai","perplexity"],["www.perplexity.ai","perplexity"],["gemini.google.com","gemini"],["copilot.microsoft.com","copilot"],["claude.ai","claude"]]);
  const PATH = /^\/(?:blog\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)?|services\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)?|contact\/|shopify-fix\/|shopify-health-check\/|about\/)?$/;
  const SITE = "https://multitouch.studio";
  function path(value) {
    return typeof value === "string" && value.length <= 160 && PATH.test(value) ? value : null;
  }
  function normalize(value) {
    const s = String(value || "").toLowerCase();
    return SOURCE.has(s) ? s : AI_HOSTS.get(s) || null;
  }
  function hostSource(referrer) {
    try {
      const u = new URL(referrer);
      if (!["https:", "http:"].includes(u.protocol)) return "unknown";
      if (u.username || u.password) return "unknown";
      const host = u.hostname.toLowerCase();
      if (AI_HOSTS.has(host)) return AI_HOSTS.get(host);
      if (host === "multitouch.studio" || host === "www.multitouch.studio") return "unknown";
      if (/^(?:www\.)?google\.(?:com|ca|co\.uk|com\.tr|de|fr|es|com\.au|co\.in|nl|ie|it|co\.jp)$/.test(host)) return "google";
      if (host === "bing.com" || host.endsWith(".bing.com")) return "bing";
      if (host === "duckduckgo.com" || host.endsWith(".duckduckgo.com")) return "duckduckgo";
      if (host === "search.yahoo.com" || host.endsWith(".search.yahoo.com")) return "yahoo";
      if (host === "linkedin.com" || host.endsWith(".linkedin.com") || host === "lnkd.in") return "linkedin";
      if (host === "reddit.com" || host.endsWith(".reddit.com")) return "reddit";
      if (host === "community.shopify.com") return "shopify-community";
      return "referral";
    } catch { return "unknown"; }
  }
  function getAttribution(href, referrer) {
    const u = new URL(href);
    const source = normalize(u.searchParams.get("mt_source"));
    const landing = path(u.searchParams.get("mt_landing"));
    if (source && landing) return {source, landing};
    return {source: normalize(u.searchParams.get("utm_source")) || hostSource(referrer), landing: path(u.pathname) || "/"};
  }
  function lines(a) {
    return ["Referral source: " + a.source, "Landing page: " + SITE + a.landing];
  }
  function destination(href, current, a) {
    try {
      const u = new URL(href, current);
      const here = new URL(current);
      if (u.origin !== here.origin || !path(u.pathname) || u.pathname === here.pathname) return null;
      u.searchParams.set("mt_source", a.source);
      u.searchParams.set("mt_landing", a.landing);
      return u.pathname + u.search + u.hash;
    } catch { return null; }
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {getAttribution, lines, destination};
  }
  if (typeof document === "undefined") return;
  const a = getAttribution(location.href, document.referrer);
  window.multitouchAttribution = Object.freeze({lines: () => lines(a)});
  function apply() {
    for (const link of document.querySelectorAll("a[href]")) {
      const href = link.getAttribute("href");
      if (!href || href.startsWith("#")) continue;
      const target = destination(href, location.href, a);
      if (target) link.setAttribute("href", target);
      // Only the direct business inquiry links, never privacy/deletion contacts.
      if (["/contact/","/shopify-fix/"].includes(location.pathname) && href === "mailto:elli@multitouch.studio") {
        link.href = href + "?subject=" + encodeURIComponent("Shopify project inquiry") + "&body=" +
          encodeURIComponent("Hi Elli,\n\nI would like to discuss my Shopify store.\n\n" + lines(a).join("\n"));
      }
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",apply,{once:true});
  else apply();
})();
