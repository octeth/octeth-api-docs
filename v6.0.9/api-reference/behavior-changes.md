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

## Tier 2: shape and value changes

None recorded yet.

## Upgrade checklist

- Before upgrading, check the certificate failures your installation logged under `warn`: the `oempro_outbound_tls_failures_total` metric on `/metrics` (label `mode="warn"`) and the ERROR entries "TLS certificate verification failed" in `data/logs/errors-*.log`, which name the host, port and user account. Fix or replace each endpoint they name. With no failures the upgrade switches to `enforce`, and with any it keeps `warn` until you set `enforce` yourself.

---

Previous releases: [v6.0.8](/v6.0.8/api-reference/behavior-changes), [v6.0.7](/v6.0.7/api-reference/behavior-changes), [v6.0.6](/v6.0.6/api-reference/behavior-changes), [v6.0.5](/v6.0.5/api-reference/behavior-changes), [v6.0.2](/v6.0.2/api-reference/behavior-changes), [v6.0.1](/v6.0.1/api-reference/behavior-changes), [v6.0.0](/v6.0.0/api-reference/behavior-changes)
