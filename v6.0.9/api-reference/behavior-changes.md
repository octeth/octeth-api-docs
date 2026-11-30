---
layout: doc
title: API Behavior Changes in v6.0.9
description: Deliberate API behavior changes in Octeth v6.0.9 that an existing integration can observe, with an upgrade checklist
---

# API Behavior Changes in v6.0.9

This page lists every deliberate change in v6.0.9 that an existing integration can observe, so you can check your code against it before upgrading.

## Tier 1: changes that can break an integration

### Outbound HTTPS

#### Webhooks and integrations fail on an untrusted certificate

`OUTBOUND_TLS_VERIFY` defaults to `enforce` (octeth/oempro#4230). An outbound HTTPS request to a server whose certificate cannot be verified (self-signed, expired, an unknown issuer, a missing intermediate) now fails instead of being retried without verification. This covers tenant webhooks, email gateway event webhooks, list web service integrations, import from URL, remote content, operator alerts, the user limit webhook and plugin APIs.

An installation that ran v6.0.8 keeps `warn` when it logged any certificate failure under `warn`, and the upgrade names the failing features and hosts. One that logged none switches to `enforce`. See [Outbound HTTPS requests fail on an untrusted certificate](/v6.0.9/getting-started/upgrading-octeth#outbound-https-requests-fail-on-an-untrusted-certificate).

### AI assistant connector

#### Staff need an allow-listed host and their password to connect an operator assistant

A staff login can no longer approve an operator assistant (the MCP operator tools) with one click (octeth/oempro#4294). The assistant's redirect host must be in the new `MCP_OPERATOR_REDIRECT_DOMAINS` (empty allows only `http://localhost`, `http://127.0.0.1` and `http://[::1]`), and the staff member re-enters their password, plus their authenticator code when two-factor authentication is on. Operator connections are also governed by the new `MCP_OPERATOR_CONNECTIONS`, whose default `auto` allows them only on an installation that already has one. An installation that never connected an operator assistant must set `MCP_OPERATOR_CONNECTIONS=true` before staff can. An installation that did keeps its connections, but a new approval to a hosted assistant such as `claude.ai` needs that host in `MCP_OPERATOR_REDIRECT_DOMAINS`. Customer connections are unchanged. See [Octeth configuration](/v6.0.9/getting-started/octeth-configuration).

#### Connected assistants must connect again after the upgrade

The upgrade to v6.0.9 replaces the new interface's token signing keys once (octeth/oempro#4289). Every access token issued before the upgrade stops working, so every connected AI assistant, customer and operator connections alike, gets an authorization error on its next call and has to be connected again. Connections made after the upgrade are not affected, and later upgrades do not replace the keys again. If `ui/.env` sets `PASSPORT_PRIVATE_KEY`, the upgrade cannot replace that pair and says so: replace it yourself.

### Sign-up

#### `signup.php` no longer creates accounts

The classic `signup.php` page is retired (octeth/oempro#4292). Every GET and POST to it now answers `303 See Other` to `<APP_URL>/user/register`, the new interface's sign-up page, and no account is created on the old path. A GET keeps its query string, so `ref` and `utm_*` attribution still reaches the new page. A script or form on another site that posts the classic sign-up fields to `signup.php` no longer creates an account: send people to `/user/register`, or create accounts with `user.create`.

The visitor plan picker, the `USER_SIGNUP_FIELDS` extra fields and the sign-up header and footer of the classic page are gone. The new sign-up page uses the first listed user group, applies the sign-up settings in Staff Settings, Sign-up, and sends visitors to sign-in when sign-up is off.

## Tier 2: shape and value changes

### Subscribers

#### `subscribers.export.post` without a `Target` exports the list

Before v6.0.9, `subscribers.export.post` accepted an empty or omitted `Target` and the export job always ended as `Failed` (octeth/oempro#4205). It now exports the contacts of the list that match `RulesJSON`. `RulesJSON: []` exports every contact of the list, unsubscribed and bounced contacts included. Non-empty rules that the segment engine cannot apply fail the job instead of exporting the whole list. A `Target` that names a segment that no longer exists now fails the job with the reason `segment <id> not found`. Status and segment targets behave as before.

### Opens

#### Gmail image-proxy opens count as human opens

An open fetched through the Gmail image proxy (user agent containing `GoogleImageProxy` or `ggpht.com`) is now stored as a human open (octeth/oempro#4246). Gmail fetches the image when a person opens the message with images on, so these are real opens. Before, they were flagged as automated, and every reader that leaves automated opens out dropped them. These now include Gmail opens:

- `campaign.recipients.activity.get` with `Activity=open`, the "Opened" recipient list.
- A/B variation unique opens in `campaign.abtest.get` and on the campaign page.
- Segment Opens rules and journey open rules that set `excludeAutomated: true`, and the email gateway's journey open segmentation.
- The Subscriber Activity tab, which lists them as normal opens instead of inside the automated summary.

`UniqueOpens`, `TotalOpens` and the open reports already counted these opens and do not change. Link clicks are unchanged: a click with the Gmail proxy user agent stays automated. Opens from Apple Mail Privacy Protection, the Yahoo proxy and the Outlook ranges stay automated, so the open list can still be shorter than the open counter.

The upgrade reclassifies the Gmail-proxy opens stored before v6.0.9, in batches, once per installation. If it reports a failure, run `php5.6 cli/gmail_proxy_opens_backfill.php` in the `oempro_app` container.

### Journeys

#### Cloned journeys' Decisions check the clone's own steps

Before v6.0.9, `journey.clone`, `journeys.clone` and `journey.copytouser` copied each Decision's conditions unchanged. A condition on the source journey ("opened the email sent in step X", "in journey") kept checking the source journey in the copy, so it was false for every contact who only went through the copy (octeth/oempro#4193). Those conditions now point at the copy and its own steps. A condition on another journey is copied unchanged, except on `journey.copytouser` to a different user: there it is reset to journey `0`, and the response's `ResourcesReset` list can carry the new value `DecisionJourneyRule`.

A segment or Decision rule on journey activity that names journey `0`, or no journey at all, now matches nobody. Before v6.0.9 an email-activity rule on journey `0` matched transactional email sent outside any journey, because those sends are stored with journey `0`. Only `-1` (any journey) or a real journey id builds a condition.

Journeys cloned before v6.0.9 keep the old references. Open their Decisions in the Journey Builder and pick the step again.

#### `journey.references` can return the segments that check a step

`journey.references` accepts a new optional `IncludeSegments` parameter (octeth/oempro#4192). With it set, the response adds `SegmentReferences`: the caller's segments whose rules check one of the given Send email steps, for the current and the legacy journey rule types. Without it the response is unchanged. An invalid `IncludeSegments` value returns error code `7` (HTTP 422).

A segment rule on a deleted Send email step keeps matching the contacts that step emailed before it was deleted and matches no new contact. The Journey Builder now names such segments when the step is deleted, and the segment editor flags the rule.

### Campaigns

#### A campaign is not reported stuck while its first batch waits to be claimed

The stuck-campaign check now gives pending batches 120 seconds from the campaign's latest batch activity, or from the send start, before it reports a campaign with pending and no working batches as stuck (octeth/oempro#4262). Before v6.0.9 a check that ran between the batches being written and a worker claiming the first one logged a detection and sent a `campaign.stuck` webhook with `total_recipients` `0` for a healthy campaign. That webhook no longer fires in the gap. `admin.campaign.unstuck` and `admin.campaign.markfailed` use the same rule, so they refuse a stuck campaign for up to 120 seconds after its last batch activity. The response shapes and the `StuckReason` text are unchanged.

Stuck-campaign records of a campaign that is no longer `Sending`, or no longer exists, are now closed on the next check, with `ResolvedBy` `status_change`. Records left open by earlier versions are closed by the first check after the upgrade.

### Sender domains

#### New-account sender domain checks read the registered domain from the Public Suffix List

The lookalike and domain age checks for a new account's sender domain, and sender screening's link and domain-age signals, now find the registered domain with the ICANN section of the Public Suffix List (octeth/oempro#4220). Before v6.0.9 a domain under a suffix missing from Octeth's own short list, such as `example.com.es`, was compared as `com.es`. Such domains of accounts inside the new-account window can now wait as `Blocked` for approval with a `lookalike:` or `age:` hold reason, where they were accepted before. Domains verified before the upgrade are not checked again. The private section of the list is not used, so a host such as `foo.github.io` still counts as `github.io`.

### Sign-in cookies

#### Sign-in cookies are Secure on HTTPS, and HTTPS responses carry HSTS

When `APP_URL` starts with `https://`, the session cookie of the legacy admin and user areas, the remember-me cookies, the account switcher cookie and the new interface's session cookie are now sent with the `Secure` attribute, with no change to `SESSION_SECURE_COOKIE` (octeth/oempro#4044). The remember-me and account switcher cookies also carry `HttpOnly` and `SameSite=Lax`, on every set and clear. `SESSION_SECURE_COOKIE=false` now means "Secure when `APP_URL` is https", and `true` still forces it on.

Responses served over HTTPS carry `Strict-Transport-Security: max-age=<HSTS_MAX_AGE>`, with no `includeSubDomains` and no `preload`. The default is 86400 seconds, and `0` clears the policy.

A client that signs in to the legacy areas over plain `http://` while `APP_URL` says `https://` no longer gets its session cookie back, so it stays signed out. Use the `https://` address, or the API with an API key.

### Billing

#### Accounts in good standing leave the plan's lifecycle groups

An account with an `active` or `past_due` subscription that sits in its plan's `suspended` or `after_cancel` user group now moves to the plan's `default` group (octeth/oempro#4158). Before v6.0.9 it stayed in the suspended group after a successful "Retry payment now". Accounts already in that state move on the first hourly billing reconcile after the upgrade, so an integration that reads the user group of an account (`user.get`, the operator webhook) sees the change then.

## Upgrade checklist

- If an integration reads `ResourcesReset` from `journey.copytouser` and rejects values it does not know, add `DecisionJourneyRule`.
- If an integration reads `campaign.recipients.activity.get` with `Activity=open`, A/B variation opens, or a segment with `excludeAutomated`, expect more recipients after the upgrade: Gmail openers are now included, for past campaigns too.
- Before upgrading, check the certificate failures your installation logged under `warn`: the `oempro_outbound_tls_failures_total` metric on `/metrics` (label `mode="warn"`) and the ERROR entries "TLS certificate verification failed" in `data/logs/errors-*.log`, which name the host, port and user account. Fix or replace each endpoint they name. With no failures the upgrade switches to `enforce`, and with any it keeps `warn` until you set `enforce` yourself.
- If a form or script on another site posts to `signup.php`, point it at `/user/register` or create accounts with `user.create`. After the upgrade `signup.php` creates no account.
- Plan to connect every AI assistant again after the upgrade: tokens issued before it stop working.
- If an integration calls `subscribers.export.post` with an empty `Target`, expect a finished export of the list instead of a failed job.
- If a client signs in to the legacy admin or user area over plain HTTP while `APP_URL` is `https://`, move it to the `https://` address before upgrading.

---

Previous releases: [v6.0.8](/v6.0.8/api-reference/behavior-changes), [v6.0.7](/v6.0.7/api-reference/behavior-changes), [v6.0.6](/v6.0.6/api-reference/behavior-changes), [v6.0.5](/v6.0.5/api-reference/behavior-changes), [v6.0.2](/v6.0.2/api-reference/behavior-changes), [v6.0.1](/v6.0.1/api-reference/behavior-changes), [v6.0.0](/v6.0.0/api-reference/behavior-changes)
