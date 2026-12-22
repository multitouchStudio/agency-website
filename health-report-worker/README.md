# Health Check email reports

The public GitHub Pages site cannot keep secrets. This separate Cloudflare Worker receives the explicit modal submission and uses Airtable and Resend. No lead or email request is sent during a normal check. The four scores, measured lab values and known suggestions are browser-submitted; do not treat them as independently verified. Marketing consent is optional, the email address is unverified, and no marketing outreach is automated.

## Setup and deployment
1. In Cloudflare, create a Turnstile widget with allowed hostnames `multitouch.studio` and `www.multitouch.studio`. Use a managed widget. Copy its public site key; store the private secret only as a Worker secret.
2. In Resend, verify a sender domain (prefer a dedicated subdomain such as reports.multitouch.studio). Add the exact DNS records Resend supplies in Namecheap only if Namecheap hosts your active DNS. Do not modify existing mail MX records. Generate a sending-only key scoped to that sender domain if available. The approved sender is already set in wrangler.toml: Multitouch <reports@reports.multitouch.studio>. If deploying via the Cloudflare dashboard, set the same EMAIL_FROM plaintext variable there.
3. Create an Airtable personal access token with only `data.records:write` for the Multitouch — Marketing Engine base (`appAGPZeb0bj9KuUp`). The existing Health Check Requests table is `tblxjblzAJHfgl8vB`. Do not use a broadly scoped admin credential.
4. In this directory with Wrangler installed and authenticated:
   - The existing database has been created in the dashboard and its ID is already configured in wrangler.toml. Do not create another database.
   - `npx wrangler d1 execute multitouch-health-report-limits --remote --file=schema.sql`
   - `npx wrangler secret put AIRTABLE_TOKEN`
   - `npx wrangler secret put RESEND_API_KEY`
   - `npx wrangler secret put TURNSTILE_SECRET`
   - `npx wrangler deploy`
   Put the actual secrets at the prompts only; never in GitHub files or chat.
5. Set the public endpoint (Worker HTTPS URL plus /report) and public siteKey in /health-report-config.js. The modal CTA stays hidden until both values exist. To verify without publishing, test a controlled preview on an authorized hostname; otherwise merge only once the Worker is configured, then test with your own email address from the live page. Check inbox and Airtable record, including status. If there is an issue, clear both public config values to disable the feature while retaining the original speed check.
6. Confirm billing/free allowances in the provider dashboards and do not opt into paid upgrades without approval. The D1 reservation enforces ten attempts per UTC day, 100 per UTC month and one per recipient per day, including failures. Limits are intentionally conservative; manually review usage before raising them. The Worker deletes old pseudonymous reservations with a daily scheduled trigger; configure that trigger in the dashboard if deploying manually.

## Validation and operational notes
- `node --test health-report-worker/worker.test.mjs` from the website repository root.
- The email is plain-text, with untrusted store URLs defanged, and fixed advice only. The Worker validates Turnstile token, hostname, action, request body size, format and scores before writing. It does not fetch arbitrary URLs. Credentials are server-side only.
- Airtable record is created first. If Resend fails, the record is retained with the status. If a status update fails, it may still say Pending; check provider logs using the timestamp before any manual resend. Accepted by provider is not proof of delivery. Never automatically resend after an uncertain outcome.
- Requests are not confirmed leads. Review them before adding to the Leads table, and don't send marketing email on an unverified consent checkbox. There's no automated follow-up.
- In the unlikely event of API abuse, clear public configuration and disable/revoke the Worker email key. Use provider monitoring.

Dashboard deployment: after pasting updated worker.mjs, retain the LIMITS binding and the three encrypted secrets. Add the daily cron trigger `0 4 * * *` under Triggers to remove expired pseudonymous counters. Do not paste secrets in the repository. The dashboard's sync notice is informational; the existing D1 database ID and sender are synchronized in wrangler.toml. Keep dashboard-managed plaintext variables with keep_vars = true.

## Authenticated PageSpeed audit endpoint
Enable PageSpeed Insights API in Google Cloud and create a key restricted to that API. Add the key only as the Worker secret `PAGESPEED_API_KEY`. Run `audit-schema.sql` in the existing D1 database console before deploying `worker.mjs`. The new `/audit` route requires a valid Turnstile token with action `health_check` and enforces 40 audit attempts per UTC day, 300 per UTC month, and five per visitor per UTC day; email quotas are separate. Counters are purged by the existing daily cleanup after 40 days. No raw IP or target URL is stored in D1. Deploy the Worker and verify readiness before publishing the client changes. The Google key stays server-side; only successful Google responses stream to the requesting browser. Never log the upstream URL or keys. Existing report email endpoint remains compatible. If you receive a provider access error, check API key restrictions and API enablement; a rate limit is not guaranteed to be resolved by a key.
