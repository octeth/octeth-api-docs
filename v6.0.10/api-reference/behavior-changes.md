---
layout: doc
title: API Behavior Changes in v6.0.10
description: Deliberate API behavior changes in Octeth v6.0.10 that an existing integration can observe, with an upgrade checklist
---

# API Behavior Changes in v6.0.10

This page lists every deliberate change in v6.0.10 that an existing integration can observe, so you can check your code against it before upgrading.

## Tier 1: changes that can break an integration

### `user.apikey.list` no longer returns the full API key

Octeth now stores user API keys only as a keyed hash (issue #4304), so `user.apikey.list` returns every key masked in its `APIKey` field: eight asterisks followed by the key's last four characters, for owners and team members alike. The full key is returned once, by `user.apikey.create`. Every existing key keeps working unchanged. An integration that reads its key back from `user.apikey.list` instead of storing it must copy the key before upgrading, or create a new one afterwards. Sub-admin keys were already shown only by `admin.subadmin.apikey.regenerate`, and `emailgateway.getapis` still returns the full sender API key to its owner.

### `user.update` asks for the current password to turn off two-factor authentication

A `user.update` call authenticated as the user (a user session or a user API key) that sends `Cancel2FA=true` now has to send `CurrentPassword` too (issue #4382). Without it the call answers `ErrorCode 9`, with a wrong one `ErrorCode 10`, and two-factor authentication stays on. The classic Account screen has always asked for the password, so only an integration that turned 2FA off through the API is affected. A call authenticated with the admin API key is not asked for it. The new `user.2fa.enrol`, `user.2fa.verify` and `user.2fa.disable` commands are the owner's own two-factor flow.

### Anonymous `subscriber.subscribe` calls are rate limited and Turnstile checked

A `subscriber.subscribe` call to `api.php` without a credential now gets the protection the public sign-up form already had (issue #4452). Each client address can make 30 anonymous calls to any list and 10 to one list in 10 minutes, a budget shared with `subscribe.php`. A call over either answers HTTP 429 with a `Retry-After` header and `ErrorCode 15`. When a list in `ListID` has `PublicSubscribeTurnstile` on and the operator configured Turnstile, the call must send a valid `cf-turnstile-response` token or it answers HTTP 403 with `ErrorCode 16`. Nothing is written for a refused call. The address is the one Octeth sees the request come from, never the `IPAddress` parameter.

Calls authenticated with the account's API key or session are not affected when that account owns every list in `ListID`, nor are calls with the admin API key. A server that forwards many visitors' sign-ups to `api.php` sends them all from one address, so authenticate those calls with the account's API key, or raise `SUBSCRIBE_RATE_LIMIT_PER_IP` and `SUBSCRIBE_RATE_LIMIT_PER_IP_PER_LIST` (0 turns a budget off). Subscribe requests sent by email and incoming subscription webhooks are not affected.

### Anonymous `subscriber.optin` calls are refused

A `subscriber.optin` call to `api.php` now needs a credential (issue #4457). A call with no user API key or session, no admin credential and no internal signature answers HTTP 401 with `ErrorCode 99998` and changes nothing. A user may only confirm or reject pending subscribers on lists they own, and another account's list answers `ErrorCode 4`, the same as an unknown list. The confirmation and reject links in opt-in emails (`oc.php?p=...`) keep working unchanged. `opt_confirm.php` no longer accepts plain `ListID`, `SubscriberID` and `Mode` parameters or a base64 `p` value: Octeth never sent those link forms, and such a request now shows the error page. A team member now needs the `Audience.Manage` permission to call `subscriber.optin`.

### A subscriber session can no longer subscribe itself with `subscriber.update`

A `subscriber.update` call made by the subscriber themself (`Access=subscriber`, after `subscriber.login`) may now only withdraw consent (issue #4460). `SubscriptionStatus` may be `Unsubscribed` or `Opt-Out Pending`. `Subscribed`, `Opt-In Pending` and any `BounceType` answer `ErrorCode 12` and change nothing. A non-empty `EmailAddress` is refused the same way (issue #4466): a subscriber session cannot change the address of its own record, because the confirmed status would carry over to an address that never confirmed. `UnsubscriptionIP` and `UnsubscriptionDate` are ignored for such a call, which records the request's address and time. The subscriber area's profile page, which sends only custom fields, is unaffected, and so are calls made with the account's API key or session and admin calls.

### `subscriber.get`, `subscriber.get.activity` and `subscriber.update` refuse admin access

`subscriber.get`, `subscriber.get.activity` and `subscriber.update` now refuse `Access=admin`, and refuse an admin session call through `api.php` that names no `Access`. Call them with the account's API key or session instead.

### The old user area redirects to the new user interface

Every page of the old user area at `/app/user/` now answers a permanent redirect (HTTP 301) to the new user interface (issue #4380). A page with a direct equivalent, such as a campaign report or a list's subscribers, opens that page. Anything else opens the new interface's landing page. The site root `index.php` redirects to the new interface too. Two paths stay where they are: `/app/user/css`, which the subscriber area and email previews load, and `/app/user/logout/`. Plugin pages under `/app/<plugin>/`, plugin webhooks and plugin metrics endpoints are not redirected.

A sign-in form on another site that posts `Command=Login`, `Username` and `Password` to `/app/user/` keeps working. The post is forwarded (HTTP 307) to the new interface, which signs the person in and opens their landing page. An account with two-factor authentication continues on the new interface's code page, so a `TFACode` field in the form is not read. A `RedirectURL` field is ignored. A failed sign-in opens the new interface's sign-in page with a message. Any other form that posts to `/app/user/` is refused with HTTP 410 and changes nothing.

A plugin page that requires a signed-in user now sends a signed-out visitor to the new interface's sign-in page and back to the plugin page afterwards. Plugin pages open only for the account owner. A team member or a staff member who follows a plugin link sees a message instead.

The `UserFrontend` check of `system.health` now loads the new interface's sign-in page. See the `system.health` reference.

## Tier 2: shape and value changes

### `admin.bounce.webhook.get` reveals `BOUNCE_WEBHOOK_SECRET`

`SignatureSecret` is now the value of the new `BOUNCE_WEBHOOK_SECRET` setting instead of a value derived from `ADMIN_API_KEY` (issue #4310). The response shape is unchanged. On an upgraded install the upgrade pins the previous value into the setting, so the command returns the same secret as before until you change `BOUNCE_WEBHOOK_SECRET`. A fresh install returns its own random value. Rotating `ADMIN_API_KEY` no longer changes the secret, and the secret no longer authorizes Octeth's internal `/system/*` calls.

### 2FA recovery keys are stored as a hash, SMS webhook secrets are encrypted

Once two-factor authentication is on, Octeth keeps only a one-way hash of the recovery key for user accounts, administrators and team members (issue #4342). The key is still shown once at enrolment, by `admin.2fa.provision`, `member.2fa.enrol` and the `user.update` call that enables 2FA (`MFA_RecoveryCode`), and it still turns 2FA off at `user.login`, `user.switch`, `admin.login` and `member.login`. One value changes: when a user account that turned 2FA off with its recovery key enables 2FA again, `MFA_RecoveryCode` is a new key instead of the previous one, because the previous one can no longer be read. The SMS gateway webhook secret is stored encrypted with `SECRETS_KEYS`. `admin.smsgateway.webhook.get`, `admin.smsgateway.webhook.rotate` and the callback URLs return the same plaintext secret as before.

### The public subscription form is rate limited and bot checked

Every post to `subscribe.php` now counts against two budgets per client address, by default 30 posts to any list and 10 to one list in 10 minutes (issue #3961). A post over either is refused with HTTP 429 and the generic error page. Forms built by `listintegration.generatesubscriptionformhtmlcode` carry a guard marker, a honeypot field and a fill-time field: a marked post that fills the honeypot or arrives sooner than 3 seconds after the form loaded is dropped silently, with the normal success response and nothing written. Forms without the marker are not bot checked. A list can also require Cloudflare Turnstile with the new opt-in `PublicSubscribeTurnstile` parameter of `list.update`, which works once the operator sets `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. Anonymous `subscriber.subscribe` calls to `api.php` share these budgets and the Turnstile check, see [the Tier 1 entry](#anonymous-subscriber-subscribe-calls-are-rate-limited-and-turnstile-checked). `list.get` and `list.update` responses gain the `PublicSubscribeTurnstile` field.

### `campaign.copy` copies the email attachments

The emails of a copied campaign now carry the source emails' file attachments (issue #4383). The response is unchanged. Before v6.0.10 the copy was sent without them. New in the same change: `attachments.get`, `attachment.upload` and `attachment.get`, and an opt-in `EnforceEditGuard` parameter on `attachment.delete`. Without that parameter `attachment.delete` behaves as before.

### `user.login` refuses an account whose password reset staff forced

The new `admin.users.passwordreset.force` (issue #4397) flags user accounts after a breach. A flagged account's `user.login` with the right password answers `ErrorCode` `[3]` and `ErrorText` `["Password reset required"]` until a new password is chosen through `user.passwordremind` and `user.passwordreset`, which keep working for a flagged account even when user password reset is turned off. The same refusal applies to commands authenticated with `Username` and `Password` and to SSO password sign-ins. `user.passwordreset` gains `ErrorCode 5` when a flagged account sends its current password as `NewPassword`. Unflagged accounts are unchanged, and `APIKey` logins are not affected.

The forced password reset now also refuses Google and SSO sign-ins (issue #4431). `user.switch` with `SignInMethod` `google` or `sso` answers a flagged account with `ErrorCode 11` and `ErrorText` "Password reset required", and `/app/sso` refuses it for an `id` token as well as for a username and password, in both Perform Login and legacy session modes, counted as a failed SSO request. The SSO `id` form was exempt in the first release of the feature. Staff impersonation through `user.switch` without `SignInMethod`, team member sign-ins and `APIKey` logins are not affected.

### Team members can be required to choose a new password

The new `admin.user.member.passwordreset.force`, and `admin.users.passwordreset.force` with the opt-in `IncludeTeamMembers` (issue #4433), require a new password from team members after a breach. A flagged person's `member.login` with the right password answers `ErrorCode` `8` and `ErrorText` "Password reset required", and `team.invitation.accept` with the right password answers `ErrorCode` `16` with the same text. Their open person and member sessions end with error `99998` and `MemberSessionEnded` `password_reset_required`. `member.passwordremind` and `member.passwordreset` keep working, and a new password clears the flag. Team member lists (`admin.user.members.list`, `team.member.list`) and the member objects other team commands return gain the `PasswordResetRequired` field. Unflagged team members are unchanged, and `admin.users.passwordreset.force` without `IncludeTeamMembers` answers exactly as before.

### `subscribers.export.get` serves a JSON export as JSON

A `Download` of a job exported with `ExportFormat=json` is now served as `application/json` with a `.json` file name (issue #4385). Before v6.0.10 it was labelled `text/csv` with a `.csv` name, although the body was JSON. The body is unchanged. In the same change, list rows gain `DownloadSize`, `subscribers.export.post` accepts `ExportFormat` `xml` and `tab` (error 9's message now names all four formats), and the new `subscribers.export.update` and `subscribers.export.delete` rename and delete export jobs.

### SSO sources with Perform Login sign people in to the new interface

An SSO sign-in link of a source with **Perform Login** now lands the person in the new interface at `/user/` instead of the legacy user area at `/app/user/overview/` (issue #4380). `/app/sso` keeps its address, its parameters and all of its checks: the broker token is decrypted, its time and single use are checked, and the account is found or created exactly as before. What changes is the last step. `/app/sso` no longer opens a legacy user-area session in the browser. It answers with a 302 to `<your app URL>/user/sso/complete?token=...` (the `/user` part follows `UI_CUSTOMER_PREFIX`), and the new interface redeems that one-time token, valid for 60 seconds, through `user.switch` with the new `SignInMethod` value `sso`. A session already open in that browser, for any account, is replaced.

Visible effects for an integration:

- A broker that followed the redirect and expected to land on `/app/user/overview/` lands on the interface's start page. A broker or test that read the legacy `PHPSESSID` cookie set by that response gets no legacy session.
- The source's **Sign-ins** count and the `user.login` operator webhook event (`method` `sso`) are recorded when the interface redeems the token, once. A link opened in a browser that never reaches the interface counts as a successful token but not as a sign-in.
- The IP allow-list and the login limiter of the user area now apply to an SSO sign-in with Perform Login, as they do to every other sign-in. A refused sign-in lands on the interface's sign-in page with a message.
- The account audit log records the sign-in as an owner sign-in (`user.signin.sso`).

Unchanged: sources with **Return User Data** (the JSON response, including `_SessionID`), sources with neither option (`{"error":false,"message":"Signed in"}`), every error response of `/app/sso`, and `user.switch` calls without `SignInMethod` `sso`.

### Client addresses behind Docker's userland proxy resolve to the gateway

`INTERNAL_PROXY_NETWORKS` now lists the bundled proxies by address instead of the `192.168.99.0/24` compose network (issue #4418), and the upgrade rewrites the old value. A request that reaches Octeth through Docker's userland proxy (IPv6 to an IPv4-only compose network, rootless Docker, a daemon without iptables, or a request from the server itself) now resolves to `192.168.99.1` instead of whatever `X-Forwarded-For` it sent. That address is what the admin and user IP allow-lists, login history, rate limits, `SubscriptionIP`, `OptInIP` and `UnsubscriptionIP` see for those requests. A request through HAProxy, Caddy or the new user interface still resolves to the visitor. An integration that calls Octeth from the server itself with an `X-Forwarded-For` header naming another address no longer has that address used. See `INTERNAL_PROXY_NETWORKS` on [the configuration page](../getting-started/octeth-configuration) for keeping real IPv6 addresses.

### Template conditions accept only merge tags, values and operators

A <code v-pre>{{ if }}</code>, <code v-pre>{{ elseif }}</code> or <code v-pre>{{ unless }}</code> condition in an email, SMS, journey webhook or header can now hold only merge tags, quoted values, numbers, `true`, `false`, `null`, parentheses and operators (issue #4417). A condition with anything else is treated like a condition with a syntax error: the content is sent with its merge tags unparsed. Text outside the tags is always sent as written. Comparisons between a merge tag and a number now give the same result on every PHP version Octeth runs, so a condition such as <code v-pre>{{ if Subscriber:Points == 0 }}</code> with an empty field takes the first branch, as it always has on the PHP 5.6 workers.

### `set_value()` escapes a form field every time it is printed

The classic interface's `set_value()` form helper now HTML-escapes its value on every call (issue #3420). Before, it escaped a field only the first time a page printed it and returned the raw value on later calls for the same field name, so a page that showed one field twice printed the second copy unescaped. A custom plugin template that printed a field twice and wrapped the later copy in `esc()` or `htmlspecialchars()` to make up for it now shows that copy double-encoded (`&amp;amp;` instead of `&amp;`). Plugins that print `set_value()` directly need no change.

### OAuth dynamic client registration is closed on installations that never used it

`POST /oauth/register` now answers 404, and `/.well-known/oauth-authorization-server` no longer lists `registration_endpoint`, unless `MCP_DYNAMIC_REGISTRATION` allows it (issue #4395). `on` opens registration to anyone and `off` closes it. The default, `auto`, keeps registration open only on an installation where a customer or staff member has already approved an assistant that registered itself (a disconnected one counts), so an upgraded installation that never approved one is closed. An MCP client that supports Client ID Metadata Documents (`client_id_metadata_document_supported` is still `true`) is not affected. Registered clients that never obtained a token or code within a day, or are idle for 90 days with no live connection, are deleted daily, so a client that registered and never connected must register again. See `MCP_DYNAMIC_REGISTRATION` on [the configuration page](../getting-started/octeth-configuration).

### Five account time zones follow their real zone

Five account time zone labels resolved to a zone PHP rejects or to the wrong country (issue #4183). They now resolve as follows, with daylight saving time: `(GMT-03:00) Greenland` to `America/Nuuk`, `(GMT) Edinburgh` to `Europe/London`, `(GMT+01:00) Bern` to `Europe/Zurich`, `(GMT+06:30) Rangoon` to `Asia/Yangon`, and `(GMT+02:00) Kyev` to `Europe/Kyiv` instead of `Europe/Minsk`. This applies to campaign scheduling, SMS campaigns, journey ScheduledPull time windows and dates shown in the user area. Before, a scheduled campaign whose time zone resolved to one of the first four never started, a recurring one stopped the campaign check with an error, and a journey window ran on the label's fixed offset. A Kyev account's journey window opened an hour early in winter. The stored labels are unchanged. A one-time campaign that was stuck sends after the upgrade, see [Accounts in five time zones move to their real zone](../getting-started/upgrading-octeth#accounts-in-five-time-zones-move-to-their-real-zone).

### The SMS workers run on PHP 8.4

The nine SMS worker programs now run on `/usr/bin/php8.4` instead of `/usr/bin/php5.6` (issue #4374, part of #4364). Sending, delivery reports, replies, opt-outs, event counts and Keitaro clicks give the same results as on PHP 5.6. The API and the classic interface still run on PHP 5.6. The workers load your enabled plugins, so plugin code they run now runs on PHP 8.4 too.

| Program in `oempro.conf` | Script | Roll back to PHP 5.6 |
|---|---|---|
| `oempro_sms_queue_processor` | `cli/sms_queue_processor.php` | `command=/usr/bin/php5.6 /var/www/html/cli/sms_queue_processor.php` |
| `oempro_sms_campaign_enqueue` | `cli/sms_campaign_enqueue_worker.php` | `command=/usr/bin/php5.6 /var/www/html/cli/sms_campaign_enqueue_worker.php` |
| `oempro_sms_campaign_release` | `cli/sms_campaign_release_worker.php` | `command=/usr/bin/php5.6 /var/www/html/cli/sms_campaign_release_worker.php` |
| `oempro_sms_keitaro_poller` | `cli/sms_keitaro_poller.php` | `command=/usr/bin/php5.6 /var/www/html/cli/sms_keitaro_poller.php` |
| `oempro_sms_campaign_sender` | `cli/sms_campaign_sender.php` | `command=/usr/bin/php5.6 /var/www/html/cli/sms_campaign_sender.php` |
| `oempro_sms_events` | `cli/sms_events_worker.php` | `command=/usr/bin/php5.6 /var/www/html/cli/sms_events_worker.php` |
| `oempro_sms_delivery_reports` | `cli/sms_delivery_report_processor.php` | `command=/usr/bin/php5.6 /var/www/html/cli/sms_delivery_report_processor.php` |
| `oempro_sms_inbound` | `cli/sms_inbound_processor.php` | `command=/usr/bin/php5.6 /var/www/html/cli/sms_inbound_processor.php` |
| `oempro_sms_optout_unsubscribe` | `cli/sms_optout_unsubscribe_worker.php` | `command=/usr/bin/php5.6 /var/www/html/cli/sms_optout_unsubscribe_worker.php` |

To roll a program back, replace its `command=` line in `_dockerfiles/supervisor-processes/oempro.conf` with the line in the table, then run `docker exec oempro_supervisor supervisorctl reread` and `docker exec oempro_supervisor supervisorctl update <program>`. An upgrade replaces `oempro.conf`, so repeat the rollback after each upgrade until the cause is fixed.

### The export, verification, sender domain verifier and webhooks workers run on PHP 8.4

Four back-office worker programs now run on PHP 8.4 instead of PHP 5.6 (issue #4373, part of #4364). Exports, email verification runs, sender domain checks and webhook deliveries give the same results as on PHP 5.6: the export files and webhook bodies are byte-identical. The API and the classic interface still run on PHP 5.6. The workers load your enabled plugins, so plugin code they run now runs on PHP 8.4 too.

Each program's binary is now a setting in `.oempro_supervisor_env`, so a rollback survives later upgrades:

| Program in `oempro.conf` | Script | Setting in `.oempro_supervisor_env` |
|---|---|---|
| `oempro_exports` | `cli/export_worker.php` | `OEMPRO_PHP_BIN_EXPORTS` |
| `oempro_verification` | `cli/verification_worker.php` | `OEMPRO_PHP_BIN_VERIFICATION` |
| `oempro_sender_domain_verifier` | `cli/sender_domain_verifier.php` | `OEMPRO_PHP_BIN_SENDER_DOMAIN_VERIFIER` |
| `oempro_webhooks_worker` | `cli/webhooks_worker.php` | `OEMPRO_PHP_BIN_WEBHOOKS_WORKER` |

To roll a program back to PHP 5.6, set its setting to `/usr/bin/php5.6` in `.oempro_supervisor_env`, then recreate the container with `docker compose up -d --force-recreate oempro_supervisor` (`supervisorctl reread` alone does not pick up the change). The upgrade keeps the value, so the program stays on PHP 5.6 until you set it back to `/usr/bin/php8.4`. A missing or unrecognised value runs PHP 8.4, and the container log names it.

### Upgrades from v6.0.10 refuse an unsigned package

`./cli/octeth.sh upgrade` now stops with exit code `1` when the release zip carries no signature or the installed release cannot check it, and changes nothing (issue #4485). On v6.0.9 both cases only printed a warning. A signature that does not verify already stopped the upgrade and still does. The installed release makes the decision, so this first applies to upgrades run from v6.0.10, such as v6.0.10 to v6.0.11. The upgrade from v6.0.9 to v6.0.10 still only warns. Every release zip from v6.0.9 on is signed, so a correctly downloaded package is not affected. For a package Octeth support sent directly, or when the check cannot run, compare the zip's SHA-256 with the changelog and re-run with `--allow-unsigned`, which applies to that run only. See [Package signature](../getting-started/upgrading-octeth#package-signature).

### Two API commands refuse non-string values that stopped a PHP 8.4 worker

`journey.actions.update` now refuses a Webhook action whose `WebhookSecurity` `Method`, `SecretKey` or `HeaderName` is not a string, Decision branches included, with error code 20. `subscribers.export.post` now refuses a `FieldsToExport` that is not a list of field names (a string, or a list with a non-string element) with error code 13. Both values were accepted before and broke the delivery later: on PHP 8.4 an array `HeaderName` stopped the webhooks worker and a non-string field stopped the export worker (issue #4373). A request with string values is unaffected, and an empty `FieldsToExport` still exports `EmailAddress`.

A webhook queued from an action saved earlier with an array `HeaderName` is sent without the signature header, as on PHP 5.6. An export job saved earlier with a non-string field ends as `Failed` on PHP 8.4.

### Restricted sub-admins are held to their user groups on campaign reports and `user.snapshot`

`campaign.recipients.get`, `campaign.linkclicks.get`, `campaign.recipients.activity.get`, `campaign.abtest.get`, `email.smtp.render` and `user.snapshot` now apply a sub-admin's allowed user groups when called with admin access (issue #4475). A sub-admin limited to some user groups gets the same answer for a campaign or account outside them as for one that does not exist: `ErrorCode 3` on the four campaign commands, an error with code `1` ("Invalid UserID parameter") on `email.smtp.render`, and `ErrorCode 5` on `user.snapshot`. The master admin API key, admins without a group limit and user calls see no change.

### `campaign.get` reads only the integer form of `CampaignID`

`campaign.get` and `campaign.recipients.get` now read `CampaignID` as an integer. A plain id such as `1170` returns the same campaign as before, and a non-numeric value still returns `ErrorCode 2`. Send `CampaignID` as a plain integer.

## Upgrade checklist

- If your website hosts a sign-in form that posts to `/app/user/`, test it after the upgrade. It keeps working, but a two-factor account now finishes signing in on the new interface, and the form's `RedirectURL` is no longer followed.
- Bookmarks and links to `/app/user/...` keep working through the redirect. Update links you control to the new interface's addresses (by default under `/user/`).
- A link to a failed-import CSV (`/app/user/subscribers/downloadfailed/...`) now opens the lists page. The new interface shows the failed row count on the import, without the CSV.
- A password reset link sent before the upgrade (`/app/user/passwordreminder/reset/...`) opens the new interface's Forgot password page. Request a new reset email there.
- If a CDN, WAF or proxy rule allows `/app/user*` but blocks the new interface's prefix, allow the prefix as well, or customers cannot sign in.
- If a plugin page in your install keeps returning to the dashboard with "The plugin page did not accept your sign-in", the new interface and the legacy application do not share a host name. Serve both from `APP_URL`.
- If an SSO broker or a monitoring check asserts the redirect target of a Perform Login link, update it to expect `/user/sso/complete`.
- If an integration turns off an account's two-factor authentication with `user.update` `Cancel2FA=true` on a user session or user API key, send the account's `CurrentPassword` with it, or use `user.2fa.disable`.
- Copy every user API key your integrations read back from `user.apikey.list` before upgrading: afterwards the list shows only the last four characters. Downgrading after v6.0.10 has run its upgrade: user and sub-admin API keys no longer authenticate and have to be created again on the older version, because their plaintext is gone. Keep the pre-upgrade database backup if you may need to roll back.
- If you rotated `ADMIN_API_KEY` on v6.0.9 or earlier and your bounce senders started failing, update them to the secret the staff Bounce processing screen shows after the upgrade. From v6.0.10, rotating `ADMIN_API_KEY` does not affect bounce senders. Rotating it after upgrading is optional: it separates the bounce secret from the internal signature, see `BOUNCE_WEBHOOK_SECRET` under Bounce Webhook Authentication on [the configuration page](../getting-started/octeth-configuration) for what else the new key changes.
- Downgrading after v6.0.10 has run its upgrade: recovery keys of accounts with 2FA on no longer work (the password and the authenticator code still do), and enforced SMS delivery reports and inbound messages are refused until each gateway's webhook secret is rotated on the older version. Keep the pre-upgrade database backup if you may need to roll back.

- If Octeth sits behind a CDN, load balancer or proxy that it does not trust, every visitor of the public subscription form and of anonymous `subscriber.subscribe` calls shares the proxy's address and its rate limit budget, so real sign-ups get HTTP 429 after 30 posts in 10 minutes. List the proxy in `TRUSTED_PROXIES`, or set `TRUST_CLOUDFLARE_CONNECTING_IP=true` behind Cloudflare, or raise `SUBSCRIBE_RATE_LIMIT_PER_IP` and `SUBSCRIBE_RATE_LIMIT_PER_IP_PER_LIST`.
- If you set `INTERNAL_PROXY_NETWORKS` yourself, check that it lists the proxy containers' addresses rather than a whole subnet. The upgrade replaces only the old default `192.168.99.0/24`, and prints a notice for a customised value that lists a subnet.
- If a custom plugin template wraps a repeated `set_value()` call in `esc()` or `htmlspecialchars()`, remove the wrapper, or that copy shows double-encoded.
- If you build an MCP client that registers itself at `/oauth/register`, either support Client ID Metadata Documents or ask the operator to set `MCP_DYNAMIC_REGISTRATION=on`.
- If `ENABLED_PLUGINS` is not empty, check your plugins on PHP 8.4 right after upgrading (the PHP 8.4 extensions arrive with the upgraded image): `docker exec oempro_supervisor /usr/bin/php8.4 /var/www/html/cli/php84_plugin_smoke.php`. If a plugin fails, roll the nine SMS workers back to PHP 5.6 (see "The SMS workers run on PHP 8.4"), and set the four `OEMPRO_PHP_BIN_*` settings in `.oempro_supervisor_env` to `/usr/bin/php5.6` and recreate `oempro_supervisor` (see "The export, verification, sender domain verifier and webhooks workers run on PHP 8.4"), until the plugin passes.
- Upgrades from v6.0.10 refuse an unsigned package. If a script upgrades from a zip that is not the signed release from the client area (for example a package Octeth support sent), compare its SHA-256 and add `--allow-unsigned` to that run.
---

Previous releases: [v6.0.9](/v6.0.9/api-reference/behavior-changes), [v6.0.8](/v6.0.8/api-reference/behavior-changes), [v6.0.7](/v6.0.7/api-reference/behavior-changes), [v6.0.6](/v6.0.6/api-reference/behavior-changes), [v6.0.5](/v6.0.5/api-reference/behavior-changes), [v6.0.2](/v6.0.2/api-reference/behavior-changes), [v6.0.1](/v6.0.1/api-reference/behavior-changes), [v6.0.0](/v6.0.0/api-reference/behavior-changes)
