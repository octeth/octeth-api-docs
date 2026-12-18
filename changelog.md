---
layout: doc
title: Octeth Changelog
description: Complete release history for all Octeth versions - features, improvements, and bug fixes
---

# Octeth Changelog

This document tracks the complete release history of Octeth, including new features, enhancements, bug fixes, security patches, and deprecations for each version. Use this changelog to understand what changed between releases and determine when to upgrade your installation.

## v6.0.12

### Release Summary

Release in progress. Changelog will be updated upon release.

### New Features

- (To be documented)

### Enhancements

- (To be documented)

### Bug Fixes

- (To be documented)

### Security Patches

- **PHP security releases** - The `octeth/oempro` image (`v6.0.12`) and the `oempro_ui` image carry the PHP security releases of 2026-12-17: PHP 5.6.40-114, 8.1.34-20 and 8.4.29-1 from packages.sury.org, and `php:8.4.29-apache` for the new interface. They fix the Apache module use-after-free CVE-2026-151113 and memory corruption CVE-2026-150630, which affect every installation because Apache serves Octeth with the PHP module, and the MySQL escaping bypass with the gb18030 character set CVE-2026-151070, among others (#4855)

### Upgrade Notes

- **New image** - The upgrade moves every Octeth container to the `octeth/oempro:v6.0.12` image and recreates it. This signs out every administrator of the admin area (their sessions are files inside the container), and restarts the background workers and cron. The new interface keeps its sessions in Redis and is not affected. If your `docker-compose.override.yml` pins an `octeth/oempro` image tag, change it to `v6.0.12` by hand, and redeploy dedicated MTA hosts with `cli/sendengine-deploy-to-server.sh`. `oempro_ui` is rebuilt on your server from `php:8.4.29-apache`, which the upgrade pulls automatically (#4855)

### Deprecations

None

## v6.0.11

### Release Summary

Octeth v6.0.11 makes GreenArrow, KumoMTA, PowerMTA and Amazon SES built-in delivery server types, with routing, setup guidance, health checks and delivery feedback from each of them, and adds a Feedback-ID header to every message. The new interface gains campaign exclusions, campaign comparison, bulk subscriber actions, journey step counts and new reports, and the old user area's files are removed. It also contains security fixes, so upgrade as soon as possible. This release changes behavior on upgrade, so read the Upgrade Notes and the [API behavior changes in v6.0.11](/v6.0.11/api-reference/behavior-changes) before upgrading an installation that other systems call.

### New Features

- **GreenArrow, KumoMTA and PowerMTA delivery servers** - A delivery server can be set to GreenArrow, KumoMTA or PowerMTA with a pool, and Octeth adds the routing headers each one needs. PowerMTA servers get a setup panel with configuration fragments, health and queue state from the management API, and an offer to switch when an SMTP server turns out to be PowerMTA. Configuration output for all three is generated, and each has a setup guide: [GreenArrow](/v6.0.11/using-octeth/email-deliverability/greenarrow), [KumoMTA](/v6.0.11/using-octeth/email-deliverability/kumomta) and [PowerMTA](/v6.0.11/using-octeth/email-deliverability/powermta) (#4152, #4632, #4686, #4687, #4688, #4689, #4154, #4481, #4633, #4690)
- **Delivery feedback from every MTA** - Delivered, deferred, bounced and complained events from GreenArrow, KumoMTA, PowerMTA and Amazon SES arrive through one event endpoint with deduplication and shared bounce classification. Email gateway event listings can filter on deferrals, and gateway complaints appear as events (#4148, #4149, #4150, #4151, #4724)
- **Amazon SES built in** - Amazon SES is configured on the staff Delivery > Amazon SES screen. Email gateway mail goes to each sender domain's region, an outage in one region no longer takes the whole delivery server down, Octeth creates and verifies each sender domain's SES identity, and removing an address from the suppression list also removes it from the AWS suppression list. See [Amazon SES](/v6.0.11/new-user-interface/staff-email-delivery#amazon-ses) (#4645, #4646, #4647, #4648, #4276)
- **Feedback-ID header** - Every message carries a `Feedback-ID` header, so Gmail Postmaster Tools reports complaint rates for your streams and supported MTAs can group complaints. The header holds no readable account or campaign IDs (#4153, #4638)
- **Campaign audience exclusions** - Exclude whole lists and segments from a campaign's audience in the new interface. Auto-resend copies keep the exclusions (#4500, #4550)
- **Compare campaigns** - Compare two to five sent email campaigns side by side from the campaign list and the campaign report (#3917)
- **Bulk subscriber actions** - Delete, unsubscribe, tag or untag every subscriber that matches a search, and remove subscribers by status, segment or a pasted list of addresses (#4507, #4506)
- **Journey step counts** - The journey builder canvas shows how many subscribers reached each step and lists them (#4516)
- **Auto responder and account reports** - A report for each auto responder, and an account-wide report for a chosen period with a CSV download (#4510, #4512)

### Enhancements

- **Campaign report** - A full link report, a conversions tab and an export of the campaign's daily statistics (#4498, #4505)
- **Automated campaign reports** - Create and manage scheduled campaign reports in the new interface (#4497)
- **Campaign tools** - Duplicate a campaign from the list or a draft, generate public archive URLs, import email content from a URL, and start a campaign from your Stripo template library (#4502, #4499, #4503, #4504)
- **Repeating schedules** - Repeating campaigns can send on several days of the month, in chosen months and at several times of day (#4501)
- **Subscriber tools** - Change a subscriber's email address and download the duplicate and failed rows of an import (#4509, #4508)
- **Account settings** - Default sender information and the full profile fields on the Account screen (#4513)
- **More list and sender domain options** - Set the Unsubscribe All option on inbound unsubscription webhooks, copy auto responders from another list, and clear a sender domain's pending transactional queue (#4514, #4731, #4511, #4515)
- **Journey SMS step** - The SMS step lists your SMS gateways and offers a Sender ID picker (#4517)
- **Plug-in merge tags** - Merge tags that plug-ins provide appear in the new interface's merge tag menus (#4524)
- **Shorter return paths** - Campaign return paths use compact IDs and stay under the 64-character limit SMTP sets, so receiving servers no longer reject or rewrite them and bounces are attributed (#4563)
- **Health checks** - The health check reports a domain verification code that no longer matches the installation's keys, the new interface's health page no longer reports warnings as failures, and the proxy check no longer fails behind a CDN (#4539, #4546, #4711)

### Bug Fixes

- **System email over TLS** - System emails sent through a delivery server that requires TLS are delivered again (#4726)
- **Routing headers from Email Delivery settings** - `X-Job` and `X-Virtual-MTA` headers set in the system-wide Email Delivery headers are kept again (#4695)
- **Bulk delete and unsubscribe** - Background delete and unsubscribe jobs act only on the subscribers that match the filter (#4584)
- **Repeating campaigns** - Weekly and monthly repeating campaigns saved in the new interface send only on their chosen days instead of every day (#4501)
- **Open tracking** - Opens are tracked, and the gateway opt-out link is added, when an email's closing body tag is in capitals or missing (#4738)
- **Bounce mailbox processing** - A bounce for a message from another installation no longer stops the processing of the bounce mailbox (#4572)
- **Opt-in confirmation failures** - A failed confirmation email no longer leaves an API subscriber stuck as Opt-In Pending with no usable error (#4484)
- **Journey Yes/No steps** - Saving a journey keeps the actions under its Yes/No steps (#4523)
- **Confirmation email routing** - Opt-in confirmation emails carry the delivery server's routing headers, so their bounces are attributed (#4629, #4694)
- **Sign-out page** - The new interface honours the user group's custom sign-out URL (#4522)
- **Subscriber list empty states** - Empty subscriber lists no longer promise a sign-up form the new interface does not offer (#4521)
- **Credential encryption on upgrade** - The upgrade encrypts stored credentials in larger database columns too, and reports any it skips (#4527)
- **SMS queue reliability** - The SMS enqueue worker no longer risks saving a half-written page of messages after a failed rollback (#4529)
- **IP allow lists** - The security plug-in's allow list and forwarded-address rules apply to requests from the new interface (#4519)

### Security Patches

- **Signed tracking and unsubscribe links** - Open, click and unsubscribe links carry a keyed tag over the IDs they name, so a changed link records no open or click and opts nobody out. Retired legacy open and click tracker addresses no longer record anything (#4614, #4620, #4623)
- **Bounce and complaint attribution** - Campaign return paths, opt-in confirmation return paths and abuse message IDs are signed and checked on every bounce, delivery and complaint path, so forged bounces, feedback loop reports and unsubscribe emails cannot suppress another account's subscribers (#4547, #4560, #4561, #4562, #4565, #4576, #4590, #4708, #4709)
- **Amazon SES notifications** - Bounce, complaint and delivery notifications are accepted only when Amazon SNS signed them for a configured topic, and spoofed complaint mail no longer writes suppressions (#4566, #4567, #4589, #4673)
- **SendGrid and Mailgun webhooks** - Events are accepted only with a valid signature and suppress the address only for the sending account (#4599)
- **Sender domain ownership** - Sender domains refuse public suffixes and mailbox-provider domains, and a campaign, auto responder, opt-in or journey email cannot send from a domain another account holds (#4652, #4656, #4659, #4660, #4668)
- **Email headers** - The email gateway API drops caller-supplied From, Sender, DKIM-Signature and other reserved headers, senders cannot set MTA routing headers, and the PowerMTA relay domain output lists only return-path domains (#4661, #4651, #4662, #4700)
- **Account email and username** - `user.update` asks for the current password before a user credential changes the account email address or username (#4598)
- **Drag-and-drop editor tokens** - Editor tokens are issued only to signed-in users, with a per-user limit and the editor's user role (#4532, #4549)
- **Opt-in confirmation limits** - Each account can send a limited number of double opt-in confirmation emails an hour (#4456)
- **Public archive pages** - The public campaign archive and web version pages show campaign content with scripts disabled (#4745)
- **Amazon SES and plug-in access** - Restricted sub-admins cannot clear the shared AWS suppression list, SES identity actions check the domain owner, and retired plug-ins cannot be reached (#4676, #4677, #4683)
- **Request handling** - Stricter checks on request bodies, request IDs and lookup criteria in the backend, and PowerMTA management API checks refuse unsafe addresses (#4531, #4600, #4605, #4609, #4693, #4701)
- **Security fixes** - This release fixes further security issues. Upgrade as soon as possible.

### Upgrade Notes

- **SendGrid and Mailgun plug-ins: set the webhook signing key before upgrading.** The SendGrid connector's event webhook now accepts only requests signed by SendGrid. Turn on "Signed Event Webhook" in SendGrid (Settings, Mail Settings, Event Webhook) and put the verification key it shows into `SENDGRID_WEBHOOK_VERIFICATION_KEY` in `plugins/sendgridconnector/.env`. Each bounce, spam report or unsubscribe is now suppressed for the account that sent the message, not for every account on the installation, so `SENDGRID_EMAIL_HEADER=true` must be set in `.oempro_env`, and events without an abuse ID are dropped. The Mailgun plug-in's webhooks now require Mailgun's signature: store the HTTP webhook signing key from Mailgun (Sending, Webhooks) in the plug-in's admin dashboard. Until a key is set, both webhooks refuse every request. Mailgun events for messages sent before the upgrade are not processed (#4599)
- **The Amazon SES plug-in is retired** - The upgrade moves its settings to the staff Delivery > Amazon SES screen, sets delivery servers that use an Amazon SES SMTP host to the Amazon SES type, and turns the plug-in off. SNS subscriptions keep working with no change in AWS, but only messages from the topics configured for each event are accepted, so check the topic ARNs. Bounce classification follows the shared rules, so a transient SES bounce is no longer treated as hard. After the upgrade, check the Amazon SES screen, then delete `plugins/amazonses/.env`: it holds the AWS secret access key and the DKIM private key in plaintext, and Octeth no longer reads it (#4649, #4681, #4566, #4589, #4646, #4647, #4648)
- **Remove the old user area's files** - The old user area's controllers and views are deleted. `/app/user/` links keep redirecting to the new interface, but the upgrade does not delete files, so run `./cli/octeth.sh upgrade:remove-retired-files` to preview the list and add `--apply` to remove them. There is no setting that brings the old user area back: to return to it, restore the backup taken before the upgrade. The four old user-screen plug-in hooks (uilogo, customcode, gaclickregister, ai) no longer run (#4520, #4518)
- **Opt-in confirmations are limited** - The upgrade adds `OPTIN_CONFIRMATION_LIMIT_PER_USER=1000` and `OPTIN_CONFIRMATION_LIMIT_WINDOW_SECONDS=3600`, so each account sends at most 1,000 double opt-in confirmation emails an hour across the API, imports and subscription forms. Over the limit the contact is still added as Opt-In Pending without the email. If one account imports or collects more than that, raise the limit before upgrading, or set it to 0 to turn it off. `OPTIN_CONFIRMATION_RESEND_LIMIT=3` limits the new `subscriber.resendconfirmation` to 3 resends per subscriber in 30 days (#4456)
- **A failed confirmation email no longer fails the subscription** - `subscriber.subscribe` and `subscriber.create` answer success with `ConfirmationEmailSent: false` instead of an error, so an integration that retried on that error should call `subscriber.resendconfirmation` instead (#4484)
- **Changing an account email needs the current password** - An integration that changes a user's own email address or username through `user.update` with a user API key or session must send `CurrentPassword` (#4598)
- **Sender domain checks** - New sender domains refuse public suffixes such as `co.uk` and mailbox-provider domains such as `gmail.com`, including journey senders in free-text mode. The upgrade adds `SENDER_DOMAIN_ALLOWED_MAILBOX_DOMAINS=` (empty), which refuses every mailbox-provider domain: list any your installation must still accept. A From address at a domain another account holds is refused. Existing sender domains are not changed (#4652, #4656, #4659)
- **Email gateway headers** - Reserved headers such as `From`, `Sender`, `Reply-To` and `DKIM-Signature` in the email gateway `Headers` object are dropped and logged. Use the dedicated parameters instead (#4661)
- **MTA routing headers** - `X-GreenArrow-*`, `X-Tenant`, `X-Campaign`, `X-KumoRef`, `X-Virtual-MTA` and `X-Job` headers that senders, user groups or users set are removed from every message, opt-in confirmations included. If you route mail to GreenArrow, KumoMTA or PowerMTA pools with such headers, set the delivery server's MTA type and pool instead, or move `X-Virtual-MTA` and `X-Job` to the system-wide Email Delivery headers, which keep them (#4152, #4632, #4686, #4695, #4694)
- **MTA configuration output** - `sender.domains` now lists only enabled sender domains, and its `powermta-relay-domains` output lists return-path domains only. Regenerate any PowerMTA configuration that includes it after upgrading (#4651)
- **New return path format and a 30-day window** - Campaign return paths change to `bounce-b2-...` with letters and digits, so update any MTA rule or log parser that expects digits only. Bounces and complaints for mail sent before the upgrade are applied for 30 days after it (`VERP_LEGACY_WINDOW_DAYS=30`, added by the upgrade) and refused after that (#4563, #4560)
- **Older unsubscribe links** - Unsubscribe links in mail sent before the upgrade keep working for 90 days when Octeth's send records show the mail went to that subscriber. Other unsigned links open a form that asks for the email address. A custom unsubscribe form that posts to `unsubscribe.php` must send `FormValue_EmailAddress` and `FormValue_ListID`. Check custom plug-ins against the [behavior changes page](/v6.0.11/api-reference/behavior-changes) after upgrading (#4623)
- **Older tracking links** - Opens and clicks from links in mail sent before the upgrade are recorded for up to 90 days while `TRACKING_LINKS_ACCEPT_LEGACY=true`, the default the upgrade adds. Set it to `false` once they stop arriving (#4620)
- **Older web version links** - Web version and share links in mail sent before the upgrade keep opening while `WEB_VERSION_ACCEPT_LEGACY=true`, the default the upgrade adds. Set it to `false` once they stop arriving
- **Feedback-ID header** - The upgrade fills `FEEDBACK_ID_SENDER_ID` with a random value, and every message then carries a `Feedback-ID` header. Keep the value stable, because Gmail groups the stream by it. A `Feedback-ID` set in an administrator's custom email headers replaces Octeth's (#4153, #4638)
- **GreenArrow event address** - The upgrade writes a random `MTA_EVENTS_URL_TOKEN`, which GreenArrow uses in its event notification address. See the [GreenArrow guide](/v6.0.11/using-octeth/email-deliverability/greenarrow) (#4150)
- **Drag-and-drop editor role** - The upgrade adds `STRIPO_EDITOR_ROLE=USER`, so editor tokens carry the User role instead of Admin. If your Stripo gallery folders grant upload to Admin only, grant the User role upload in Stripo or set `STRIPO_EDITOR_ROLE=ADMIN`. An integration that requested editor tokens with a user API key must sign the user in instead (#4532)
- **Repeating campaigns** - The upgrade repairs weekly and monthly repeating campaigns that were sending every day, so they send only on their chosen days from now on (#4501)
- **Journey Yes/No steps** - `journey.actions.update` keeps the branch actions of Yes/No steps, so a branch you leave out or send empty now removes its stored actions (#4523)
- **Verify the download** - Upgrades run from v6.0.10 refuse a package without a valid signature. On an older installation, compare the SHA-256 of the downloaded zip with the line below, as described in [Verify the Download](/v6.0.11/getting-started/upgrading-octeth#verify-the-download)

SHA-256 of oempro-rel-v6.0.11.zip: `65e92cfbaad4f6dfcd833008d1374523dc4ec3c72f0e8c86ffe886acc19c6316`

### Deprecations

None

## v6.0.10

### Release Summary

Octeth v6.0.10 protects stored credentials at rest, gives staff tools to respond to a suspected account compromise, sends the old user area to the new interface, and brings email attachments, two-factor authentication and exports to the new interface. Public sign-up forms get bot protection and rate limits, and background workers move to a newer PHP runtime. It also contains security fixes, so upgrade as soon as possible. This release changes behavior on upgrade, so read the Upgrade Notes and the [API behavior changes in v6.0.10](/v6.0.10/api-reference/behavior-changes) before upgrading an installation that other systems call.

### New Features

- **Forced password reset** - Staff can require a new password from every account, from the accounts of one user group, from selected accounts, or from an account's team members. Until the password is changed, the account cannot sign in, including through Google and single sign-on (#4397, #4433, #4431)
- **Security log** - A new staff security log records sign-ins, failed sign-ins, and password, two-factor authentication and API key changes (#4047)
- **Two-factor authentication in the new interface** - Account owners turn two-factor authentication on and off from their profile in the new interface (#4382)
- **Email attachments in the new interface** - The campaign and auto responder editors attach files to emails, and copying a campaign copies its attachments (#4383)
- **Campaign activity export** - The campaign report exports its openers, clickers, forwarders, browser viewers, unsubscribers and bounced recipients (#4384)
- **Subscriber export in the new interface** - Export a list with a choice of subscriber statuses, fields and file format, and download earlier exports from a new Exports tab (#4385)
- **Bot protection for public sign-up forms** - Public subscription forms are rate limited per visitor and per list, catch automated posts with a hidden field and a minimum fill time, and can require a Cloudflare Turnstile challenge per list (#3961)
- **The old user area opens the new interface** - Links, bookmarks and sign-ins that reach the old user area at `/app/user/` now land in the new interface, and single sign-on signs people in to the new interface (#4380, #3592, #3588)

### Enhancements

- **Background workers on a newer PHP runtime** - The SMS workers and the export, verification, sender domain verification and webhook workers run on PHP 8.4, with results identical to before (#4374, #4373)
- **Smaller, verifiable runtime image** - The application image is about a third smaller and is published with a software bill of materials and build provenance (#4038)
- **Fewer third-party components** - Unused server packages, error reporting libraries and about 40 MB of unused browser libraries are removed (#4039, #4040, #4041, #4042)
- **No outside requests for avatars and fonts** - Gravatar images are off unless an operator turns them on, and the new interface serves its own fonts (#4043)
- **API array parameter checks** - The API checks the elements of array parameters and logs a wrong type, with an option to refuse such requests (#4440)
- **Faster AI assistant pages** - Assistant connections and their cleanup are faster on installations with many connections (#4438)
- **Security policy** - A published security policy explains how to report a vulnerability (#4048)

### Bug Fixes

- **Auto responders kept on delete** - Deleting an email or a list that had no auto responder no longer deletes the account's other auto responders (#4370)
- **Scheduled campaigns in five time zones** - Five account time zones now map to the right zone, so campaigns scheduled in them start on time (#4183)
- **Email designer** - The drag-and-drop email designer no longer discards unsaved work on exit (#4351)
- **List sync and journeys** - A list sync no longer applies tags again to every changed row, which re-enrolled contacts in tag-triggered journeys (#4274)
- **Sender domains under 30 days old** - The domain age check no longer refuses young domains for every account (#4267)
- **Bounce processing after a key change** - Changing the admin API key no longer stops bounce reports from being accepted (#4310)
- **Forms in several tabs** - Staying signed in no longer breaks forms that are open in other browser tabs (#4323)
- **Large downloads in the new interface** - Large export downloads no longer fail for lack of memory (#4432)
- **Campaign list navigation** - Returning from the campaign editor opens the campaign list tab you came from (#4156)
- **AI assistant connections** - Assistants that sign in with a client metadata document connect again, and reconnecting a revoked connection works (#4314, #4349)
- **Subscriber sign-in over the API** - `Subscriber.Login` no longer fails with an HTTP 500 error (#4468)
- **SMS worker resilience** - An unexpected error in an SMS worker no longer stops its queue (#4473)
- **Upgrade fixes** - The upgrade keeps an operator's `OUTBOUND_TLS_VERIFY=warn`, and its container settings steps recognize every supported Docker Compose file layout (#4322, #4326, #4327)

### Security Patches

- **Stored credentials** - API keys are stored as keyed hashes, two-factor recovery keys are hashed, and stored passwords, gateway credentials and webhook secrets use authenticated encryption under a new installation key (#4304, #4046, #4334, #4342)
- **Bounce webhook secret** - Bounce reports are checked against their own secret instead of one derived from the admin API key (#4310)
- **Public subscribe and opt-in** - Anonymous `subscriber.subscribe` calls share the sign-up form's rate limits and Turnstile check, `subscriber.optin` needs a credential or a signed link, and opt-in and revenue link tokens are authenticated (#4452, #4457, #4461)
- **Client address trust** - The bundled proxy no longer trusts the Docker network gateway when it reads a visitor's address (#4418)
- **Signed packages** - Upgrades run from v6.0.10 or later refuse a release package without a valid signature (#4485)
- **Security fixes** - This release fixes further security issues. Upgrade as soon as possible.

### Upgrade Notes

- **Gravatar avatars are off by default** - The upgrade adds `GRAVATAR_ENABLED=false` to `.oempro_env`, so the legacy admin and user areas show initials or a default avatar instead of Gravatar images and no longer send gravatar.com a hash of each shown email address. Set `GRAVATAR_ENABLED=true` to keep Gravatar images (#4043)
- **`DISABLE_LATEST_NEWS` removed** - The setting switched off an Octeth blog feed request that the product no longer makes, so it can be deleted from `.oempro_env` (#4043)
- **Verify the download** - An installation older than v6.0.9 cannot check the package signature, so compare the SHA-256 of the downloaded zip with the line at the end of these notes before upgrading, as described in [Verify the Download](/v6.0.10/getting-started/upgrading-octeth#verify-the-download). From v6.0.10 on, the upgrade refuses a package without a valid signature unless you pass `--allow-unsigned` for that run (#4485)
- **Back up `.oempro_env`** - The upgrade generates `SECRETS_KEYS` and encrypts the stored credentials with it. Without that key, stored SMTP, POP3, S3, SMS gateway and list sync credentials and two-factor enrolments cannot be read, so keep `.oempro_env` in your backups and copy it to any separate MTA host. See `SECRETS_KEYS` in [Octeth Configuration](/v6.0.10/getting-started/octeth-configuration) (#4046)
- **API keys are shown once** - After the upgrade, `user.apikey.list` and the API keys screen show only the last four characters of each key. Copy every key your integrations read back before upgrading. Keys keep working, but a downgrade after the upgrade cannot use them (#4304)
- **Sign-up rate limits are on** - Public subscription forms and anonymous `subscriber.subscribe` calls are limited to 30 posts per visitor address and 10 per list in 10 minutes. Behind a CDN, load balancer or proxy that Octeth does not trust, every visitor shares the proxy's address and real sign-ups are refused after the limit, so list the proxy in `TRUSTED_PROXIES` (or set `TRUST_CLOUDFLARE_CONNECTING_IP=true` behind Cloudflare), or raise `SUBSCRIBE_RATE_LIMIT_PER_IP` and `SUBSCRIBE_RATE_LIMIT_PER_IP_PER_LIST` (0 turns a limit off). A server that forwards visitors' sign-ups to `api.php` should authenticate with the account's API key (#3961, #4452)
- **The old user area redirects** - `/app/user/` now redirects to the new interface. Test any sign-in form your website posts to `/app/user/`, and if a CDN, firewall or proxy rule allows `/app/user` but blocks the new interface's address, allow that too. The behavior changes page has the full checklist (#4380)
- **Workers on PHP 8.4** - The nine SMS workers and the export, verification, sender domain verifier and webhook workers run on PHP 8.4 after the upgrade. If `ENABLED_PLUGINS` is not empty, check your plugins right after upgrading as the behavior changes page describes. The four `OEMPRO_PHP_BIN_*` settings in `.oempro_supervisor_env` move those four workers back to PHP 5.6 (#4374, #4373)
- **Bounce webhook secret** - The upgrade sets `BOUNCE_WEBHOOK_SECRET` to the value your bounce senders already use, so they keep working. From now on, changing `ADMIN_API_KEY` does not affect them (#4310)
- **Proxy network setting** - The upgrade replaces the old default `INTERNAL_PROXY_NETWORKS=192.168.99.0/24` with the addresses of the bundled proxy containers. A value you set yourself is kept (#4418)
- **Older email links keep working** - Confirmation and revenue links sent before the upgrade are still accepted while `LINK_TOKEN_ACCEPT_LEGACY=true`, the default. Set it to `false` once they stop arriving (#4461)
- **AI assistant registration** - On an installation that never registered an assistant through dynamic registration, `MCP_DYNAMIC_REGISTRATION=auto` keeps it closed. Set it to `on` for an assistant that needs it (#4395)
- **Remove retired files** - This release removes about 3,450 files, mostly unused browser libraries, and the upgrade does not delete them. After the upgrade, run `./cli/octeth.sh upgrade:remove-retired-files` to preview the list and add `--apply` to remove them, see [Remove the files earlier releases retired](/v6.0.10/getting-started/upgrading-octeth#remove-the-files-earlier-releases-retired) (#4040)
- **Error reporting settings removed** - `SENTRY_API`, `SENTRY_ENV` and `BUGSNAG_API` no longer do anything and can be deleted from `.oempro_env` (#4042)

SHA-256 of oempro-rel-v6.0.10.zip: `346093f7171da61bac36b6cac6209b7468c43bf5a3a524adbe82938e5445f885`

### Deprecations

- **The old user area** - `/app/user/` is retired in favour of the new interface and only redirects. Its files are removed in a later release (#4380, #3596)

## v6.0.9

### Release Summary

Octeth v6.0.9 signs release packages, verifies the certificates of outbound HTTPS requests by default, counts Gmail opens as human opens and keeps copied journeys and segments pointed at the right journey steps. It also contains security fixes, so upgrade as soon as possible. This release changes behavior on upgrade, so read the Upgrade Notes and the [API behavior changes in v6.0.9](/v6.0.9/api-reference/behavior-changes) before upgrading an installation that other systems call.

### New Features

- **Signed release packages** - Every release package now carries a signature, and the upgrade command checks it with the installed version before it uses anything from the package. Upgrades from v6.0.9 to later versions are the first to check it (#4034)

### Enhancements

- **Certificate checks on by default** - Webhooks, integrations and other outbound HTTPS requests fail when the server certificate cannot be verified, instead of being sent again without verification (#4230)
- **Sender domain checks for every domain ending** - The lookalike and domain age checks for new accounts recognize the registered domain under every public domain ending, such as `com.es` or `co.at`, not only the common ones (#4220)
- **Segments in journey delete warnings** - Deleting a journey Send email step now also lists the segments that check it, and `journey.references` returns those segments with the new `IncludeSegments` option (#4192)

### Bug Fixes

- **Gmail opens** - Opens through the Gmail image proxy count as human opens, so they appear in the Opened recipient list, A/B test opens and segment and journey rules that leave automated opens out. The upgrade reclassifies opens stored before it (#4246)
- **Copied journeys** - Decisions in a cloned or copied journey now check the copy's own Send email steps instead of the source journey's (#4193)
- **Segments on deleted journey steps** - The segment editor flags a rule that checks a journey Send email step that no longer exists, instead of matching no new contacts without a warning (#4192)
- **Subscriber export without a target** - `subscribers.export.post` with no `Target` exports the list's contacts that match the rules instead of always failing (#4205)
- **Stuck campaign alerts** - The stuck campaign detector no longer alerts on a campaign whose first batch has not been picked up yet, and it closes its records of campaigns that finished (#4262)
- **Billing groups after a payment** - An account that pays again after a failed payment moves back from its plan's suspended group to the plan's default group (#4158)

### Security Patches

- **Security fixes** - This release fixes several security issues. Upgrade as soon as possible.

### Upgrade Notes

- **Verify the download** - An installation older than v6.0.9 cannot check the package signature, so compare the SHA-256 of the downloaded zip with the line at the end of these notes before upgrading, as described in [Verify the Download](/v6.0.9/getting-started/upgrading-octeth#verify-the-download). From v6.0.9 on, the upgrade checks the signature itself and stops on a package that does not verify. A package with no signature only prints a warning in this release and stops the upgrade from the next release on, unless you pass `--allow-unsigned` (#4034)
- **Outbound certificate checks** - The default of `OUTBOUND_TLS_VERIFY` is now `enforce`, so a request to a server with a self-signed, expired or otherwise untrusted certificate fails. An installation that ran v6.0.8 and logged no certificate failure under `warn` is switched to `enforce` by the upgrade, which asks you to confirm without `--yes`. One that logged any failure, or whose failure records cannot be read, stays on `warn`, and the upgrade prints the count and the hosts. An installation upgrading from v6.0.7 or earlier goes straight to `enforce`. To keep the earlier behavior, set `OUTBOUND_TLS_VERIFY=warn` in `.oempro_env` after the upgrade, or before it when upgrading from v6.0.7 or earlier. See [Outbound HTTPS requests fail on an untrusted certificate](/v6.0.9/getting-started/upgrading-octeth#outbound-https-requests-fail-on-an-untrusted-certificate) (#4230)
- **Operator AI assistant settings** - Two new settings govern the AI assistants that staff connect with the operator tools. `MCP_OPERATOR_CONNECTIONS` defaults to `auto`, which allows operator connections only on an installation that already has one, so an installation that never connected one must set `MCP_OPERATOR_CONNECTIONS=true` first. `MCP_OPERATOR_REDIRECT_DOMAINS` lists the hosts an operator assistant may return to, and empty allows only the staff member's own computer, so a hosted assistant such as `claude.ai` needs its host listed. Staff confirm each new operator connection with their password, plus their authenticator code when two-factor authentication is on. Customer connections are unchanged. See [The consent screen](/v6.0.9/new-user-interface/ai-assistants#the-consent-screen) (#4294)
- **Connect AI assistants again** - After the upgrade, every connected AI assistant (Claude, ChatGPT, coding agents) has to be connected again from the assistant.
- **HTTPS headers and cookies** - Responses served over HTTPS carry `Strict-Transport-Security` for `HSTS_MAX_AGE` seconds, which the upgrade adds with the default of one day, and `0` clears the policy. Sign-in cookies are Secure whenever `APP_URL` starts with `https://`, with no change to `SESSION_SECURE_COOKIE`, so an installation whose `APP_URL` says `https://` but that is reached over plain HTTP no longer keeps its users signed in. See `HSTS_MAX_AGE` and `SESSION_SECURE_COOKIE` in [Octeth Configuration](/v6.0.9/getting-started/octeth-configuration#main-configuration-file-oempro-env) (#4044)
- **Custom plugin admin screens** - A plugin admin screen that renders the standard admin layout needs no change. A plugin admin screen that prints its own HTML page needs the change described in the [plugin development reference](/v6.0.9/plugin-development/reference), or its forms are refused after the upgrade.
- **Classic sign-up page** - Links to the classic `signup.php` page now open the new interface's sign-up page, whose sign-up settings apply. The visitor plan picker, the extra sign-up fields and the sign-up header and footer of the classic page no longer apply, and the sign-up header and footer fields are removed from Staff Settings, Branding (#4292)
- **Gmail opens are reclassified** - The upgrade marks the Gmail image-proxy opens stored before v6.0.9 as human opens, in batches, once per installation, which adds time to the upgrade on very large open tables. Opened recipient lists, A/B test opens and segments that leave automated opens out then include Gmail openers for past campaigns too (#4246)
- **Journeys copied earlier** - Journeys cloned or copied before v6.0.9 keep Decisions that check the source journey's steps. Open those Decisions in the Journey Builder and pick the step again (#4193)
- **Remove retired files** - The upgrade does not delete files that a release removed, and from v6.0.0 to v6.0.8 most removed files were not listed for removal. After the upgrade, run `./cli/octeth.sh upgrade:remove-retired-files` to preview the list and add `--apply` to remove them, see [Remove the files earlier releases retired](/v6.0.9/getting-started/upgrading-octeth#remove-the-files-earlier-releases-retired) (#4247)

SHA-256 of oempro-rel-v6.0.9.zip: `bdf1d82962f7e419a479a52c55e2d0bddcd062f2ef7e031c3d467ffccd859540`

### Deprecations

- **Classic sign-up page** - `signup.php` no longer creates accounts and redirects to the new interface's sign-up page, `/user/register` (#4292)

## v6.0.8

### Release Summary

Octeth v6.0.8 keeps lists in sync with an external MySQL database, fails delivery servers over to a fallback automatically, and protects self-signup installations with captcha, signup limits, sender domain approval holds and a staff account review queue. It adds a media library with S3-compatible storage to the new interface's email editors, whole-domain suppression, recipient estimates that account for suppression, and more operator webhook events. Passwords are now stored with a modern hash, outbound HTTPS checks certificates, and the images carry the PHP security releases of 2026-11-19. This release changes behavior on upgrade, so read the Upgrade Notes and the [API behavior changes in v6.0.8](/v6.0.8/api-reference/behavior-changes) before upgrading an installation that other systems call.

### New Features

- **List sync from an external MySQL database** - A list can follow a table or a query in an external MySQL database on a schedule, with field and tag mapping, removal rules and run history on the list's new Sync tab. Connections are encrypted by default, contacts a sync adds are screened like an import, and existing list syncs are converted to the new sync on upgrade (#4106, #4211, #4213)
- **Delivery server failover** - A delivery server can have a fallback server. When Octeth cannot connect to it, its Email Gateway and autoresponder email goes to the fallback until it recovers, with Slack alerts, metrics and a manual mark down for maintenance. Reload the cron container so the recovery probe runs (#3232)
- **Signup protection** - The new interface's sign-up can require a captcha, refuse disposable and deny-listed email domains and limit signups. Sender domains that new accounts add are held for approval when they imitate a protected brand or were registered recently (#3083)
- **Account review** - Staff have a review queue for new and changed accounts, with decision history and optional Slack notifications. An account waiting for review can no longer send SMS or auto responders (#3088)
- **Plan activity on the staff customer page** - The Billing tab lists every plan change of a customer, with the date, the plan, the price and whether the customer, a staff member or Octeth made it. History starts with this upgrade (#3089)
- **Media library** - The new interface's email editors can upload images and pick them from a media library, stored locally, in the database or in S3-compatible storage such as Amazon S3, Cloudflare R2, MinIO or Wasabi. Images in sent mail are served from the sender domain's tracking host (#4112)
- **Whole-domain suppression** - `*@example.com` entries suppress every address at a domain, at system, account or list scope (#3662)
- **More operator webhook events** - The operator webhook can report logins, deletions, suspensions, first-time milestones, campaign completion and limit events, and sends `user.signed_up` for accounts created through every path (#3317)
- **Human-only journey email rules** - Journey email rules in segments can leave automated opens and clicks out (#2162)
- **Signup source** - Sign-ups through the new interface record their referral code, UTM parameters and referrer (#4144)

### Enhancements

- **Journey Decision warnings** - Deleting a journey step or template that a journey Decision checks now warns first (#1231)
- **Bulk delete drafts** - Selected draft campaigns can be deleted together from the campaigns list (#4155)
- **SMS campaign list** - The SMS campaign list shows conversions and full campaign names (#4159)
- **SMS rate limit status** - The SMS campaign list and report say when an account rate limit is holding a campaign (#3418)
- **Cleaner headers** - Campaign editors, edit pages and detail pages show the record name once (#4162, #4234)
- **SMS campaign AI tools** - The SMS campaign tools of the Octeth AI connector accept audience rules directly (#3793)
- **Reliable background work** - Every background message now waits for the message queue to confirm it, so work is not lost silently (#3846)
- **Hung worker detection** - Background workers report a heartbeat, so a worker that stops making progress is detected and can raise an alert (#1312)
- **Faster delivery server reports** - The delivery server performance matrix loads faster on large campaigns (#2823)
- **Segment validation** - Segment screens in the classic interface check SMS activity rules the same way the API does (#3026)

### Bug Fixes

- **Recipient estimates** - Campaign recipient estimates now count only addresses that will receive the campaign, after suppression (#4145)
- **Stuck imports** - Abandoned imports end as Failed instead of staying in Importing, and imports from third-party email platforms can no longer hang (#4200)
- **Journey run criteria** - Journey run criteria set through the API now apply the "human opens only" and "include automated clicks" options (#4208)
- **Subscriber search** - Subscriber search and bulk actions accept SMS activity rules, and the conversion rule is no longer labelled for a single tracking integration (#4157)
- **ScheduledPull time windows** - Time windows that follow the account timezone now follow daylight saving time (#4136)
- **List sync renames** - A list sync that changes a subscriber's email address keeps their global custom field values (#4212)
- **Date range picker** - The date range picker closes after a preset or a custom range is chosen (#4146)
- **Bounce processing sample** - The log pipeline sample on the staff Bounces screen now reads the bounce file the accounting sample on the same screen writes (#4163)

### Security Patches

- **PHP security releases** - The `octeth/oempro` image (`v6.0.8`) and the `oempro_ui` image carry the PHP security releases of 2026-11-19: PHP 5.6.40-110, 8.1.34-15 and 8.4.28-3, and `php:8.4.28-apache` for the new interface. They fix the session handling RCEs CVE-2026-126714 and CVE-2026-115560, the timezone cache use-after-free CVE-2026-129496 and the DOM serialization double free CVE-2026-129501, among others. CVE-2026-127960, a denial of service only, has no fix for PHP 5.6 yet (#4166)
- **Pinned PHP versions in the image** - The image build installs PHP 8.4 by version and fails if any PHP branch other than 5.6, 8.1 and 8.4 is installed or if the web server enables any PHP module other than PHP 5.6. A package repository moving its default PHP version can no longer change the PHP in the image (#4166)
- **Passwords stored with `password_hash()`** - User and administrator passwords are stored with a per-account salt and a work factor (bcrypt) instead of a single MD5 digest. Existing accounts are upgraded automatically the next time they sign in with their password. The session token of an account no longer contains its password hash (#2921)
- **Outbound HTTPS certificate verification** - Webhooks, integrations and other outbound HTTPS requests now verify the server certificate. In the default `warn` mode a failing certificate is logged and counted, and the request still goes through (#4033)
- **List sync connections and screening** - List sync connections to the source database use verified TLS by default, private and internal addresses are refused unless an operator allows them, and contacts a sync adds are screened like a manual import (#4211, #4213)

### Upgrade Notes

- **New image** - The upgrade moves every Octeth container to the `octeth/oempro:v6.0.8` image and recreates it. This signs out every user and administrator of the classic user area and admin area (their sessions are files inside the container), and restarts the background workers and cron. The new interface keeps its sessions in Redis and is not affected. Plan the upgrade for a quiet period. If your `docker-compose.override.yml` pins an `octeth/oempro` image tag, change it to `v6.0.8` by hand, and redeploy dedicated MTA hosts with `cli/sendengine-deploy-to-server.sh`.
- **New interface image** - `oempro_ui` is rebuilt on your server from `php:8.4.28-apache`. The upgrade pulls this new base image automatically.
- **Password storage** - Each account's stored password is upgraded at its first password sign-in after this release. That sign-in ends the account's other open sessions once, team member sessions of the account included. Remembered browsers stay signed in. Do not roll back to an earlier version after the upgrade: an account that has been upgraded cannot sign in there until its password is reset. If you set passwords with your own SQL, set `PasswordAlgo` to `NULL` in the same statement, or use `./cli/octeth.sh admin:change-password` and `user.update` instead (#2921)
- **Outbound certificate checks** - The upgrade adds `OUTBOUND_TLS_VERIFY=warn`. Requests to a server with a self-signed, expired or otherwise untrusted certificate still go through, and each one is logged as "TLS certificate verification failed" and counted in the `oempro_outbound_tls_failures_total` metric. A later release changes the default to `enforce`, which fails those requests, so fix or replace the endpoints the log names before then. See "Outbound TLS Certificate Verification" in [Octeth Configuration](/v6.0.8/getting-started/octeth-configuration) (#4033)
- **Sender domains of new accounts** - Accounts younger than 30 days now have a newly verified sender domain held for approval when it imitates a protected brand, is younger than 30 days or its age is unknown. Set `SENDER_DOMAIN_GATES_NEW_ACCOUNT_DAYS=0` in `.oempro_env` to keep the earlier behavior, and list your own brands in `SENDER_DOMAIN_PROTECTED_BRANDS` (#3083)
- **Accounts pending review** - Accounts that are not Trusted can no longer send SMS or auto responders. Approve such accounts before the upgrade if they should keep sending. The query is in the [API behavior changes](/v6.0.8/api-reference/behavior-changes#account-review) (#3088)
- **Whole-domain suppression rows take effect** - Existing `*@domain` suppression rows added by an administrator or a user start suppressing the whole domain after the upgrade. List them with the query in the [API behavior changes](/v6.0.8/api-reference/behavior-changes#suppression) and delete any that should not block a whole domain before upgrading (#3662)
- **List syncs are converted** - Existing list syncs are converted to the new list sync on the first sync run after the upgrade. A sync that reads a MySQL server on your own network or in a container needs that host in `LIST_SYNC_ALLOWED_HOSTS` before the upgrade, or the converted sync fails and pauses. After the upgrade, check each converted sync on the list's Sync tab (#4106, #4211)
- **Media in S3** - If you store media in Amazon S3, check that the access key may read and delete objects, not only write them, and run Test connection in Settings, Uploads and media. Uploaded files are no longer public in the bucket, and are served through Octeth. If the Media library file size limit is still the old 10,240 byte default, raise it (#4112)
- **Bounce processing sample** - The log pipeline sample on the staff Bounces screen now reads `/var/log/pmta/bounces.csv`, the file the accounting sample on the same screen writes. Earlier versions printed `/var/log/pmta/bounces-*.csv`, which matches no file, so a pipeline copied from the screen read no bounces and logged no error. If you set up a pipeline from that sample, change the `path` in its `file` input to `[ "/var/log/pmta/bounces.csv" ]` and restart it (#4163)
- **ScheduledPull time windows move with daylight saving time** - A ScheduledPull journey with a time window and no journey Timezone opens and closes at the same local account time all year. During summer time it runs one hour earlier in UTC than before. Set the journey's Timezone to pin a window to a specific zone (#4136)

### Deprecations

None

## v6.0.7

### Release Summary

Octeth v6.0.7 makes RSS-to-email part of Octeth, adds global search, team members without access to contact data, optional Google sign-in for the new interface, and saved message content for the email gateway. It adds an Overview tab to campaign reports, paces SMS sends across each minute, counts Keitaro clicks as SMS clicks, and applies user group plug-in permissions to API calls. This release changes how some API calls and plug-ins behave, so read the Upgrade Notes and the [API behavior changes in v6.0.7](/v6.0.7/api-reference/behavior-changes) before upgrading an installation that other systems call.

### New Features

- **RSS feeds in emails without a plug-in** - RSS blocks now render in every send path, test send, web browser view and preview without the RSS plug-in. A new user group permission, "Insert RSS feeds into emails", controls it and is granted to every existing group on upgrade. The new interface's email editors gain an "Insert RSS feed" dialog with a live preview (#3984, #4121)
- **Global search** - Search subscribers, campaigns, lists, journeys, templates, segments and SMS campaigns from the new interface's top bar or with Cmd/Ctrl+K (#3673)
- **Team members without contact data** - Account owners can invite team members who work on campaigns and journeys without seeing subscriber data (#4081)
- **Google sign-in and sign-up** - The new interface can offer "Continue with Google" on its sign-in and sign-up pages. It is off until an operator sets `UI_GOOGLE_AUTH_ENABLED=true` with OAuth client credentials, and two-factor authentication still applies (#3245)
- **Saved email gateway message content** - Each user group can keep the content of email gateway messages for 1 to 31 days, viewable from the event log (#3071)
- **Delivery servers per message type** - Staff can assign a customer a separate delivery server for marketing, transactional and auto responder email (#3879)
- **Campaign report Overview tab** - Email and SMS campaign reports show the content and every setting of the campaign on an Overview tab (#4091)
- **Visual and HTML editing** - Custom HTML email editors have a Visual / HTML toggle (#4077)
- **Date range presets** - The date range picker offers Today and Yesterday (#4092)

### Enhancements

- **ScheduledPull time window timezone** - A ScheduledPull journey trigger can evaluate its time window in its own timezone instead of the account's (#1984)
- **Sender domain subdomains** - A subdomain of a verified sender domain no longer needs its own ownership TXT record (#2718)
- **Scheduled campaigns** - Scheduled campaigns show a countdown and the exact start time with its timezone (#4093)
- **SMS campaign report** - The report shows the campaign name once, explains status reasons in words, labels progress correctly, counts tracking-integration clicks as clicks and gives conversions their own section (#4078, #4080)
- **Smoother SMS sending** - An SMS campaign's per-minute rate is now spread evenly across the minute instead of sent in the first second, which carriers read as a flood (#4089)
- **Faster delivery metrics** - The staff delivery metrics read only the requested periods (#2822)
- **Cleaner upgrades** - Upgrades remove new-interface build files that a release replaced, and keep a backup of each (#3156)

### Bug Fixes

- **Email gateway delivery events** - PowerMTA accounting events stopped arriving when the API parameter check was set to `enforce` (#4075)
- **SMS campaigns with a global phone field** - SMS campaigns failed when the list's phone field was a global custom field, and a failed estimate retried without end (#4076)
- **Keitaro clicks** - Keitaro clicks on SMS links were missing from click totals, segments and reports. The upgrade records them for clicks stored before it (#4079)
- **Segment builder** - The "Bounce type is No bounce" rule was dropped, and statuses that match nothing were offered (#4073)
- **RSS length tags** - Trimmed RSS titles and content could end inside an HTML tag, entity or multi-byte character. Length tags now count characters and keep HTML intact (#4116)

### Security Patches

- **User group plug-in permissions on API calls** - A user's API calls, including every action in the new interface, now run only the plug-ins the user's group includes, as the legacy user area always did. Plug-in API commands are refused for a user whose group does not include the plug-in (#4061)

### Upgrade Notes

- **The upgrade removes superseded new-interface build files** - The upgrade now makes `ui/public/ui/build/` match the release exactly, so the hashed asset files an earlier release shipped and this one replaced no longer pile up or appear in the stale-file report. Every removed file is kept in `data/backups/upgrade_<timestamp>/rsync_replaced/`. A browser tab left open across the upgrade can show a loading error in the new interface until it is refreshed. `./cli/octeth.sh upgrade:remove-retired-files` now also removes `ui/.env.testing`, a test-suite file v5.9.6 shipped by mistake (#3156)
- **Plug-ins follow user group permissions for API calls** - After the upgrade, a plug-in acts on a user's API calls and new-interface actions only when the user's group includes it. If a plug-in seems to stop working for some accounts, add `Plugin.<code>` to the permissions of the user groups that should have it (#4061)
- **The RSS plug-in is retired** - RSS rendering is built in, so the upgrade removes the RSS plug-in from the enabled plug-in list, and it can no longer be enabled. RSS blocks keep rendering with the same output. On an installation that did not have the plug-in enabled, existing content with RSS block text now renders as a feed. `./cli/octeth.sh upgrade:remove-retired-files` removes an unused legacy RSS parser file, and the leftover `plugins/octrss` directory can be deleted by hand (#3984, #4117)
- **Keitaro clicks count as SMS clicks** - The upgrade records a click event for each stored Keitaro click, so SMS click figures rise for campaigns with Keitaro links. An integration that adds integration clicks to clicks itself should read clicks alone after upgrading (#4079)
- **PowerMTA accounting under `enforce`** - Installations that set `API_SCALAR_PARAMETER_CHECK=log` only to keep PowerMTA accounting flowing can set it back to `enforce` after upgrading (#4075)
- **New background process** - A new email gateway content worker runs under the supervisor container. It stores message content only for user groups that turn retention on (#3071)

### Deprecations

- **RSS plug-in** - The RSS plug-in is removed and replaced by built-in RSS support (#4117)

## v6.0.6

### Release Summary

Octeth v6.0.6 adds email verification for single addresses, new subscribers and whole lists, gives held customers an account review page with a questionnaire and a staff review panel, and lets journey emails wait out sending limits and account holds instead of failing. It makes the public subscribe command respect opt-outs and account boundaries, shortens SMS tracking links, makes Keitaro reporting count sales only, and lets the abuse protection plug-ins suspend an account on their own. This release changes how the API, the email gateway and the SMTP relay answer some requests, so read the Upgrade Notes and the [API behavior changes in v6.0.6](/v6.0.6/api-reference/behavior-changes) before upgrading an installation that other systems call.

### New Features

- **Email verification** - Check one address, check new subscribers as they sign up, or verify a whole list or segment and then unsubscribe or suppress the addresses in each result group. Verification uses credits per user, which administrators can grant and accounts can buy as packs in Billing. Nothing is checked until an administrator enables it in staff Settings > Email verification. See the [email verification API reference](/v6.0.6/api-reference/email-verification) (#3699, #3695, #3696, #3697, #3698)
- **Account review for held customers** - An account whose sending is held has a review page that says what is paused and why, and an application form with questions the operator configures. Staff review the answers in a panel on the customer page, and the customer receives an email when the account is approved (#3849, #3850, #3851, #3852)
- **Journey conversion postbacks** - A journey can turn on server-to-server postback tracking, so a conversion reported for a click on a journey email is credited to that journey and its Send email step (#3915)
- **Latest updates for administrators** - A bell in the staff top bar shows Octeth product news and release notices, with unread items marked (#3809)
- **SMS campaign search and sorting** - The SMS campaign list can be searched and sorted, in the new interface and through `smscampaign.browse` (#3041)

### Enhancements

- **Journey emails wait instead of failing** - Journey sends are no longer counted against the email API request limit. When a send is throttled or the account is on hold, the journey waits and retries instead of failing the step, for up to one day for a throttle and seven days for a hold (#3944, #3951)
- **Shorter SMS links** - Tracked SMS links use a five-character code instead of a 20-character one, which leaves more room for the message. Links already sent keep working (#3935)
- **Keitaro reporting** - Only the `sale` status counts as a conversion and as revenue, the report says when Keitaro is not connected instead of showing zeros, figures are labelled as total or unique, and the recipient list gains Converted and Keitaro clicked tabs (#3925, #3924, #3923, #3922, #3921)
- **Abuse protection suspends accounts itself** - The volume monitor, content filter and phishing protection plug-ins disable an account directly and record why and when. New installations have them enabled with safe defaults, the volume monitor also catches brand-new accounts, and upgraded installations keep their settings and are offered the new defaults on the staff dashboard (#3085)
- **Campaign report** - Each metric appears once, with its count and rate, complaints included, next to a compact audience line, a chart that starts at the send and the send's duration (#3916)
- **Segment editor** - A segment can be saved as a new segment (#3918)
- **Phone-sized screens** - The new interface's navigation works on phones, with a sidebar that slides in and a top bar that wraps (#3479)
- **Team member sessions** - Team member sign-ins appear in the owner's login activity and active sessions, and the owner can sign out one device at a time (#3766)
- **Staff settings** - Forbidden From addresses and default custom fields moved to staff Settings > Preferences, and lists created in the new interface now get the default custom fields. Workers, uploads and media, and sign-up settings moved to the staff area, and the classic admin links to their new places (#4011, #4054)
- **Faster gateway tag statistics** - Per-tag figures in the email gateway domain statistics are read from a daily summary and load in milliseconds on large installations (#3709)
- **Delivery history total** - The staff dashboard's delivery history shows a total (#3848)
- **List send-time heatmap** - The heatmap can use the account's time zone instead of the server's (#3948)

### Bug Fixes

- **Segment builder segments** - Removing subscribers by a segment built with the segment builder removed the whole list. Removal, subscriber lists, search, exports, recipient estimates and AI assistant counts now use the segment's members only (#3942, #3943, #3940)
- **Campaigns that cannot be sent** - A campaign whose email has no subject, content or From address can no longer be scheduled, and a campaign whose every recipient failed ends as Failed instead of Sent (#3945)
- **Campaign delete during sending** - Deleting a campaign at the moment it started sending could remove it while delivery went on. A sending campaign is now never deleted (#3791)
- **Health check during SMS sends** - The system health check reported a failure during every SMS send (#3994)
- **Subscriber updates** - Updating a subscriber without changing its email address could fail, and subscribing a contact who resubmits their own unique field value no longer reports a duplicate (#3882, #3883)
- **Segment counts** - New segments showed 0 subscribers until the next scheduled count, and counts after an import or delete could stay stale (#3937, #3939, #3949)
- **Tag rules** - Adjacent tag rules in a segment are combined correctly (#1263)
- **Hard bounces** - A hard bounce writes one suppression entry instead of two (#3946)
- **Bounce and unsubscribe records** - Processed bounces record the email they came from, and link and one-click unsubscribes record their channel (#3947)
- **Tracking settings** - Open and click tracking values such as "Enabled" turned tracking off on emails and sender domains (#3950)
- **Sender domain verification** - An existing DMARC record on the domain was not accepted (#3886)
- **SMS reports** - Carrier and country breakdowns count each message once, the report says whose quiet hours a campaign follows, and a Keitaro click is no longer lost when a background process stops at the wrong moment (#3920, #3919, #3731)
- **Fresh installs** - A new installation no longer reports a failed dependency install at random (#3867)
- **Email editor and campaign screens** - Unsubscribe and other link tags in the drag-and-drop editor's link menu, readable "Save and close" button, link tag names instead of raw codes, the current sender in the preview dialog, and table columns that no longer hide or overflow (#3869, #3873, #3875, #3871, #3880, #3866)

### Security Patches

- **`subscriber.subscribe` list checks** - A subscribe request whose lists belong to different accounts is refused, every list in a multi-list request follows its own double opt-in setting, and one request can carry at most 10 lists by default, so a single request can no longer send a confirmation email per list (#3956, #4006)
- **Opt-outs** - `subscriber.subscribe` no longer re-subscribes a contact who unsubscribed from the list (#3881)
- **Forbidden From addresses on the email gateway** - The operator's forbidden From addresses now also apply to email gateway sends over the API and the SMTP relay (#3623)
- **SMTP relay recipients** - The SMTP relay delivers only to the recipients given in the SMTP envelope, not to extra addresses written in the message headers (#1314)
- **AI assistant scopes** - The AI assistant connection screen and the connected assistants page offer only the scopes the user group allows (#3884)
- **Account review answers** - Only the account owner or an Admin team member can submit the account review application (#3851)
- **Revoked devices** - A team member device that was signed out is also signed out on the invitation page (#3766)
- **Verification credit notes** - Notes staff write on a credit grant are no longer shown to the account (#4025)
- **Archived delivery servers** - Archived or missing delivery servers can no longer be assigned to a user group through the API, IP pools or the operator AI assistant tool (#3847)
- **Install logs** - The dependency install log and marker files are no longer reachable over the web (#3867)

### Upgrade Notes

- **Subscribe requests** - `subscriber.subscribe` now refuses an unsubscribed contact with error code 12, a set of lists from different accounts with error code 13, and more than 10 lists with error code 14. Send `UpdateIfUnsubscribed=true` only for a contact who asked to subscribe again, and set `SUBSCRIBE_MAX_LISTS_PER_REQUEST` in `.oempro_env` to allow larger sets. Each double opt-in list in a set now sends its own confirmation email (#3881, #3956, #4006)
- **Scheduling campaigns** - `campaign.update` and `campaign.resume` refuse a campaign whose email cannot be sent with error code 32, and an integration that waits for `Sent` should also treat `Failed` as final (#3945)
- **Deleting campaigns** - `campaigns.delete` skips a campaign that is sending and still answers success. Pause the campaign first, or wait until it finishes (#3791)
- **SMS tracking links** - Tracking codes are now five characters. A redirect rule at your CDN that checks the code's length must accept the new length before you send an SMS campaign after the upgrade (#3935)
- **Keitaro figures** - Conversions and revenue count the `sale` status only, so existing campaigns show lower figures than before. Use a segment rule on `status` to match leads or custom statuses (#3925)
- **Email gateway senders** - Check any wildcard lines in the forbidden From addresses list (staff Settings > Preferences). A gateway send from a matching address is refused after the upgrade with `Code 45` over the API or `550 5.7.1` on the SMTP relay (#3623)
- **SMTP relay envelopes** - A client that relies on header `To` or `Cc` addresses that are missing from its SMTP envelope stops reaching them after the upgrade (#1314)
- **Gateway hard bounces** - A new email gateway hard bounce suppresses the address for every account, and only an administrator can remove the entry (#3946)
- **Tracking values** - Values such as "yes", "on" and "enabled" for open and click tracking now turn tracking on. Send `false` or `0` to turn it off (#3950)
- **Abuse protection** - The abuse protection plug-ins now disable accounts themselves, so a disabled account may have been suspended by Octeth rather than by an integration. Upgraded installations keep their plug-in settings, and the staff dashboard offers the new defaults (#3085)
- **Latest updates** - The staff top bar requests product news from my.octeth.com with the installation's product version. Set `ADMIN_NEWS_FEED_ENABLED=false` in `.oempro_env` to turn it off (#3809)
- **Journey waits** - Throttled journey emails now wait up to `JOURNEY_ACTION_THROTTLE_MAX_WAIT_SECONDS` (one day) and held ones retry every `JOURNEY_ACTION_HOLD_SNOOZE_SECONDS` (one hour) for up to `JOURNEY_ACTION_HOLD_MAX_WAIT_SECONDS` (seven days) instead of failing (#3944, #3951)
- **New settings** - The upgrade adds `ADMIN_NEWS_FEED_ENABLED`, `ADMIN_NEWS_FEED_URL`, `EMAIL_VERIFICATION_API_URL`, `EMAIL_VERIFICATION_RESULTS_RETENTION_DAYS`, the three journey wait settings, `RABBITMQ_POLL_QUEUE_STALL_SECONDS`, `SEGMENT_COUNT_INLINE_TIMEOUT`, `SMS_TEST_LIMITS_ENABLED`, `SMS_TEST_REQUIRE_VERIFIED_NUMBER` and `SUBSCRIBE_MAX_LISTS_PER_REQUEST` to `.oempro_env`, each at its default. See the [configuration reference](/v6.0.6/getting-started/octeth-configuration)
- **Database** - The upgrade adds the email verification, SMS link code, gateway tag statistics, journey postback and account suspension tables and columns. Gateway tag statistics switch to the daily summary after its first nightly run
- **Other API changes** - See [API behavior changes in v6.0.6](/v6.0.6/api-reference/behavior-changes) for the full list and an upgrade checklist.

### Deprecations

None

## v6.0.5

### Release Summary

Octeth v6.0.5 lets an account owner invite team members with their own sign-in and a role, keeps an audit log of every sign-in and change on each account, gives AI assistants the tools to manage lists, subscribers, segments, campaigns, journeys and SMS, and makes campaign editing in the new interface faster with merge tag menus, saved segments and a pre-filled sender. It also requires encryption before sign-in on the email gateway's SMTP submission ports. This release changes how the API and the SMTP relay answer some requests, so read the Upgrade Notes and the [API behavior changes in v6.0.5](/v6.0.5/api-reference/behavior-changes) before upgrading an installation that other systems call.

### New Features

- **Team members** - An account owner can invite people to the account. Each person signs in with their own email address, password and two-factor authentication, can switch between the accounts they belong to, and works under one of five roles: Owner, Admin, Manager, Author or Viewer. The owner can require two-factor authentication from every member, and administrators set the number of seats and the two-factor requirement per user group and can suspend or remove a member. See [Team Members](/v6.0.5/new-user-interface/team-members) (#3686)
- **Account audit log** - Every account keeps a log of sign-ins and changes, with the person or API key that made each one, the outcome, the IP address and the browser. The owner and Admin members read it in the new interface, and entries older than one year are removed (#3691)
- **More tools for AI assistants** - The built-in AI assistant connector can now administer lists and custom fields, look up, tag and delete subscribers, copy and delete segments, report on and copy email campaigns, clone and bulk-enrol journeys, and create and send SMS campaigns. Every delete asks for confirmation, and SMS sends count against their own daily and per-send limits, separate from email. See [AI Assistants](/v6.0.5/new-user-interface/ai-assistants) (#3777)
- **SMS send speed and quiet hours** - Senders can set how many messages per minute an SMS campaign sends and the hours it stays quiet, and change both while the campaign is sending (#3795)
- **Archived delivery servers** - Administrators can archive a delivery server they no longer use and restore it later with its settings. An archived server is hidden from every picker and never used for sending (#872)
- **Support form in the new interface** - Contact support links open the operator's help desk when one is configured, or an in-app form that emails the support address. The Documentation link follows a new setting (#3316)
- **Suppression list export** - The suppression list screens of the new interface download the list as CSV, with the current search and filter applied (#3182)

### Enhancements

- **Merge tags in every email editor** - The subject, preview text, HTML, plain-text and drag-and-drop editors have an Insert merge tag menu, and typing <code v-pre>{{</code> opens the tag list at the cursor (#3802, #3806)
- **Saved segments as campaign recipients** - The Recipients step can target one of a list's saved segments directly (#3803)
- **Pre-filled sender** - New campaigns, autoresponder emails and journey Send email steps suggest a sender from the last campaign, the list or the account default (#3804, #3815)
- **Edit a scheduled campaign** - A scheduled campaign has an Edit action on its report and in the Scheduled list, with a choice to keep the schedule or pause it first (#3816)
- **Journey Send email step** - The step explains that a journey email is an email template and offers to create one when none exists (#3817)
- **Larger starter text** - New drag-and-drop emails start with 20px body text (#3818)
- **Sender domain tracking defaults** - Administrators can set whether new sender domains of a user group start with open and click tracking on (#3608)
- **Untrusted account notices** - The administrator is notified when an account that cannot send yet tries the SMTP relay or signs up, not only when it uses the HTTP API (#3600)
- **Subscriber page texts** - The product name and the header, footer and logout URLs of the subscriber-facing pages are set in the staff Branding screen (#3583)
- **Campaign dispatch reliability** - A campaign is handed to the sending queue only once the queue confirms it received the message (#2591)

### Bug Fixes

- **Excluded recipients** - Pausing, resuming or cancelling a campaign no longer removes its excluded lists and segments, so a later send cannot reach excluded recipients. These actions also keep conversion tracking on (#3823, #3833, #3834, #3840)
- **Segment rules** - A "belongs to segment" audience rule now targets exactly the subscribers of that segment, also for segments built on open and click events and for randomized segments (#3810)
- **Campaign duplicates** - Duplicating a sent campaign opens the copy, and copies of campaigns built in the classic interface keep their recipients (#3801)
- **Schedule pickers** - The date and time pickers open in the campaign Send dialog (#3800)
- **Autoresponder sender** - An autoresponder email with no sender can be saved on a group that manages sender domains, a sender on a domain that is no longer verified is kept on save, and no warning is shown when the administrator sets the sender (#3824, #3835, #3836)
- **Keitaro events** - Conversions with long or non-Latin statuses and postbacks with a time far in the future are recorded correctly (#3728, #3729)
- **API playground for team members** - The API reference playground offers a team member only the API keys they can use (#3776)
- **Billing default** - The new interface's billing feature is off unless it is turned on (#2912)

### Security Patches

- **SMTP relay encryption** - On ports 587 and 2525 the email gateway's SMTP relay requires STARTTLS before a client signs in, and refuses sign-in, sender and recipient commands until the connection is encrypted. Port 25 is unchanged (#3601)
- **SMTP credentials** - New email gateway SMTP usernames and passwords are generated from a secure random source. Existing credentials keep working (#3772)
- **Team member credentials** - Team members see only the email gateway sender keys and SMTP passwords they created, and those stop working when the member loses access (#3768)
- **`journey.action.subscribers`** - The sort field, sort direction and filter operator are validated for every caller before the query runs (#3790)
- **Global custom fields** - The `global.customfield*` commands check the sub-administrator's Custom Fields privilege in every configuration (#3570)
- **Client IP addresses** - Error reports, SMS click tracking and the classic interface use the client address resolved through the trusted proxy list, not a forwarded header (#2547)

### Upgrade Notes

- **SMTP clients on port 587** - On installations whose inbound SMTP server has a TLS certificate, a client that signs in on port 587 or 2525 without STARTTLS is refused with `530 5.7.0`. Turn on STARTTLS in the client before upgrading. Setting `"TLSRequiredPorts": []` in the inbound SMTP server configuration restores the old behaviour, which is not recommended (#3601)
- **Sub-administrator keys** - With `ADMIN_API_ENFORCE_PRIVILEGES` off, a sub-administrator without the Custom Fields privilege now receives error `99999` from the `global.customfield*` commands. Grant the privilege or use another key (#3570)
- **AI assistants and SMS** - Existing AI agent keys with the send permission can send SMS after the upgrade, and the new SMS limits start at 0, which means no limit. Set the SMS limits on each user group right after upgrading if assistants must not text without a cap (#3783)
- **SMS default send rate** - If the SMS Default send rate per minute setting is not 0, new SMS campaigns are now paced at it, as the setting always described (#3795)
- **Rebranding page** - The classic admin Rebranding page now redirects to the Subscriber pages section of the staff Branding screen, and saving through the old form is refused (#3583)
- **Older SMTP passwords** - We recommend resetting the passwords of email gateway SMTP credentials created before this release, and rotating an account's gateway credentials if a team member with the Admin role was removed before it (#3768, #3772)
- **New settings** - The upgrade adds `AUDIT_LOG_RETENTION_DAYS=365` and an empty `UI_BRAND_DOCS_URL` to `.oempro_env`. Both match the previous behaviour
- **Database** - The upgrade adds the team member, audit log, AI agent SMS limit and delivery server archive tables and columns.
- **Other API changes** - See [API behavior changes in v6.0.5](/v6.0.5/api-reference/behavior-changes) for the full list and an upgrade checklist.

### Deprecations

None

## v6.0.4

### Release Summary

Octeth v6.0.4 connects SMS campaigns to the Keitaro tracker, lets users send a test SMS to their own verified numbers, adds an API reference with a live playground to the new interface, and tightens account, session and API security in several places. This release changes how the API answers some requests, so read the Upgrade Notes and the [API behavior changes in v6.0.4](/v6.0.4/api-reference/behavior-changes) before upgrading an installation that other systems call.

### New Features

- **Keitaro for SMS campaigns** - Each account can connect its own Keitaro tracker. A link with the <code v-pre>{{ SMS:TrackingCode }}</code> tag carries each recipient's own code, and the campaign report shows Keitaro clicks, conversions, conversion statuses and revenue per campaign and per link. Segments can target contacts who clicked or converted in Keitaro, optionally by conversion status. See [Keitaro for SMS Campaigns](/v6.0.4/new-user-interface/sms-keitaro) (#3720)
- **Test sends for SMS campaigns** - The SMS composer has a Send a test button that shows the message as it will arrive and its price, then sends one copy to a number the user verified with a six-digit code. Each account can keep up to five test numbers, and administrators set the daily test limit and the time between tests in the SMS settings. See [Sending a test](/v6.0.4/new-user-interface/sms-campaigns#sending-a-test) (#3734)
- **API reference and playground** - The API page of the new interface lists every command a user API key can call, with its parameters and examples, and sends real requests with the user's own key. Commands that only read data run in one click, and commands that change data ask for the command name first (#3236)
- **Abuse lookup for the email gateway** - Gateway messages carry a signed abuse identifier, so staff can trace a forwarded abuse report to the sending account, and an administrator can turn off link tracking redirects for one account (#3086)

### Enhancements

- **Campaigns pause during upgrades** - The upgrade offers to pause campaigns that are sending, waits for their current batches, and resumes exactly those campaigns when it finishes (#2995)
- **Journey enrollees per campaign** - A campaign can include, exclude or follow each list's setting for contacts who are in a journey, and multi-list campaigns now apply each list's setting to that list only (#3251)
- **Tracking links on sender domains without a tracking record** - Campaigns sent from a sender domain whose verified records do not include the tracking host now put their links on the fallback tracking host, so every link resolves. The new interface warns about such domains, and the upgrade check lists them (#3657, #3658)
- **Suppression dates** - The new interface shows when each address was added to a suppression list (#3658)
- **Subscriber activity** - A subscriber's Activity tab lists campaign sends and hard and soft bounces (#3675)
- **SMS composer** - The merge tag picker is grouped and works before a list is chosen, saved drafts show links as typed, a draft can be deleted from the composer, the sender ID list offers the gateway's numbers and its default, one-time codes are entered in one box per digit, and the composer explains that links with the tracking code tag are sent exactly as written (#3720, #3734)
- **Email gateway tag statistics** - Tag statistics and tag filters read from an index, so they stay fast as the gateway queue grows (#2267)
- **Salt rotation** - Operators can rotate each install salt on its own, and links that contain ids made with the previous salt keep working (#2922)

### Bug Fixes

- **Import wizard** - CSV files saved by Excel in Windows-1252 or UTF-16 are accepted instead of failing at the column step (#3685)
- **Soft-bounced subscribers** - They are shown as Active with a Soft bounce badge, included in segment browsing and exports, and receive journey emails and SMS, as campaigns already did (#3674)
- **Campaign recipients** - Saving the Recipients step no longer turns off server-to-server conversion tracking, and removing autoresponder enrollees no longer skips matches beyond the first 10,000 (#3251)
- **Upgrade and install checks** - A quoted admin API key in the configuration no longer causes a false authentication failure in the health checks (#3680)
- **New interface after an update** - Pages no longer fail to render when a compiled view was left owned by the wrong system user (#3683)

### Security Patches

- **API parameter shapes** - Every API command refuses an array or object sent for a parameter that takes a single value, before the request is authenticated (#2954)
- **Object ids** - API commands check ownership and act on the same plain numeric id, and ids written with an exponent, a decimal point or a sign are refused (#2957, #2996)
- **Sub-administrator scope** - `admin.email.get`, the admin email preview, `smssuppression.add` and `smssuppression.patterns.add` respect a sub-administrator's allowed user groups (#3512, #3561)
- **Remember me** - The classic user area remembers a browser with a random, server-side token that expires after 14 days and is revoked on sign-out, password change, enabling two-factor authentication and account deactivation (#3230)
- **Revoked sessions** - Signing out or revoking a session in the new interface also ends the session in the API and the classic user area, and switching between saved accounts no longer signs a revoked account back in (#3439)
- **Single sign-on** - SSO tokens can be used once, are valid for at most 300 seconds, and are checked against the server's clock (#3541)
- **Administrator password reminder** - The reminder gives the same answer for known and unknown addresses (#3437)
- **Stored secrets** - Settings pages, including plugin settings, no longer display stored API keys, passwords, secrets or webhook URLs. A kept SMTP password is only reused for the same host, port and username (#3440)

### Upgrade Notes

- **API requests with array values** - After the upgrade, a request that sends an array or object for a single-value parameter is refused with HTTP 400 and error code 100017. The upgrade adds `API_SCALAR_PARAMETER_CHECK=enforce` to `.oempro_env`. If an integration cannot be corrected first, set `API_SCALAR_PARAMETER_CHECK=log` in `.oempro_env` before upgrading: requests then go through and each one is logged (#2954)
- **SMS test sends through the API** - `smscampaign.test` now sends only to numbers the account has verified with `sms.testnumber.add` and `sms.testnumber.verify`, at most 10 tests a day and 30 seconds apart by default. There is no setting that restores the old behaviour. The test-number commands arrive with this release, so after upgrading, verify the numbers an integration sends tests to before its next test (#3734)
- **Single sign-on brokers** - Each SSO token now works once, and `ValidForSeconds` above 300 is refused. A broker that reused a token or created long-lived tokens must create one token per sign-in (#3541)
- **Remember me** - Users of the classic user area are asked to sign in again once after the upgrade, because existing remember-me cookies are replaced (#3230)
- **Journeys and soft bounces** - Journey email and SMS actions now include soft-bounced subscribers, the same as campaigns (#3674)
- **Email gateway tag migration** - The upgrade copies existing email gateway tags into a new index table. On installations with a large gateway queue, the database migration step takes longer than usual (#2267)
- **Retired file** - The unused ClickBank server-to-server postback address now answers 404. Run `./cli/octeth.sh upgrade:remove-retired-files` after the upgrade to remove its file (#3590)
- **Other API changes** - Revoked sessions, plain numeric ids, sub-administrator scope, the administrator password reminder and Keitaro segment rules each change an API answer. See [API behavior changes in v6.0.4](/v6.0.4/api-reference/behavior-changes) for the full list.

### Deprecations

None

## v6.0.3

### Release Summary

Octeth v6.0.3 corrects the v6.0.2 download. The v6.0.2 package was missing seven files of the new user interface, so on installations upgraded or installed from it the Connected AI assistants pages showed an error and AI assistants could not connect. v6.0.3 contains those files and everything in v6.0.2, including its security fix, and also fixes uploading a CSV file in the import wizard. Installations on v6.0.2 or earlier should upgrade to v6.0.3.

### New Features

None

### Enhancements

None

### Bug Fixes

- **AI assistant connector pages** - The release package contains the views of the AI assistant connector again. On installations of the v6.0.2 package, the staff AI assistants page and the customer [Connected AI assistants](/v6.0.3/new-user-interface/ai-assistants) page showed an error, connecting an assistant could not show its sign-in and approval screen, and the interface's view cache could not be built (#3678)
- **Import wizard** - Choosing Upload CSV file and picking a file now enables Next, so a file import can continue to field mapping. Paste CSV was not affected (#3676)

### Security Patches

None. v6.0.3 includes every security fix of v6.0.2, including the patched container image for CVE-2026-109618 and CVE-2026-109619. Installations on v6.0.1 or earlier get it by upgrading straight to v6.0.3.

### Upgrade Notes

- **Upgrading from v6.0.1 or earlier** - Read the [v6.0.2 Upgrade Notes](#v6-0-2) first. They all apply, because the upgrade to v6.0.3 makes every v6.0.2 change.
- **Upgrading from v6.0.2** - Nothing changes in `.oempro_env` apart from `PRODUCT_VERSION`, and there are no database changes. If you copied the missing AI assistant files onto your installation by hand, the upgrade writes the same files.

### Deprecations

None

## v6.0.2

### Release Summary

Octeth v6.0.2 is a security release. It fixes a critical PHP remote code execution vulnerability that is being exploited in the wild (CVE-2026-109618 and CVE-2026-109619) by moving every installation to a new container image with patched PHP and web server packages. Installations remain exposed until they upgrade, so upgrade promptly.

The release also adds a built-in connector for AI assistants such as Claude and ChatGPT, sender screening for signups, imports and campaigns, and moves most of the admin area into the staff area of the new user interface. Several changes alter behavior on upgrade, including sign-in rate limiting, a stricter SMTP encryption rule and the new user interface becoming permanent. Read the Upgrade Notes below and the [API Behavior Changes](/v6.0.2/api-reference/behavior-changes) page before upgrading.

### New Features

- **AI assistant connector** - Customers connect Claude, ChatGPT and other AI assistants that support remote connectors to their account with one URL and their normal sign-in, and manage or revoke each connection on a Connected AI assistants page. Operators can limit which assistant sites may connect. See [Connect Claude or ChatGPT](/v6.0.2/new-user-interface/ai-assistants) (#3369, #3372, #3393)
- **AI agent keys with scopes and budgets** - Each connected assistant or agent key is limited to the read, write or send access the customer grants, to per-key budgets, and to the AI agent access policy of the customer's user group, with a confirm step for large sends (#3373, #3374, #3390)
- **Email gateway for AI agents** - Agent keys can send through the email gateway, add and verify sending domains, read events and manage event webhooks without ever holding a sender key (#3320)
- **Operator AI assistants** - Staff can connect their own assistant to review a risk digest of the accounts that need attention, act on a user through confirmed and logged actions, and get guided help setting up delivery servers, user groups and bounce mailboxes (#3378, #3387, #3406)
- **Sender screening** - New accounts, finished list imports and campaign sends are screened with fixed rules and fed into the risk digest. Each user group chooses per point whether results are off, only flagged, or held for review (#3392, #3401)
- **Staff Users and User groups screens** - The new user interface's staff area lists, searches, filters, creates and edits user accounts and user groups, with bulk actions, account activity, limits, messages, sign-in as the user, and containment controls that disable gateway keys, moderate sender domains and end sessions (#3442, #3486, #3087)
- **Staff dashboard** - An admin dashboard in the new user interface shows setup status, sender domain health, top senders and the campaigns waiting for approval, which staff can preview, approve or reject with a message to the owner (#3504, #3500, #3501)
- **Staff area replaces the legacy admin pages** - Your profile, System, Security, Logs, Sub-admins, the Campaigns, Sender domains and List freshness reports, the SMS campaigns, inbound, suppression and settings screens, Preferences, Default opt-in email, S2S postback, Single sign-on, Delivery servers, SMS gateways, Integrations, Plugins, Bounce processing, Email suppression, Email delivery, Delivery routes, Segment routing and Global custom fields now live in the staff area. The old admin addresses redirect to them (#3514, #3517, #3521, #3522, #3525, #3527, #3528, #3529, #3533, #3534, #3537, #3538, #3539, #3540, #3550, #3551, #3552, #3553, #3558, #3559, #3560, #3568, #3571, #3579, #3580, #3581)
- **Staff Subscriber search with a domain search** - Staff can find subscribers across every account by address or by email domain (#3496)
- **Staff Branding screen** - Administrators with full access change the new user interface's name, logos, colors, links and email sender name from the staff area with no restart, and can switch individual features on or off. See [Branding from the Staff Area](/v6.0.2/new-user-interface/staff-branding) (#3576, #3300)
- **Staff password reset and two-factor recovery** - Staff reset a forgotten password and recover from a lost authenticator in the new user interface, and every administrator and sub-administrator manages their own two-factor authentication (#3584, #3566)
- **Fallback tracking host** - A new `TRACKING_FALLBACK_DOMAIN` setting gives journey and email gateway links a neutral host when a send has no sender domain tracking host of its own, so links never carry the application's hostname (#3308)
- **Suppression date added** - Each suppression entry records when it was added. Entries that existed before the upgrade show the date as unknown (#3178)
- **Install and upgrade with an AI agent** - An installation can be installed or upgraded by an AI coding agent following published instructions, with a dry run that reports what the upgrade will change (#3319)

### Enhancements

- **Tracking host report before upgrading** - The upgrade lists the sender domains whose journey and email gateway links will move to a fallback host before it stops any service, and asks to continue. See [Upgrading Octeth](/v6.0.2/getting-started/upgrading-octeth#journey-and-email-gateway-tracking-hosts) (#3309)
- **Missing tracking record warning** - A verified sender domain whose DNS records give it no tracking host now shows a warning (#3310)
- **Send engine scale kept across restarts** - The send engine replica count is stored in `SENDENGINE_REPLICAS`, so restarts and upgrades no longer drop a scaled installation back to one send engine (#3305)
- **Clearer installation errors for a loopback application host** - The installer and the health check explain when the `APP_URL` host resolves to the server itself and how to fix it (#3096)
- **Untag by filter at any size** - Removing a tag from a filtered audience runs in batches with flat memory use, however large the audience (#2261)
- **User and user group API additions** - `users.get` gains combinable filters and keyword search, user group commands gain the settings the new editor needs, and deleting a user group can move its users to a chosen group (#3444, #3481, #3482, #3445)
- **Configuration reference** - The example environment file lists every setting Octeth reads, with its default (#3154, #3352)

### Bug Fixes

- **Segment routing** - Global segments with grouped rules route the same subscribers at send time as their count shows, and a recipient matching several segments goes through the first one that has a delivery server for the account's user group (#3573, #3572)
- **SMS sending** - Fresh installations no longer block every SMS campaign, an SMS rate limit of `0` blocks sending as intended, campaigns use every short link domain of their gateway, short link domains must be plain hostnames, and Xeebi reports keep the specific reason a number was rejected (#3379, #3416, #3371, #3421, #3380)
- **SMS merge tags** - The v6.0.0 single-brace SMS merge tags render again alongside the email syntax (#3294)
- **Tracking links** - Journey and email gateway links use a sender domain's verified tracking host again when its records are in the campaign form, and links on the fallback host no longer return 404 (#3307, #3315)
- **Recurring campaigns** - The nightly queue cleanup no longer drops the queue of a recurring campaign copy that is still sending, and each copy shows its own creation time (#3631)
- **Visitor IP address** - Installations without Cloudflare record each visitor's own address again instead of an internal proxy address (#3353)
- **Email content and opt-in** - The confirmation link is checked on every opt-in email update, the list Create screen accepts the <code v-pre>{{ Link:Confirm }}</code> link, remote content is personalized for each subscriber, and S2S click links use the configured tracking parameter name (#3544, #3610, #573, #3542)
- **Inbound SMTP relay** - The greeting uses the gateway's SMTP host name, a blocked account is told why authentication failed, and the client address of each connection is tracked correctly (#3313, #3599, #3603, #3604)
- **Accounts and user groups** - A subscription plan keeps exactly one default user group, closing an account keeps its other email addresses, deleting a duplicated user group deletes its theme, and "US & Canada" time zones and journey names with special characters are stored and shown correctly (#3181, #3468, #3391, #3360, #3417)
- **Legacy admin sender domains** - Blocked domains show as awaiting approval with a Verify action, and the approval hint and health report describe the actions that exist (#3297, #3299, #3298)
- **Password reminders** - The legacy user forgot-password page and online store user cleanup work again (#3436)
- **Suppression lists** - Pagination stays on the selected list, and clearing the SMS suppression cache in the user area affects only that account (#3425, #3206)
- **Installation** - The installer works under a strict file creation mask, a session lifetime of `0` falls back to 30 days, and retired help links point to the documentation site (#3312, #3152, #3296)
- **New user interface** - Sign-in checkboxes show their check mark and focus ring, the signup password hint matches the 8-character rule, the import wizard maps columns by header name and explains an invalid mapping, declined plan changes no longer leave open invoices, staff can void an invoice, and a locked sign-in now says so with the wait time instead of "Incorrect email or password" (#3140, #3614, #3613, #3244, #3438)

### Security Patches

- **Critical PHP remote code execution fixed (CVE-2026-109618, CVE-2026-109619)** - The PHP runtimes and web server in every Octeth container are patched against an unauthenticated remote code execution vulnerability that is being exploited in the wild, the unused PHP upload progress feature is turned off, and Node.js moves to version 24. The fix ships in the new `octeth/oempro:v6.0.2` container image, so installations remain exposed until they upgrade (#3660)
- **Campaign audiences are limited to the account's own lists and segments.** `Campaign.Update` refuses a recipient rule that names another account's list or segment, and queue generation refuses one stored before the fix, so an account can no longer send its campaign to another account's subscribers. See [API Behavior Changes](/v6.0.2/api-reference/behavior-changes#campaigns) (#3383)
- **Remote content follows only checked redirects.** Remote content tags, URL imports, embedded images and list integrations check every redirect and refuse one that leads to a private, loopback or link-local address, so a public URL can no longer redirect Octeth into its own network. See [API Behavior Changes](/v6.0.2/api-reference/behavior-changes#every-redirect-is-checked-before-octeth-follows-it) (#3385)
- **Campaign approval can no longer be skipped.** Only an administrator can release a campaign from Pending Approval. An `Untrusted` account's campaign is held on every path that arms it to send, including scheduling, resuming and re-sending, and changing a campaign's content, sender, audience or attachments after approval holds it again (#3399)
- **A deleted user's email gateway credentials stop working.** Deleting a user now deletes their SMTP credentials and API keys, along with their lists, subscriber tables and segments. Before, the deleted user's SMTP login still sent email (#3389)
- **Sign-in brute-force protection** - User, administrator and subscriber sign-ins and password reminders are refused for 15 minutes after repeated failures for one name or one client address, and `User.Login` and `Admin.Login` answer `ErrorCode 429` while locked. See the Upgrade Notes (#2986)
- **SMTP never falls back to plaintext** - When a relay is set to TLS and STARTTLS is refused or fails, the connection now fails before any credentials or mail are sent (#3228)
- **Revoked sessions are enforced** - Revoking a session or changing the password in the new user interface signs the other browsers out of the interface (#3354)
- **Staff sign-in applies Authorized IP Addresses** - Staff sign-in through the new user interface is refused from an address outside the admin list (#3585)
- **Sub-administrator limits enforced** - Staff screens act as the signed-in administrator, privilege changes apply during the session, and `usergroup.*`, `campaign.approve`, `admin.user.session.end`, `admin.setup.status`, sub-admin and billing screens keep a sub-administrator to its user groups and privileges. A sub-administrator can no longer grant access it does not hold (#3443, #3453, #3452, #3454, #3480, #3499, #3467, #3513, #3525)
- **User search limited to profile fields** - `users.get` searches and sorts only by documented profile columns (#3444)
- **Password reset preference enforced everywhere** - Turning off password reset now also hides it in the new user interface and invalidates reset links already sent (#3549, #3605)
- **Forbidden From addresses enforced** - The administrator's forbidden From list now applies to the API, the new user interface and journeys at save time, and to every message right before it is sent (#3543, #3625)
- **Escaping fixes** - A reflected cross-site scripting issue on the global suppression list search and an unescaped address in the automated report form are fixed (#3415, #3619)
- **Stored passwords are no longer prefilled** - Admin, user and plugin settings pages no longer print stored passwords and client secrets into the page (#3272)
- **Data directory is no longer world-writable** - Logs, imports, exports and uploads in `data/` are no longer readable or writable by other local accounts. See [Upgrading Octeth](/v6.0.2/getting-started/upgrading-octeth#the-data-directory-is-no-longer-world-writable) (#2941)
- **Dependency updates** - Third-party libraries are updated to clear known vulnerability alerts (#3346, #3648)

### Upgrade Notes

- **Containers move to the `octeth/oempro:v6.0.2` image.** The upgrade rewrites the `image: octeth/oempro:` lines in `docker-compose.yml` and `docker-compose.mta.yml` to the new tag and downloads it, which is how the PHP security fix reaches your installation. A tag set in `docker-compose.override.yml` is not changed, so update it to `v6.0.2` yourself (#3660)
- **Sign-in and password reminder rate limiting is on after the upgrade.** 10 failures for one name, or 50 from one client address, within 15 minutes lock that name or address for 15 minutes, and a correct password is refused until the lock expires. Integrations that sign many people in from one server address may need a higher `LOGIN_THROTTLE_MAX_FAILURES_PER_IP`. Set `LOGIN_THROTTLE_ENABLED=false` in `.oempro_env` to turn it off. See [API Behavior Changes](/v6.0.2/api-reference/behavior-changes#login-and-password-reminders) (#2986)
- **The new user interface is always on.** `UI_ENABLED` is removed, and the upgrade deletes it from `.oempro_env`. On installations that had it off, `/user/`, `/ui/` and the AI assistant connector paths, along with the other paths of the new interface, become reachable from the internet, the interface uses more memory, and a failed interface build or migration now fails and rolls back the upgrade. See [Upgrading Octeth](/v6.0.2/getting-started/upgrading-octeth#the-new-user-interface-is-always-on) (#3494)
- **SMTP relays set to TLS must support STARTTLS.** A relay that refuses STARTTLS on its configured port used to receive credentials and mail unencrypted, and sends to it now fail. Run Send test email for each relay before upgrading, and enable STARTTLS on the relay or switch to SSL on port 465. See [API Behavior Changes](/v6.0.2/api-reference/behavior-changes#smtp-delivery) (#3228)
- **Untrusted accounts' approved campaigns are held once more.** Campaigns of `Untrusted` accounts approved before v6.0.2 have no record of which version was approved, so each returns to Pending Approval once when it next comes up to send. Administrators get one summary email listing them, not one email per campaign (#3399)
- **Campaign content screening is off after the upgrade.** v6.0.2 adds sender screening for signups, list imports and campaign sends. Signup and import screening only flag for review, and content screening is off for every user group until you set it to flag or hold on the user group page. See [API Behavior Changes](/v6.0.2/api-reference/behavior-changes#sender-screening) (#3392)
- **AI assistants are read-only until you allow more.** Every user group gets AI agent access set to read. Choose write or send, and the daily send and recipient caps, on each user group where customers should let an assistant change data or send. Back up `ui/storage/oauth-private.key` and `ui/storage/oauth-public.key`, because losing either disconnects every assistant. Set `MCP_ENABLED=false` in `.oempro_env` to turn the connector off. See [API Behavior Changes](/v6.0.2/api-reference/behavior-changes#ai-assistant-connector) (#3369, #3373)
- **Reverse proxies must forward the connector paths.** If you run your own proxy or CDN with path rules in front of Octeth, forward `/mcp`, `/oauth/`, `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`, or AI assistants cannot connect (#3369)
- **Clean up after earlier deletions.** Run `./cli/octeth.sh users:orphans` to list lists, segments, subscriber tables and themes that deleted users and user groups left behind. It deletes nothing without `--delete --yes` (#3389, #3391)
- **Email Gateway SMTP host** - The upgrade adds `EMAILGATEWAY_SMTP_HOST=smtp.example.com` to `.oempro_env` when it is missing. Until you set your real SMTP host there, the user area and `emailgateway.getsmtps` show `smtp.example.com` instead of the previous built-in default. After setting it, run `./cli/octeth.sh smtp:sync-config` so the inbound SMTP server's greeting uses the same name. The upgrade also removes the product name from that greeting (#3313)
- **Legacy admin pages are removed.** The admin pages listed under New Features now redirect to the staff area, and a form posted to an old address is refused without changing anything. The user payment history tab and invoice editor are not carried over. Plugins that added fields or actions to the old user page must move to the new user page extension points. See [API Behavior Changes](/v6.0.2/api-reference/behavior-changes#admin-area) (#3450, #3485)
- **Some admin commands check privileges even when enforcement is off.** The sub-admin, report, sender domain health, single sign-on, delivery server, SMS gateway, plugin and email suppression commands now check their own privilege regardless of `ADMIN_API_ENFORCE_PRIVILEGES` (#3525, #3528, #3529, #3527, #3540, #3550, #3551, #3553, #3559)
- **Google Postmaster is removed.** Google retired the Postmaster Tools API, so the upgrade removes the integration and deletes its stored metrics, its Google connection and the sender IP list entered for it. The `postmaster.*` commands answer an error, and the `GOOGLE_POSTMASTER_*` lines left in `.oempro_env` can be deleted. Revoke Octeth's access in your Google account if you no longer need it. See [API Behavior Changes](/v6.0.2/api-reference/behavior-changes#google-postmaster) (#3318)
- **Visitor IP addresses change on installations without Cloudflare.** Visitors now resolve to their own address instead of `192.168.99.100`. If you added `192.168.99.100` to an IP allow-list as a workaround, replace it with your real addresses. Addresses recorded before the upgrade are not corrected. See [API Behavior Changes](/v6.0.2/api-reference/behavior-changes#client-ip) (#3353)
- **Segment routing can move recipients to a different delivery server.** Installations with grouped or overlapping global segment rules can see recipients routed differently, because grouped rules are now evaluated as the segment count shows and the first matching segment wins. See [API Behavior Changes](/v6.0.2/api-reference/behavior-changes#global-segments-which-segment-routes-a-recipient) (#3573, #3572)
- **SMS rate limits are repaired.** The upgrade turns SMS limits that were seeded as `0` into unlimited, so a user group you blocked by setting every period except Minute to `0` becomes unlimited. Set its limits again after upgrading, with Minute set to `0` as well. A limit of `0` now blocks every send. See [API Behavior Changes](/v6.0.2/api-reference/behavior-changes#sms-rate-limits) (#3379, #3416)
- **Forbidden From addresses are enforced.** If the administrator's forbidden From list is not empty, API calls, the new user interface and journeys refuse a listed From address, and a campaign whose From is listed pauses before sending. Installations with an empty list see no change. See [API Behavior Changes](/v6.0.2/api-reference/behavior-changes#forbidden-from-addresses) (#3543)
- **Default user groups per plan are deduplicated.** If a subscription plan had more than one default user group, the upgrade keeps the one with the lowest ID and logs the others. Check each affected plan's default on the staff User groups screen (#3181)
- **Time zones reset by an earlier bug must be set again.** Users whose "US & Canada" time zone was reset to Hawaii by an admin save need it set again. The upgrade repairs only values that are still stored encoded (#3360)
- **File permissions in `data/` change.** The upgrade gives `data/` to the web server group and removes world-writable modes. Anything outside Octeth that writes into `data/` needs the `www-data` group (#2941)
- **Staff branding overrides `.oempro_env`.** A value saved on the staff Branding screen wins over the matching `UI_BRAND_*` setting until it is reset there. Uploaded logos live in `ui/storage/`, so include it in backups (#3576)
- **Large bounce tables extend the upgrade.** The upgrade adds an index to the bounce statistics table without stopping sending or reporting, which takes several extra minutes on installations with tens of millions of bounce records (#3501)
- **Behavior changes for API integrations.** Many changes in this release can be observed by an existing integration. The [API Behavior Changes](/v6.0.2/api-reference/behavior-changes) page lists every one, with an [upgrade checklist](/v6.0.2/api-reference/behavior-changes#upgrade-checklist).

### Deprecations

- **Single-brace SMS merge tags** - The v6.0.0 `{CustomField7}` form renders again but is deprecated. Move SMS content to <code v-pre>{{ Subscriber:CustomField7 }}</code> when convenient (#3294)
- **`postmaster.*` API commands** - The commands remain registered and answer an error in this release, and will be deleted in a later release (#3318)

## v6.0.1

### Release Summary

Octeth v6.0.1 brings bulk SMS campaigns to the new user interface, adds Xeebi as an SMS gateway, and gives administrators a sender domain health report and stronger controls over email gateway sending. It also applies the user-area IP restriction everywhere a user signs in, closes several cross-account access gaps, and moves Octeth to a new container image built for both amd64 and arm64.

Several changes alter behavior on upgrade: email gateway and journey sending now requires accounts marked Trusted, a malformed `.oempro_env` now stops Octeth instead of running on defaults, and malformed segment rules and old SMS merge tags are refused. Read the Upgrade Notes below and the [API behavior changes page](/v6.0.1/api-reference/behavior-changes) before upgrading.

### New Features

- **Bulk SMS campaigns in the new user interface** - Create, cost, test, send and schedule SMS campaigns from the new interface, with a campaign browser, a composer that shows the price before anything is sent, a delivery report with link clicks, and an account-wide replies inbox. The cost estimate must be complete and current before a campaign can be sent, so a client is never charged for a message they did not price (#2742, #3016, #3053)
- **Phone-only contacts in the new user interface** - Contacts that have a phone number but no email address show only the fields that apply to them, are suppressed on the SMS list, show their SMS history on the activity tab, can be found by the number as it is displayed, and are exported without a placeholder email address (#3043)
- **SMS activity in the segment rule builder** - Segments, the subscriber filter and campaign recipients can target contacts by SMS sent, delivered, failed, clicked, replied or opted out, for one SMS campaign or any SMS, with an optional time window or count (#3055)
- **SMS merge tags with the email syntax** - SMS messages use the same merge tags as email, such as <code v-pre>{{ Subscriber:FirstName | "there" }}</code>, with autocomplete in the message box. Messages are rendered as plain text, so names with apostrophes arrive intact (#3057)
- **Xeebi SMS gateway** - Xeebi is available as an SMS gateway, with delivery reports, inbound replies and automatic opt-out handling. Several gateways can share one Xeebi account, each with its own sender numbers and short link domain, and every delivery report and reply still reaches the gateway that sent the message (#2744, #3279)
- **Signed license keys and the Community Edition** - Octeth reads its edition and limits from a signed license key, pasted on **Settings > License** or set in `LICENSE_KEY`. License keys are issued from the client area at my.octeth.com. Without a valid key, an installation runs as the Community Edition, with one user account and 10,000 active subscribers. See the Upgrade Notes (#3049, #3274, #3276)
- **Sender domain health report** - A new admin report lists every sender domain across all accounts with the result of its latest DNS check for each record, why a domain is waiting for approval (new, or demoted after a DNS change), and a **Re-check now** action (#3066)
- **Clone a delivery server** - The admin delivery server page has a Clone button that copies every setting, including the stored SMTP password, without the password ever leaving the server (#3243)
- **DNS records as a zone file** - The sender domain DNS tab and the add-domain wizard can copy or download every DNS record as a zone file that DNS providers such as Cloudflare can import (#3239)
- **MTA feedback silence alert** - The email gateway queue monitor alerts when sends continue but delivery and bounce reports from the mail server stop arriving, so bounce and complaint protections are never silently blind. The same signal is published on `/metrics` and shown on the admin Bounce Processing page (#3084)
- **Operator webhooks in the new user interface** - Staff can set one URL that receives signed events when a user signs up and when a subscription is activated, changes plan, is canceled, goes past due or is suspended. It is off until a URL is set (#3067)
- **Tracking domain certificate check** - Octeth probes the certificate of each custom tracking domain in the background, warns the domain owner on the sender domain screens, and reports failures in `system.health.check` (#2972)
- **Subscriber website events API** - The new `subscriber.events` command returns one subscriber's website tracking events page by page, with a total count (#2232)
- **Staff billing tools in the new user interface** - A Transactions page lists every payment across customers with filters and per-currency totals, billing tables show the customer's identity, and staff can mark a refund of unknown outcome as failed (#3069, #3068, #3141)

### Enhancements

- **Octeth containers run a new image, built for amd64 and arm64** - Fresh installations and upgrades move the five Octeth containers and the send engine from `octeth/oempro:v5.7.4` to `octeth/oempro:v6.0.1`. Each container now runs its startup script from the installed release, so startup changes reach your installation on upgrade (#3165, #3166)
- **Case-insensitive `ResponseFormat`, opt-in** - New `API_RESPONSEFORMAT_CASE_INSENSITIVE` setting (default `false`). When enabled, the API matches `ResponseFormat` case-insensitively, so `ResponseFormat=xml` returns XML instead of being silently answered with JSON. It is off by default because enabling it changes the body and `Content-Type` for callers that currently send lowercase `xml` (#2684)
- **Group headers and footers on email gateway sends** - A new user group option adds the group's header and footer to email sent through the email gateway API and SMTP relay. It is off for every group until an administrator turns it on (#3246)
- **One unsubscribe link per email** - Headers and footers can wrap their unsubscribe link in <code v-pre>{{#unless_unsubscribe}}...{{/unless_unsubscribe}}</code>, so it is shown only when the email has no unsubscribe link of its own (#3248)
- **A/B variation filter on recipient activity** - `campaign.recipients.activity.get` can filter by A/B variation, and every row names the variation the recipient received (#2235)
- **Credit returned for undelivered transactional email** - A transactional or autoresponder email that fails before reaching any mail server returns the credit it reserved (#2689)
- **Remap Decision rules after a trigger list change** - When a journey's trigger list changes, the Journey Builder offers to point Decision custom-field rules at the matching fields of the new list, and `journey.update` accepts the same option (#2836)
- **Journey builder workflow** - The Steps tab opens after creating, editing or duplicating a journey, the trigger drawer has a Change trigger control, and bulk enroll and unenroll can select every matching subscriber (#3234, #3235, #3240)
- **Fairer journey processing** - A single high-volume journey can no longer take every journey worker, so other journeys keep moving (#1902)
- **Faster journeys and searches** - Due journey entries are claimed in batches, the user-area global search uses the email index and stops once it has enough results, and tag reads no longer run schema changes on every request (#3241, #758, #3002)
- **Large exports use constant memory** - Subscriber exports stream row by row, so exporting a very large list no longer exhausts worker memory (#2398)
- **Health check probes the login pages locally** - `system.health.check` checks the admin and user login pages from inside Octeth, so a CDN or firewall rule no longer reports a healthy installation as down (#2915)
- **New user interface branding** - Text colors on accent and primary fills, an Acceptable Use Policy link, a support link, and signed-out pages and error messages that never show the Octeth name on a white-labelled installation (#2917, #3242, #2905)
- **New user interface configuration** - The remaining configuration gaps of the new interface are closed, including authenticated SMTP for its own emails (#2852)
- **Send engine log level** - The send engine's log level can now be set on its own with `SENDENGINE_LOG_LEVEL` (#2688)

### Bug Fixes

- **Environment file writer** - The installer and the upgrade no longer write a trailing space after `.oempro_env` and `system/.env` values, and can now write values containing `|` or `\` (#3075)
- **Suppression scopes on every read** - The `Suppressed` flag, the Suppressed segment and export, `suppression.browse` and `suppression.stats` with a `ListID`, and the "suppression exist / not exist" segment rule now include account-wide and system-wide entries for addresses on the list, matching what a campaign send drops. The subscriber page no longer shows a contact as suppressed because of another account's entry. See [API Behavior Changes](/v6.0.1/api-reference/behavior-changes#suppression-reads-apply-the-same-scopes-as-a-campaign-send) (#2562)
- **Journey action order and cloned branches** - Saving a journey numbers its actions in one depth-first sequence across Decision branches instead of restarting in each branch, and all clone paths renumber the copy the same way. `journey.clone` now links copied branch actions to the clone's own Decision, so they run, where before they pointed at the source journey and were skipped (#2658)
- **Email gateway sending controls** - Disabling an account or deactivating a sender domain now stops gateway sending, including email already in the queue, and user group send limits and the daily email limit apply to gateway sends (#3079, #3078)
- **Failed imports are reported as failed** - An import that stops early now ends as Failed instead of Completed, and sends its final status webhook (#2587, #3122)
- **Failed queries are reported instead of empty pages** - Subscriber searches, recipient activity and several screens of the new interface now report a database failure as an error instead of showing an empty result (#2730, #2838, #3110)
- **Error messages shown in full** - The admin and user areas show the API's own error text instead of a bare error code or nothing at all (#2945)
- **Database outages report as unavailable** - When MySQL is unreachable, Octeth answers with HTTP 503 instead of 200, so load balancers and monitors see the outage (#3059)
- **Configuration file errors are caught** - A malformed line in `.oempro_env` no longer silently discards the whole file, and the environment validator no longer prints the offending value (#2968, #3151)
- **Disable Suppression Check applies to campaigns** - The account option now applies to campaign sends, as it already did for journeys and the email gateway (#3180)
- **Suppression search and scopes** - The Suppressed segment can be searched, and removing a suppression says which wider scope still suppresses the address (#3179, #3177)
- **Required custom fields** - Empty, whitespace-only and unselected values for a required custom field are rejected on signup and update (#2660)
- **Email content** - HTML content without a `<body>` tag now receives headers and footers, `email.update` accepts JSON `true` for tracking flags, and a campaign From address that can never be sent is refused (#3247, #3238, #3237)
- **Segment fixes** - Segment tag tables are created correctly on installations with a custom table prefix, and campaign event rules that can never match fail closed (#2641, #3028)
- **Custom field names** - A TAB in a custom field name is stored as a space, so exports keep their columns (#3198)
- **Journey history order** - The By-email view of journey history lists rows in tree order (#3058)
- **Bounce processing at volume** - Bounce webhook batches are published on one connection and accounting records are deduplicated (#3091, #3155)
- **Admin settings** - The sender and alert email addresses on the admin Account page are saved again, Save As on user groups no longer copies the default flag, and payment reports show the correct receivable total (#3225, #2828, #2825)
- **RSS blocks** - A malformed RSS feed is logged and repaired instead of rendering an empty block (#2703)
- **Upgrades and installation** - Workers and scheduled jobs wait until upgrade migrations finish, runtime files are kept out of the stale-file scan, the installer stops cleanly when its input closes, and the new user interface is recreated and verified when it is enabled after a disabled start (#3090, #3063, #2844, #2903)
- **New user interface** - Redirects stay on https behind TLS proxies, the client IP is resolved correctly, two-factor staff see a clear message on the new sign-in page, copy buttons report their real outcome, transactional statistics show unsubscribes and spam complaints, code editor fields no longer merge characters, the session lifetime setting cannot empty the interface's configuration, and the version shown matches the release (#2902, #3076, #2909, #3072, #3073, #3094, #2970, #3097)
- **SMS opt-out line** - With the opt-out line switched on, the new interface's SMS composer now requires its text before a campaign is saved, priced, sent or scheduled, instead of saying a blank line uses a default and then sending no opt-out line. The admin Bulk SMS settings now say quiet hours follow the campaign's timezone (#2742)
- **New user interface billing** - Staff refunds are stored and cumulative over-refunds are blocked, refunds made in the Stripe dashboard are recorded, past-due status is written before reconciliation, and the nightly billing meter skips disabled accounts (#3070, #3092, #3106, #2893)

### Security Patches

- **The user-area IP restriction applies everywhere a user signs in.** With Prevent user login from IP addresses not in the list enabled, the Authorized IP Addresses list is now checked on every user-area page, on `user.login` and user session API calls, and in the new user interface, not only on the login page. Calls authenticated with a user API key are not affected (#2942, #3229)
- **Administrator "remember me" sign-ins can be revoked** from Settings > Security, and a password change revokes them (#2942)
- **The email gateway and journeys send only for Trusted accounts by default**, and a sender domain that an administrator suspended or blocked can no longer be released by its owner (#3077)
- **Ownership checks on user-area reads and writes by id.** Subscriber writes check list ownership, suppression deletes and the remaining user-area reads are limited to the caller's own records, and import statistics are scoped to their owner (#3197, #3204, #3205, #3153)
- **Attachment downloads check ownership**, and new attachment files are stored under random names (#2939)
- **Outbound requests refuse internal destinations.** Remote content and integration URLs supplied by an account holder, and journey, gateway and alert webhooks, are refused when they resolve to a private, loopback or link-local address (#2940, #2953)
- **Stored SMTP passwords are no longer printed into admin edit pages** (#3265)
- **Credentials are removed from API responses.** User group, delivery server and admin user search responses, and single sign-on returned user data, no longer carry SMTP or delivery server credentials, and `user.current` no longer returns the two-factor recovery code (#2930, #2949)
- **<code v-pre>{{ User:&#42; }}</code> and <code v-pre>{{ List:&#42; }}</code> merge tags render only their documented profile fields**, so email and SMS content can no longer read account or list settings. See the Upgrade Notes (#3249)
- **Credentials are redacted from logs** in the application, the API logger and the new user interface, and the API log file is no longer readable by other users (#3052, #2955, #3051)
- **Account-supplied text is escaped in the new user interface's customer templates** (#2985)
- **The installer no longer prints secrets**, and can read the admin password from a file (#3074)
- **Application storage directories are no longer world-writable** (#2910)
- **Installations with a static TLS certificate record the real client address**, so IP allow-lists and consent records cannot be forged with a header (#3103)

### Upgrade Notes

- **Installs that were upgraded from v5.9.x to v6.0.0 pick up four missed changes to the new user interface on this upgrade.** Upgrades never rebuilt the container images that Octeth builds on the server, so the new user interface kept the startup script from the version that first built it. On those installs the v6.0.0 changes to that script never took effect: session encryption (#2895), quoting of the rendered configuration so a value with a space or a `#` no longer breaks it (#2904), `UI_DEBUG_CONSOLE_ENABLED` (#2894) and `UI_MODE` (#3003). The v6.0.1 upgrade rebuilds these images, and from then on the new user interface and HAProxy run their startup scripts straight from the installed release, so later changes need no rebuild. If the upgrade warns that the image rebuild failed, run `docker compose -f docker-compose.yml --env-file .oempro_env up -d --build oempro_ui haproxy` from the installation directory once the cause is fixed (#3102).
- **The new user interface reads the Stripo credentials from Admin > Settings > Integrations.** `UI_STRIPO_PLUGIN_ID` and `UI_STRIPO_SECRET_KEY` are no longer read, and `STRIPO_EMAIL_ID_SALT` is no longer used. If you set the two keys in v6.0.0 and left the Integrations settings empty, enter the same Plugin ID and Secret Key there, or the drag-and-drop builder shows as not configured. The new interface now sends Stripo the same `emailId` as the legacy builder, so images uploaded in the new interface since v6.0.0 no longer appear in the user's image library. Emails that already use them keep rendering. See [Upgrading Octeth](/v6.0.1/getting-started/upgrading-octeth#the-drag-and-drop-builder-in-the-new-interface-uses-the-integration-settings) (#3095).
- **The upgrade removes trailing whitespace that earlier installers and upgrades left after environment values.** It cleans `.oempro_env`, the other `.oempro_*_env` files and `system/.env`, backs each changed file up to `data/backups/env_whitespace_<timestamp>/` first, and lists the affected key names (never the values). No value changes as the application reads it, so passwords, salts, API keys and signed SMS links keep working. A file with an unbalanced double quote is left as is with a warning (#3075).
- **The upgrade now names the settings that change how your installation behaves.** When an upgrade adds a setting your `.oempro_env` did not have, and that setting switches something on, the upgrade lists it in a separate warning block with the value it writes and how to keep it off, both in `--dry-run` and in the real run. Without `--yes` it asks you to confirm before any container restarts, and answering no pauses so you can edit `.oempro_env` first. A run whose input is not a terminal cannot be asked, so it stops before anything changes (see the next note): pass `--yes` to accept the values in an unattended upgrade. Seven settings are marked today, all added as `true` to an installation that lacks them: `ADMIN_API_ENFORCE_PRIVILEGES`, `ADMIN_UPDATE_REQUIRE_CURRENT_PASSWORD`, `SYSTEM_HEALTH_CHECK_AUTH_REQUIRED`, `ADMIN_API_ENFORCE_ALLOWED_IP`, `SYSTEM_INTERNAL_SIGNATURE_REQUIRED` and `UI_ENABLED` (new in v5.9.6), and `USER_UPDATE_REQUIRE_CURRENT_PASSWORD` (new in v6.0.0). An installation upgrading straight from a version older than v5.9.6 gets all seven. To keep one off, add it to `.oempro_env` as `false` before upgrading: the upgrade never changes a setting that is already there, and a setting you added is not listed. See [Upgrading Octeth](/v6.0.1/getting-started/upgrading-octeth#the-upgrade-asks-before-turning-on-new-settings) (#2901).
- **Unattended upgrades without `--yes` now exit with code `3` instead of looking successful.** A pipeline that answered every prompt with `yes | ./cli/octeth.sh upgrade <zip>` used to accept the new settings at the confirmation prompt. It now stops with exit code `3` before Phase 2 when the upgrade would add one of them, because nobody read the list. An upgrade run without `--yes` and with closed input (for example from cron, CI or an AI agent) used to print "Upgrade cancelled" and exit `0` at the first prompt. It now exits `3` with a message to re-run with `--yes`, and the same applies to the active-campaign check. In both cases no service is stopped and no application or env file is written. Answering `n` still cancels with exit code `0`. Pass `--yes` in unattended upgrades. See [Exit Codes](/v6.0.1/getting-started/upgrading-octeth#exit-codes) (#3167).
- **The upgrade moves your Octeth image to the release's tag.** Step 6 now reads the `octeth/oempro` tag from the release's `docker-compose.yml` and rewrites only the `image: octeth/oempro:<tag>` lines in yours (and in `docker-compose.mta.yml` if present), logging the change, for example `octeth/oempro: v5.7.4 -> v6.0.1`. It used to look for an image named after the version you upgraded to, so an installation that skipped a release with a new image never left `v5.7.4`. Comments, other images and your other edits are kept. A tag set in `docker-compose.override.yml` is not changed, and the upgrade warns that it decides the tag. If the tag cannot be read or confirmed on Docker Hub, the upgrade keeps your current tag and warns. The new image is downloaded during the upgrade, and `--dry-run` shows the planned change. See [Upgrading Octeth](/v6.0.1/getting-started/upgrading-octeth#the-octeth-containers-move-to-a-new-image) (#3166).
- **Administrators who ticked "Remember me" sign in once more after the upgrade.** Existing remember-me cookies are not carried over: the remember-me cookie is now a token Octeth stores and can revoke from **Settings > Security**, and a cookie issued before the upgrade shows the login form once. See [API Behavior Changes](/v6.0.1/api-reference/behavior-changes#existing-remember-me-cookies-are-signed-out-once) (#2942).
- **If Prevent user login from IP addresses not in the list is enabled, users already signed in from an address outside Authorized IP Addresses are signed out on their next page load.** The list is now checked on every user-area page, not only on the login page. Behind a proxy, confirm `TRUSTED_PROXIES` first so Octeth compares the user's real address. See [Security Settings](/v6.0.1/using-octeth/administration/security#prevent-user-login-from-ip-addresses-not-in-the-list) (#2942).
- **New user interface: self-signup now needs a working mailer.** Installs on the default `UI_MAIL_MAILER=log`, or on any other mailer that does not send for real, stop showing the signup link and refuse `/user/register` with a neutral "not available" message, because a new account could never receive the email that activates it. To keep offering signup, set `UI_MAIL_MAILER=smtp`, `UI_MAIL_HOST`, `UI_MAIL_PORT` and, for any hosted relay, the new `UI_MAIL_USERNAME` and `UI_MAIL_PASSWORD`, then restart the interface container (`docker compose up -d --force-recreate oempro_ui`). No key is changed by the upgrade: every new key is appended empty or at its default. See [API Behavior Changes](/v6.0.1/api-reference/behavior-changes#self-signup-is-offered-only-while-the-interface-s-mailer-delivers) (#2852).
- **New user interface: tax is still zero.** `UI_BILLING_TAX_CALCULATOR` is new, but no tax calculation ships with Octeth. The key names a class implementing the interface's tax calculator contract and is an extension point only. Every invoice is still calculated with zero tax (#2852).
- **Email gateway and journey sending now requires accounts marked Trusted.** `EMAILGATEWAY_REQUIRE_TRUSTED` is new and defaults to `true`, both in the code and in the value the upgrade adds. After the upgrade, the email gateway API and journey email refuse to send for any account whose reputation level is not Trusted, so installs running gateway or journey customers as Untrusted stop their mail until an administrator marks each of those accounts Trusted, or sets `EMAILGATEWAY_REQUIRE_TRUSTED=false` in `.oempro_env`. Mark the accounts, or add the setting, before upgrading. `user.create` without `ReputationLevel` now creates an Untrusted account. See [API Behavior Changes](/v6.0.1/api-reference/behavior-changes#an-untrusted-account-cannot-send-through-the-gateway-api) (#3077).
- **A malformed `.oempro_env` now stops Octeth.** `OEMPRO_USE_PHPDOTENV` is retired and ignored, and the environment file is always read with the standard parser. A line that is not `KEY=VALUE`, or a value with spaces that is not quoted, used to make Octeth discard the whole file and run on built-in defaults. It now stops every web request with HTTP 500 and every worker at start, with a message naming the line and key. Run `./cli/octeth.sh env:validate` before upgrading and fix any line it reports. The `OEMPRO_USE_PHPDOTENV` line can be deleted. See [Upgrading Octeth](/v6.0.1/getting-started/upgrading-octeth#an-unparseable-oempro-env-now-stops-octeth) (#2968).
- **Malformed segment rules are refused, and stored ones match nobody.** `segment.create` and `segment.update` refuse rules nested deeper than three levels or carrying a key `0`. A segment already stored in that shape used to match its whole list and now matches no subscribers. Segments built in the Octeth interface are not affected. Review segments created through the API. See [API Behavior Changes](/v6.0.1/api-reference/behavior-changes#segment-create-and-segment-update-refuse-malformed-rulesjson) (#3056).
- **SMS merge tags changed syntax.** The single-brace tags `{CustomField7}` and `{CustomField7|"x"}` are replaced by the email syntax, <code v-pre>{{ Subscriber:CustomField7 }}</code> and <code v-pre>{{ Subscriber:CustomField7 | "x" }}</code>. Old tags are no longer replaced and would reach the handset as typed, so rewrite SMS campaigns, SMS templates and journey SMS messages that use them. SMS campaigns created through the API without a timezone now use the account's timezone instead of UTC. See [API Behavior Changes](/v6.0.1/api-reference/behavior-changes#sms-merge-tags-use-the-email-syntax) (#3057, #3016).
- **Upgrading from v6.0.0 or older with a signed license key.** The `--license-key-file` option of the upgrade command exists only from v6.0.1, and the upgrade starts with the runner of the version you have. Pass the key in the environment instead, for example `OCTETH_LICENSE_KEY="$(cat octeth.license)" ./cli/octeth.sh upgrade <zip>`, or paste it when the upgrade asks. You can also paste it on **Settings > License** after the upgrade. An upgraded installation without a valid signed key keeps working for a 30-day grace period and then runs with the Community Edition limits. Community Edition owners should get a new license key from the client area at my.octeth.com (#3049, #3274, #3276).
- **Install and upgrade check that the application can verify license keys.** After the containers start, the installer and the upgrade run the license verifier under PHP 5.6 in `oempro_app`. If the `composer install` inside that container did not finish, every license key would be refused, so a fresh installation rolls back, and an upgrade completes and then exits with code `1` and the fix (`./cli/octeth.sh composer:install`). A refused key now names the licensed domain and the `APP_URL` host. See [License](/v6.0.1/using-octeth/administration/license#troubleshooting) (#3276).
- **Bounce webhook batches are capped at 1,000 records.** A batch posted to the fluentd bounce webhook with more records than `BOUNCE_WEBHOOK_FLUENTD_MAX_EVENTS` (1,000 by default) is refused with HTTP 413. If you run your own log shipper, cap its batch size or raise the setting, and make it retry on HTTP 503 (#3091).
- **Empty values for required custom fields are rejected.** `subscriber.subscribe`, `subscriber.update` and signup forms now reject an empty array, an unselected Date field or a whitespace-only value for a required custom field, whether or not the request sends `EnforceRequiredFields`. Check hand-built signup forms for required fields a visitor can leave empty. See [API Behavior Changes](/v6.0.1/api-reference/behavior-changes#required-custom-fields-reject-empty-values) (#2660).
- **Disable Suppression Check now applies to campaigns.** Accounts with this option on now send campaigns to suppressed addresses, including hard bounces and spam complaints, as their journeys and gateway email already did. Review the accounts that have it turned on (#3180).
- **Behavior changes for API integrations.** Many changes in this release can be observed by an existing integration. The [API behavior changes page](/v6.0.1/api-reference/behavior-changes) lists every one, with an upgrade checklist.

### Deprecations

None

## v6.0.0

### Release Summary

v6.0.0 is a security release. It remediates the findings of a full audit of the API surface, and most of its changes are refusals of requests that were previously accepted. It also delivers bulk SMS campaigns to phone-only contacts through the API. Read the Upgrade Notes below and the [behavior changes page](https://github.com/octeth/octeth-api-docs/blob/main/v6.0.0/api-reference/behavior-changes.md) before upgrading: an integration can break even though no successful call changes shape.

### New Features

- **Bulk SMS campaigns** - Send SMS campaigns to lists and segments through the API, including to contacts that have a phone number but no email address. Includes SMS templates, per-list SMS settings, cost estimates before sending, delivery reports, inbound replies with automatic opt-out handling, frequency caps and forbidden-word checks. Accounts need the new SMS campaign permissions on their user group before they can use it.
- **SMS reporting and segmentation** - Campaign-level SMS reports and a full per-contact SMS event history, plus a new segment rule that targets contacts by their SMS activity.
- **SMS administration** - New admin screens for SMS campaigns, inbound messages and bulk SMS settings.

### Enhancements

- **API rate limits enforced** - The per-command request budgets that each API command already declared are now applied to every call made through the API. A call over its budget receives HTTP 429 with a `Retry-After` header. See the Upgrade Notes.
- **New user interface honours the signup setting** - Self-signup in the new user interface follows the admin user-signup setting.
- **Email relay mode for the new user interface** - Setting `UI_MODE=gateway` turns the new user interface into an email relay product. Campaign, journey, SMS and list screens are hidden, and a gateway menu organized by sender domain covers API keys, SMTP, webhooks and statistics.
- **Phone-only contacts in the new user interface** - A contact without an email address is shown by its phone number.
- **Demo mode** - Thirteen more screens and the subscriber profile have demo data for product walkthroughs.
- **Retired file cleanup** - A new `upgrade:remove-retired-files` command removes files that a release has retired from an upgraded installation.

### Bug Fixes

- **Visitor IP addresses** - Octeth now records the visitor's real IP address instead of the address of its own front-end container. See the Upgrade Notes.
- **Upgrades with campaigns in flight** - The upgrade's check for campaigns that are currently sending works again, and a stalled sending batch can no longer block the recovery process permanently.
- **Segment safety** - A segment rule of an unknown type now matches nothing instead of matching the whole list.
- **SMS suppression** - SMS sending stops rather than proceeding when the suppression list cannot be read.
- **SMS message length** - Messages that use non-Latin characters are counted correctly, so the segment count and cost estimate match what the carrier bills.
- **New user interface configuration** - A brand setting that contains spaces or special characters no longer stops the new user interface from starting.
- **User panel search** - The global search in the user panel returns results again. It had failed on every search since v5.9.1.
- **Admin subscriber search** - The admin subscriber search screen follows the same layout and behaviour as the rest of the admin area.
- **New user interface signup** - Signing up with a username or email address that already exists shows the reason instead of a "Temporarily unavailable" page.
- **Journey API error codes** - `journey.actions.update` reports an invalid webhook URL with its own error code, 18, so it can no longer be confused with a Decision node error.

### Security Patches

- Removed an `eval()` in the template engine that was reachable from the public internet with no credential.
- Restricted outbound HTTP to the `http` and `https` schemes, and added a destination check that refuses loopback, private, link-local and carrier-grade NAT addresses, on the subscriber import URL, the import status callback, both email gateway webhook endpoints and the journey webhook action.
- Required a shared-secret header on the `internal.*` API command namespace, which was previously reachable with no credential and could write suppression entries affecting every account on the install.
- Required a credential on `Subscriber.Unsubscribe`, which previously took the acting account from the request rather than from a credential, and scoped its install-wide suppression writes to admin callers.
- Validated ids that reach SQL on `customfields.get`, `customfields.copy` and `media.folderdelete`, and validated user segment rules when they are saved.
- Removed password hashes, auth tokens, two-factor secrets, API keys and the user group's shared relay credentials from the responses of `user.get`, `users.get`, `user.switch`, `user.login`, `user.current` and `admin.login`.
- Enforced object ownership on journey action references and on the `list.update` behaviour columns, at both ends: refused at ingress and owner-scoped on every read of a stored id.
- Removed the built-in PayPal Express Checkout gateway, whose callback endpoint authenticated nothing and would grant credits on an unverified request.
- Validated the local MTA path before it is saved and before it is used to send, on both mail engines.
- Scoped nine admin API commands to a restricted sub-admin's allowed user groups.
- Replaced the credential random number generator, closed session fixation, narrowed the two-factor window, made two-factor codes single use, and gave user password-reset tokens a one-hour expiry.
- Enforced the admin Authorized IP Addresses list on every admin request rather than only when the login page renders, and hardened the admin "remember me" cookie.
- Denied web access to the `data/` subdirectories, which included application logs.
- Restricted and redacted the new user interface's API debug console, rooted its generated URLs at `APP_URL`, and stopped it holding a plaintext password while a two-factor challenge is pending.
- Fixed client address resolution, which on a standard install recorded the address of Octeth's own front-end container instead of the visitor, for every request, on every install. The admin Authorized IP Addresses list, per-IP rate limits, geographic reporting and the subscription, opt-in and unsubscription IP columns were all affected.
- Authenticated the public bounce webhook on fresh installations. The endpoint could previously be posted to by anyone, and it reaches the suppression list that blocks delivery for every account on the installation. Existing installations keep the setting they already have.
- Validated the source of the forward-to-friend header and footer templates, which could be pointed at a file on the server.
- Enforced account ownership on `dns.set`, `subscribers.get`, autoresponder lists, the StartJourney journey action and `event.track`, and limited the admin-only fields of `user.update` to admin credentials.
- Allow-listed the comparison operator in the shared criteria builder used by list and subscriber queries.
- Escaped account-supplied text in the admin area templates and added a report-only Content Security Policy.
- Validated JSONP callback names and tightened the Referer check on public endpoints.
- Kept the master admin API key out of application logs, URLs and the user interface.
- Signed the conversion identifier used by the server-to-server postback endpoint, which carried no key at all, so a conversion and a monetary amount of any size could be recorded against any account's campaigns by anyone on the internet. Repeated postbacks no longer accumulate revenue, the amount is bounded and checked, the endpoint is rate limited, and the address that submitted each conversion is now recorded.

### Upgrade Notes

- **The admin IP allow-list no longer blocks the new user interface.** If you added `192.168.99.110` to Settings, Security, Authorized IP Addresses to keep the interface working on v5.9.6, you can remove it. Leaving it in place is harmless. `ADMIN_API_ENFORCE_ALLOWED_IP` now exempts admin-key calls arriving from the interface's own container while `UI_ENABLED` is true, and nothing else changes: a call from any other address, including one presenting `X-Forwarded-For: 192.168.99.110`, is measured against the list exactly as before, and so is a call from any other container on the Docker network. The match is on the address the connection was received from rather than on the resolved client address, so no request header can influence it. Exemptions are recorded at DEBUG as `Admin API call exempted from ADMIN_ALLOWED_IP`. Note that `UI_ENABLED` must be the literal lowercase `true`: `1`, `yes` and `on` are read as off here, as they already were by the container and the proxy (issue #2913)

- **If you nested quotes to work around a broken brand value, undo it.** The interface used to write most settings into its own environment file unquoted, so a value containing a space, such as a mail footer, made that file unreadable and the interface would not start. The workaround was to nest quotes in `.oempro_env`, writing `UI_BRAND_MAIL_FOOTER='"Sent from app.acmemail.com."'`. From v6.0.0 every value is quoted correctly on the way out, so a nested pair is no longer stripped and the inner double quotes appear in the text your customers see. Go back to a single pair. Nothing else needs changing: a value already written with one pair, and a value with no spaces, both behave exactly as before. Separately, any `UI_BRAND_*` value containing a `"`, a `\`, a `$` or a `${...}`, and a MySQL password containing a backslash, now reach the interface intact rather than breaking it or being silently altered, so if a brand value looks wrong after upgrading it is because it was being mangled before and is now used as written (issue #2904)

- **The new user interface now honours your admin user-signup setting, and this closes signup on installs that had already switched it off.** Self-signup in the new interface is now governed by the same setting the legacy signup page has always used, under Settings, ESP settings. When it is off, the interface hides the signup link on every signed-out page and `/user/register` redirects to sign-in. Installs that had switched signup off have been publishing a working signup form at `<APP_URL>/user/register` since the interface arrived, because it did not read the setting; that form is now closed, which is what the setting was set to mean. Installs on the installer default, where signup is on, see no change. **Where new accounts land also changes when the interface's own subscription billing is off** (`BRAND_FEATURE_BILLING=false`, the shipped default): they now land in the user group named on that same admin screen rather than always in the interface's own default group, so check that group is the one you want before your next signup. With billing on, nothing changes and `USER_SIGNUP_GROUPID` is not consulted. In either mode, when no usable group can be determined the account falls back to `OCTETH_DEFAULT_USER_GROUP_ID`. Verification links already in people's inboxes keep working with signup off. No new configuration key, and if the setting cannot be read, signup is treated as off (issue #2906)

- **`internal.*` API commands now require the `X-Octeth-Signature` header.** No action is needed for a standard install: every caller shipped with Octeth sends it. If you built an integration that posts `Internal.Bounce.Register` or `Internal.S2SPostback.Register` directly to `api.php`, add the header before upgrading, or those calls will answer HTTP 401 and the bounces or conversions they carry will not be recorded. The value is shown on the admin Bounce Processing screen.

- **`Subscriber.Unsubscribe` now requires a credential.** Customer opt-outs are unaffected: the unsubscribe links in your sent email, the RFC 8058 one-click endpoint Gmail and Yahoo use, and the embeddable unsubscribe form all go through `u.php` or `unsubscribe.php`, none of which changed. The only calls that stop working are API calls that passed no credential. Add a user `APIKey`. Two further narrowings apply to authenticated callers: a user may no longer pass another account's `ListID`, and `AddToGlobalSuppression=true` writes the install-wide suppression entry only for an admin credential, while still writing the account-scoped one for everybody.

- **Password-reset links issued before the upgrade stop working.** The user reset token now carries a one-hour expiry and a signature, so its format changes. There is nothing to migrate; the user requests a new link. Expect a small number of reports in the first hour after upgrading.

- **`USER_UPDATE_REQUIRE_CURRENT_PASSWORD` arrives set to `true`.** Its code default is `false`, but an upgrade that does not already have the key picks up the example's `true` when environment files are merged. An integration that changes a user's own password through `user.update` without sending `CurrentPassword` will then receive `ErrorCode 9`. Either send the parameter, or add `USER_UPDATE_REQUIRE_CURRENT_PASSWORD=false` to `.oempro_env` before upgrading. **If you are upgrading straight from a version older than v5.9.6**, six more settings arrive set to `true` the same way: `ADMIN_API_ENFORCE_ALLOWED_IP`, `UI_ENABLED`, `ADMIN_API_ENFORCE_PRIVILEGES`, `ADMIN_UPDATE_REQUIRE_CURRENT_PASSWORD`, `SYSTEM_HEALTH_CHECK_AUTH_REQUIRED` and `SYSTEM_INTERNAL_SIGNATURE_REQUIRED`. Read the v5.9.6 Upgrade Notes for each, with one correction to the `ADMIN_API_ENFORCE_ALLOWED_IP` advice there: on v6.0.0 the address compared is your visitor's real address (see the client address note below), so do not add `192.168.99.110` or any other `192.168.99.x` address to Authorized IP Addresses, and remove one you added on v5.9.6.

- **Authorized IP Addresses is now enforced on every admin request.** If you have filled in Settings, Security, Authorized IP Addresses, check it before upgrading. From v6.0.0 the list is checked on every admin screen and before the "remember me" cookie signs anybody in, not only when the login page renders, so an admin whose address is not on the list loses access on their next request even if they are signed in right now.

  Two things to check first. **One:** read the client address note below before you do anything else, because until this release the list was being compared against a container address rather than against your visitors, which changes what you should expect to find in it. If you also run your own load balancer, reverse proxy or CDN in front of Octeth, make sure `TRUSTED_PROXIES` in `.oempro_env` lists it. **Two:** if you restrict the admin area at your proxy on the `/app/admin/` path prefix, note that this does not cover the admin area, because the front controller also answers at `/app/index.php?/admin/` and four more shapes. The in-app list is the authoritative control.

  If you do lock yourself out: loopback is exempt, so an admin session opened on the server itself still works, and otherwise clear the setting with `UPDATE oempro_config SET ADMIN_ALLOWED_IP = '' WHERE ConfigID = 1;` followed by `docker exec oempro_redis redis-cli DEL system_config_1`. The refusal is logged at ERROR level with the address that was refused.

- **Octeth now records your visitors' real IP addresses, and on most installs it never did before.** This is worth reading even if you have changed nothing, because it is the one item in this release that can change behaviour you were relying on.

  Octeth's bundled front end reaches the application over the internal container network rather than over loopback, which is not what the configuration notes claimed. The effect was that the visitor's address, which the front end was passing along correctly the whole time, was discarded, and Octeth recorded the container's own address instead. Every install did this, for every request, and it has been the case since the address handling was last changed. From v6.0.0 the bundled front end is trusted by default and the real address is recorded. Nothing to configure.

  **Check Settings, Security, Authorized IP Addresses before upgrading.** If it is empty, nothing changes for you, and that covers most installs. If you filled it in, look at what is actually in it:

  - A list containing an address starting `192.168.99.` was matching the container, not a person, which means it was admitting everyone who could reach your install. After the upgrade it matches nobody and you are locked out. Replace it with your real public address before upgrading.
  - A list containing your real public address was matching nobody, so you were locked out and may have worked around it. It starts working as intended.

  If you do get locked out, loopback is still exempt, so an admin session opened on the server itself works. Otherwise clear the setting with `UPDATE oempro_config SET ADMIN_ALLOWED_IP = '' WHERE ConfigID = 1;` followed by `docker exec oempro_redis redis-cli DEL system_config_1`.

  **Two further consequences.** Per-IP rate limits were treating all of your traffic as a single visitor and now count each visitor separately, so a limit that never triggered may begin to. Geographic reporting on opens and clicks was attributing everything to one location and will now spread out, so historical and future geography are not comparable.

  **And one thing that cannot be repaired.** The `SubscriptionIP`, `OptInIP` and `UnsubscriptionIP` columns exist to evidence that a named person subscribed from a named address, and every value recorded before this upgrade holds a container address. The visitor's real address was never written anywhere, so there is nothing to recover it from and no migration can fix it. Records created from this upgrade onward carry the real address. If you are asked to produce consent evidence for a subscriber acquired before then, the IP column will not provide it.

  If you changed the bundled network's subnet in `docker-compose.yml`, set `INTERNAL_PROXY_NETWORKS` in `.oempro_env` to match, otherwise this fix does not apply to your install and the behaviour above stays as it was.

- **Fresh installations now authenticate the bounce webhook. Your upgrade does not.** `BOUNCE_WEBHOOK_AUTH_ENABLED` ships `true` in the example environment file from v6.0.0, so a new installation requires the `X-Octeth-Signature` header on `/system/bounce_webhook` from day one. **No upgrade turns it on for you, whatever version you are coming from.** If your `.oempro_env` already has the setting, which is every installation from v5.9.3 onward, the upgrade leaves your value alone, because it only adds settings you do not already have. If it does not have the setting, which is anything older than v5.9.3, the upgrade adds it as `false` rather than copying the `true` above. Either way your bounce processing is unaffected and there is nothing to do.

  That second case is handled specially for this setting and not for the others that changed in this release. Enabling bounce authentication where a sender is already configured makes every bounce POST answer 401, and that failure appears only at the sender, so bounce processing would stop with Octeth reporting nothing. Every other setting of this kind fails somewhere a person can see it.

  Turning it on is worth doing, because the endpoint is reachable from the internet and reaches the suppression list that blocks delivery for every account on your installation, so anyone who finds it can forge hard bounces for addresses you are trying to mail. Do it in this order: configure your sender (PMTA, Logstash or fluentd) with the header first, copying the configuration from the admin Bounce Processing screen, which already includes it, then set the value to `true` and restart. Reversing that order means every bounce POST is refused in the interval, and that failure shows up only on the sender's side, so bounce processing stops without Octeth reporting anything.

- **Conversion postbacks are now signed, and existing conversion data cannot be assumed genuine.** This affects you only if you use server-to-server conversion tracking, which is off unless you have enabled it on a campaign.

  The `ocrid` identifier that the postback endpoint accepted carried no key, so the campaign, subscriber and list it named could be constructed from nothing. Anyone who found the endpoint could record conversions, with an amount of their choosing, against any account on your install. Identifiers are now signed and a signed identifier that has been altered is refused.

  **Nothing you need to do, and no conversion tracking breaks.** Identifiers are generated when a recipient clicks, not embedded in the email, so the signature covers every click from the moment you upgrade, including clicks on campaigns you sent months ago. Identifiers without a signature are still accepted with no cut-off date, because an advertiser may still be holding one captured from a click before the upgrade.

  Three further changes bound what an unsigned identifier can still do. An identical postback repeated no longer records a second conversion or increments the campaign's conversion count, though a genuinely different amount still records, since a subscriber buying twice is a real thing. An amount that is not a number, is negative, or is above `S2S_POSTBACK_MAX_VALUE` (one million by default) is refused rather than stored. And the endpoint is rate limited per identifier and per source address, 60 an hour by default; raise `S2S_POSTBACK_RATE_LIMIT` if you have a high-volume advertiser integration and see legitimate postbacks refused with HTTP 429.

  **What cannot be repaired.** Conversions recorded before this release carry no marker distinguishing a real one from a forged one, and none ever did. If your campaign revenue figures matter for commission or billing, treat the historical numbers as unverified rather than assuming they can be cleaned. From this release onward each conversion row records whether its identifier was signed and which address submitted it, so a forged run can at least be identified afterwards.

- **Admin "remember me" cookies issued before this release stop working**, so those admins sign in once more, and an admin with two-factor authentication enabled is no longer signed in by the cookie at all.

- **The built-in PayPal Express Checkout gateway has been removed.** Check Settings, ESP Settings, Payment Gateway before upgrading. If *PayPal Express Checkout* is ticked there, your customers will no longer be able to buy credits after the upgrade until you configure the *Third party payment gateway* option on the same screen, or install a plugin that provides a gateway. If it is not ticked, this change does not affect you. Remove any IPN or notification URL still pointing at `payment.php` or `payment_result.php` in your PayPal account. Your stored PayPal settings are left in the database untouched and no migration drops them. **On an upgraded installation those two files are still on disk and still answer until you remove them**, which is what the next note is about.

- **An upgrade does not remove files that a release retired, so run `upgrade:remove-retired-files` after upgrading to v6.0.0.** This one matters more than it sounds, because the removal it completes is a security fix.

  Upgrading syncs the new release over your installation without deleting anything, and that is deliberate: the same directory holds your data, your environment files, your custom templates and your plugins, none of which a release may remove. The cost is that a file an Octeth release deleted stays on your server and keeps being served. A fresh installation never has it; an upgraded one always does.

  For v6.0.0 that leaves the PayPal Express Checkout endpoint live. The three files the release removes are self-contained, so `payment.php` on an upgraded install still answers, still accepts an unverified callback, and can still grant credits. Removing the gateway from the product does not reach you until you remove the files:

  ```bash
  cd /path/to/octeth
  ./cli/octeth.sh upgrade:remove-retired-files            # preview, removes nothing
  ./cli/octeth.sh upgrade:remove-retired-files --apply    # remove them
  ```

  It previews by default and names every file before it touches anything, it keeps a copy of each file under `data/backups/upgrade_*/retired_removed/` before deleting it, and running it twice is a no-op. It only ever removes paths named in `cli/retired-files.txt`, which ships with the release, and it refuses `data/`, any `.oempro_*env`, custom templates, `plugins/` and `docker-compose.yml` even if something has listed them. The list is cumulative, so one run cleans up an installation upgraded from any earlier version.

  The upgrade now also reports, in normal output rather than only under `--debug`, how many paths in your installation the release does not ship. That warning has existed since the upgrade tool was written and had never once fired: it was built in a way that made it silent in every mode, which is why this gap went unnoticed for years. Read the list it points at as a prompt to look rather than a list to delete, because it also includes files you own, such as custom templates.

- **If you use "Local MTA" as a send method, check the stored path** at Settings, Email Delivery and on every user group that overrides the send method. The path must now be absolute, contain no whitespace or arguments, name a file that exists and is executable, and have a conventional mail submission binary name. A path stored before this release that does not qualify is refused rather than run, so mail queued through that method fails until it is corrected.

- **Check that `APP_URL` is the hostname your users actually reach the install on**, and that it is an absolute `scheme://host` URL. The new user interface now roots its links, redirects and asset URLs there instead of following the request, so a stale value renders the interface unstyled rather than merely mailing the wrong link. If the value has no scheme, the password-reset and registration flows refuse to send rather than mail a link a client can steer.

- **Everyone signed in to the new user interface is signed out once**, because its session payloads are now encrypted and an existing unencrypted session no longer decrypts. The legacy areas are unaffected. The interface's entrypoint is copied into its image, so this arrives with `docker compose build oempro_ui`, not with a recreate alone.

- **Any install that has run the new user interface should clear its session store once after upgrading.** Until this release, a customer who started a two-factor sign-in and did not finish it left their password in that store in clear text for as long as the session lived. Flushing the interface's Redis session database signs users out of the new interface only and touches nothing else. A purge does not rewrite copies already taken, so treat Redis snapshots and any backup made while the interface was running as containing credentials, and let them expire under your normal retention policy.

- **API rate limits are enforced from this release, with no action on your part.** Each API command has always declared a request budget, usually 100 requests a minute, but only six commands applied theirs. From v6.0.0 every call made through the API is counted against its command's budget per signed-in account, or per client address for commands that need no credential, and a call over the budget receives HTTP 429 with a `Retry-After` header. Calls made by Octeth's own screens are not counted. An integration that sends bursts to a single command should handle 429 by waiting for the `Retry-After` period. To restore the previous behaviour, set `API_ENFORCE_RATE_LIMITS=false` in `.oempro_env`.

### Deprecations

- The `PasswordEncrypted` parameter on `user.login` is removed. It was undocumented and had one caller inside the product. A request that still sends it is ignored rather than refused, so only an integration that sent a stored password hash in place of a password stops working.
- The `disable2fa` and `disable2fatoken` parameters on `user.login` and `admin.login` are stripped from any request arriving over HTTP. They were never documented and were only ever meant for Octeth's own in-process callers.

## v5.9.6

### Release Summary

Octeth v5.9.6 introduces a new user interface that runs alongside the one you have today, and completes the admin API so an administration console can be built entirely on top of Octeth rather than inside it.

The new interface is a separate application with its own screens for campaigns, journeys, lists, transactional sending and reporting. It is switched on by this upgrade and reachable at `/user/`. Your existing areas are untouched and stay exactly where they are. The two have separate logins for now, so this release is an addition rather than a replacement, and you can turn the new interface off with a single setting.

The admin API gained around sixty commands this cycle, covering the settings, reporting, suppression, sender domain, delivery server and sub-admin management screens that previously had no programmatic equivalent. It also gained an authorization model it never had: sub-admin privileges now apply to API calls, each sub-admin can hold their own API key, and your Authorized IP Addresses list is enforced on the API rather than only at the login page.

The rest of the release is correctness work in journeys, segments and sender domains, and a set of upgrade fixes found by installing the release package on clean servers before shipping it. Read the Upgrade Notes below before upgrading. Six settings arrive with values that change how your installation behaves, and one of them can interrupt an integration that calls the admin API from your own network.

### New Features

- **A new user interface.** A complete second interface for your customers, with its own screens for campaigns, journeys, subscriber lists, transactional sending, templates, suppressions and reporting. It runs in its own container, keeps its own database, and never touches your Octeth data. Reachable at `/user/`, with the existing areas unchanged at `/app/user/` and `/app/admin/`. See [The New User Interface](/v6.0.5/new-user-interface/)
- **Whitelabelling for the new interface.** Brand name, legal name, support address, terms and privacy links, logo, wordmark, favicon and a two colour palette, all set from your configuration file
- **Around sixty new admin API commands.** Settings read and write, sub-admin management, global segments and the rule vocabulary, global email and SMS suppression, bounce processing, sender domain moderation, SMS gateways, SSO sources, Google Postmaster Tools, plugin management, system and database checks, the admin dashboard and live sending view, delivery server performance and revenue reports, and campaign reporting completions. Together these cover the admin screens that previously had no programmatic equivalent
- **Per-sub-admin API keys.** Each sub-administrator can hold their own key rather than sharing the master one, so API activity is attributable and a key can be revoked individually
- **Per-day journey enrolment counts.** `journey.get` and `journey.list` can now return how many subscribers entered a journey on each day of a window, alongside the existing lifetime figure
- **A patient sync integration for Spry.** One way sync of patient records into per clinic subscriber lists, with per mapping control over which patient statuses sync and which fields are stored

### Enhancements

- **Campaigns brand with your customer's verified sender domain automatically.** When a campaign's From address matches a sender domain the account has verified, the campaign now carries that domain on its envelope sender, `Message-ID`, unsubscribe and abuse headers, and on its tracking links where the tracking record itself was verified. This previously required the user group's Sender Domain Management option, which meant the same account's gateway mail was branded while its campaigns were not
- **Auto responder messages use the same sender domain as campaigns**, so Google Postmaster Tools reports the two under one domain rather than splitting them
- **Journey email statistics agree between endpoints.** `journey.list` and `journey.get` previously disagreed about the period their engagement totals covered. Both are now all time, with a separate windowed figure available
- **A failed journey action no longer loses the subscriber.** When a journey action failed to send, the subscriber used to advance as though they had been mailed and permanently miss that email. The action is now retried with a widening delay and, if it keeps failing, the reason is recorded rather than discarded, giving you most of a working day to fix a misconfigured sender domain or an unavailable gateway without losing the send
- **Clearer failure reporting in the new interface.** A screen that cannot load a figure now says so, rather than showing an empty or placeholder value that reads as a real result
- **The release package is now tested before release.** Each version is built as a release candidate and installed on clean servers, as a fresh install and as an upgrade from the previous version, before the real release is cut

### Bug Fixes

- **Segment rules that negate now include subscribers with no value.** Rules using "is not", "does not contain", "not between" or "not in the last x days" previously excluded every subscriber whose field was never filled in, which is the opposite of how each reads in the rule builder. Please read the Upgrade Notes: your existing segments will grow
- **A journey Decision on a field that does not belong to the journey's list now fails visibly** instead of quietly routing every subscriber down the No branch
- **Journey Builder branches attach to the right Decision.** A journey with more than one Decision node could attach a branch to the wrong one when reopened
- **Journey suppression checks are scoped to the sending account and list**, so one account's suppression no longer affects another's send
- **The Email Gateway relay matches sender domains on a proper suffix test.** A substring test could accept a domain that merely contained the permitted one
- **Auto responder and campaign From headers are validated before sending**, so a malformed address cannot reach the envelope
- **User group creation enforces one default plan per subscription plan**, matching the rule already applied when editing
- **Campaign and API sort fields are validated against a known list**, so an unrecognised sort no longer produces a result set that silently disagrees with its own total
- **Installations with no plugins no longer log plugin cron errors**
- **Upgrade reliability.** Several faults in the upgrade process were found by installing the package on clean servers and are fixed here: the install directory could be left unreadable by the web server, so every page returned an error while the upgrade reported success; file permissions were not reapplied, so the built in health check failed afterwards; and the new interface's assets were omitted from the package. Two of these had been present since v5.9.4

### Security Patches

- **Your Authorized IP Addresses list now applies to the admin API.** It was previously checked only when the admin login page rendered, so an admin credential worked from any address. Please read the Upgrade Notes before upgrading
- **Sub-administrator privileges now apply to API calls**, so a restricted administrator is held to the same limits over the API that the screens have always enforced, including when reading or acting on individual customer accounts
- **Turning off two factor authentication now requires a deliberate, authenticated action** with the current password, for both administrator and customer accounts
- **Octeth's private internal services are no longer reachable from the internet** and require a signed request from Octeth itself
- **Credentials are no longer written to the log** during Google Postmaster Tools authorization
- **Delivery server test results record the outcome of a real verification** rather than a value supplied by the caller
- **Several administrative endpoints now confirm that the object being acted on belongs to the account making the request**

### Upgrade Notes

- **Two database migrations ship with this release.** Both run as part of the upgrade and both are fast schema changes with no data movement. One creates the daily journey enrolment cache table; the other adds the API key column that per-sub-administrator keys are stored in
- **Segment rules that negate now match subscribers with no value.** Rules using "is not", "does not contain", "not between" or "not in the last x days" previously excluded every subscriber whose field was never filled in, which is the opposite of how each one reads in the rule builder. They now include them. **Existing segments will grow and journey Decision branches will route differently**, so review any send limit, recurring campaign or journey Yes branch that depends on a segment's size before upgrading. Full detail and an upgrade checklist: [v5.9.6 API behavior changes](https://github.com/octeth/octeth-api-docs/blob/main/v5.9.6/api-reference/behavior-changes.md)
- **Campaigns now brand with the account's verified sender domain by default.** A campaign whose From address domain matches one of the account's verified sender domains now carries that domain on its envelope sender, `Message-ID`, `List-Unsubscribe` and abuse headers, and on its tracking links where the tracking record itself verified. Previously this required the user group's Sender Domain Management option. Set `CAMPAIGN_SENDER_DOMAIN_AUTO_BRANDING=false` to keep the previous behavior, which is worth doing if you run a shared-IP warmup pool that depends on platform-branded campaign headers
- **Auto responder messages now use the sender domain root in their From header**, matching campaigns and gateway mail. The authenticated domain moves with it, so Google Postmaster Tools reports auto responder volume under the same domain as campaigns
- **Fifty new configuration settings, and six of them change how your installation behaves.** The upgrade adds every setting your `.oempro_env` does not already have, using the new version's default, and never changes a value you have already set. Most need no action: `JOURNEY_ACTION_FAILURE_MAX_ATTEMPTS`, `JOURNEY_ACTION_FAILURE_RETRY_BASE_SECONDS`, `JOURNEY_ACTION_FAILURE_RETRY_MAX_SECONDS`, `TEMPLATE_THUMBNAIL_MAX_FILESIZE`, `SYSTEM_HEALTH_CHECK_TOKEN` and thirty-nine settings for the new user interface all ship with working defaults. The six below do not, so read them before upgrading. See [Octeth Configuration](/v6.0.5/getting-started/octeth-configuration)
- **The admin API now enforces your "Authorized IP Addresses" list.** `ADMIN_API_ENFORCE_ALLOWED_IP` arrives set to `true`. The list under Settings, Security was previously checked only when the admin login page rendered, so `api.php` accepted an admin credential from any address. It is now enforced on every admin-authenticated API call, with **no exemption for loopback or private ranges**. If your allow-list is non-empty and any integration calls the admin API from an address outside it, including from inside your own Docker network or another of your servers, **those calls will start failing**. Add the addresses first, or set this to `false` before upgrading. An empty allow-list means no restriction, exactly as before
- **If you use the new user interface and your allow-list is not empty, the interface breaks on upgrade.** `UI_ENABLED` also arrives set to `true`. The new interface is a separate application that reaches `api.php` over HTTP from its own container, so its admin-key calls are measured against the list like any other caller. Staff sign-in, signup, the password reminder, the password reset, profile edits, the password change, the 2FA toggle and impersonation all fail, and because the interface reads the refusal as an expired session you see a sign-in loop rather than an error. Add `192.168.99.110`, the interface's container, to Settings, Security, Authorized IP Addresses, or set `ADMIN_API_ENFORCE_ALLOWED_IP=false`. The Octeth log names the cause: `Admin API call refused: address is outside ADMIN_ALLOWED_IP`. v6.0.0 removes the need for this workaround (issue #2913)
- **Sub-admin privileges now apply to the API.** `ADMIN_API_ENFORCE_PRIVILEGES` arrives set to `true`, so an admin who authenticates with their own credentials is held to the same privilege list the admin screens have always enforced. The master admin API key is unrestricted and is not affected, so master-key integrations see no change. Check any integration that authenticates as a sub-admin holds the privileges it needs
- **Changing an admin password through the API now requires the current one.** `ADMIN_UPDATE_REQUIRE_CURRENT_PASSWORD` arrives set to `true`, so `admin.update` refuses a password change that does not also send `CurrentPassword`, matching what the admin Account screen has always required
- **The system health check now accepts a dedicated token.** `SYSTEM_HEALTH_CHECK_AUTH_REQUIRED` arrives set to `true`. Your existing admin API key keeps working. The point of the change is that you no longer have to give an uptime monitor the key that unlocks every admin command: set `SYSTEM_HEALTH_CHECK_TOKEN` and the monitor can use that instead
- **Octeth's private internal services now require a signed header.** `SYSTEM_INTERNAL_SIGNATURE_REQUIRED` arrives set to `true`. Every caller shipped with Octeth sends it. If you have a plugin or a script of your own that posts directly to `/system/segment_query_builder`, `/system/subscribers_query_builder`, `/system/queue_query_builder`, `/system/mime_email_parser` or `/system/email/spamtest`, it will start receiving HTTP 401. Set this to `false`, then check your Laravel log for the warning each unsigned call records, update the caller, and switch it back on
- **The new user interface is switched on by your upgrade.** `UI_ENABLED` arrives set to `true`, so `/user/` and `/ui/` begin serving the new interface. Your existing areas are untouched and stay where they are, at `/app/user/` and `/app/admin/`. The two use **separate logins**, so a user who needs both signs in twice. The interface keeps its own database, created for you during the upgrade, and it never touches your Octeth data. Set `UI_ENABLED=false` and recreate the containers to keep everything exactly as it was. See [The New User Interface](/v6.0.5/new-user-interface/)
- **Journey enrolment history starts at deployment.** The new per-day enrolment counts on `journey.get` and `journey.list` are recorded from the moment this version is deployed. There is no backfill, so a window reaching back before the upgrade shows zeros for those days. The existing lifetime enrolment figure is unaffected and remains complete
- **`journey.list` engagement totals increase.** `JourneyStats.AggregatedEmailActions` was windowed to the last 30 days on this endpoint while `journey.get` returned it all-time. The two now agree and both are all-time. Read the new `JourneyStats.WindowedEmailActions` for the previous windowed figure

### Deprecations

None

## v5.9.5

### Release Summary

Released August 28th, 2026, after a two-week development cycle. This is a correctness and hardening release with no new features. It closes the last of the injection vulnerabilities found during the v5.9.4 security audit, repairs a reporting endpoint that had been returning nothing for a large group of accounts since it shipped, and removes several failure modes that made real problems harder to diagnose.

**If you use the Email Gateway reporting endpoints, read the Upgrade Notes below and the [v5.9.5 API behavior changes](https://github.com/octeth/octeth-api-docs/blob/main/v5.9.5/api-reference/behavior-changes.md) page before upgrading.** Two of those endpoints now return different, more accurate numbers.

Two database migrations ship with this release. One is expected to do nothing on a healthy installation. The other builds an index on the email gateway queue, so on installations with a large send history, run the upgrade outside peak sending hours.

### New Features

None. This release is deliberately scoped to correctness and security.

### Enhancements

- **Recipient Domain Reporting Now Reconciles** - The recipient domain leaderboard and the per-domain statistics it drills into are now measured from the same source, over the same sender domain, so the two views agree with each other for the first time
- **Clearer Errors From Segment and Subscriber Queries** - A query that fails now returns a proper error with the underlying cause recorded in the logs, instead of a generic server error page that discarded the real reason

### Bug Fixes

- **Recipient Domain Reporting Returned Nothing** - The recipient domain breakdown returned an empty result for every account sending through the Email Gateway API rather than the SMTP relay. It now reads from the send queue, which records the recipient domain on every message on both sending paths, so the report is populated immediately and covers your existing send history with no waiting period
- **Per-Domain Statistics Included Other Sender Domains** - Per-recipient-domain statistics aggregated across all of your sender domains instead of the one requested. Accounts with a single sender domain are unaffected. Accounts with several will see lower, correct numbers
- **Upgrade Reliability** - A check used during database upgrades could mistake an absent table for an existing one, which could stop an upgrade partway through. The check is now exact, and an upgrade that cannot verify the database state now stops cleanly and can be safely re-run rather than recording itself as finished
- **Noisy Logs on Installations Without Optional Add-Ons** - Scheduled tasks belonging to optional add-ons ran on every installation whether or not the add-on was present, writing roughly 1,750 failure lines a day into the log an administrator checks first when investigating a real problem. Those tasks are now silent when their add-on is not installed, and start working automatically if one is added later
- **Completed Export Files Were Not Always Cleaned Up** - Completed exports whose finish time was missing were skipped by the file retention cleanup, so their files were kept indefinitely. Any such records are now repaired during the upgrade

### Security Patches

- Closed a vulnerability in segment rules that could allow an authenticated account holder to read data belonging to other accounts. It was found during the internal audit that produced the v5.9.4 fixes, reproduced under controlled conditions, and verified as fixed. There is no indication it was exploited. Installations should upgrade promptly
- Segment rule fields and conditions are now validated when a segment is saved and again when it is used. Segments built in the Octeth interface are unaffected. Only rules submitted directly through the API with values outside the accepted set are rejected

### Upgrade Notes

- **Two database migrations ship with this release.** Run them as part of the upgrade. One repairs export records and is expected to be a no-op on a healthy installation. The other adds an index to the email gateway queue: on installations with a large send history this is the only step with meaningful build time, so schedule the upgrade outside peak sending hours
- **No configuration changes.** No settings were added, removed, or changed in meaning
- **Email Gateway reporting numbers change.** The recipient domain report now returns data where it previously returned an empty result, and its "sent", "failed" and delivery-time figures carry more precise meanings. Per-domain statistics are now scoped to the sender domain you request. Full detail and an upgrade checklist: [v5.9.5 API behavior changes](https://github.com/octeth/octeth-api-docs/blob/main/v5.9.5/api-reference/behavior-changes.md)
- **Saving segments through the API.** A segment rule field or condition outside the accepted set is now rejected with an error instead of being stored. Segments created in the Octeth interface are unaffected

### Deprecations

None

## v5.9.4

### Release Summary

Released August 14th, 2026, after a two-week development cycle. This is a focused security and correctness release. It closes two injection vulnerabilities in the subscriber APIs and removes a set of silent failures — cases where Octeth reported success while quietly doing the wrong thing, or nothing at all. There are no new features and no database migrations, so it is a low-risk upgrade.

**Upgrading promptly is recommended.** If you maintain an API integration, review the Upgrade Notes below and the [v5.9.4 API behavior changes](https://github.com/octeth/octeth-api-docs/blob/main/v5.9.4/api-reference/behavior-changes.md) page first — one call that previously returned a masked empty success now returns an explicit error.

### New Features

None. This release is deliberately scoped to security and correctness.

### Enhancements

- **Full-List Sending via the Email Gateway** - A list send through the Email Gateway has always stopped after the first 250 recipients while reporting success. A new administrator setting lets a list send reach every recipient on the list. The previous behavior remains the default, so existing integrations are unaffected until it is switched on
- **More Accurate Email Address Search** - Searching email addresses by "contains" no longer returns an empty result for certain common search terms

### Bug Fixes

- **Suppressed Contacts Could Enter an Audience** - A segment rule with an unrecognized condition was evaluated as its own opposite, which on a suppression rule meant suppressed contacts could be swept into an audience. Such a rule now safely matches nobody and is recorded in the logs
- **Journey Action Saves** - Saving a journey action could write to the wrong record when given a stale or invalid reference, silently moving child actions into branches that could never be reached. Saves are now verified against the account and journey before writing, and a failed save reports an error instead of appearing to succeed
- **Misleading Success on Large Email Gateway List Sends** - Sending to a list of more than 250 recipients returned a success response with no indication that the list had been truncated. See the enhancement above for how to send to the full list
- **SMS Delivery Report Processing** - Delivery report handling no longer queues work when delivery reports are switched off
- **First-Time Installation** - A fresh installation configured its inbound email relay with a placeholder credential instead of the real one
- **Upgrade Reliability** - The upgrade process now uses safer temporary file handling

### Security Patches

- Closed two vulnerabilities in the subscriber APIs that could allow an authenticated account to read data belonging to other accounts. Both were found during an internal audit, reproduced under controlled conditions, and verified as fixed. There is no indication either was exploited. Installations should upgrade promptly
- Hardened validation of search and sort parameters across the subscriber endpoints
- Tightened account and journey ownership checks when saving journey actions

### Upgrade Notes

- **No database migrations ship with this release.** Upgrading is a container pull and restart
- **One API response change.** `subscribers.get` called with an invalid search field now returns an explicit error instead of an empty result that looked like a successful search matching nothing. If your integration treats an empty result as "no matches", add a success check. Full detail and an upgrade checklist: [v5.9.4 API behavior changes](https://github.com/octeth/octeth-api-docs/blob/main/v5.9.4/api-reference/behavior-changes.md)
- **Sorting subscriber searches.** A sort field that is not a real subscriber column now falls back to sorting by email address, without reporting an error. If results come back in an unexpected order after upgrading, check your sort parameter

### Deprecations

None

## v5.9.3

### Release Summary

Released July 30th, 2026, after three weeks of development. This release is focused on security, correctness, and reliability. It completes a systematic hardening review of the API surface, adds usage-metering endpoints for external billing integrations, introduces product-wide spreadsheet-safety for CSV exports, and makes background delivery workers substantially more resilient. Upgrading promptly is recommended.

If you maintain an API integration, review the Upgrade Notes below before upgrading — this release turns several calls that previously returned fabricated success into explicit errors.

### New Features

- **Account Usage APIs** - Two new administrator endpoints report account usage and feature adoption: one for a single account (read-only, safe to call on every billing-page render) and one for bulk, date-ranged metering across many accounts. Both are designed for external billing and reporting integrations
- **Bulk Suppression Lookup** - A new endpoint checks many addresses against your suppression lists in one call, with full account and list scoping
- **Partial User Group Updates** - User groups can now be updated field-by-field without resubmitting the whole group
- **Spreadsheet-Safe CSV Exports** - Exported CSV cells that begin with a formula character are now written so spreadsheets display them as text rather than evaluating them. Octeth's own import understands this automatically, so exporting and re-importing is lossless
- **Privacy-Friendly Visitor Identification** - Website tracking can now identify a visitor by a hashed email address instead of a plain one
- **Self-Updating Upgrade Runner** - The upgrade command now bootstraps itself from the target release before running, so upgrades always use the correct version's upgrade logic. New `--reinstall` and `--yes` flags support unattended runs
- **Non-Interactive Installation** - Installation and reset can now run fully unattended, suitable for automated provisioning

### Enhancements

- **Configurable Container Resources** - Per-container CPU and memory limits are now configurable, and are automatically clamped to the host's actual capacity on a fresh install
- **Account Capabilities Without an Admin Key** - The current-account endpoint now reports the account's own capability and quota flags, so a frontend integration no longer needs to hold an administrator API key purely to render a user's own interface
- **Improved Segment Rule Clarity** - The segment builder now makes the relationship between multiple rules explicit in the interface
- **Faster Bulk Journey Enrollment** - Bulk journey triggering now uses a more efficient pagination strategy on large lists
- **Reduced Database Load During Sending** - Campaign counters are buffered and delivery events are grouped, easing pressure on database replication during large sends

### Bug Fixes

- **Custom Field Updates** - Corrected two issues that could cause subscriber updates to fail on lists using validated custom fields, including updates that never touched those fields
- **More Reliable Campaign Sending** - The send engine now recovers leaked worker slots, stops retrying indefinitely when a campaign's workers cannot start, and reports a clear status when a message fails
- **No Lost Messages on Infrastructure Hiccups** - Messages and delivery reports are now safely requeued rather than dropped when a database or queue connection is briefly interrupted
- **Background Workers Recover Cleanly** - Workers now shut down gracefully on restart, back off and retry instead of failing permanently when the message queue is briefly unavailable, and release work that was interrupted mid-processing
- **Per-List SMS Suppression Browsing Restored** - The per-list view of SMS suppressions was failing for every account and reporting the failure as an empty list. It now reads from the correct source and returns results
- **Accurate Transactional Reporting** - Transactional audit exports now report the true delivery outcome
- **Stuck Message Recovery** - Messages left mid-send by an interrupted process are now detected and returned for processing
- **Corrected Rate Limit Reporting** - Email Gateway send rate limits are now stored consistently and reported using the same rules the send path enforces, so displayed limits match what is actually applied
- **Date Handling in Journeys and Reporting** - Corrected several date-range and calendar edge cases across journey and reporting endpoints
- **Campaign Approval for Untrusted Accounts** - The approval hold for untrusted accounts is working again after a defect that made it inoperative
- **Upgrade Path for Sender Domains** - Sender domain data now merges correctly during upgrade on installations that already had domains configured
- **Bounce Processing Continuity** - Bounce webhook authentication now defaults to off on upgrade, so existing bounce senders continue working without reconfiguration

### Security Patches

- **Strengthened Account Data Isolation** - Completed a systematic review of account scoping across campaign, subscriber, import, preview, and journey operations, ensuring every request is constrained to the requesting account
- **Strengthened Input Validation** - Hardened input handling across administrative listing, deletion, sorting, and reporting operations
- **Hardened Password Reset** - Administrator password reset now uses signed, expiring, single-use tokens
- **Protected Two-Factor Bypass Path** - The internal two-factor bypass path now requires a server-derived trusted token
- **Stronger Key Generation** - API key generation now uses a cryptographically secure random source
- **Outbound Request Validation** - Public webhook registration now validates the destination before accepting it
- **Optional Bounce Webhook Authentication** - The bounce webhook endpoint can now require a shared signature; the administration area shows the value and a ready-to-use sender configuration
- **Reduced Log Exposure** - Configuration values that may carry secrets are no longer written to logs in an error path

### Upgrade Notes

- **Run Database Migrations Off-Peak on Large Installations** - This release adds a full-text index to your subscriber tables. The first build of that index rebuilds and briefly locks each table, so schedule the upgrade outside your busiest sending window if you have large lists
- **CSV Export Shape Changes Slightly** - Exported cells beginning with a formula character (`=`, `+`, `-`, `@`, tab or carriage return) now gain a leading apostrophe so spreadsheets treat them as text instead of evaluating them. Octeth's own import strips it automatically, so export and re-import is lossless — but if you feed Octeth exports into an external pipeline, verify it tolerates the change. It can be disabled with `CSV_EXPORT_FORMULA_PROTECTION=false`
- **Reverse Proxies and Load Balancers** - If you run an external reverse proxy or load balancer in front of Octeth at a non-loopback address, set `TRUSTED_PROXIES` in `.oempro_env` **before upgrading**. Without it, Octeth records the proxy's own address as the visitor IP for every request, which makes the admin "Authorized IP Addresses" list stop matching (you can lock yourself out), collapses per-IP rate limits, and attributes all opens, clicks and geographic reporting to a single location. Installations using only the bundled proxy are unaffected, as it runs on loopback and is always trusted
- **New List Suppression Default** - Newly created subscriber lists no longer add opt-outs to your suppression lists by default. Existing lists are unchanged, and each list's setting remains editable in its own settings page. If you rely on new lists feeding your suppression lists automatically, set `NEW_LIST_DEFAULT_ADD_TO_SUPPRESSION_LIST=true` in `.oempro_env`
- **Synchronous Import Threshold** - CSV imports are now processed synchronously up to 50 subscribers, raised from 10. Imports in the 11-50 range now return `ImportType: sync` and the API request blocks until the import finishes, rather than returning immediately. Adjust with `RUN_IMPORT_IN_SYNC_FOR_SUBSCRIBERS_LESS_THAN`
- **API Behavior Changes** - This release turns several API calls that previously returned fabricated success into explicit errors, and changes the shape of a few responses. If you maintain an integration, review the [API Behavior Changes](https://github.com/octeth/octeth-api-docs/blob/main/v5.9.3/api-reference/behavior-changes.md) page and work through its upgrade checklist

### Deprecations

None

## v5.9.2

### Release Summary

Released July 8th, 2026, after roughly one month of development. This release brings first-class AI assistant integration through a new Model Context Protocol (MCP) server, richer campaign and list reporting APIs, smarter bot and automated-activity detection, faster email-address search on large lists, and broad reliability, performance, and security hardening.

### New Features

- **Connect AI Assistants (MCP Server)** - A new Model Context Protocol server lets AI assistants such as Claude Desktop and Claude Code work with your Octeth account through a curated, permission-scoped set of tools, with support for switching between multiple accounts. Setup instructions are built right into your API Keys page
- **Campaign Reporting APIs** - New endpoints for link-click reporting, recipient activity (with email search and list names), and A/B test results, plus a configurable statistics time window - ideal for building external dashboards
- **Automated Activity Detection** - Link clicks and opens generated by bots and mailbox proxies (such as Apple and Gmail privacy proxies) are now identified and can be optionally excluded from your reports and segments for more accurate engagement figures
- **Lists Overview API** - A single endpoint that returns your lists together with their custom fields and segments, including per-list subscriber tags and richer custom-field metadata
- **Admin Subscriber Search** - Search for a subscriber by email address across every list from the admin area
- **Journey "When Another Journey Finishes" Trigger** - Start a journey automatically when a subscriber completes a different journey
- **Date Auto-Responders on Global Fields** - Global custom date fields can now trigger date-based auto-responders
- **On-Demand Account Report** - Generate an account activity report for a custom date range, delivered as a CSV by email, with a redesigned account report dashboard
- **New Personalization Helpers** - Added hashing, number formatting, word-wrap, and line-break helpers for use in your email content

### Enhancements

- **Faster Email Address Search** - "Contains" searches on email address now use a full-text index, dramatically speeding up lookups on large lists
- **More Reliable Long-Running Workers** - Background delivery, import/export, and journey workers now manage memory more gracefully for improved long-term stability under heavy load
- **Proactive Large-List Maintenance** - Subscriber tables on large lists are now maintained proactively in the background so custom-field changes stay fast and non-blocking
- **Faster Email Delivery** - Delivery-path settings are now cached, reducing database load during sending
- **Enhanced Operational Monitoring** - New monitoring for long-running database queries and delivery-queue health, plus expanded operator metrics
- **Retention Cleanup for Exports** - Old export files are now cleaned up automatically on a configurable retention schedule
- **Scheduled Sender Domain Re-Verification** - Approved sender domains are re-checked on a schedule so DNS drift is detected even on idle domains
- **Segment Improvements** - A staleness indicator for outdated subscriber counts, finer control over automated-activity in segment rules, and an editable name when copying a segment
- **Email Builder Save Button** - Added a dedicated Save button in the drag-and-drop email builder
- **General Performance** - Faster personalization processing and reduced database work across subscriber updates and reporting

### Bug Fixes

- **Recurring Campaign Scheduling** - Corrected an edge case where recurring campaigns scheduled at certain hours or minutes did not fire
- **Accurate Subscriber Counts** - Subscriber counts on large lists now stay consistent with the displayed results
- **Corrected List Open-Rate Reporting** - List open rates now display correctly
- **Campaign & Template Attachments** - Restored attachment support in the modern campaign flow, with clearer size-limit messaging
- **Preserved Activity When Untagging** - Subscriber activity and journey enrollment are retained when tags are removed
- **Journey Enrollment Reliability** - Prevented duplicate journey entries under concurrent processing
- **Restored RSS Content Embedding** - Recurring campaigns that embed RSS content now fetch reliably again
- **Auto-Responder Creation** - Fixed a blank-screen issue when creating certain auto-responders
- **TLS for CDN-Fronted Installations** - Improved certificate handling when the application domain is served behind a CDN
- **Clearer Delivery Labels** - The Email Gateway dashboard now labels sent messages consistently

### Security Patches

- **Strengthened Account Data Isolation** - Hardened account scoping across campaign deletion, revenue attribution, and account settings updates
- **Strengthened Input Validation** - Improved input validation across search and webhook operations
- **Email Preview Abuse Controls** - Added rate limiting and suppression checks to preview and test sends
- **Updated Dependencies** - Refreshed third-party dependencies to incorporate the latest security fixes

### Deprecations

- **Elasticsearch No Longer Required** - Email Gateway event storage has moved to ClickHouse. Elasticsearch is no longer used by the event pipeline and can be retired after upgrading

## v5.9.1

### Release Summary

Released June 6th, 2026, after roughly eight weeks of development. The most API- and reporting-focused release to date: a comprehensive new List Analytics suite, deep Email Gateway and Journey reporting, faster campaign and segment statistics, broader suppression and autoresponder management, and wide-ranging reliability and security hardening.

### New Features

- **List Analytics Suite** - A new family of list-health reports covering subscriber activity over time, status breakdowns, bounce trends, engagement tiers, best send-time heatmaps, list tenure distribution, mailbox-provider breakdowns, and click-through retention - giving you a far deeper view of how each list is performing
- **Email Gateway Reporting & Management** - Account-level delivery statistics, exportable event logs, recipient-domain listings with volume counts, signing-key regeneration, and safer webhook configuration
- **Journey Reporting & Bulk Management** - Performance stats broken down by mailbox provider and by action, per-action revenue tracking, account-wide journey benchmarking, asynchronous journey export, and bulk journey operations
- **Campaign Reporting & Export** - New campaign export, subject-line search, aggregate engagement metrics, and faster campaign counts
- **Suppression Management** - Expanded suppression controls, including per-list and SMS suppression management
- **Autoresponder Management** - Expanded autoresponder management capabilities
- **Subscription Source Attribution** - See where your new subscribers actually came from
- **Select All Matching Subscribers** - Act on every subscriber that matches a search or segment, not just the ones on the current page
- **New Integrations** - Added ClickBank instant notification and PromptEMR integrations

### Enhancements

- **More Accurate Error Logging** - Expected, routine conditions no longer flood the error log, making genuine issues easier to spot
- **Faster Reporting** - Heavy campaign and segment statistics now compute in the background, so pages load more quickly
- **Sender Domain Management** - Smoother sender-domain setup and management experience
- **Smarter Sending Rate Limits** - Improved rate-limit handling for more consistent throughput

### Bug Fixes

- **Journey Reliability** - More reliable enabling and saving of journeys, custom-field subscribes, list handling, and sender-address validation
- **Unsubscribe Handling** - More robust unsubscribe processing, including for subscribers on deleted lists
- **More Accurate Statistics** - Improved accuracy of list and campaign delivery statistics
- **Email Header Handling** - Better handling of sender names containing special characters
- **Import Accuracy** - More accurate import counters
- **Session Handling** - Improvements for accounts signed in from multiple sessions
- **Upgrade Reliability** - More robust upgrade and database migration handling

### Security Patches

- Strengthened input validation across the API
- Tightened network exposure of internal services
- Safer webhook URL handling

### Deprecations

- Removed several legacy third-party integrations and a legacy account-management module. If your workflow depended on these, please migrate before upgrading.

## v5.9.0

### Release Summary

Released April 13, 2026 after 8 days of focused development. Feature-rich release introducing built-in A/B campaign testing, a completely redesigned Email Gateway interface, a new List Freshness Report for proactive deliverability management, and automatic SSL certificate provisioning.

### New Features

- **A/B Campaign Testing** - Create multiple content variations within a single campaign, preview them side by side, and let Octeth automatically identify the winning version before sending to your full list
- **Email Gateway UI Redesign** - Completely rebuilt Email Gateway interface with an account-level dashboard, cross-domain event log, and dedicated user-area section for faster infrastructure management
- **List Freshness Report** - New report that monitors subscriber list health by tracking engagement freshness across a 90-day rolling window, helping identify stale segments before they impact deliverability
- **Automatic SSL Certificate Management** - Automatic SSL certificate provisioning with on-demand TLS, replacing the previous manual certificate renewal process
- **Error Log Analysis CLI** - New command-line tool for deduplicating and analyzing error logs, making production troubleshooting faster

### Enhancements

- **Queue Status Display** - Improved queue monitoring with formatted table output for better operational visibility
- **Cross-Domain Event Tracking** - Trace delivery events across all domains from a single unified view
- **Event Filtering Accuracy** - Event filters now match precisely what your system tracks

### Bug Fixes

- **A/B Winner Detection** - Improved accuracy of winner detection scoring to ensure the correct variation is selected every time
- **A/B Variation Management** - Fixed save and content type toggle issues when managing campaign variations
- **API Key Management** - Resolved a failure when creating API keys after a previous key was deleted
- **Email Gateway Event Mapping** - Corrected event field mapping and bounce categorization for accurate delivery reporting
- **Email Gateway Index Performance** - Expanded event index windows for more reliable event retrieval
- **Infrastructure Health Monitoring** - Fixed health check reliability for link proxy services
- **List Freshness Threshold Handling** - Hardened threshold calculations against incomplete or missing configuration data
- **Domain Comparison** - Normalized domain matching for more reliable SSL certificate provisioning

### Security Patches

- **Webhook Protection** - Strengthened webhook endpoint security with improved request validation

### Deprecations

- **Manual SSL Certificate Management** - The previous manual SSL certificate system has been replaced by automatic on-demand TLS. Existing manual certificate configurations should be migrated to the new automatic system.

## v5.8.3

### Release Summary

Released April 5, 2026 after 15 days of focused development. Reliability and observability release featuring automatic journey recovery, real-time system monitoring, scheduled journey triggers, email delivery retry mechanism, and comprehensive journey queue monitoring APIs.

### New Features

- **Journey Stuck Entry Auto-Recovery** - Automatically detects and restarts journey entries that become orphaned when worker processes terminate, eliminating the need for manual recovery
- **ScheduledPull Journey Trigger** - New trigger type that pulls subscribers into journeys on a configurable schedule for time-based automation like weekly re-engagement or daily onboarding
- **Log Observer and System Health Check** - New admin area tools for viewing and filtering system logs in real-time and monitoring overall installation health without server access
- **Journey Queue Monitoring APIs** - New admin API endpoints for monitoring journey queue status, depth, processing rates, and auditing action execution
- **Journey Pending API and CLI** - Monitor pending journey entries via API or the new `journey:pending` CLI command
- **Subscriber Browse in Journey Actions** - Browse and select subscribers directly within journey action node configuration
- **Restart Active Journey** - Restart an active journey for a specific subscriber for testing or re-running flows
- **Duplicate Conversion Prevention** - Conversion events are deduplicated to prevent inflated metrics, with revenue attribution tracking tied to originating campaigns or journeys
- **Multi-List Subscriber Export** - Export subscribers from multiple lists simultaneously from the list browse page
- **Email Gateway Retry Mechanism** - Automatic retry for transient delivery failures such as server timeouts and temporary rate limits
- **MySQL Connection Management CLI** - New `mysql:set-max-connections` and `mysql:connections` commands for managing database connection pools

### Enhancements

- **Timezone-Aware Date Display** - All dates in the user area now display in the user's configured timezone
- **Disabled Sender Domain Warning** - Journey email delivery warns and skips gracefully when the configured sender domain is not enabled
- **Email Search in Journey Queue** - Search for specific subscribers by email address within journey queue monitoring
- **Fee Calculator Category Grouping** - Category-based grouping in fee calculator report for better organization
- **Frequency Cap Index Optimization** - Improved database index ordering for better query performance on scheduled triggers

### Bug Fixes

- **Link tracking scope** - Tracking now only processes http/https URLs, leaving tel:, sms:, and other protocol links unchanged
- **Double opt-in enforcement** - Opt-in settings properly respected during CSV and ESP subscriber imports
- **Subscriber API validation** - API now rejects requests with unknown custom field IDs and validates field normalization
- **Email delivery status handling** - Improved handling for mailing-list and permanent failure response paths
- **SSL certificate renewal** - Improved routing for domain verification challenges in containerized environments
- **Redis spool cleanup** - Prevented orphaned spool files that could gradually consume disk space
- **Sentinel date handling** - Properly handles placeholder dates in subscriber browse view
- **Confirmation email logic** - Uses computed subscription status for opt-in confirmation flag
- Plus 47 additional bug fixes across journeys, APIs, infrastructure, and system stability

### Security Patches

- **Admin API error handling** - Removed error message leaks in admin journey API responses
- **Input validation** - Strengthened validation across subscriber update and journey queue endpoints

### Deprecations

- **Website subscription form generator** - Removed from list dashboard UI

## v5.8.2

### Release Summary

Released March 21, 2026 after 12 days of development. Stability and usability release featuring polished campaign management UX, a terminal-based monitoring dashboard for system admins, comprehensive recurring campaign fixes, and improved send engine reliability.

### New Features

- **Campaign Post-Save UX** - Success feedback toasts for all save actions, smart redirects to campaign overview for committed campaigns, and schedule countdown timer on the campaign dashboard
- **Terminal Monitoring Dashboard** - Real-time service status monitoring, queue health, and scrollable log viewer for system administrators
- **Per-User Revenue Tracking Toggle** - Admins can disable revenue tracking parameters in email links on a per-user basis
- **List Filter on Activity Chart** - Filter campaign overview activity chart by mailing list for granular analysis
- **Email Template Management API** - New API endpoints for creating, reading, updating, and deleting user email templates
- **Journey Copy-to-User API** - Copy journeys between user accounts via admin API endpoint
- **Health Check Timing** - Per-check timing output in health check API and CLI for performance diagnostics
- **Project Configuration Init** - New CLI command to create project-specific configuration directories
- **Admin Password Change CLI** - Secure password management via CLI command

### Enhancements

- **Modern Merge Tag Syntax** - Handlebar-style merge tags replace legacy syntax across the UI, with parser support for custom email headers
- **Custom Email Header Preservation** - Custom headers preserved across both API and SMTP delivery paths
- **Safer Upgrade Process** - Built-in backup protection replaces aggressive file synchronization during upgrades
- **Increased Local Development Capacity** - Higher message limits for local development email testing

### Bug Fixes

- **Campaign Counter Accuracy** - Improved counter recalculation to prevent drift after retry operations
- **Scheduled Campaign Timing** - Prevented campaigns with invalid schedule data from bypassing their intended send time
- **Recurring Campaign Reliability** - Eight targeted fixes addressing scheduling, cloning, delivery, and state management for recurring campaigns
- **Send Engine Worker Management** - Improved worker allocation, more resilient process spawning, and dynamic container discovery
- **Queue Processing Stability** - Resolved exchange configuration mismatches that could cause queue processing errors
- **Global Custom Fields in Journeys** - Fixed global custom fields missing from Journey Decision node and subscriber detail page
- **Advanced Targeting Estimates** - Recalculate estimated recipients when advanced targeting operators change
- **Tracking URL Reliability** - Improved tracking URL generation in opt-in confirmation emails
- **Log File Permissions** - Resolved log file permission errors in containerized environments
- **Database Migration Stability** - Fixed errors in migrations and cache operations
- **Legacy Segment Compatibility** - Allow saving segments that use the older rule format
- **Campaign Events Query Accuracy** - Properly grouped conditions in campaign events query builder
- **Email Attachment Handling** - Fixed empty attachment content in file parsing
- **UTF-8 Data Integrity** - Script improvements for repairing double-encoded characters, with emoji and special character support

### Security Patches

- **Password Handling** - Improved password passing to prevent process list exposure
- **Input Validation** - Strengthened input validation across database operations

### Deprecations

- **Legacy SMS Code** - Removed unused legacy SMS code paths

## v5.8.1

### Release Summary

Released March 8, 2026 after 21 days of development. Performance-focused release featuring email gateway batch processing with Redis spool storage, custom email headers and footers at list and user group levels, Prometheus API monitoring, and new RabbitMQ management CLI commands.

### New Features

- **Email Gateway Performance Improvements** - Batch processing, Redis spool storage, caching, and inline MIME parsing for dramatically improved email delivery throughput
- **List-Level Email Header/Footer** - Add custom email headers and footers at the mailing list level for per-list branding and compliance
- **User Group Custom SMTP Headers** - Add custom SMTP email headers at the user group level for organization-wide header management
- **API Response Time Histogram** - New Prometheus metric for monitoring API endpoint response times and performance trends
- **RabbitMQ Queue Health Monitoring** - Queue health checks integrated into the system.health.check API endpoint
- **Supervisor Process Scaling CLI** - New octeth.sh commands for scaling supervisor worker processes up and down
- **RabbitMQ Queue Management CLI** - New CLI commands for listing, purging, and deleting RabbitMQ queues
- **Elasticsearch Init CLI Command** - New elasticsearch:init CLI command replacing the admin UI initialization page
- **Config Migration CLI Command** - New config:migrate command for migrating old configuration files to the new format with Docker support

### Enhancements

- **Personalization in Email Headers/Footers** - Personalization tags now processed in email headers and footers
- **Email Header Insertion Order** - Corrected header insertion order so group-level headers wrap outermost
- **Email Gateway Stress Test Tool** - New benchmark test with help documentation and uniqueness checks
- **Increased File Descriptor Limits** - Raised nofile ulimits on reverse proxy containers to handle higher traffic volumes
- **Proxy Header Improvements** - Added identification headers to HAProxy configuration for improved request routing

### Bug Fixes

- **Email Delivery Performance** - Improved email delivery reliability for journey send email actions and email gateway
- **Scheduled Campaigns Sending Early** - Prevented future scheduled campaigns from sending immediately
- **Campaign Search 500 Error** - Fixed server error when searching campaigns with plain text queries
- **Journey Stats Not Updating** - Removed redundant dedup check that prevented journey statistics from updating in real time
- **Database Connection Stability** - Improved database connection handling in long-running worker processes
- **Webhook Chart Sorting** - Fixed webhook statistics chart x-axis to sort in ascending date order
- **Checkbox State on Validation Error** - Preserved checkbox state on validation error in user group forms
- **SSL Domain Verifier** - Fixed domain verification to check root domains and custom subdomains
- **Configuration Constant Loading** - Fixed configuration constant loading for consistent access across the application
- **Plugin Enable/Disable Toast** - Added toast notification when enabling or disabling plugins
- **Missing Users Object in CLI** - Added missing users object loading in cli/opens.php
- **Spam Check Resilience** - Improved error handling when spam checking services are unavailable
- **PHP 8.x Compatibility** - Resolved MIME parser compatibility issues with PHP 8.x

### Security Patches

- **Input Sanitization** - Strengthened input escaping and validation across database queries and URL parameters
- **HTTP Status Code Compliance** - Corrected rate limiting responses to use standard HTTP 429 status code
- **API Metric Hardening** - Improved sanitization of metric labels to prevent unexpected data patterns

### Deprecations

- **Legacy CAPTCHA** - Removed legacy CAPTCHA functionality in favor of modern alternatives
- **Web Cron Files** - Retired web-accessible cron files in favor of CLI-based scheduling
- **Legacy Admin Pages** - Removed outdated admin UI pages replaced by CLI commands
- **Database Optimization Queries** - Removed legacy table optimization queries from the codebase

## v5.8.0

### Release Summary

Released February 15, 2026 after 43 days of development. Major release featuring redesigned campaign creation, automatic TLS via Caddy proxy, natural language segment rules, and significant legacy code removal.

### New Features

- **Simplified Campaign Create UI** - Complete redesign with advanced audience targeting, estimated recipients widget, and read-only mode for sent campaigns
- **Caddy Link Proxy with On-Demand TLS** - Automatic HTTPS certificate provisioning via Caddy reverse proxy for sender domains
- **Retry Failed Recipients** - Ability to retry delivery to failed recipients for sent or failed campaigns
- **Multi-List Journey Triggers** - Journey subscription triggers now support selecting multiple lists
- **Delivery Window Constraints** - Journey wait action supports delivery window time constraints
- **Journey Email Preview** - Preview email functionality directly in SendEmail action node
- **Natural Language Segment Rules** - Segment rules displayed as human-readable natural language descriptions
- **Future Date Segment Operators** - Future range and exact date offset operators for date-based segmentation
- **Recipient Domain Stats API** - New API endpoint for recipient domain statistics
- **Database Stats CLI & API** - New db:stats CLI command and admin.database.stats API endpoint
- **Upgrade CLI Command** - New upgrade command added to octeth.sh CLI tool

### Enhancements

- **Estimated Recipients in Campaign API** - Real-time estimated recipient count in campaign API and scheduled views
- **Campaign ID in Admin Reports** - Campaign ID shown alongside campaign name in admin reports
- **Seed List Exclusion** - Seed list deliveries excluded from campaign metrics, billing, and limits
- **Delivery Server / User Group Cross-Reference** - Admin listings show cross-reference between servers and groups
- **Stuck Campaign High Failure Detection** - Stuck campaign monitor detects campaigns with high failure rates
- **Health Check Logging** - System health check API endpoint now logs error responses
- **Custom Subdomain & Tracking Prefix** - Support for custom subdomains and tracking prefixes on sender domains
- **Deterministic Random Sampling** - Segment random sampling uses deterministic RAND(seed) for consistent pagination
- **Default Features on Fresh Install** - SenderDomainManagement and SimplifiedCampaignCreateUI enabled by default
- **ClickHouse Upgrade** - Updated ClickHouse image from 21.3.20.1 to 22.8
- **Primary Keys for Cluster Support** - Added primary keys to tables missing them for database cluster compatibility

### Bug Fixes

- **N+1 Query in Campaigns API** - Fixed N+1 query problem in campaigns.get API for improved performance
- **Stuck Campaign Zero Recipients** - Detects stuck campaigns with 0 sent recipients in Sending status
- **Segment Pagination Consistency** - Deterministic RAND(seed) ensures consistent results across segment pages
- **"Any Campaign" Segment Rules** - Rules with "Any Campaign" now work correctly when no campaigns exist
- **Global Custom Fields** - Fixed global custom fields breaking subscriber subscription flow
- **MergeTagAlias Validation** - Reserved subscriber field names properly rejected as MergeTagAlias
- **Duplicate Journey Entry** - Prevented duplicate journey entry registration for active subscribers
- **Sender Domain Scoping** - Sender domain lookup in journey email sending scoped by UserID
- **Chart Line Colors** - Swapped chart line colors to correctly match legend icons
- **MySQL 8.0+ Compatibility** - Added SET sql_mode for MySQL 8.0+ installation compatibility
- **ClickHouse Retention** - Changed website events retention from infinite to 180 days
- **Env File Parsing** - Fixed support for parentheses in .oempro_*_env comment lines

### Security Patches

- Various security improvements and fixes

### Deprecations

- **ionCube Loader** - Removed all ionCube loader references
- **Legacy PHP Frameworks** - Removed includes/framework_1_7_1/ directory
- **Flash SWF References** - Removed all Flash/SWF file references
- **Obsolete Docker Configs** - Removed Docker configs for Elasticsearch, HAProxy, Kibana, SSH, and PHP 7.2/7.4/8.2/8.3
- **Legacy Files** - Removed cron.php, orphaned package-lock.json, and legacy directories

## v5.7.3

### Release Summary

Released January 3, 2026. Maintenance release focused on campaign monitoring, email validation fixes, and security hardening.

### New Features

- **Stuck Campaign Detector** - Automated detection and recovery system for campaigns stuck due to worker failures with webhook notifications and admin UI management
- **Enhanced Email Validation for Journeys** - Comprehensive validation and trimming for all email fields in journey actions to prevent delivery failures from whitespace issues
- **MySQL Slow Query Analysis Tool** - New CLI command for analyzing MySQL slow query log directly from command line

### Enhancements

- **Campaign Report UI** - Better scheduled campaign display with improved metrics visibility and increased column widths for Recipients/Delivered and Open/Click Rate
- **Log Management** - Enhanced logs:reset command now includes daily error logs and MySQL slow query log
- **Link Click Performance** - Added composite index on oempro_link_stats table for faster deduplication queries in large campaigns

### Bug Fixes

- **Journey Email Reply-To Validation** - Fixed validation errors caused by trailing whitespace in email addresses
- **Installation Theme and Permissions** - Resolved theme selection errors and file permission issues during fresh installations
- **Campaign Report Chart Overlap** - Adjusted chart positioning to prevent overlap with Scheduled link
- **Invalid Custom Fields During Subscription** - Added validation to skip invalid custom fields instead of failing entire subscription
- **Campaign Report Empty State** - Removed CREATE CAMPAIGN button from admin campaign report and improved Octeth Plug-Ins empty state messaging

### Security Patches

- **Current Password Requirement** - Added current password validation when users change passwords to prevent unauthorized changes if session is compromised
- **XSS Prevention** - Implemented whitelist validation for DatePreset parameter to prevent cross-site scripting attacks via URL parameters

### Deprecations

None

## v5.7.2

### Release Summary

Released December 29, 2025. Major release with multi-tag journey triggers, advanced campaign reporting, test database isolation, and critical SQL injection fixes.

### New Features

- **Multi-Tag Journey Triggers** - Trigger journeys when subscribers have multiple specific tags simultaneously for sophisticated automation workflows
- **Advanced Campaign Reporting Dashboard** - Admin campaign report page with advanced filtering, real-time velocity metrics, and batch statistics
- **API Documentation Generation System** - Automated documentation generation for all API endpoints integrated into development workflow
- **Journey Trigger Rate Limiting** - Prevents system overload from excessive journey triggers
- **Test Database Isolation** - Complete separation of test and production databases for safer development with automated setup
- **Granular MySQL Query Logging** - Per-request/process MySQL query logging for detailed debugging
- **Message-ID Header Storage** - Email threading support through Message-ID header storage
- **User-Level Sender Settings** - Per-user configuration for sender settings

### Enhancements

- **Redis Entity Caching** - Comprehensive caching for themes, delivery servers, user groups, custom fields, and lists with EntityCache pattern
- **Campaign Monitoring API** - Optimized endpoints with auto-interval for velocity calculations and batch status improvements
- **Database Performance** - Composite index on Journeys table, SQL precedence bug fixes, Redis KEYS replaced with SCAN for better performance
- **MySQL Connection Health** - Health checks in workers to prevent stale connections
- **Queue Table Caching** - Queue table existence caching for improved performance
- **Subscriber Tags API** - Bulk operations support for subscriber tags
- **Segment Retrieval Optimization** - SegmentID filtering for better performance
- **Journey API** - Bulk operations with improved error handling and proper error codes
- **Error Code Standardization** - Standardized ErrorCode field across API responses
- **CLI Modularization** - CLI refactored into modular structure for better maintainability
- **Plugin Hook Reference** - Complete documentation for plugin hook system
- **Config Parameter Standardization** - Unified configuration parameter naming
- **Order Parameter Validation** - Centralized validation for orderfield/ordertype parameters
- **Form Handler Refactoring** - Improved form handling architecture
- **Enhanced Campaign Pause** - Improved logic for pausing campaigns including Ready status
- **Docker Compose** - Support for docker-compose.override.yml with improved health checks and dynamic SendEngine container discovery

### Bug Fixes

- **Campaign Pause Logic** - Fixed ability to pause campaigns when status is Ready
- **Orphaned Workers** - Workers now properly terminated when campaign is deleted
- **Memory Exhaustion** - Fixed memory issues when storing campaign recipient domains
- **SMTP Error Handling** - Improved error message handling and logging
- **Delivery Worker Blocking** - Prevented workers from blocking on stdout
- **Website Event Triggers** - Support for both trigger format types
- **Case-Insensitive Triggers** - Fixed comparison for trigger types
- **Journey Validation** - Comprehensive validation for tags, lists, and parameters
- **Disabled Journey Filtering** - SQL-level filtering for better performance
- **Log File Permissions** - Resolved conflicts between Apache and root processes
- **XDebug Default** - XDebug now disabled by default for better performance
- **AuthToken Synchronization** - Multiple fixes for token regeneration and sync issues between sessions
- **Laravel Test Isolation** - Resolved phpdotenv configuration conflicts
- **Double JSON Encoding** - Fixed encoding issues in API responses
- **Array Key Preservation** - Fixed associative array key preservation issues
- **Tag Ownership Validation** - Added proper validation for tag ownership
- **404 Error Handling** - Improved handling of not found errors
- **PHP 5.6 Compatibility** - Various compatibility fixes for PHP 5.6
- **Docker Buildx** - Fixed manifest creation for multi-platform builds
- **SendEngine Discovery** - Fixed container discovery for SendEngine

### Security Patches

- **SQL Injection Prevention** - Fixed SQL injection vulnerabilities in order parameter validation across all API endpoints, tag trigger endpoints, and journey bulk operations
- **XSS Prevention** - Enhanced cross-site scripting prevention in admin views and controllers with proper input escaping
- **Authentication Token Management** - AuthToken now regenerates on password changes with improved token validation and sync

### Deprecations

- **HAProxy v2.2.32** - Upgraded to v3.3.1 with improved security features, better performance and updated configuration options

## v5.7.1

### Release Summary

Released December 4, 2025. Major release with journey builder enhancements, Google Postmaster Tools integration, and comprehensive system performance optimizations.

### New Features

- **Journey Decision Nodes** - Advanced conditional logic and branching with nested decision support
- **Send Email Actions** - Complete email action implementation with template selection and sender configuration
- **Multiple Journey Triggers** - EmailOpen, EmailLinkClick, CustomFieldValueChanged, JourneyCompleted, and Untag trigger support
- **Multiple Journey Enrollments** - Allow contacts to enroll in the same journey multiple times
- **Journey Statistics Screen** - Comprehensive journey analytics and performance tracking dashboard
- **Journey Activity Tracking** - Detailed execution tracking with 95% database load reduction
- **Journey Copy/Clone** - Clone entire journeys with proper action ID handling
- **Node Cloning** - Duplicate individual journey nodes within the builder
- **Google Postmaster Tools Integration** - Complete OAuth flow, data collection, automated monitoring with analytics dashboard
- **Automated Campaign Reports** - Schedule campaign reports to be generated and delivered automatically
- **Auto-Resend Campaigns** - Automated follow-up campaigns targeting non-openers
- **Email Template Preview** - Preview templates without associating them with lists or campaigns
- **Email Cloning** - Clone and resend functionality for existing emails
- **Custom Email Headers** - Journey/Action merge tag support in email headers
- **Campaign ISP/Domain Reports** - Normalized reporting table for optimized ISP and domain analytics

### Enhancements

- **MySQL Performance Optimization** - Comprehensive query optimization with strategic index hints for faster data retrieval
- **ClickHouse Optimization** - Increased concurrent queries to 200 with system log TTL optimization and disk usage monitoring
- **Session Management Extended** - Default session lifetime increased to 30 days to prevent premature logouts
- **UTF8MB4 Migration** - Complete database charset update from utf8 to utf8mb4 for better character support
- **Docker Hub Integration** - Consolidated Docker architecture for simplified deployment and management
- **Horizontally Scalable Send Engine** - Enhanced send engine with health monitoring and scalability support
- **Redis Caching System** - Implemented caching for subscriber counts, list counts, tags, and custom fields
- **Cache Invalidation** - Automatic cache clearing on subscriber and list mutations
- **Custom MySQL Profiles** - Support for custom MySQL configuration profiles
- **Phpdotenv Integration** - Enhanced .env file parsing with support for special characters
- **Enhanced Campaign Metrics** - Improved campaign performance display and tracking
- **Drag-and-Drop Improvements** - Enhanced drag-and-move functionality in journey builder

### Bug Fixes

91 bugs fixed including performance improvements, UI/UX fixes, and system stability enhancements.

### Security Patches

Security enhancements for Google Postmaster Tools OAuth handling and validation.

### Deprecations

None

## v5.7.0

### Release Summary

Released December 1, 2025. Infrastructure release focused on performance optimization, database improvements, and scalability enhancements.

### New Features

None

### Enhancements

- **MySQL Performance Optimization** - Comprehensive query optimization with strategic index hints for faster data retrieval
- **ClickHouse Optimization** - Increased concurrent queries to 200 with system log TTL optimization and disk usage monitoring
- **Session Management Extended** - Default session lifetime increased to 30 days to prevent premature logouts
- **UTF8MB4 Migration** - Complete database charset update from utf8 to utf8mb4 for better character support
- **Docker Hub Integration** - Consolidated Docker architecture for simplified deployment and management
- **Horizontally Scalable Send Engine** - Enhanced send engine with health monitoring and scalability support
- **Redis Caching System** - Implemented caching for subscriber counts, list counts, tags, and custom fields
- **Cache Invalidation** - Automatic cache clearing on subscriber and list mutations
- **Custom MySQL Profiles** - Support for custom MySQL configuration profiles
- **Phpdotenv Integration** - Enhanced .env file parsing with support for special characters

### Bug Fixes

62 features added, 91 bugs fixed, and 23 performance enhancements implemented.

### Security Patches

None

### Deprecations

None

## v5.6.0

### Release Summary

Major release featuring A/B testing, campaign auto-resend functionality, Event API, and MySQL 8.0 upgrade.

### New Features

- **A/B Testing** - Email campaign A/B testing with automatic winner selection
- **Campaign Auto-Resend** - Automated follow-up campaigns targeting non-openers with customizable settings
- **Event API** - Custom event tracking and subscriber behavior monitoring
- **Delete Subscriber Action** - Journey action for automated list management
- **Email-Level Controls** - Granular control over open tracking, link tracking, and UTM parameters
- **Custom Code Plugin** - Platform extensibility through custom code
- **User Overall Stats API** - Comprehensive reporting endpoint for user statistics
- **Website Event Personalization** - Personalize journey emails using website event data
- **Journey Webhook Improvements** - Enhanced security options for webhook actions
- **Custom Field Unique Identifier** - Flag for better subscriber tracking

### Enhancements

- **MySQL 8.0 Upgrade** - Upgraded from MySQL 5.7 to 8.0 for improved performance and security
- **UTF8MB4 Support** - Complete emoji and special character compatibility
- **Extended Session Lifetime** - PHP session lifetime extended to 30 days
- **Database Migrator Tool** - Improved schema management capabilities
- **Error Logging** - Enhanced error logging and monitoring
- **Revenue Tracking** - Improved revenue tracking and attribution
- **Website Event Tracker** - Updates with CDN support
- **Handlebar Improvements** - Advanced personalization capabilities
- **Database Indexes** - Additional indexes for better performance
- **Email Gateway Optimization** - Queue table optimization
- **Journey Event Trigger** - Advanced rules JSON criteria support
- **Webhook Customization** - Journey webhook payload customization
- **MySQL Query Optimization** - Optimized slow queries
- **Mailchimp Import** - Improved import functionality
- **ActiveCampaign Mapping** - Enhanced data mapping
- **Drip Import** - Upgraded import capabilities
- **Name Field Mapping** - Support for mapping full name to first and last name fields
- **Development Tools** - Added xdebug PHP module, improved MySQL configuration, SQL query debugging

### Bug Fixes

- **Default Sender Domain** - Fixed issue that could block campaign delivery
- **Admin Password Reset** - Resolved password reset functionality
- **Website Event Tracker** - Fixed subscriber association issues
- **Campaign Timezone** - Schedule now defaults to user's timezone instead of Hawaii
- **Tag Count** - Corrected tag count for deleted subscribers
- **Journey Trigger** - Fixed subscriber journey trigger for silenced custom events
- **Email Open Activity** - Resolved activity registration issue
- **Campaign Stats** - Fixed daily stats reporting
- **Tracking URL Validation** - Improved email tracking URL validation

### Security Patches

None

### Deprecations

MySQL 5.7 replaced with MySQL 8.0

## v5.5.5

### Release Summary

Simplified DNS setup and subscriber activity monitoring enhancements.

### New Features

- **One-Click Sender Domain DNS Record Setup:** Simplifies the process of setting up DNS records for sender domains. ([API documentation](https://dev.octeth.com/api-reference/sender-domains.html))
- **Subscriber Activity Monitor Enhancements:**
    - New ability to disable checks and logging for specific thresholds in the Subscriber Activity Monitor plugin.
    - Improved settings page UI for the Subscriber Activity Monitor.
    - New menu items 'Drop' and 'Subscriber Activity' added under 'Subscriber Activity Mon.' menu title.

### Enhancements

- **Admin Interface Improvements:**
    - Small improvements to the admin top header menu.
    - Subscriber Activity Monitor admin top menu placement changed.
- **Email System Enhancements:**
    - Updated the email subject format for preview emails.
- **Debugging and Error Reporting:**
    - Added debug mode settings and error reporting configuration.

### Bug Fixes

- **Typo Fix:** Corrected a typo in the codebase.
- **PHP Error:** Fixed an error during installation.
- **API Error Code Correction:** Corrected an API error code from 3 to 4.

### Security Patches

- **Database Migration Security** - Implemented db migration methods for transitioning from v5.5.4 to v5.5.5 securely

### Deprecations

None

## v5.5.4

### Release Summary

Website event tracking improvements, ClickHouse native access, and email bounce handling refactor.

### New Features

- **Cleanify Plug-In Update** - Enhanced functionality for the Cleanify Plug-In
- **ClickHouse Native Access** - Enabled direct access to ClickHouse native port 9000

### Enhancements

- **Website Event Tracking** - Improved supervisor process to prevent hanging and ensure no events are lost

### Bug Fixes

- **Email Bounce Handling** - Refactored logic for improved reliability and performance

### Security Patches

None

### Deprecations

None

## v5.5.3

### Release Summary

Campaign sharing improvements, MySQL error fixes, error logging enhancements, and security updates.

### New Features

- **Campaign Share Links** - Added copy link option for easier sharing

### Enhancements

- **Error Logging** - Enhanced system-wide error logging for better troubleshooting
- **Column Collation** - Unified column collation across all table columns
- **Segment Management UI** - Updated to use new RulesJSON for improved segment rule handling
- **Admin Dashboard** - Removed product news section for cleaner interface

### Bug Fixes

- **MySQL Campaign Sending** - Fixed MySQL errors during email campaign sending
- **RevenueHit Journey Trigger** - Resolved journey trigger issue
- **SSL Renewal** - Fixed SSL renewal issue with HAProxy and Certbot

### Security Patches

- **Ioncube Encryption** - Updated encryption settings for improved security and compatibility

### Deprecations

- **Upgrade Script** - Removed upgrade.sh script

## v5.5.2

### Release Summary

Journey triggers, automated SSL renewal, phone verification, and email security enhancements.

### New Features

- **Journey Triggers** - Added new journey triggers for workflow automation based on specific actions or criteria
- **HAProxy SSL Certificate Renewal** - Automated SSL certificate renewal process
- **Phone Verification on Signup** - Required phone verification for enhanced security when signing up to send emails

### Enhancements

- **Email Whitelist** - Improved whitelist functionality for better email sending control
- **Subscriber Filtering** - Filter and manage subscribers by failed delivery attempts
- **Email Gateway Personalization** - Enhanced personalization options in email gateway
- **Campaign API Sorting** - Sort campaigns by scheduled time in Campaign.Get API endpoint
- **Link Redirection Security** - Enhanced security measures to prevent hijacking and unauthorized redirects
- **Sender Domain Infrastructure** - Backend improvements for sender domain management
- **Documentation Templates** - Streamlined GitHub issue and pull request templates

### Bug Fixes

- **Campaign Copy Feature** - Fixed RulesJsonBundle parameter not being copied in Campaign.Copy API
- **Email Import** - Fixed bug preventing import of single email address without newline

### Security Patches

- **Email Address Suppression List** - Implemented whitelist feature for improved handling of sender domains and campaign rules

### Deprecations

None

## v5.5.1

### Release Summary

Email preview customization, revenue calculation, and improved admin user management.

### New Features

- **Email Previews Customization** - Pass FromName and FromEmailAddress for email previews for more personalized previewing
- **Revenue Calculation** - Track and analyze campaign performance with revenue calculation feature

### Enhancements

- **System Components Check** - Improved system stability with thorough component checking
- **Sub Admin User Management** - Sub admins can view all users in impersonated user list
- **Drip Importer** - Enhanced functionality for better data handling
- **Campaign Queue Maintenance** - Automatic deletion of old campaign queue tables via cron job
- **Upgrade Tool** - Preserves custom changes to config.inc.php

### Bug Fixes

- **Vendor Directories** - Removed unnecessary vendor directories
- **Clone Journey Endpoint** - Fixed journey cloning functionality
- **Subscriber.Import API** - Resolved Drip-related validation errors

### Security Patches

None

### Deprecations

None

## v5.5.0

### Release Summary

Major release with API enhancements, website event tracking, journey metrics, and import integrations.

### New Features

- **Campaigns.Get API** - Support for CampaignStatus=Scheduled parameter
- **Campaign Activity Subscribers** - Get list of subscribers for specific email campaign activities
- **Website Event Segmentation** - Filter and segment subscribers based on website interactions
- **Customizable Activity Tracker** - Customization support for web activity tracking script
- **Journey Email Metrics** - Performance metrics for email actions within journeys
- **Email Gateway Support** - Enhanced ListID and SubscriberID support
- **User API Key Management** - Endpoints for managing user API keys
- **Subscriber API Endpoints** - Create and Update endpoints for subscriber management
- **MessageBird SMS Connector** - SMS communication channel integration
- **Antivirus Plugin** - Email attachment virus scanning
- **Mailchimp Import** - Import integration for Mailchimp data
- **ActiveCampaign Import** - Import tool for ActiveCampaign migration

### Enhancements

- **SMTP Error Messages** - Improved error handling for clearer communication
- **Octeth Branding** - Updated UI texts and database values
- **Performance** - System-wide performance improvements including query and campaign delivery optimizations
- **API Notation** - Standardized request and response notation
- **Security** - Connection limiter for email gateway and ACL rules updates

### Bug Fixes

- **RSS Feeds** - Fixed conflict issue with multiple RSS feeds
- **SMTP Password** - Made SMTP password optional as intended
- **Segment Counts** - Updated expiration time to 30 seconds
- **Journey API** - Optimized Journey Action Subscribers API endpoint
- **Email Recipients** - Updated recipient handling and credit calculation

### Security Patches

Connection limiter for email gateway and ACL rules updates.

### Deprecations

None

## v5.1.1

### Release Summary

Custom email headers, link proxy add-on, and IMAP-powered bounce handling.

### New Features

- **Custom Email Headers** - Setup custom email headers with personalization support for each user account
- **Link Proxy Add-On** - Proxy service for email link tracking
- **IMAP Bounce Handler** - IMAP powered inbound bounce and list-unsubscribe MX server add-on

### Enhancements

- **Segment Engine** - Minor performance improvements

### Bug Fixes

Various bug fixes.

### Security Patches

None

### Deprecations

None

## v5.1.0

### Release Summary

Sender domain management, fallback personalization, and containerized backend processes.

### New Features

- **Suppression List Pagination** - Pagination and search features for user account suppression lists
- **Sender Domain Management** - Management section for sender domains in user area
- **Containerized Backend** - Backend daemon processes and cron jobs managed by separate containers for easier scaling
- **Fallback Personalization** - Fallback values when custom field is empty for recipient

### Enhancements

- **List Suppression** - List suppression settings enabled by default
- **Webhook Payload** - Improved list subscription webhook payload
- **Campaign Content** - HTML and plain text email content enabled by default for simplified campaign create flow
- **Timezone DST** - Improved DST calculation for scheduled campaigns
- **Custom Field Type** - Changed custom field data type from TEXT to LONGTEXT
- **Stripo Builder** - Session timeout prevention improvements

### Bug Fixes

None mentioned.

### Security Patches

None

### Deprecations

None

## v5.0.3

### Release Summary

Personalization enhancements, delivery metrics, and campaign KPI improvements.

### New Features

- **MFROMDomain Merge Tag** - Support for %MFROMDomain% in email from header
- **Delivery Metrics** - System-wide daily, weekly, monthly, and yearly delivery metrics
- **Campaign Personalization Tags** - Campaign ID, Hashed Campaign ID, and Campaign Name tags
- **Remote Content Fetch** - Pre-email delivery remote content fetch merge tag
- **JSON Custom Field Personalization** - Support for JSON data in custom fields
- **Merge Tag Functions** - Functional merge tags for advanced personalization
- **Subscriber Activity Logging** - Log latest subscriber email activities

### Enhancements

- **Delivery Server Ordering** - Improved list ordering in user groups
- **Personalization** - General personalization improvements
- **Campaign KPI Metrics** - Enhanced metrics on campaign browse page
- **Timezone Display** - Display timezone for scheduled campaigns
- **Schedule Intervals** - Campaign schedule minute intervals set to every 5 minutes
- **IMAP Bounce Processing** - IMAP-based hard bounce and FBL processing module
- **User Search** - Ability to search for user ID
- **List Dashboard** - Display opt-in pending subscribers count
- **Webhook Methods** - POST method support for inbound webhooks
- **User Names** - User first and last names are optional, company name can be used

### Bug Fixes

None mentioned.

### Security Patches

None

### Deprecations

None

## v5.0.2

### Release Summary

CLI installation tool, user management improvements, campaign cloning, and email delivery engine enhancements.

### New Features

- **CLI Installation Tool** - Command line installation tool for simplified setup
- **Coming Soon Feature Toggle** - Option to hide "Coming Soon" features from user area
- **Email Campaign Cloning** - Clone feature for duplicating draft email campaigns
- **Powerful Delivery Engine** - Enhanced send engine with capacity for 10 million+ daily deliveries
- **Daily Delivery Limit** - Set daily email delivery limits on top of monthly limits
- **Simplified Campaign Creation** - One-step campaign creation process
- **Multi-Role Sub Admins** - Sub-administrator accounts with different access permissions

### Enhancements

- **User Management** - Improved user group management with user counts, search filters, and sorting
- **RemoteContent Personalization** - Send recipient data to remote content sources
- **RSS Campaign Performance** - Performance improvements for RSS-to-email campaigns

### Bug Fixes

- **Reply-To Address** - Fixed enforced from email address feature reply-to issue

### Security Patches

- **Tracking Link Security** - Security update for tracking links to prevent third-party phishing attacks

### Deprecations

None

## v5.0.1

### Release Summary

Advanced personalization features, email builder integrations, and audience engagement metrics.

### New Features

- **Randomized Segment Audience** - Set segment audience size and randomize target recipients for varied campaign targeting
- **Email Content Spinning** - Generate content variations using spinning syntax for unique email content
- **CTR Retention Cohort** - Track audience CTR engagement over time for optimized campaigns
- **Randomizer Merge Tags** - Insert randomized strings and numbers for unique content
- **JSON Custom Field Personalization** - Inject and use JSON data in custom fields for advanced personalization
- **Conditional Content Personalization** - Flexible email layout customization based on subscriber data
- **Stripo Email Builder** - Drag-and-drop Stripo.email builder integration
- **Unlayer Email Builder** - Drag-and-drop Unlayer.com builder integration
- **SpamAssassin Restrictions** - Restrict campaigns based on SpamAssassin score threshold
- **SMS Marketing Module** - SMS communication channel support
- **Email Gateway Module** - Enhanced email gateway capabilities
- **SSL Reverse Proxy Module** - On-demand SSL and reverse proxy support

### Enhancements

- **Campaign Resend Flow** - User experience improvements
- **TLS Crypto** - Updated TLS cryptography
- **Segment Engine** - SQL query improvements
- **Docker Container** - Apache version upgrade in frontend container
- **Journey Triggers** - Subscribe/Unsubscribe from ALL lists event trigger
- **Export Processes** - Ability to rename audience export processes
- **Conditional Personalization** - General improvements

### Bug Fixes

Various bug fixes.

### Security Patches

Various security patches.

### Deprecations

None
