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

None recorded yet.

## Tier 2: shape and value changes

### `admin.bounce.webhook.get` reveals `BOUNCE_WEBHOOK_SECRET`

`SignatureSecret` is now the value of the new `BOUNCE_WEBHOOK_SECRET` setting instead of a value derived from `ADMIN_API_KEY` (issue #4310). The response shape is unchanged. On an upgraded install the upgrade pins the previous value into the setting, so the command returns the same secret as before until you change `BOUNCE_WEBHOOK_SECRET`. A fresh install returns its own random value. Rotating `ADMIN_API_KEY` no longer changes the secret, and the secret no longer authorizes Octeth's internal `/system/*` calls.

### 2FA recovery keys are stored as a hash, SMS webhook secrets are encrypted

Once two-factor authentication is on, Octeth keeps only a one-way hash of the recovery key for user accounts, administrators and team members (issue #4342). The key is still shown once at enrolment, by `admin.2fa.provision`, `member.2fa.enrol` and the `user.update` call that enables 2FA (`MFA_RecoveryCode`), and it still turns 2FA off at `user.login`, `user.switch`, `admin.login` and `member.login`. One value changes: when a user account that turned 2FA off with its recovery key enables 2FA again, `MFA_RecoveryCode` is a new key instead of the previous one, because the previous one can no longer be read. The SMS gateway webhook secret is stored encrypted with `SECRETS_KEYS`. `admin.smsgateway.webhook.get`, `admin.smsgateway.webhook.rotate` and the callback URLs return the same plaintext secret as before.

## Upgrade checklist

- If you rotated `ADMIN_API_KEY` on v6.0.9 or earlier and your bounce senders started failing, update them to the secret the staff Bounce processing screen shows after the upgrade. From v6.0.10, rotating `ADMIN_API_KEY` does not affect bounce senders. Rotate it once after upgrading to separate the bounce secret from the internal signature, see `BOUNCE_WEBHOOK_SECRET` under Bounce Webhook Authentication on [the configuration page](../getting-started/octeth-configuration).
- Downgrading after v6.0.10 has run its upgrade: recovery keys of accounts with 2FA on no longer work (the password and the authenticator code still do), and enforced SMS delivery reports and inbound messages are refused until each gateway's webhook secret is rotated on the older version. Keep the pre-upgrade database backup if you may need to roll back.

---

Previous releases: [v6.0.9](/v6.0.9/api-reference/behavior-changes), [v6.0.8](/v6.0.8/api-reference/behavior-changes), [v6.0.7](/v6.0.7/api-reference/behavior-changes), [v6.0.6](/v6.0.6/api-reference/behavior-changes), [v6.0.5](/v6.0.5/api-reference/behavior-changes), [v6.0.2](/v6.0.2/api-reference/behavior-changes), [v6.0.1](/v6.0.1/api-reference/behavior-changes), [v6.0.0](/v6.0.0/api-reference/behavior-changes)
