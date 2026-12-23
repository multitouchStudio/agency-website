const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const analytics=require('./analytics.js'),attribution=require('./attribution.js');
test('AI source UTMs and referrers are allowlisted but arbitrary identifiers stay blocked',()=>{
 const base='https://multitouch.studio/';
 for(const [host,canonical] of [['chatgpt.com','chatgpt'],['chat.openai.com','chatgpt'],['perplexity.ai','perplexity'],['gemini.google.com','gemini'],['copilot.microsoft.com','copilot'],['claude.ai','claude']]){
  assert.equal(analytics.safeLocation(base+'?utm_source='+host),base+'?utm_source='+host);
  assert.equal(analytics.safeReferrer('https://'+host+'/private/path?prompt=secret'),'https://'+host+'/');
  assert.equal(attribution.getAttribution(base+'?utm_source='+host,'').source,canonical);
  assert.equal(attribution.getAttribution(base,'https://'+host+'/private/path').source,canonical);
 }
 assert.equal(analytics.safeLocation(base+'?utm_source=chatgpt.com&prompt=private'),null);
 assert.equal(analytics.safeReferrer('https://chatgpt.com.evil.test/prompt'),'');
 assert.equal(attribution.getAttribution(base,'https://chatgpt.com.evil.test/').source,'referral');
});
test('machine-readable brand and service entities contain actual site identity',()=>{
 for(const p of ['index.html','about/index.html','services/shopify-speed-optimization/index.html','services/shopify-theme-customization/index.html','services/shopify-troubleshooting/index.html','services/shopify-accessibility-audit/index.html']){
  const html=fs.readFileSync(p,'utf8'), match=html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/);
  assert(match);const data=JSON.parse(match[1]);assert.equal(data['@context'],'https://schema.org');assert(data['@graph'].length);
  assert(!match[1].includes('aggregateRating'));assert(!match[1].includes('Multitouch Studio'));
 }
});
