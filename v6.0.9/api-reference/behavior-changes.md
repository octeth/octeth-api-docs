---
layout: doc
title: API Behavior Changes in v6.0.9
description: Deliberate API behavior changes in Octeth v6.0.9 that an existing integration can observe, with an upgrade checklist
---

# API Behavior Changes in v6.0.9

This page lists every deliberate change in v6.0.9 that an existing integration can observe, so you can check your code against it before upgrading.

::: info Release in progress
This page is written as changes merge during the release cycle, not at release time. A deliberate contract change reads as an ordinary bug fix in the commit log, so a page assembled from commit subjects at the end of a cycle will miss it.

If this notice is still here when the release ships, there were no observable API behavior changes in v6.0.9.
:::

## Tier 1: changes that can break an integration

### Outbound HTTPS

#### Webhooks and integrations fail on an untrusted certificate

`OUTBOUND_TLS_VERIFY` defaults to `enforce` (octeth/oempro#4230). An outbound HTTPS request to a server whose certificate cannot be verified (self-signed, expired, an unknown issuer, a missing intermediate) now fails instead of being retried without verification. This covers tenant webhooks, email gateway event webhooks, list web service integrations, import from URL, remote content, operator alerts, the user limit webhook and plugin APIs.

An installation that ran v6.0.8 keeps `warn` when it logged any certificate failure under `warn`, and the upgrade names the failing features and hosts. One that logged none switches to `enforce`. See [Outbound TLS Certificate Verification](/v6.0.9/getting-started/octeth-configuration#outbound-tls-certificate-verification).

### Subscriber import

#### The MySQL import type is removed from subscribers.import

`subscribers.import` no longer accepts `ImportType=MySQL` (octeth/oempro#4287). The call now returns `Success: false` with error code `17` (import type not supported) before any connection is made, and the `ImportMySQLHost`, `ImportMySQLPort`, `ImportMySQLUsername`, `ImportMySQLPassword`, `ImportMySQLDatabase` and `ImportMySQLQuery` parameters are ignored. Error codes `10`, `11`, `12`, `14`, `15` and `16`, and the `MySQLError` response field, are no longer returned. The legacy user area's "import from a MySQL database" option is removed as well.

The import type let any account point the server at a MySQL host of its choosing and run any SQL statement there, including against the installation's own database. This change ships without an opt-in flag because keeping the old behavior available would keep the hole open. To import contacts from an external MySQL database, use [List Sync](/v6.0.9/api-reference/lists#list-sync), which limits the hosts it connects to and accepts only a read-only `SELECT`.

The bundled PHP configuration also turns off `LOAD DATA LOCAL INFILE` for every MySQL connection (`mysql.allow_local_infile` and `mysqli.allow_local_infile` are `Off`).

### AI assistant connector

#### Staff need an allow-listed host and their password to connect an operator assistant

A staff login can no longer approve an operator assistant (the MCP operator tools) with one click (octeth/oempro#4294). The assistant's redirect host must be in the new `MCP_OPERATOR_REDIRECT_DOMAINS` (empty allows only `http://localhost`, `http://127.0.0.1` and `http://[::1]`), and the staff member re-enters their password, plus their authenticator code when two-factor authentication is on. Operator connections are also governed by the new `MCP_OPERATOR_CONNECTIONS`, whose default `auto` allows them only on an installation that already has one. An installation that never connected an operator assistant must set `MCP_OPERATOR_CONNECTIONS=true` before staff can. An installation that did keeps its connections, but a new approval to a hosted assistant such as `claude.ai` needs that host in `MCP_OPERATOR_REDIRECT_DOMAINS`. Customer connections are unchanged. See [Octeth configuration](/v6.0.9/getting-started/octeth-configuration).

## Tier 2: shape and value changes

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

## Upgrade checklist

- If an integration calls `subscribers.import` with `ImportType=MySQL`, move it to [List Sync](/v6.0.9/api-reference/lists#list-sync) before upgrading. After the upgrade the call returns error code `17`.
- If an integration reads `ResourcesReset` from `journey.copytouser` and rejects values it does not know, add `DecisionJourneyRule`.
- If an integration reads `campaign.recipients.activity.get` with `Activity=open`, A/B variation opens, or a segment with `excludeAutomated`, expect more recipients after the upgrade: Gmail openers are now included, for past campaigns too.
- Before upgrading, check the certificate failures your installation logged under `warn`: the `oempro_outbound_tls_failures_total` metric on `/metrics` (label `mode="warn"`) and the ERROR entries "TLS certificate verification failed" in `data/logs/errors-*.log`, which name the host, port and user account. Fix or replace each endpoint they name. With no failures the upgrade switches to `enforce`, and with any it keeps `warn` until you set `enforce` yourself.

---

Previous releases: [v6.0.8](/v6.0.8/api-reference/behavior-changes), [v6.0.7](/v6.0.7/api-reference/behavior-changes), [v6.0.6](/v6.0.6/api-reference/behavior-changes), [v6.0.5](/v6.0.5/api-reference/behavior-changes), [v6.0.2](/v6.0.2/api-reference/behavior-changes), [v6.0.1](/v6.0.1/api-reference/behavior-changes), [v6.0.0](/v6.0.0/api-reference/behavior-changes)
