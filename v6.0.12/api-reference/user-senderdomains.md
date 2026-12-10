---
layout: doc
---

# User Sender Domain API Documentation

User-area sender domain management endpoints for creating, listing, retrieving, updating, deleting, verifying, and inspecting the DNS records of from-address domains owned by the authenticated user.

These are the user-owned, list-bound sender domains managed on the new interface's **Sender domains** screen, with per-domain DNS records (CNAME / A / MX / TXT) for SPF/DMARC, an MFROM/return-path subdomain, an optional tracking subdomain, and a verification flow that performs live DNS lookups. They are distinct from the email-gateway delivery domains managed via the `emailgateway.*domain*` endpoints, and from the admin-only `sender.domains` endpoint, which returns a flat cross-tenant dump used for PowerMTA provisioning.

## List User Sender Domains

<Badge type="info" text="GET" /> `/api/v1/user.senderdomains`

::: tip API Usage Notes
- Authentication required: User API Key. Admin authentication is also accepted with `Access=admin` and `UserID` (see Admin usage below)
- Required permissions: `User.Update`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Returns only user-owned, addressable sender domains. The synthetic group-default sender domain (`DomainID=0`) that the model normally prepends is intentionally excluded: every entry in the response has a real `DomainID` and is valid for `Get` / `Update` / `Delete` / `Verify` / `DNS`.

::: tip Admin usage (v5.9.6, #2775)
This command also accepts admin authentication. Pass `AdminAPIKey` (or an admin `SessionID`), `Access=admin`, and `UserID` naming the account to act on; the response is exactly what that account's own API key would receive. Without `Access=admin` the call is treated as a user call, so existing integrations are unaffected. `UserID` is ignored under user authentication. Admin-only error codes: `5001` UserID missing or invalid, `5002` user not found, `5003` user outside the user groups a restricted sub-admin may access. Requires the `User.Edit` privilege when `ADMIN_API_ENFORCE_PRIVILEGES` is on.
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                          |
|-----------|--------|----------|--------------------------------------|
| Command   | String | Yes      | API command: `user.senderdomain.list` |
| UserID | Integer | Admin only | Account to act on when calling with admin authentication and `Access=admin`. Ignored under user authentication (v5.9.6, #2775) |
| SessionID | String | No       | Session ID obtained from login       |
| APIKey    | String | No       | API key for authentication           |

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/user.senderdomains?APIKey=your-api-key"
```

```json [Success Response]
{
  "Success": true,
  "SenderDomains": [
    {
      "DomainID": "12",
      "SenderDomain": "example.com",
      "UserID": "1",
      "CreatedAt": "2026-04-25 22:54:00",
      "Status": "Enabled",
      "LastVerifiedAt": "2026-05-23 09:11:00",
      "VerificationMeta": {
        "DNSRecords": {
          "sl.example.com": ["CNAME", "tracking-host.octeth.example.", true]
        }
      },
      "PolicyMeta": [],
      "Options": {
        "LinkTracking": 1,
        "OpenTracking": 1,
        "UnsubscribeLink": 0,
        "CustomSubdomain": "sl",
        "CustomTrackPrefix": "track",
        "TrackPrefixDisabled": false
      },
      "Volume7d": 184320,
      "VolumeDelta": "+12%",
      "Reputation": 96,
      "ReputationBucket": "excellent",
      "DeliveryRate": 99.4,
      "BounceRate": 0.5
    }
  ]
}
```

**Operational fields (issue #1889).** The following fields are derived from `oempro_sender_domain_stats` / `oempro_eg_domain_stats` and are populated on every `List` and `Get` response:

| Field            | Type             | Description |
|------------------|------------------|-------------|
| `LastVerifiedAt` | datetime / null  | Updated on every `user.senderdomain.verify` call (regardless of pass/fail). `null` when the domain has never been verified. |
| `Volume7d`       | integer          | Total attributable sends in the last 7 days. |
| `VolumeDelta`    | string / null    | Trailing-7-day volume change vs the prior 7-day window, for example `"+12%"`, `"-3%"`, `"new"` (no prior-window data), or `null` (no current-window volume). |
| `Reputation`     | integer / null   | 0–100 score over the last 30 days. `null` when there's no send volume to score. |
| `ReputationBucket` | string / null  | One of `excellent` (≥90), `good` (≥70), `fair` (≥50), `poor`. `null` when `Reputation` is `null`. |
| `DeliveryRate`   | float / null     | Last-30-day delivery percentage. Falls back to `(Sent − Bounced − Complaints) / Sent` when explicit `Delivered` events aren't recorded for the period (non-PMTA installs). |
| `BounceRate`     | float / null     | Last-30-day bounce percentage. |

```json [Error Response]
{
  "Errors": [
    {
      "Code": 0,
      "Message": "Authentication failed"
    }
  ]
}
```

```txt [Error Codes]
(none: this endpoint has no business-logic error codes; an empty result returns SenderDomains: [])
```

:::

## Get a Sender Domain

<Badge type="info" text="GET" /> `/api/v1/user.senderdomain`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `User.Update`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                                                            |
|-----------|---------|----------|------------------------------------------------------------------------|
| Command   | String  | Yes      | API command: `user.senderdomain.get`                                   |
| SessionID | String  | No       | Session ID obtained from login                                         |
| APIKey    | String  | No       | API key for authentication                                             |
| DomainID  | Integer | Yes      | The ID of the sender domain to retrieve. Must be owned by the calling user |
| days      | Integer | No       | When present, the response also includes a `Stats` map keyed by `Y-m-d` covering the last N days of per-domain activity. Clamped to `1..365` (default `30`). Mirrors `user.webhook.stats`. |

The same operational fields documented under [List User Sender Domains](#list-user-sender-domains) (`LastVerifiedAt`, `Volume7d`, `VolumeDelta`, `Reputation`, `ReputationBucket`, `DeliveryRate`, `BounceRate`) are returned on every `Get` response regardless of whether `days` is supplied.

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/user.senderdomain?APIKey=your-api-key&DomainID=12"
```

```bash [With Daily Stats]
curl -X GET "https://example.com/api/v1/user.senderdomain?APIKey=your-api-key&DomainID=12&days=30"
```

```json [Success Response]
{
  "Success": true,
  "SenderDomain": {
    "DomainID": "12",
    "SenderDomain": "example.com",
    "UserID": "1",
    "CreatedAt": "2026-04-25 22:54:00",
    "Status": "Enabled",
    "LastVerifiedAt": "2026-05-23 09:11:00",
    "VerificationMeta": {
      "DNSRecords": {
        "sl.example.com": ["CNAME", "tracking-host.octeth.example.", true]
      }
    },
    "PolicyMeta": [],
    "Options": {
      "LinkTracking": 1,
      "OpenTracking": 1,
      "UnsubscribeLink": 0,
      "CustomSubdomain": "sl",
      "CustomTrackPrefix": "track",
      "TrackPrefixDisabled": false
    },
    "Volume7d": 184320,
    "VolumeDelta": "+12%",
    "Reputation": 96,
    "ReputationBucket": "excellent",
    "DeliveryRate": 99.4,
    "BounceRate": 0.5
  }
}
```

```json [With Daily Stats]
{
  "Success": true,
  "SenderDomain": { /* same shape as above */ },
  "Days": 30,
  "Stats": {
    "2026-05-23": { "Period": "2026-05-23", "Sent": 12000, "Delivered": 11940, "Bounced": 60, "Complaints": 0 },
    "2026-05-22": { "Period": "2026-05-22", "Sent": 11820, "Delivered": 11760, "Bounced": 58, "Complaints": 2 }
  }
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 2,
      "Message": "Sender domain not found"
    }
  ]
}
```

```txt [Error Codes]
1: Missing DomainID parameter
2: Sender domain not found (also returned when the domain exists but is owned by another user, to avoid leaking ownership)
```

Days with no recorded activity are omitted from `Stats` rather than zero-filled. Callers that need a full window should pad client-side.

:::

## Create a Sender Domain

<Badge type="info" text="POST" /> `/api/v1/user.senderdomain`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `User.Update`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

The new domain starts in `Status='Approval Pending'`. The response includes the auto-generated `VerificationMeta.DNSRecords` array: these are the CNAME / A / MX / TXT records the user must add to their DNS zone before the domain can be verified.

If a `(SenderDomain, UserID)` pair already exists (e.g. it was previously soft-deleted), the model uses `ON DUPLICATE KEY UPDATE` to refresh the row's Status to `Approval Pending` rather than failing.

**Request Body Parameters:**

| Parameter         | Type    | Required | Description                                                                                                  |
|-------------------|---------|----------|--------------------------------------------------------------------------------------------------------------|
| Command           | String  | Yes      | API command: `user.senderdomain.create`                                                                      |
| SessionID         | String  | No       | Session ID obtained from login                                                                               |
| APIKey            | String  | No       | API key for authentication                                                                                   |
| SenderDomain      | String  | Yes      | The domain name to register (e.g. `example.com`). Trimmed and stored in lowercase. Refused when it is `localhost` (error `4`), not a plain hostname of two or more labels, such as an IP address, a URL or an email address (error `10`), a public suffix such as `co.uk` (error `11`), or a mailbox provider's domain such as `gmail.com`, or a subdomain of one (error `12`), unless the administrator allowed it in `SENDER_DOMAIN_ALLOWED_MAILBOX_DOMAINS`. Changed in v6.0.11 |
| LinkTracking      | Boolean | No       | Whether to enable click tracking on links sent from this domain. On: `true`, `1`, `"true"`, `"1"`, `"yes"`, `"on"`, `"enabled"`. Off: `false`, `0`, `"false"`, `"0"`, `"no"`, `"off"`, `"disabled"`, `""`. Case-insensitive. Any other value keeps its earlier reading (so a float `1.0` is still on) and is logged, and with `StrictFlags=true` it is refused. Changed in v6.0.6. Default: the user group's `EmailGatewayDefaultLinkTracking`, on unless the group sets it to `Disabled` (changed in v6.0.5, was always `true`) |
| OpenTracking      | Boolean | No       | Whether to enable open tracking. Same values as LinkTracking. Default: the user group's `EmailGatewayDefaultOpenTracking`, on unless the group sets it to `Disabled` (changed in v6.0.5, was always `true`) |
| StrictFlags <Badge type="tip" text="New in v6.0.6" /> | Boolean | No | `true` refuses an unrecognised LinkTracking or OpenTracking value with error `9` (HTTP 422), one `Errors` entry per field, and no domain is created. |
| UnsubscribeLink   | Boolean | No       | Whether to inject the unsubscribe link automatically. Default: `false`                                       |
| CustomSubdomain   | String  | No       | Override the default MFROM/return-path subdomain. Letters, digits, and hyphens only; max 32 chars; no leading/trailing hyphens |
| CustomTrackPrefix | String  | No       | Override the default click-tracking subdomain prefix. Same character rules as `CustomSubdomain`             |
| UseTrackingSubdomain | Boolean | No | <Badge type="tip" text="New in v5.9.3" /> Whether the domain uses a separate tracking subdomain (e.g. `track-sl.example.com`). Stored inverted as `Options.TrackPrefixDisabled`, so `UseTrackingSubdomain=false` sets `TrackPrefixDisabled=true` and **removes the tracking record from the generated DNS record set**. When the parameter is omitted the key is not written to `Options` at all and a separate tracking subdomain is used (the previous, unchanged default). Mirrors the identically-named parameter on `user.senderdomain.update`. |

Parameter names are matched case-insensitively, as everywhere on `/api.php`.

::: tip Changed in v5.9.3: DNS records now honour your custom subdomains
The records returned in `SenderDomain.VerificationMeta.DNSRecords` are now generated with **this domain's** effective subdomain and tracking prefix.

Previously the create response was built from the raw global DNS template, so a domain created with `CustomSubdomain` / `CustomTrackPrefix` received records whose host names carried the **global default** subdomain. The custom values only took effect after a subsequent `user.senderdomain.update`. `user.senderdomain.create` and `user.senderdomain.update` now produce the same records for the same domain and options.

Note that the record set embeds two values that are regenerated on every call, a random host label and a verification hash (the TXT rdata), so the records returned by a create and by a later update are equivalent but not literally identical strings. Always publish the record set most recently returned by the API.
:::

**Example record set.** For a request carrying `SenderDomain=example.com`, `CustomSubdomain=foo`, `CustomTrackPrefix=bar` and `UseTrackingSubdomain=true`, the generated host names use `foo` and `bar-foo`:

```txt
foo.example.com                    CNAME  mailer.deliveryservers.com
key1._domainkey.foo.example.com    CNAME  key1._domainkey.mailer.deliveryservers.com
_DMARC.foo.example.com             CNAME  _DMARC.mailer.deliveryservers.com
bar-foo.example.com                CNAME  track.mailer.deliveryservers.com
<random>.foo.example.com           TXT    <verification-hash>
```

With `UseTrackingSubdomain=false`, the `bar-foo.example.com` tracking record is omitted.

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/user.senderdomain \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "user.senderdomain.create",
    "APIKey": "your-api-key",
    "SenderDomain": "example.com",
    "LinkTracking": true,
    "OpenTracking": true,
    "UnsubscribeLink": false
  }'
```

```json [Success Response]
{
  "Success": true,
  "DomainID": 12,
  "SenderDomain": {
    "DomainID": "12",
    "SenderDomain": "example.com",
    "UserID": "1",
    "CreatedAt": "2026-04-26 09:30:00",
    "Status": "Approval Pending",
    "VerificationMeta": {
      "DNSRecords": {
        "sl.example.com": ["CNAME", "tracking-host.octeth.example."],
        "track-sl.example.com": ["CNAME", "tracking-host.octeth.example."]
      }
    },
    "PolicyMeta": [],
    "Options": {
      "LinkTracking": 1,
      "OpenTracking": 1,
      "UnsubscribeLink": 0
    }
  }
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 5,
      "Message": "Sender domain limit reached for your account"
    }
  ]
}
```

```txt [Error Codes]
1: Missing SenderDomain parameter
4: localhost is not a valid sender domain
5: Sender domain limit reached for your account (returned with HTTP 403)
6: Invalid CustomSubdomain or CustomTrackPrefix (letters, digits, and hyphens only; max 32 chars; no leading/trailing hyphens)
7: Sender domain create process failed (returned with HTTP 400)
8: Sender domain could not be retrieved after creation (returned with HTTP 500)
9: LinkTracking or OpenTracking has an unrecognised value (only with StrictFlags=true, HTTP 422). Message names the field. Added in v6.0.6
10: SenderDomain is not a valid domain name (HTTP 422). Added in v6.0.11
11: SenderDomain is a public suffix such as co.uk (HTTP 422). Added in v6.0.11
12: SenderDomain is a mailbox provider domain such as gmail.com, or a subdomain of one (HTTP 422). Added in v6.0.11
```

:::

## Update a Sender Domain

<Badge type="info" text="PATCH" /> `/api/v1/user.senderdomain`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `User.Update`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
- **PATCH requests must send all parameters in a JSON body** (`Content-Type: application/json`). The dispatcher does not parse query-string or form-encoded payloads for PATCH, so `?DomainID=...` and `?APIKey=...` will be ignored. Include them in the JSON body alongside the other update fields.
:::

This is a **partial update**. Only fields explicitly present in the request body are modified. Omitted fields keep their currently stored value (the API does not reset them to defaults).

If the request changes any DNS-affecting field (`CustomSubdomain`, `CustomTrackPrefix`, or `UseTrackingSubdomain` / `TrackPrefixDisabled`), the server automatically:

1. Regenerates the `VerificationMeta.DNSRecords` template via `RegenerateDNSRecords`.
2. Resets `Status` to `Approval Pending` (the previous DNS verification is no longer valid for the new subdomain layout).
3. Invalidates the Redis verification cache for this domain.
4. Sets `DnsRegenerated: true` in the response so the caller knows DNS records changed.

The user must then update their DNS zone with the new records and call `user.senderdomain.verify` to re-verify.

**Request Body Parameters:**

| Parameter            | Type    | Required | Description                                                                                                                 |
|----------------------|---------|----------|-----------------------------------------------------------------------------------------------------------------------------|
| Command              | String  | Yes      | API command: `user.senderdomain.update`                                                                                     |
| SessionID            | String  | No       | Session ID obtained from login                                                                                              |
| APIKey               | String  | No       | API key for authentication                                                                                                  |
| DomainID             | Integer | Yes      | The ID of the sender domain to update. Must be owned by the calling user                                                    |
| LinkTracking         | Boolean | No       | Toggle click tracking. On: `true`, `1`, `"true"`, `"1"`, `"yes"`, `"on"`, `"enabled"`. Off: `false`, `0`, `"false"`, `"0"`, `"no"`, `"off"`, `"disabled"`, `""`. Case-insensitive. Any other value keeps its earlier result and is logged, and with `StrictFlags=true` it is refused. Changed in v6.0.6. Omitted: stored value preserved |
| OpenTracking         | Boolean | No       | Toggle open tracking. Same values as LinkTracking. Omitted: stored value preserved |
| StrictFlags <Badge type="tip" text="New in v6.0.6" /> | Boolean | No | `true` refuses an unrecognised LinkTracking or OpenTracking value with error `13` (HTTP 422), one `Errors` entry per field, and the domain is not changed. |
| UnsubscribeLink      | Boolean | No       | Toggle automatic unsubscribe-link injection. Omitted: stored value preserved                                                |
| UseTrackingSubdomain | Boolean | No       | Whether to use a separate tracking subdomain. Internally stored as the inverse `TrackPrefixDisabled` flag                   |
| CustomSubdomain      | String  | No       | New override for the MFROM/return-path subdomain. Letters, digits, and hyphens only; max 32 chars; no leading/trailing hyphens. **Triggers DNS regeneration** |
| CustomTrackPrefix    | String  | No       | New override for the tracking subdomain prefix. Same character rules. **Triggers DNS regeneration**                         |
| status               | String  | No       | Toggle the domain on/off. Accepts `Enabled` or `Disabled` (case-insensitive). `Approval Pending`, `Suspended`, `Deleted` are system-controlled and rejected (issue #1890) |

::: code-group

```bash [Example Request]
curl -X PATCH https://example.com/api/v1/user.senderdomain \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "user.senderdomain.update",
    "APIKey": "your-api-key",
    "DomainID": 12,
    "CustomSubdomain": "em",
    "UseTrackingSubdomain": true
  }'
```

```json [Success Response]
{
  "Success": true,
  "DnsRegenerated": true,
  "SenderDomain": {
    "DomainID": "12",
    "SenderDomain": "example.com",
    "UserID": "1",
    "CreatedAt": "2026-04-25 22:54:00",
    "Status": "Approval Pending",
    "VerificationMeta": {
      "DNSRecords": {
        "em.example.com": ["CNAME", "tracking-host.octeth.example."],
        "track-em.example.com": ["CNAME", "tracking-host.octeth.example."]
      }
    },
    "PolicyMeta": [],
    "Options": {
      "LinkTracking": 1,
      "OpenTracking": 1,
      "UnsubscribeLink": 0,
      "CustomSubdomain": "em",
      "TrackPrefixDisabled": false
    }
  }
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 6,
      "Message": "Invalid CustomSubdomain. Letters, digits, and hyphens only; max 32 chars; no leading/trailing hyphens"
    }
  ]
}
```

```txt [Error Codes]
1: Missing DomainID parameter
2: Sender domain not found (also returned when the domain exists but is owned by another user)
6: Invalid CustomSubdomain or CustomTrackPrefix (letters, digits, and hyphens only; max 32 chars; no leading/trailing hyphens)
7: Sender domain could not be retrieved after update (returned with HTTP 500)
9: Invalid Status value. Allowed: Enabled, Disabled (issue #1890)
10: Cannot enable an unverified domain: run user.senderdomain.verify first (issue #1890)
11: The domain is Suspended or Blocked by an administrator; only an administrator can change its status (v6.0.1)
12: Cannot disable an unverified (Approval Pending) domain: run user.senderdomain.verify first, or delete the domain (v6.0.1)
13: LinkTracking or OpenTracking has an unrecognised value (only with StrictFlags=true, HTTP 422). Message names the field. Added in v6.0.6
```

::: tip Pausing vs deleting (issue #1890)
A domain in `Status='Disabled'` keeps its DNS records and stats history, but is filtered out by the send-time resolver (`SenderDomains::ResolveForEmail`). Campaigns and journeys that reference a paused domain fall back to the group's default sender domain until the user flips it back to `Enabled`. The flip is single round-trip: no DNS re-verification, no Redis cache invalidation.

From v6.0.1 the flip works only between `Enabled` and `Disabled`. A `Suspended` or `Blocked` domain cannot be changed by its owner (error `11`), and an `Approval Pending` domain cannot be disabled (error `12`). A change to `CustomSubdomain`, `CustomTrackPrefix` or `TrackPrefixDisabled` resets the status to `Approval Pending`, except on a `Suspended` or `Blocked` domain, which keeps its status. Creating a domain with the name of an existing `Suspended` or `Blocked` domain keeps that status too.
:::

:::

## Delete a Sender Domain

<Badge type="info" text="DELETE" /> `/api/v1/user.senderdomain`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `User.Update`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Soft delete**: the row is not removed from the database. The model sets `Status='Deleted'` and fires the `Delete.SenderDomain` plugin hook so listeners can run cleanup logic (e.g., remove the domain from active campaigns). Subsequent `Get` / `List` calls will not return the domain.

**Request Body Parameters:**

| Parameter | Type    | Required | Description                                                          |
|-----------|---------|----------|----------------------------------------------------------------------|
| Command   | String  | Yes      | API command: `user.senderdomain.delete`                              |
| SessionID | String  | No       | Session ID obtained from login                                       |
| APIKey    | String  | No       | API key for authentication                                           |
| DomainID  | Integer | Yes      | The ID of the sender domain to delete. Must be owned by the calling user |

::: code-group

```bash [Example Request]
curl -X DELETE "https://example.com/api/v1/user.senderdomain?APIKey=your-api-key&DomainID=12"
```

```json [Success Response]
{
  "Success": true
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 2,
      "Message": "Sender domain not found"
    }
  ]
}
```

```txt [Error Codes]
1: Missing DomainID parameter
2: Sender domain not found (also returned when the domain exists but is owned by another user)
3: The domain is Suspended or Blocked by an administrator and cannot be deleted (HTTP 422, v6.0.1)
```

:::

## Verify a Sender Domain

<Badge type="info" text="POST" /> `/api/v1/user.senderdomain.verify`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `User.Update`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Performs a **live DNS lookup** for each expected record (CNAME / A / MX / TXT). Results are cached for 60 seconds in Redis to avoid hammering DNS resolvers, so calling this endpoint twice in quick succession will return the same outcome.

The endpoint **persists Status** based on the result (mirrors what the UI's edit page does on every load):

- All records resolve correctly → `Status = 'Enabled'`, or `Status = 'Blocked'` (awaiting administrator approval) when the user group has **New domains need manual approval** (`EmailGatewayNewDomainManualApproval`) enabled. A domain that is already `Enabled` stays `Enabled`. On an account created in the last 30 days (`SENDER_DOMAIN_GATES_NEW_ACCOUNT_DAYS`), a domain that passes is also set to `Blocked` (awaiting approval) when it looks like a protected brand's domain or its WHOIS age is under 30 days or unknown <Badge type="tip" text="New in v6.0.8" />. See [Behavior Changes in v6.0.8](/v6.0.8/api-reference/behavior-changes#sender-domains).
- Any record fails → `Status = 'Approval Pending'`
- A domain that is `Blocked`, `Suspended`, `Disabled` or `Deleted` keeps that status whatever DNS returns. Only an administrator can move it out (changed in v6.0.1, issue #3077).

The latest per-record verified flags are merged into the existing `VerificationMeta` (other keys are preserved) so subsequent `Get` / `DNS` calls reflect the same state shown in the UI. The `Status` and `VerificationMeta` columns are only rewritten when the verified state actually changed, but `LastVerifiedAt` is **always** updated on every call (issue #1889). This is what powers the "Checked X ago" subtitle in the sender-domain UI.

**Request Body Parameters:**

| Parameter | Type    | Required           | Description                                                              |
|-----------|---------|--------------------|--------------------------------------------------------------------------|
| Command   | String  | Yes                | API command: `user.senderdomain.verify`                                  |
| SessionID | String  | No                 | Session ID obtained from login                                           |
| APIKey    | String  | No                 | API key for authentication                                               |
| DomainID  | Integer | Yes (single-domain mode) | The ID of the sender domain to verify. Must be owned by the calling user. Ignored when `verifyall=true` |
| verifyall | Boolean | No                 | When true, verifies every `Approval Pending` domain owned by the caller in one call (issue #1890). Capped at 25 domains per call; if more are pending, the response carries `Truncated: true` and the caller should re-invoke to process the next batch. `DomainID` is ignored when this is set |
| IncludeTrackingWarning <Badge type="tip" text="New in v6.0.2" /> | Boolean | No | When true (`1`, `true`, `yes` or `on`), the response carries `TrackingWarning` and `TrackingWarningMessage`, and on the bulk path every `Domains` entry carries both. Absent or any other value leaves the response unchanged (issue #3310) |

::: code-group

```bash [Single Domain]
curl -X POST https://example.com/api/v1/user.senderdomain.verify \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "user.senderdomain.verify",
    "APIKey": "your-api-key",
    "DomainID": 12
  }'
```

```bash [Bulk]
curl -X POST https://example.com/api/v1/user.senderdomain.verify \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "user.senderdomain.verify",
    "APIKey": "your-api-key",
    "verifyall": true
  }'
```

```json [Single-Domain Response]
{
  "Success": true,
  "DomainID": 12,
  "IsVerified": true,
  "Status": "Enabled",
  "DNSRecords": {
    "sl.example.com": ["CNAME", "tracking-host.octeth.example.", true],
    "track-sl.example.com": ["CNAME", "tracking-host.octeth.example.", true]
  }
}
```

```json [Response with IncludeTrackingWarning]
{
  "Success": true,
  "DomainID": 12,
  "IsVerified": true,
  "Status": "Enabled",
  "DNSRecords": {
    "sl.example.com": ["CNAME", "mailer.deliveryservers.com", true]
  },
  "TrackingWarning": "NoTrackingRecord",
  "TrackingWarningMessage": "Link or open tracking is on, but the DNS records of this domain do not include a tracking host. Emails from this domain cannot use a tracking host of their own for click tracking, open tracking and unsubscribe links. Ask your administrator to add a tracking record to the DNS template."
}
```

```json [Bulk Response]
{
  "Success": true,
  "VerifyAll": true,
  "Verified": 18,
  "Failed": 7,
  "Truncated": false,
  "Domains": [
    {"DomainID": 12, "IsVerified": true,  "Status": "Enabled"},
    {"DomainID": 13, "IsVerified": false, "Status": "Approval Pending"}
  ]
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 2,
      "Message": "Sender domain not found"
    }
  ]
}
```

```txt [Error Codes]
1: Missing DomainID parameter (single-domain mode only; not raised when verifyall=true)
2: Sender domain not found (also returned when the domain exists but is owned by another user)
```

:::

::: tip Bulk verify response shape (issue #1890)
The bulk path's per-domain entries intentionally omit `DNSRecords` to keep the payload compact on large accounts. Callers that need the full record list for a specific domain should follow up with `user.senderdomain.dns` or `user.senderdomain.get`. The 60-second Redis cache inside the per-domain probe still applies, so a bulk verify that runs shortly after a single-domain verify (or vice versa) reuses the cached probe rather than re-hitting DNS.
:::

::: tip Tracking coverage warning (issue #3310)
Verification never changes its outcome because of this warning: a domain whose records all resolve is still `Enabled` (or `Blocked` under manual approval). With `IncludeTrackingWarning=true` the response reports what the verified record set cannot give the domain:

- `TrackingWarning: "EmptyRecordSet"`: the domain has no DNS records to check, so it verified without any DNS lookup. No sender domain DNS template is configured for the install or the user group.
- `TrackingWarning: "NoTrackingRecord"`: link or open tracking is on for the domain, but its records include no tracking host. Email Gateway and journey emails use the fallback tracking host for click tracking, open tracking and unsubscribe links. A domain with "Use separate tracking subdomain" turned off is covered when its MFROM host (for example `sl.example.com`) is in the records.
- `TrackingWarning: null`: no warning.

`TrackingWarningMessage` is a human readable sentence for the code, or `null`. The same warning is logged on every passing verification, including the scheduled one, and shown on the sender domain edit page.
:::

## Get DNS Records for a Sender Domain

<Badge type="info" text="GET" /> `/api/v1/user.senderdomain.dns`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `User.Update`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Read-only. Returns the stored `VerificationMeta.DNSRecords` (the records the user needs to add to their DNS zone), normalized to a structured shape: `{ host: { Type, Value, IsVerified } }`.

`IsVerified` is **tri-state**:

- `null`: this record has never been probed (e.g. domain was just created or its subdomain settings just changed)
- `true`: the last probe by `user.senderdomain.verify` matched the expected value
- `false`: the last probe ran but did not match (DNS not configured yet, or misconfigured)

The records are kept fresh automatically: when `Update` changes a DNS-affecting setting, the server regenerates them. If the stored records are missing/empty (legacy or just-created edge case), this endpoint falls back to regenerating the template purely for display, without persisting.

**Request Body Parameters:**

| Parameter | Type    | Required | Description                                                                       |
|-----------|---------|----------|-----------------------------------------------------------------------------------|
| Command   | String  | Yes      | API command: `user.senderdomain.dns`                                              |
| SessionID | String  | No       | Session ID obtained from login                                                    |
| APIKey    | String  | No       | API key for authentication                                                        |
| DomainID  | Integer | Yes      | The ID of the sender domain. Must be owned by the calling user                    |

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/user.senderdomain.dns?APIKey=your-api-key&DomainID=12"
```

```json [Success Response]
{
  "Success": true,
  "DomainID": 12,
  "SenderDomain": "example.com",
  "DNSRecords": {
    "sl.example.com": {
      "Type": "CNAME",
      "Value": "tracking-host.octeth.example.",
      "IsVerified": true
    },
    "track-sl.example.com": {
      "Type": "CNAME",
      "Value": "tracking-host.octeth.example.",
      "IsVerified": null
    }
  }
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 2,
      "Message": "Sender domain not found"
    }
  ]
}
```

```txt [Error Codes]
1: Missing DomainID parameter
2: Sender domain not found (also returned when the domain exists but is owned by another user)
```

:::

## Send a Test Email <Badge type="tip" text="New in 5.9.x" />

<Badge type="info" text="POST" /> `/api/v1/user.senderdomain.sendtest`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `User.Update`
- Rate limit: **10 requests per 5 minutes** (stricter than the rest of the family, since this dispatches real outbound mail)
- Legacy endpoint access via `/api.php` is also supported
- Not available in demo mode (returns HTTP 403 with code 99)
:::

Sends a single synthetic test message *from* a specific sender domain so the user can confirm end-to-end deliverability before wiring the domain up to a real campaign or journey. The body renders the three artifacts that matter for sender-domain debugging: the resolved from-address (`<from-prefix>@<SenderDomain>`), the MFROM/return-path subdomain (`SenderDomains::BuildMFROMDomain`), and the tracking subdomain (`SenderDomains::BuildTrackingDomain`). If the recipient opens the message, the user can confirm those resolve correctly outside the campaign send path.

The dispatch goes through `Emails::SendPreviewEmail` (the same engine path as `email.emailpreview` and `autoresponder.sendtest`), so it honors the user's group SendMethod, transactional delivery server (if configured), and tracking domain rewriting.

**Request Body Parameters:**

| Parameter | Type    | Required | Description |
|-----------|---------|----------|-------------|
| Command   | String  | Yes      | API command: `user.senderdomain.sendtest` |
| SessionID | String  | No       | Session ID obtained from login |
| APIKey    | String  | No       | API key for authentication |
| DomainID  | Integer | Yes      | Sender domain to send from. Must be owned by the calling user |
| to        | String  | Yes      | Recipient address. Any valid email; the 10/5min rate limit is the abuse control |
| subject   | String  | No       | Override the default subject line. Defaults to `"Sender domain test from <SenderDomain>"` |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/user.senderdomain.sendtest \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "user.senderdomain.sendtest",
    "APIKey": "your-api-key",
    "DomainID": 12,
    "to": "ops@example.com"
  }'
```

```json [Success Response]
{
  "Success": true,
  "DomainID": 12,
  "SenderDomain": "example.com",
  "To": "ops@example.com",
  "Subject": "Sender domain test from example.com",
  "MessageID": "senderdomaintest_6644a1b2c3d4e.12345678"
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 8,
      "Message": "Invalid recipient email address"
    }
  ]
}
```

```txt [Error Codes]
1: Missing DomainID parameter
2: Sender domain not found (also returned when the domain exists but is owned by another user)
3: Missing To parameter
8: Invalid recipient email address
11: Test message delivery failed (downstream SMTP/PHPMail/etc. rejected the send; HTTP 502)
99: Not available in demo mode (HTTP 403)
```

:::

## Detect DNS Host <Badge type="tip" text="New in 5.9.x" />

<Badge type="info" text="GET" /> `/api/v1/user.senderdomain.dnshost`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `User.Update`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
- Result is cached in Redis for **1 hour** per domain (NS records change rarely)
:::

Performs a server-side **NS lookup** for the apex of a sender domain and maps the nameservers to a known DNS provider label (`Cloudflare`, `Route 53`, `GoDaddy`, `Namecheap`, `DigitalOcean`, `Gandi`, `OVH`, `Bluehost`, `HostGator`, `eNom`, `Dynadot`, `Azure DNS`, `Google Domains`, `Google Cloud DNS`, `Hover`, `DreamHost`, `Linode`). The raw nameserver list is always returned so the UI can fall back to displaying them verbatim when the mapping is `unknown`.

The endpoint never throws on lookup failure. A resolver error or unmapped nameserver surfaces as `DnsHost='unknown'` with the (possibly empty) raw nameserver list. The "DNS via X" subtitle is a nice-to-have for the user-facing UI, not a hard requirement, so callers can trust they'll always get an HTTP 200 once ownership is verified.

**Request Body Parameters:**

| Parameter | Type    | Required | Description |
|-----------|---------|----------|-------------|
| Command   | String  | Yes      | API command: `user.senderdomain.dnshost` |
| SessionID | String  | No       | Session ID obtained from login |
| APIKey    | String  | No       | API key for authentication |
| DomainID  | Integer | Yes      | Sender domain to inspect. Must be owned by the calling user |

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/user.senderdomain.dnshost?APIKey=your-api-key&DomainID=12"
```

```json [Success Response]
{
  "Success": true,
  "DomainID": 12,
  "SenderDomain": "example.com",
  "DnsHost": "Cloudflare",
  "Nameservers": ["ns1.cloudflare.com", "ns2.cloudflare.com"]
}
```

```json [Unmapped Response]
{
  "Success": true,
  "DomainID": 12,
  "SenderDomain": "example.com",
  "DnsHost": "unknown",
  "Nameservers": ["ns1.boutique-host.example.", "ns2.boutique-host.example."]
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 2,
      "Message": "Sender domain not found"
    }
  ]
}
```

```txt [Error Codes]
1: Missing DomainID parameter
2: Sender domain not found (also returned when the domain exists but is owned by another user)
```

:::

## Get a User's Sender Domains (Admin)

<Badge type="info" text="GET" /> `/api/v1/admin.user.senderdomains.get`

::: tip API Usage Notes
- Authentication is done by Admin API Key or admin SessionID
- Required privilege: `User.Edit`
- v1 REST alias: `GET /api/v1/admin.user.senderdomains.get`. Legacy access via `/api.php` is also supported
:::

Returns the sender domains of one user account exactly as the admin "Sender Domains" tab lists them: the
Email Gateway domains tagged `Type: "EG"`, the campaign sender domains tagged `Type: "CA"` (only when the
user's group has `SenderDomainManagement` enabled), and `Domains`, the two lists merged. Each row carries
`Status` and the decoded `VerificationMeta`, `PolicyMeta` and `Options`. Since the sender-domain
consolidation both types are stored in the same table, so a domain that qualifies for both lists appears
twice in `Domains`, once per type, as it does on the screen.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `admin.user.senderdomains.get` |
| AdminAPIKey | String | Yes | Admin API key (or admin `SessionID`) |
| UserID | Integer | Yes | Target user account |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "admin.user.senderdomains.get",
    "AdminAPIKey": "your-admin-api-key",
    "UserID": 42
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "UserID": 42,
  "SenderDomainManagementEnabled": true,
  "EmailGatewayDomains": [
    {
      "DomainID": "7",
      "SenderDomain": "mail.example.com",
      "UserID": "42",
      "CreatedAt": "2026-08-01 10:00:00",
      "Status": "Approval Pending",
      "LastVerifiedAt": null,
      "VerificationMeta": {"DNSRecords": {}},
      "PolicyMeta": {},
      "Options": {},
      "Type": "EG"
    }
  ],
  "SenderDomains": [
    {
      "DomainID": "7",
      "SenderDomain": "mail.example.com",
      "Status": "Approval Pending",
      "Type": "CA"
    }
  ],
  "Domains": [],
  "TotalDomains": 2
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 5002,
  "ErrorText": "User not found"
}
```

```txt [Error Codes]
5001: UserID is required
5002: User not found
5003: User is outside the user groups this admin account may access
```

:::

## Moderate a Sender Domain (Admin)

<Badge type="info" text="POST" /> `/api/v1/admin.senderdomain.status.update`

::: tip API Usage Notes
- Authentication is done by Admin API Key or admin SessionID
- Required privilege: `User.Edit`
- v1 REST alias: `POST /api/v1/admin.senderdomain.status.update`. Legacy access via `/api.php` is also supported
:::

Sets the moderation status of one of a user's sender domains: `Enabled` (activate), `Suspended`,
`Blocked` or `Approval Pending` (unblock). The rule is the one the admin screen applies: the domain's
current status must be one of `Enabled`, `Suspended`, `Blocked`, `Approval Pending`. A `Disabled`
(user-controlled) or `Deleted` domain is never moderated. `DomainType` is `EG` (Email Gateway) or `CA`
(campaign); both act on the same stored row. `Status` and `DomainType` are matched case-insensitively.
This is the only way to reach `Suspended` and `Blocked` through the API; the user-auth
`user.senderdomain.update` accepts only `Enabled` and `Disabled`.

Setting `Enabled` approves a domain held for review and clears its `HoldReason`. <Badge type="tip" text="New in v6.0.8" /> The returned `Domain` carries `HoldReason`: why a new account's domain was held after verification, `lookalike:<protected domain>`, `age:<days>d` or `age:unknown`, or null. `admin.user.senderdomains.get` and `admin.senderdomains.pending.get` return it on each domain too. User-facing commands never return it (issue #3083).

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `admin.senderdomain.status.update` |
| AdminAPIKey | String | Yes | Admin API key (or admin `SessionID`) |
| UserID | Integer | Yes | Owner of the domain |
| DomainID | Integer | Yes | Domain to moderate (the DefaultSenderDomain, id 0, cannot be moderated) |
| DomainType | String | Yes | `EG` or `CA` |
| Status | String | Yes | `Enabled`, `Suspended`, `Blocked` or `Approval Pending` |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "admin.senderdomain.status.update",
    "AdminAPIKey": "your-admin-api-key",
    "UserID": 42,
    "DomainID": 7,
    "DomainType": "EG",
    "Status": "Enabled"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "UserID": 42,
  "DomainID": 7,
  "DomainType": "EG",
  "Status": "Enabled",
  "Domain": {
    "DomainID": "7",
    "SenderDomain": "mail.example.com",
    "Status": "Enabled",
    "VerificationMeta": {"DNSRecords": {}},
    "Type": "EG"
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 7,
  "ErrorText": "A domain in status \"Disabled\" cannot be moderated; only Blocked, Enabled, Approval Pending, Suspended can"
}
```

```txt [Error Codes]
1: DomainID is missing or not a positive integer
2: DomainType is missing
3: Status is missing
4: DomainType must be EG or CA
5: Status must be one of Enabled, Suspended, Blocked, Approval Pending
6: Sender domain not found for this user
7: The domain's current status cannot be moderated
5001: UserID is required
5002: User not found
5003: User is outside the user groups this admin account may access
```

:::

## Get the Sender-Domain Moderation Queue (Admin)

<Badge type="info" text="GET" /> `/api/v1/admin.senderdomains.pending.get`

::: tip API Usage Notes
- Authentication is done by Admin API Key or admin SessionID
- Required privilege: `User.Edit`
- v1 REST alias: `GET /api/v1/admin.senderdomains.pending.get`. Legacy access via `/api.php` is also supported
:::

Install-wide work queue for domain moderation: every sender domain in status `Approval Pending` or
`Blocked` (optionally only one of the two), joined to its owner (`UserID`, `Username`, `EmailAddress`,
`RelUserGroupID`), oldest first, paginated. A restricted sub-admin only sees domains owned by users in the
groups they may access. Each stored row appears once; pass either `DomainType` to
`admin.senderdomain.status.update` to act on it. Before this command a client had to call
`admin.user.senderdomains.get` for every account.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `admin.senderdomains.pending.get` |
| AdminAPIKey | String | Yes | Admin API key (or admin `SessionID`) |
| Status | String | No | `Approval Pending` or `Blocked`; default both |
| RecordsFrom | Integer | No | Offset (default 0) |
| RecordsPerRequest | Integer | No | Page size (default 25, maximum 500) |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "admin.senderdomains.pending.get",
    "AdminAPIKey": "your-admin-api-key",
    "Status": "Approval Pending",
    "RecordsPerRequest": 50
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Statuses": ["Approval Pending"],
  "RecordsFrom": 0,
  "RecordsPerRequest": 50,
  "Domains": [
    {
      "DomainID": "7",
      "SenderDomain": "mail.example.com",
      "UserID": "42",
      "CreatedAt": "2026-08-01 10:00:00",
      "Status": "Approval Pending",
      "VerificationMeta": {"DNSRecords": {}},
      "PolicyMeta": {},
      "Options": {},
      "Username": "acme",
      "EmailAddress": "owner@example.com",
      "RelUserGroupID": "3"
    }
  ],
  "TotalDomains": 1
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1,
  "ErrorText": "Status must be one of: Approval Pending, Blocked"
}
```

```txt [Error Codes]
1: Status is not a queue status
```

:::

## Get Sender Domain Health (Admin) <Badge type="tip" text="New in v6.0.1" />

<Badge type="info" text="GET" /> `/api/v1/admin.senderdomains.health.get`

::: tip API Usage Notes
- Authentication is done by Admin API Key or admin SessionID
- Required privilege: `User.Edit`, checked by the command itself even when `ADMIN_API_ENFORCE_PRIVILEGES` is off (since v6.0.2)
- Legacy endpoint access via `/api.php` is also supported
:::

Install-wide sender domain health report: every sender domain that is not deleted, joined to its owner, with its DNS health, the strike counter, when it was last checked and the per-record result of its latest DNS check. Oldest check first, paginated. A restricted sub-admin only sees domains owned by users in the groups they may access. Only the latest check of each domain is stored.

Health classes:

| Health | Meaning |
|--------|---------|
| `healthy` | Enabled, checked, no strikes, and every record of the latest check passed |
| `failing` | Enabled with 1 or 2 of 3 strikes (a third failed daily check demotes it), or Enabled with no strike whose latest check has a failed record. The second case follows a failed forced re-check, which records the result without adding a strike; its `HealthLabel` is `Last check failed` |
| `demoted` | Approval Pending because the daily check failed 3 times (`PendingReason` `DNSDrift`). `HealthLabel` is `Passing, awaiting approval` when its latest check passed |
| `awaiting_approval` | Any other Approval Pending domain (`PendingReason` `Approval`) |
| `never_checked` | No stored DNS check yet |
| `other` | Disabled, Suspended or Blocked with a stored check |

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `admin.senderdomains.health.get` |
| AdminAPIKey | String | Yes | Admin API key (or admin `SessionID`) |
| Status | String | No | `Enabled`, `Disabled`, `Suspended`, `Approval Pending` or `Blocked` |
| Health | String | No | One of the health classes above |
| UserID | Integer | No | Owner's user ID |
| Domain | String | No | Part of the domain name |
| RecordsFrom | Integer | No | Offset (default 0) |
| RecordsPerRequest | Integer | No | Page size (default 25, maximum 500) |
| SummaryOnly | Boolean | No | `true` returns only `Success`, `ErrorCode` and `Summary` (the domain count per health class), without running the paged report. The other parameters are ignored in this mode and not validated. Added in v6.0.2 |
| IncludeTrackingFallback | Boolean | No | `true` adds `TrackingFallbackHost` to every row of `Domains`: the host that Email Gateway and journey mail from that domain uses for tracking and unsubscribe links because the domain's own tracking host is not set up, or `null`. Only `Enabled` domains can have one. Ignored with `SummaryOnly`. Without it the rows are unchanged. Added in v6.0.2 |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "admin.senderdomains.health.get",
    "AdminAPIKey": "your-admin-api-key",
    "Health": "demoted",
    "RecordsPerRequest": 50
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Filters": {"Status": null, "Health": "demoted", "UserID": null, "Domain": null},
  "RecordsFrom": 0,
  "RecordsPerRequest": 50,
  "Domains": [
    {
      "DomainID": 7,
      "SenderDomain": "mail.example.com",
      "UserID": 42,
      "Username": "acme",
      "EmailAddress": "owner@example.com",
      "Status": "Approval Pending",
      "PendingReason": "DNSDrift",
      "Health": "demoted",
      "HealthLabel": "Demoted by DNS drift",
      "StatusCheckFailCounter": 3,
      "LastFailedCheckDate": "2026-10-09",
      "LastVerifiedAt": "2026-10-09 04:35:12",
      "CreatedAt": "2026-08-01 10:00:00",
      "LastCheckPassed": false,
      "FailingRecords": 1,
      "LastDNSCheck": {
        "checked_at": "2026-10-09 04:35:12",
        "source": "scheduled",
        "records": [
          {"type": "CNAME", "host": "track-sl.mail.example.com", "expected": "link.example.net", "resolved": "link.example.net", "pass": true},
          {"type": "TXT", "host": "sl._domainkey.mail.example.com", "expected": "v=DKIM1; k=rsa; p=MIIB...", "resolved": null, "pass": false}
        ]
      }
    }
  ],
  "TotalDomains": 1,
  "Summary": {"healthy": 120, "failing": 3, "demoted": 1, "awaiting_approval": 4, "never_checked": 2, "other": 6, "Total": 136}
}
```

```json [Success Response (SummaryOnly=true)]
{
  "Success": true,
  "ErrorCode": 0,
  "Summary": {"healthy": 120, "failing": 3, "demoted": 1, "awaiting_approval": 4, "never_checked": 2, "other": 6, "Total": 136}
}
```

```json [Success Response (IncludeTrackingFallback=true)]
{
  "Success": true,
  "ErrorCode": 0,
  "Filters": {"Status": "Enabled", "Health": null, "UserID": null, "Domain": null},
  "RecordsFrom": 0,
  "RecordsPerRequest": 50,
  "Domains": [
    {
      "DomainID": 12,
      "SenderDomain": "news.example.com",
      "UserID": 42,
      "Username": "acme",
      "EmailAddress": "owner@example.com",
      "Status": "Enabled",
      "PendingReason": null,
      "Health": "healthy",
      "HealthLabel": "Healthy",
      "StatusCheckFailCounter": 0,
      "LastFailedCheckDate": null,
      "LastVerifiedAt": "2026-10-17 04:10:02",
      "CreatedAt": "2026-09-01 09:00:00",
      "LastCheckPassed": true,
      "FailingRecords": 0,
      "LastDNSCheck": {"checked_at": "2026-10-17 04:10:02", "source": "scheduled", "records": []},
      "TrackingFallbackHost": "track.mail.example.net"
    }
  ],
  "TotalDomains": 1,
  "Summary": {"healthy": 120, "failing": 3, "demoted": 1, "awaiting_approval": 4, "never_checked": 2, "other": 6, "Total": 136}
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2,
  "ErrorText": "Health must be one of: healthy, failing, demoted, awaiting_approval, never_checked, other"
}
```

```json [Error Response (no privilege)]
{
  "Success": false,
  "ErrorCode": 99999,
  "ErrorText": "Not enough privileges"
}
```

```txt [Error Codes]
1: Status is not a report status
2: Health is not a health class
3: UserID is not a positive integer
99999: The administrator lacks the User.Edit privilege (also with SummaryOnly)
```

:::

`LastDNSCheck` is null until a domain is checked. `source` is `scheduled` (daily check), `manual` (the owner verified the domain) or `admin` (`admin.senderdomain.recheck`). `resolved` is null when the DNS server gave no answer. `PendingReason` is null unless the status is `Approval Pending`.

Since v6.0.2 the command checks `User.Edit` itself, so an administrator without it is refused with `99999` even when `ADMIN_API_ENFORCE_PRIVILEGES` is off, in both modes. The classic Sender Domain Health page always required `User.Edit`, and the staff Sender domain health report of the new interface calls this command with the administrator's own session.

## Re-check a Sender Domain (Admin) <Badge type="tip" text="New in v6.0.1" />

<Badge type="info" text="POST" /> `/api/v1/admin.senderdomain.recheck`

::: tip API Usage Notes
- Authentication is done by Admin API Key or admin SessionID
- Required privilege: `User.Edit`, checked by the command itself even when `ADMIN_API_ENFORCE_PRIVILEGES` is off (since v6.0.2)
- Rate limit: 60 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Queues a DNS check of one sender domain now, instead of waiting for the daily check. The verifier worker runs it within one worker cycle and stores the result, which `admin.senderdomains.health.get` returns as `LastDNSCheck` with `source` `admin`.

A forced check only records the result:

- It never adds a strike and never changes the domain's status. A demoted domain whose check passes stays `Approval Pending` until an administrator approves it on the user's Sender Domains tab (or with `admin.senderdomain.status.update`).
- A passing check of an `Enabled` domain clears its strike counter, as a passing daily check does.
- It runs even when the domain was already checked today.

Since v6.0.2 the command checks `User.Edit` itself and answers `99999` without it, even when `ADMIN_API_ENFORCE_PRIVILEGES` is off. The privilege is checked before the domain is looked up, so a refused call reveals nothing about the domain.

A restricted sub-admin may only re-check domains owned by users in the groups they may access. Any other domain is reported as not found.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `admin.senderdomain.recheck` |
| AdminAPIKey | String | Yes | Admin API key (or admin `SessionID`) |
| DomainID | Integer | Yes | Sender domain ID |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "admin.senderdomain.recheck",
    "AdminAPIKey": "your-admin-api-key",
    "DomainID": 7
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "DomainID": 7,
  "Queued": true
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2,
  "ErrorText": "Sender domain not found"
}
```

```txt [Error Codes]
1: DomainID is missing or not a positive integer
2: Sender domain not found
3: The domain's status is not checked (Disabled)
4: The DNS check could not be queued
99999: The administrator lacks the User.Edit privilege
```

:::
