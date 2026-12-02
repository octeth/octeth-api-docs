---
layout: doc
title: API Behavior Changes in v6.0.10
description: Deliberate API behavior changes in Octeth v6.0.10 that an existing integration can observe, with an upgrade checklist
---

# API Behavior Changes in v6.0.10

This page lists every deliberate change in v6.0.10 that an existing integration can observe, so you can check your code against it before upgrading.

::: info Release in progress
This page is written as changes merge during the release cycle, not at release time. A deliberate contract change reads as an ordinary bug fix in the commit log, so a page assembled from commit subjects at the end of a cycle will miss it.
:::

## Tier 1: changes that can break an integration

### `user.apikey.list` no longer returns the full API key

Octeth now stores user API keys only as a keyed hash (issue #4304), so `user.apikey.list` returns every key masked in its `APIKey` field: eight asterisks followed by the key's last four characters, for owners and team members alike. The full key is returned once, by `user.apikey.create`. Every existing key keeps working unchanged. An integration that reads its key back from `user.apikey.list` instead of storing it must copy the key before upgrading, or create a new one afterwards. Sub-admin keys were already shown only by `admin.subadmin.apikey.regenerate`, and `emailgateway.getapis` still returns the full sender API key to its owner.

### `user.update` asks for the current password to turn off two-factor authentication

A `user.update` call authenticated as the user (a user session or a user API key) that sends `Cancel2FA=true` now has to send `CurrentPassword` too (issue #4382). Without it the call answers `ErrorCode 9`, with a wrong one `ErrorCode 10`, and two-factor authentication stays on. The classic Account screen has always asked for the password, so only an integration that turned 2FA off through the API is affected. A call authenticated with the admin API key is not asked for it. The new `user.2fa.enrol`, `user.2fa.verify` and `user.2fa.disable` commands are the owner's own two-factor flow.

## Tier 2: shape and value changes

### `admin.bounce.webhook.get` reveals `BOUNCE_WEBHOOK_SECRET`

`SignatureSecret` is now the value of the new `BOUNCE_WEBHOOK_SECRET` setting instead of a value derived from `ADMIN_API_KEY` (issue #4310). The response shape is unchanged. On an upgraded install the upgrade pins the previous value into the setting, so the command returns the same secret as before until you change `BOUNCE_WEBHOOK_SECRET`. A fresh install returns its own random value. Rotating `ADMIN_API_KEY` no longer changes the secret, and the secret no longer authorizes Octeth's internal `/system/*` calls.

### 2FA recovery keys are stored as a hash, SMS webhook secrets are encrypted

Once two-factor authentication is on, Octeth keeps only a one-way hash of the recovery key for user accounts, administrators and team members (issue #4342). The key is still shown once at enrolment, by `admin.2fa.provision`, `member.2fa.enrol` and the `user.update` call that enables 2FA (`MFA_RecoveryCode`), and it still turns 2FA off at `user.login`, `user.switch`, `admin.login` and `member.login`. One value changes: when a user account that turned 2FA off with its recovery key enables 2FA again, `MFA_RecoveryCode` is a new key instead of the previous one, because the previous one can no longer be read. The SMS gateway webhook secret is stored encrypted with `SECRETS_KEYS`. `admin.smsgateway.webhook.get`, `admin.smsgateway.webhook.rotate` and the callback URLs return the same plaintext secret as before.

### `campaign.copy` copies the email attachments

The emails of a copied campaign now carry the source emails' file attachments (issue #4383). The response is unchanged. Before v6.0.10 the copy was sent without them. New in the same change: `attachments.get`, `attachment.upload` and `attachment.get`, and an opt-in `EnforceEditGuard` parameter on `attachment.delete`. Without that parameter `attachment.delete` behaves as before.

### `user.login` refuses an account whose password reset staff forced

The new `admin.users.passwordreset.force` (issue #4397) flags user accounts after a breach. A flagged account's `user.login` with the right password answers `ErrorCode` `[3]` and `ErrorText` `["Password reset required"]` until a new password is chosen through `user.passwordremind` and `user.passwordreset`, which keep working for a flagged account even when user password reset is turned off. The same refusal applies to commands authenticated with `Username` and `Password` and to SSO password sign-ins. `user.passwordreset` gains `ErrorCode 5` when a flagged account sends its current password as `NewPassword`. Unflagged accounts are unchanged, and `APIKey` logins are not affected.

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

## Upgrade checklist

- If an SSO broker or a monitoring check asserts the redirect target of a Perform Login link, update it to expect `/user/sso/complete`.
- If an integration turns off an account's two-factor authentication with `user.update` `Cancel2FA=true` on a user session or user API key, send the account's `CurrentPassword` with it, or use `user.2fa.disable`.
- Copy every user API key your integrations read back from `user.apikey.list` before upgrading: afterwards the list shows only the last four characters. Downgrading after v6.0.10 has run its upgrade: user and sub-admin API keys no longer authenticate and have to be created again on the older version, because their plaintext is gone. Keep the pre-upgrade database backup if you may need to roll back.
- If you rotated `ADMIN_API_KEY` on v6.0.9 or earlier and your bounce senders started failing, update them to the secret the staff Bounce processing screen shows after the upgrade. From v6.0.10, rotating `ADMIN_API_KEY` does not affect bounce senders. Rotate it once after upgrading to separate the bounce secret from the internal signature, see `BOUNCE_WEBHOOK_SECRET` under Bounce Webhook Authentication on [the configuration page](../getting-started/octeth-configuration).
- Downgrading after v6.0.10 has run its upgrade: recovery keys of accounts with 2FA on no longer work (the password and the authenticator code still do), and enforced SMS delivery reports and inbound messages are refused until each gateway's webhook secret is rotated on the older version. Keep the pre-upgrade database backup if you may need to roll back.

---

Previous releases: [v6.0.9](/v6.0.9/api-reference/behavior-changes), [v6.0.8](/v6.0.8/api-reference/behavior-changes), [v6.0.7](/v6.0.7/api-reference/behavior-changes), [v6.0.6](/v6.0.6/api-reference/behavior-changes), [v6.0.5](/v6.0.5/api-reference/behavior-changes), [v6.0.2](/v6.0.2/api-reference/behavior-changes), [v6.0.1](/v6.0.1/api-reference/behavior-changes), [v6.0.0](/v6.0.0/api-reference/behavior-changes)
