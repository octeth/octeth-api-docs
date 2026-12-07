---
layout: doc
title: API Behavior Changes in v6.0.11
description: Deliberate API behavior changes in Octeth v6.0.11 that an existing integration can observe, with an upgrade checklist
---

# API Behavior Changes in v6.0.11

This page lists every deliberate change in v6.0.11 that an existing integration can observe, so you can check your code against it before upgrading.

::: info Release in progress
This page is written as changes merge during the release cycle, not at release time. A deliberate contract change reads as an ordinary bug fix in the commit log, so a page assembled from commit subjects at the end of a cycle will miss it.

If this notice is still here when the release ships, there were no observable API behavior changes in v6.0.11.
:::

## Tier 1: changes that can break an integration

None recorded yet.

## Tier 2: shape and value changes

### A failed opt-in confirmation email no longer fails the subscription

When the double opt-in confirmation email fails to send (the delivery transport is unreachable or misconfigured), [`subscriber.subscribe`](/v6.0.11/api-reference/subscribers#subscribe-to-a-list) and [`subscriber.create`](/v6.0.11/api-reference/subscribers#create-a-subscriber) now answer success with `ConfirmationEmailSent: false`, and the rest of the subscription (statistics, web services, auto responders, list behaviours, journeys) still runs. Before v6.0.11 the contact was already added as `Opt-In Pending`, but `subscriber.subscribe` answered `ErrorCode 10` and `subscriber.create` answered HTTP 422 with an empty `Errors` array, and every retry was refused as a duplicate. There is no flag for the old answer: no caller could act on it, because a retry always failed. Both endpoints also gain `ConfirmationEmailSent` on every success (`true`, `false`, or `null` when no confirmation was due), `subscriber.create` answers error 29 instead of an empty `Errors` array for any failure with no more specific code, and the new [`subscriber.resendconfirmation`](/v6.0.11/api-reference/subscribers#resend-the-opt-in-confirmation-email) sends the confirmation again to a contact left pending (octeth/oempro#4484).

## Upgrade checklist

- If your integration retries `subscriber.subscribe` on `ErrorCode 10`, or `subscriber.create` on HTTP 422, read `ConfirmationEmailSent` on success instead, and call `subscriber.resendconfirmation` when it is `false`.

---

Previous releases: [v6.0.10](/v6.0.10/api-reference/behavior-changes), [v6.0.9](/v6.0.9/api-reference/behavior-changes), [v6.0.8](/v6.0.8/api-reference/behavior-changes), [v6.0.7](/v6.0.7/api-reference/behavior-changes), [v6.0.6](/v6.0.6/api-reference/behavior-changes), [v6.0.5](/v6.0.5/api-reference/behavior-changes), [v6.0.2](/v6.0.2/api-reference/behavior-changes), [v6.0.1](/v6.0.1/api-reference/behavior-changes), [v6.0.0](/v6.0.0/api-reference/behavior-changes)
