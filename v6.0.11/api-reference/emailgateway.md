---
layout: doc
---

# Email Gateway API Documentation

Email Gateway endpoints for managing transactional email sending through verified domains, including domain management, API keys, SMTP credentials, webhooks, and email delivery.

Gateway messages carry `X-Report-Abuse: <https://<tracking or app host>/report_abuse.php?mid=<abuse id>>` and `X-Complaints-To`. The abuse ID is signed, opens the report form for that message, and an administrator resolves it to the account with `admin.emailgateway.abuse.lookup`. When `SENDGRID_EMAIL_HEADER` is on, `X-SMTPAPI` carries the same ID as `abuse-id` instead of `000`. See the behavior-changes page.

## Add a Sender Domain

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.AddDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
- The new domain's `Options.LinkTracking` and `Options.OpenTracking` start from the user group's `EmailGatewayDefaultLinkTracking` and `EmailGatewayDefaultOpenTracking` (on unless the group sets them to `Disabled`). Changed in v6.0.5: both were always on.
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `emailgateway.adddomain` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| DomainName | String | Yes     | Domain name to add (e.g., example.com). Refused with error `2` when it is `localhost` or not a plain hostname of two or more labels (an IP address included), error `5` when it is a public suffix such as `co.uk`, and error `6` when it is a mailbox provider's domain such as `gmail.com` or a subdomain of one, unless allowed in `SENDER_DOMAIN_ALLOWED_MAILBOX_DOMAINS`. These errors carry an `ErrorText`. Changed in v6.0.11 |
| Subdomain | String | No       | Custom subdomain override (e.g., `outbound`). Only letters, numbers, and hyphens allowed (max 32 characters). |
| TrackPrefix | String | No     | Custom tracking prefix override (e.g., `links`). Only letters, numbers, and hyphens allowed (max 32 characters). |
| TrackMerge | String | No      | Custom tracking merge character (e.g., `-`). |
| TrackPrefixDisabled | Integer | No | Set to `1` to disable the separate tracking subdomain. When disabled, tracking URLs use the sender (MFROM) domain instead. |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.adddomain",
    "SessionID": "your-session-id",
    "DomainName": "example.com",
    "Subdomain": "outbound",
    "TrackPrefix": "links"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "NewSenderDomainID": 123,
  "Domain": {
    "DomainID": 123,
    "SenderDomain": "example.com",
    "Status": "Approval Pending",
    "Options": {
      "LinkTracking": 1,
      "OpenTracking": 1,
      "UnsubscribeLink": 0,
      "CustomSubdomain": "outbound",
      "CustomTrackPrefix": "links"
    }
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [1]
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainName)
2: Invalid domain name format
3: Maximum sender domains limit reached for user
4: Invalid subdomain or track prefix value
5: DomainName is a public suffix such as co.uk. Added in v6.0.11
6: DomainName is a mailbox provider domain such as gmail.com, or a subdomain of one. Added in v6.0.11
```

:::

## Get Sender Domain Details

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.getdomain` |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| DomainID  | Integer | Yes      | Sender domain ID                      |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.getdomain",
    "SessionID": "your-session-id",
    "DomainID": 123
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Domain": {
    "DomainID": 123,
    "SenderDomain": "example.com",
    "Status": "Enabled",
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
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID)
2: Domain not found or access denied
```

:::

## Update Sender Domain Settings

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                                    |
|-----------|---------|----------|------------------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.updatedomain`       |
| SessionID | String  | No       | Session ID obtained from login                 |
| APIKey    | String  | No       | API key for authentication                     |
| DomainID  | Integer | Yes      | Sender domain ID                               |
| LinkTracking | Boolean | No    | Enable link tracking. On: `true`, `1`, `"true"`, `"1"`, `"yes"`, `"on"`, `"enabled"`. Off: `false`, `0`, `"false"`, `"0"`, `"no"`, `"off"`, `"disabled"`, `""`. Case-insensitive. Any other value keeps the earlier `== 1` reading (so `"1.0"` is still on) and is logged, and with `StrictFlags=true` it is refused. Changed in v6.0.6. `"true"` was off before v6.0.6. |
| OpenTracking | Boolean | No    | Enable open tracking. Same values as LinkTracking. |
| StrictFlags <Badge type="tip" text="New in v6.0.6" /> | Boolean | No | `true` refuses an unrecognised LinkTracking or OpenTracking value with error `7`, and the domain is not changed. |
| UnsubscribeLink | Integer | No | Enable unsubscribe link (1 = enabled, 0 = disabled) |
| HostingProvider | String | No   | Hosting provider name                          |
| Subdomain | String | No        | Custom subdomain override (e.g., `outbound`). Only letters, numbers, and hyphens allowed (max 32 characters). Leave empty to reset to global default. |
| TrackPrefix | String | No      | Custom tracking prefix override (e.g., `links`). Only letters, numbers, and hyphens allowed (max 32 characters). Leave empty to reset to global default. |
| TrackMerge | String | No       | Custom tracking merge character (e.g., `-`). |
| TrackPrefixDisabled | Integer | No | Set to `1` to disable the separate tracking subdomain. When disabled, tracking URLs use the sender (MFROM) domain instead. Set to `0` to re-enable. |

When a call changes `Subdomain`, `TrackPrefix`, `TrackMerge` or `TrackPrefixDisabled`, the domain's DNS records are regenerated, `SubdomainChanged` is `true` and the domain's status is reset to `Approval Pending`, so the domain must be verified again. <Badge type="warning" text="Changed in v6.0.1" /> A domain an administrator has `Suspended` or `Blocked` keeps its status. Its DNS records are still regenerated, but a later verification does not release it.

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.updatedomain",
    "SessionID": "your-session-id",
    "DomainID": 123,
    "LinkTracking": 1,
    "OpenTracking": 1,
    "Subdomain": "outbound",
    "TrackPrefixDisabled": 1
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Domain": {
    "DomainID": 123,
    "SenderDomain": "example.com",
    "Status": "Approval Pending",
    "Options": {
      "LinkTracking": 1,
      "OpenTracking": 1,
      "CustomSubdomain": "outbound",
      "TrackPrefixDisabled": true
    }
  },
  "SubdomainChanged": true
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 5
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID)
5: Domain not found or access denied
6: Invalid subdomain or track prefix value
7: LinkTracking or OpenTracking has an unrecognised value (only with StrictFlags=true). ErrorText names the field. The domain is not changed. Added in v6.0.6
```

:::

## Verify Sender Domain DNS Records

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                            |
|-----------|---------|----------|----------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.verifydomain` |
| SessionID | String  | No       | Session ID obtained from login         |
| APIKey    | String  | No       | API key for authentication             |
| DomainID  | Integer | Yes      | Sender domain ID                       |
| IncludeDiagnostics | Boolean | No | Since v6.0.2. `true` adds `DNSDiagnostics` to the response: each record's resolved value and the reason it fails. For an AI agent key each record carries `Status` and `Reason` only, never `Resolved`. Without it the response is unchanged |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.verifydomain",
    "SessionID": "your-session-id",
    "DomainID": 123
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Domain": {
    "DomainID": 123,
    "SenderDomain": "example.com",
    "Status": "Enabled"
  },
  "DNSVerificationResults": {
    "mail.example.com": ["CNAME", "target.example.com", true],
    "example.com": ["TXT", "v=spf1 include:example.com ~all", true]
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID)
2: Domain not found or access denied
```

:::

::: tip Per-record diagnostics (IncludeDiagnostics)
With `IncludeDiagnostics=true` the response also carries `DNSDiagnostics`: `CheckedAt` and one entry per record with `Type`, `Host`, `Expected`, `Resolved` (the value DNS returned, or `null`), `Pass`, `Status` and a readable `Reason`. `Status` is one of `pass`, `missing` (no record found), `points_elsewhere` (a CNAME with another target), `spf_mismatch` (the SPF record differs; the reason names the missing and extra terms) or `wrong_value`. Results are cached for a minute, so a repeat within that minute returns the same check. For an AI agent key (an API key created with `IsAgentKey`) each record carries `Type`, `Host`, `Expected`, `Pass`, `Status` and `Reason` only: `Resolved` is left out, and `Reason` does not quote the resolved value.

```json
"DNSDiagnostics": {
  "CheckedAt": "2026-10-16 09:01:00",
  "Records": [
    {"Type": "CNAME", "Host": "track.example.com", "Expected": "track.mta.example.net", "Resolved": "other.example.net", "Pass": false, "Status": "points_elsewhere", "Reason": "track.example.com is a CNAME to other.example.net, but it must point to track.mta.example.net."}
  ]
}
```
:::

::: tip How the domain status changes
When every DNS record passes, the domain becomes `Enabled`, or `Blocked` (awaiting administrator approval) when the user group has **New domains need manual approval** enabled. A domain that is already `Enabled` stays `Enabled`. On an account created in the last 30 days (`SENDER_DOMAIN_GATES_NEW_ACCOUNT_DAYS`), a domain that passes is also set to `Blocked` (awaiting approval) when it looks like a protected brand's domain or its WHOIS age is under 30 days or unknown <Badge type="tip" text="New in v6.0.8" />. See [Behavior Changes in v6.0.8](/v6.0.8/api-reference/behavior-changes#sender-domains). When a record fails, the domain becomes `Approval Pending`. A domain that is `Blocked`, `Suspended`, `Disabled` or `Deleted` keeps that status whatever DNS returns, so only an administrator can move it out. Before v6.0.1, a failed check moved a `Blocked` or `Suspended` domain to `Approval Pending`, from which a later passing check could enable it.
:::

## Get All Sender Domains

<Badge type="info" text="GET" /> `/api/v1/emailgateway.getdomains`

::: tip API Usage Notes
- Authentication required: User API Key. Admin authentication is also accepted with `Access=admin` and `UserID` (see Admin usage below)
- Required permissions: `EmailGateway.ManageDomain`
- v1 REST alias: `GET /api/v1/emailgateway.getdomains`. Legacy access via `/api.php` is also supported
:::

Returns every sender domain owned by the caller. By default the response shape is byte-for-byte identical to the pre-#1996 endpoint — useful for the legacy dashboard.

When `WithCounts=1` is supplied, each row is additionally enriched with **per-row API-key / SMTP / webhook counts** (one SQL aggregation) and **7-day Sent / BounceRate / LastActivityAt stats from ES** (one ES terms aggregation). This replaces the legacy 4×N pattern of calling `emailgateway.getapis` + `emailgateway.getsmtps` + `emailgateway.getwebhooks` + `emailgateway.domainstats` once per domain, which made the Overview unusable past ~20 domains.

::: tip Admin usage (v5.9.6, #2775)
This command also accepts admin authentication. Pass `AdminAPIKey` (or an admin `SessionID`), `Access=admin`, and `UserID` naming the account to act on; the response is exactly what that account's own API key would receive. Without `Access=admin` the call is treated as a user call, so existing integrations are unaffected. `UserID` is ignored under user authentication. Admin-only error codes: `5001` UserID missing or invalid, `5002` user not found, `5003` user outside the user groups a restricted sub-admin may access. Requires the `User.Edit` privilege when `ADMIN_API_ENFORCE_PRIVILEGES` is on.
:::

**Request Body Parameters:**

| Parameter  | Type    | Required | Description                                                                                                                                                                                                                                          |
|------------|---------|----------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Command    | String  | Yes      | API command: `emailgateway.getdomains`                                                                                                                                                                                                              |
| UserID | Integer | Admin only | Account to act on when calling with admin authentication and `Access=admin`. Ignored under user authentication (v5.9.6, #2775) |
| SessionID  | String  | No       | Session ID obtained from login                                                                                                                                                                                                                       |
| APIKey     | String  | No       | API key for authentication                                                                                                                                                                                                                            |
| WithCounts | Mixed   | No       | When truthy (`1`, `'1'`, `'true'`, `'yes'`, `true`), each domain row is enriched with `APIKeyCount`, `SMTPCount`, `WebhookCount`, `Sent7d`, `BounceRate7d`, `LastActivityAt`. Any other value (missing, `0`, `'false'`, garbage) → no enrichment, legacy shape preserved. |

**Enrichment field reference (only present when `WithCounts=1`):**

| Field            | Type           | Source | Definition                                                                            |
|------------------|----------------|--------|---------------------------------------------------------------------------------------|
| `APIKeyCount`    | Integer        | SQL    | Count of `oempro_eg_api_keys` rows for this domain with `Status='Enabled'`            |
| `SMTPCount`      | Integer        | SQL    | Count of `oempro_eg_smtp_credentials` rows for this domain with `Status='Enabled'`    |
| `WebhookCount`   | Integer        | SQL    | Count of `oempro_eg_webhooks` rows for this domain with `Status='Enabled'`            |
| `Sent7d`         | Integer        | ES     | Count of `accepted-by-oempro` events for this domain in the last 7 days               |
| `BounceRate7d`   | Float (2dp)    | computed | `Bounced / Sent × 100`. Returns `0` when `Sent7d` is 0 (no divide-by-zero NaN)      |
| `LastActivityAt` | String or null | ES     | `MAX(logged-at)` within the 7-day window as ISO 8601 UTC; `null` if no events         |

::: code-group

```bash [Example Request (without counts — legacy shape)]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.getdomains",
    "SessionID": "your-session-id"
  }'
```

```bash [Example Request (with overview counts)]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.getdomains",
    "SessionID": "your-session-id",
    "WithCounts": 1
  }'
```

```json [Success Response (without WithCounts — legacy shape)]
{
  "Success": true,
  "Domains": [
    {
      "DomainID": "123",
      "SenderDomain": "mail.apex.com",
      "CreatedAt": "2026-04-01 10:00:00",
      "Status": "Enabled",
      "VerificationMeta": {"DNSRecords": []},
      "PolicyMeta": [],
      "Options": {"LinkTracking": 1, "OpenTracking": 1, "UnsubscribeLink": 0}
    }
  ]
}
```

```json [Success Response (with WithCounts=1 — enriched)]
{
  "Success": true,
  "Domains": [
    {
      "DomainID": "123",
      "SenderDomain": "mail.apex.com",
      "CreatedAt": "2026-04-01 10:00:00",
      "Status": "Enabled",
      "VerificationMeta": {"DNSRecords": []},
      "PolicyMeta": [],
      "Options": {"LinkTracking": 1, "OpenTracking": 1, "UnsubscribeLink": 0},
      "APIKeyCount": 1,
      "SMTPCount": 2,
      "WebhookCount": 2,
      "Sent7d": 184320,
      "BounceRate7d": 1.00,
      "LastActivityAt": "2026-05-15T18:42:11Z"
    }
  ]
}
```

```txt [Error Codes]
0: Success
```

:::

## Delete a Sender Domain

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                              |
|-----------|---------|----------|------------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.deletedomain` |
| SessionID | String  | No       | Session ID obtained from login           |
| APIKey    | String  | No       | API key for authentication               |
| DomainID  | Integer | Yes      | Sender domain ID to delete               |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.deletedomain",
    "SessionID": "your-session-id",
    "DomainID": 123
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID)
2: Domain not found or access denied
3: The domain is Suspended or Blocked by an administrator and cannot be deleted (v6.0.1)
```

:::

## Clear Domain Email Queue

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                                  |
|-----------|---------|----------|----------------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.cleardomainqueue` |
| SessionID | String  | No       | Session ID obtained from login               |
| APIKey    | String  | No       | API key for authentication                   |
| DomainID  | Integer | Yes      | Sender domain ID                             |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.cleardomainqueue",
    "SessionID": "your-session-id",
    "DomainID": 123
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID)
2: Domain not found or access denied
```

:::

## Get Domain Statistics

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.domainstats` |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| DomainID  | Integer | Yes      | Sender domain ID                      |
| StartDate | String  | No       | Start date (Y-m-d format, default: 28 days ago) |
| EndDate   | String  | No       | End date (Y-m-d format, default: today) |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.domainstats",
    "SessionID": "your-session-id",
    "DomainID": 123,
    "StartDate": "2024-01-01",
    "EndDate": "2024-01-31"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Stats": {
    "Sent": 1000,
    "Delivered": 950,
    "Bounced": 50,
    "Opened": 400,
    "Clicked": 150
  },
  "ComparisonStats": {
    "PreviousPeriod": {
      "Sent": 800,
      "Delivered": 760
    }
  },
  "TagStats": {
    "campaign1": {
      "Sent": 500,
      "Delivered": 475
    }
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID)
2: Domain not found or access denied
```

:::

## Get Account-Wide Statistics

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

Returns cross-domain aggregate statistics (Sent / Delivered / Bounced / Opened / Clicked / Unsubscribed / SpamComplaint + rates) for the caller's email gateway domains in a single call. Replaces the N+1 pattern of looping `emailgateway.domainstats` once per sender domain. Per-domain rows are ordered by `Sent` descending; domains with no events in the period are zero-filled. The `ComparisonTotals` window is the same length as the requested period, ending the second before `StartDate`.

**Request Body Parameters:**

| Parameter | Type   | Required | Description                                                                                                            |
|-----------|--------|----------|------------------------------------------------------------------------------------------------------------------------|
| Command   | String | Yes      | API command: `emailgateway.accountstats`                                                                               |
| SessionID | String | No       | Session ID obtained from login                                                                                         |
| APIKey    | String | No       | API key for authentication                                                                                             |
| StartDate | String | No       | Start date (`Y-m-d` format, default: 30 days ago)                                                                      |
| EndDate   | String | No       | End date (`Y-m-d` format, default: today). Clamped to `>= StartDate`                                                   |
| DomainIDs | String | No       | Comma-separated list of sender domain IDs to scope the result to. IDs not owned by the caller are silently ignored. Omit to include all of the caller's gateway domains |

**Response Fields** (each of `Totals`, `ComparisonTotals` and every `PerDomain[]` row):

| Field           | Type    | Description |
|-----------------|---------|-------------|
| DomainID        | Integer | `PerDomain[]` rows only. Sender domain ID |
| SenderDomain    | String  | `PerDomain[]` rows only. Sender domain name |
| TotalQueued     | Integer | Messages queued in the window |
| Sent            | Integer | Messages with status Sent. The base for every rate below |
| Delivered       | Integer | Sent and not flagged bounced |
| Bounced         | Integer | Messages flagged bounced |
| Opened          | Integer | Messages opened at least once |
| Clicked         | Integer | Messages clicked at least once |
| DeliveryRate    | Float   | `Delivered / Sent * 100`, 2 decimals, 0 when Sent is 0 |
| OpenRate        | Float   | `Opened / Sent * 100`, 2 decimals |
| ClickRate       | Float   | `Clicked / Sent * 100`, 2 decimals |
| BounceRate      | Float   | `Bounced / Sent * 100`, 2 decimals |
| Unsubscribed    | Integer | Messages whose recipient unsubscribed through the message <Badge type="tip" text="v6.0.1" /> |
| SpamComplaint   | Integer | Messages reported as spam through a feedback loop <Badge type="tip" text="v6.0.1" /> |
| UnsubscribeRate | Float   | `Unsubscribed / Sent * 100`, 2 decimals <Badge type="tip" text="v6.0.1" /> |
| ComplaintRate   | Float   | `SpamComplaint / Sent * 100`, 2 decimals <Badge type="tip" text="v6.0.1" /> |

::: info Message counts, not event counts
`Unsubscribed` and `SpamComplaint` count messages: each message is counted once even when its recipient unsubscribes or complains more than once. `emailgateway.aggrevents` counts events, so its `unsubscribed` and `complained` totals for the same window can be slightly higher.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.accountstats",
    "SessionID": "your-session-id",
    "StartDate": "2024-01-01",
    "EndDate": "2024-01-31",
    "DomainIDs": "1,2,3"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "StartDate": "2024-01-01 00:00:00",
  "EndDate": "2024-01-31 23:59:59",
  "Totals": {
    "TotalQueued": 233010,
    "Sent": 232530,
    "Delivered": 226115,
    "Bounced": 1931,
    "Opened": 90636,
    "Clicked": 14261,
    "DeliveryRate": 97.24,
    "OpenRate": 38.99,
    "ClickRate": 6.14,
    "BounceRate": 0.83,
    "Unsubscribed": 349,
    "SpamComplaint": 70,
    "UnsubscribeRate": 0.15,
    "ComplaintRate": 0.03
  },
  "ComparisonTotals": {
    "TotalQueued": 198900,
    "Sent": 198400,
    "Delivered": 192100,
    "Bounced": 1820,
    "Opened": 74500,
    "Clicked": 11020,
    "DeliveryRate": 96.83,
    "OpenRate": 37.55,
    "ClickRate": 5.55,
    "BounceRate": 0.92,
    "Unsubscribed": 278,
    "SpamComplaint": 52,
    "UnsubscribeRate": 0.14,
    "ComplaintRate": 0.03
  },
  "PerDomain": [
    {
      "DomainID": 1,
      "SenderDomain": "mail.apex.com",
      "TotalQueued": 184700,
      "Sent": 184320,
      "Delivered": 178224,
      "Bounced": 1520,
      "Opened": 71890,
      "Clicked": 11420,
      "DeliveryRate": 96.69,
      "BounceRate": 0.82,
      "OpenRate": 39.0,
      "ClickRate": 6.19,
      "Unsubscribed": 276,
      "SpamComplaint": 55,
      "UnsubscribeRate": 0.15,
      "ComplaintRate": 0.03
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 99998
}
```

```txt [Error Codes]
0: Success
99998: Authentication failure or session expired
```

:::

## Create API Key for Domain

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter   | Type    | Required | Description                          |
|-------------|---------|----------|--------------------------------------|
| Command     | String  | Yes      | API command: `emailgateway.addapi`   |
| SessionID   | String  | No       | Session ID obtained from login       |
| APIKey      | String  | No       | API key for authentication           |
| Description | String  | Yes      | Description for the API key          |
| DomainID    | Integer | Yes      | Sender domain ID                     |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.addapi",
    "SessionID": "your-session-id",
    "Description": "Production API Key",
    "DomainID": 123
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "NewAPIKeyID": 456,
  "APIKey": {
    "APIKeyID": 456,
    "APIKey": "eg_live_xxxxxxxxxxxx",
    "Description": "Production API Key",
    "DomainID": 123
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [1, 2]
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (Description)
2: Missing required parameter (DomainID)
3: Domain not found or access denied
4: The key could not be recorded for the team member who created it (the v6.0.5 database migration has not run). Nothing was created.
```

:::

## Get Domain API Keys

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

For a team member caller, an email gateway sender API key value is returned only for the credentials that member created, replaced or reset. Every other value is masked as `********` followed by its last four characters, like `user.apikey.list`. The account owner, and API keys the owner created, see every value, unchanged.

**Request Body Parameters:**

| Parameter | Type    | Required | Description                         |
|-----------|---------|----------|-------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.getapis` |
| SessionID | String  | No       | Session ID obtained from login      |
| APIKey    | String  | No       | API key for authentication          |
| DomainID  | Integer | Yes      | Sender domain ID                    |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.getapis",
    "SessionID": "your-session-id",
    "DomainID": 123
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "APIKeys": [
    {
      "APIKeyID": 456,
      "APIKey": "eg_live_xxxxxxxxxxxx",
      "Description": "Production API Key",
      "DomainID": 123
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID)
2: Domain not found or access denied
```

:::

## Delete Domain API Key

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                            |
|-----------|---------|----------|----------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.deleteapi`  |
| SessionID | String  | No       | Session ID obtained from login         |
| APIKey    | String  | No       | API key for authentication             |
| APIKeyID  | Integer | Yes      | API Key ID to delete                   |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.deleteapi",
    "SessionID": "your-session-id",
    "APIKeyID": 456
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (APIKeyID)
2: API Key not found or access denied
```

:::

## Create SMTP Credentials for Domain

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                          |
|-----------|---------|----------|--------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.addsmtp`  |
| SessionID | String  | No       | Session ID obtained from login       |
| APIKey    | String  | No       | API key for authentication           |
| DomainID  | Integer | Yes      | Sender domain ID                     |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.addsmtp",
    "SessionID": "your-session-id",
    "DomainID": 123
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "NewSMTPID": 789,
  "SMTP": {
    "SMTPID": 789,
    "SMTPUsername": "smtp_user_xxx",
    "SMTPPassword": "generated_password",
    "SMTPHost": "smtp.example.com",
    "SMTPPorts": [25, 587, 2525]
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID)
2: Domain not found or access denied
3: The credential could not be created: it could not be recorded for the team member who created it (the v6.0.5 database migration has not run), or its password could not be encrypted. Nothing was created.
```

:::

## Get Domain SMTP Credentials

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

For a team member caller, an email gateway SMTP password value is returned only for the credentials that member created, replaced or reset. Every other value is masked as `********` followed by its last four characters, like `user.apikey.list`. The account owner, and API keys the owner created, see every value, unchanged.

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.getsmtps`  |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| DomainID  | Integer | Yes      | Sender domain ID                      |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.getsmtps",
    "SessionID": "your-session-id",
    "DomainID": 123
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "SMTPs": [
    {
      "SMTPID": 789,
      "SMTPUsername": "smtp_user_xxx",
      "SMTPHost": "smtp.example.com",
      "SMTPPorts": [25, 587, 2525]
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID)
2: Domain not found or access denied
```

:::

## Delete SMTP Credentials

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                             |
|-----------|---------|----------|-----------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.deletesmtp`  |
| SessionID | String  | No       | Session ID obtained from login          |
| APIKey    | String  | No       | API key for authentication              |
| SMTPID    | Integer | Yes      | SMTP credentials ID to delete           |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.deletesmtp",
    "SessionID": "your-session-id",
    "SMTPID": 789
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (SMTPID)
2: SMTP credentials not found or access denied
```

:::

## Reset SMTP Password

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

A reset moves the credential to the person who reset it: a team member's reset makes it theirs, a reset by the account owner or an API key hands it back to the account.

**Request Body Parameters:**

| Parameter | Type    | Required | Description                                  |
|-----------|---------|----------|----------------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.resetsmtppassword` |
| SessionID | String  | No       | Session ID obtained from login               |
| APIKey    | String  | No       | API key for authentication                   |
| SMTPID    | Integer | Yes      | SMTP credentials ID                          |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.resetsmtppassword",
    "SessionID": "your-session-id",
    "SMTPID": 789
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "SMTP": {
    "SMTPID": 789,
    "SMTPUsername": "smtp_user_xxx",
    "SMTPPassword": "new_generated_password"
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (SMTPID)
2: SMTP credentials not found or access denied
3: The credential could not be recorded for the team member who reset it (the v6.0.5 database migration has not run), or the new password could not be saved, or (team member callers) another reset of the same credential replaced it at the same moment. Nothing was changed. Retry.
```

:::

## Create Webhook for Domain

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

The `WebhookURL` is validated to prevent SSRF attacks: the scheme must be `http` or `https`, and the host must resolve to a publicly routable address. These checks live in the API itself (since #1999) so direct API callers can't bypass them by skipping the legacy UI flow.

**Changed in v6.0.0:** the check used to compare the host against four literal strings (`localhost`, `127.0.0.1`, `::1` and any host ending `.local`). It now resolves the host and refuses any address that is not publicly routable, which additionally covers every RFC 1918 address, the link-local range, carrier-grade NAT, IPv6 unique-local addresses, the loopback shorthands such as `127.1` and `2130706433`, and any DNS name pointing at an internal address. An operator registering a webhook against a host that only resolves on their internal network must expose it on a publicly resolvable name. There is no setting to switch this off.

**Request Body Parameters:**

| Parameter  | Type    | Required | Description                                                                                                                          |
|------------|---------|----------|--------------------------------------------------------------------------------------------------------------------------------------|
| Command    | String  | Yes      | API command: `emailgateway.addwebhook`                                                                                               |
| SessionID  | String  | No       | Session ID obtained from login                                                                                                       |
| APIKey     | String  | No       | API key for authentication                                                                                                           |
| DomainID   | Integer | Yes      | Sender domain ID                                                                                                                     |
| Event      | String  | Yes      | Event type. Possible values: `delivery`, `bounce`, `open`, `click`, `unsubscribe`, `complaint`                                       |
| WebhookURL | String  | Yes      | Webhook URL to receive event notifications. Must be an `http`/`https` URL whose host resolves to a publicly routable address (v6.0.0; previously a four-literal host check) |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.addwebhook",
    "SessionID": "your-session-id",
    "DomainID": 123,
    "Event": "delivery",
    "WebhookURL": "https://example.com/webhooks/email-events"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "NewWebhookID": 999
}
```

```json [Error Response — invalid URL scheme]
{
  "Success": false,
  "ErrorCode": 6,
  "ErrorMessage": "Webhook URL must be a valid HTTP or HTTPS URL."
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID)
2: Missing required parameter (Event)
3: Invalid event type
4: Domain not found or access denied
5: Missing required parameter (WebhookURL)
6: WebhookURL is not a valid HTTP or HTTPS URL (e.g. ftp:// or malformed)
7: WebhookURL host is forbidden. v6.0.0: the host resolves to a loopback, private, link-local, carrier-grade NAT or IPv6 unique-local address, or cannot be resolved at all
```

:::

## Get Domain Webhooks

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                             |
|-----------|---------|----------|-----------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.getwebhooks` |
| SessionID | String  | No       | Session ID obtained from login          |
| APIKey    | String  | No       | API key for authentication              |
| DomainID  | Integer | Yes      | Sender domain ID                        |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.getwebhooks",
    "SessionID": "your-session-id",
    "DomainID": 123
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "SigningKey": "whsec_xxxxxxxxxxxx",
  "Webhooks": [
    {
      "WebhookID": 999,
      "Event": "delivery",
      "WebhookURL": "https://example.com/webhooks/email-events"
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID)
2: Domain not found or access denied
```

:::

::: tip AI agent keys do not receive the signing key
Since v6.0.2 an AI agent key (an API key created with `IsAgentKey`) can call this command. Its response leaves out `SigningKey` and each webhook's `LastResponseBody`, and masks `WebhookURL`: any `user:password@` part becomes `***@`, every query value becomes `***` (the parameter names stay) and the fragment is dropped. The account owner reads the signing key and the full URLs in the app. Every other key and session gets the response above unchanged.
:::

## Send a Test Event to a Webhook

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Rate limit: 10 requests per 60 seconds per user
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
- Available since v6.0.2
:::

Posts one sample event, marked `"test": true`, to a registered webhook URL and reports the HTTP status the receiver answered with. The event is signed with the domain's signing key exactly like a real delivery, so the receiver can check its signature verification. Every redirect hop is checked against the outbound URL policy. The response body of the receiver is never returned. No email is sent.

**Request Body Parameters:**

| Parameter | Type    | Required | Description                             |
|-----------|---------|----------|-----------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.testwebhook` |
| SessionID | String  | No       | Session ID obtained from login          |
| APIKey    | String  | No       | API key for authentication              |
| DomainID  | Integer | Yes      | Sender domain ID                        |
| WebhookID | Integer | Yes      | Webhook ID, from `emailgateway.getwebhooks` |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.testwebhook",
    "APIKey": "your-api-key",
    "DomainID": 123,
    "WebhookID": 999
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "WebhookID": 999,
  "Event": "delivery",
  "Delivered": true,
  "ResponseCode": 200,
  "Error": ""
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 4,
  "ErrorText": "Webhook not found"
}
```

```txt [Error Codes]
0: Success. Delivered is true for a 2xx answer; ResponseCode is 0 and Error is set when the URL could not be reached or is not an allowed destination
1: Missing DomainID
2: Missing WebhookID
3: Sender domain not found
4: Webhook not found on that domain
5: Too many webhook tests (HTTP 429)
```

:::

## Delete Domain Webhook

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter  | Type    | Required | Description                                |
|------------|---------|----------|--------------------------------------------|
| Command    | String  | Yes      | API command: `emailgateway.deletewebhook`  |
| SessionID  | String  | No       | Session ID obtained from login             |
| APIKey     | String  | No       | API key for authentication                 |
| WebhookID  | Integer | Yes      | Webhook ID to delete                       |
| DomainID   | Integer | Yes      | Sender domain ID                           |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.deletewebhook",
    "SessionID": "your-session-id",
    "WebhookID": 999,
    "DomainID": 123
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 4
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (WebhookID)
2: Missing required parameter (DomainID)
3: Domain not found or access denied
4: Webhook not found or access denied
```

:::

## Create Webhook (Public API)

<Badge type="info" text="POST" /> `/api/v1/webhooks`

::: tip API Usage Notes
- Authentication required: Bearer token
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

A sender API key or SMTP credential a team member created is refused like an unknown one while that member is suspended or removed.

**Request Body Parameters:**

Like the private [`emailgateway.addwebhook`](#create-webhook) endpoint, the public endpoint validates `WebhookURL` to prevent SSRF: the scheme must be `http` or `https`, and the host must resolve to a publicly routable address (v6.0.0; previously a four-literal host check). (Since v5.9.3 and #2349: the public endpoint previously accepted any well-formed URL, and it now enforces the same restrictions as the private endpoint.)

| Parameter     | Type   | Required | Description                                                    |
|---------------|--------|----------|----------------------------------------------------------------|
| SenderAPIKey  | String | Yes      | API key for the sender domain (Bearer token)                   |
| Event         | String | Yes      | Event type: delivered, bounced, opened, clicked, unsubscribed, complained |
| WebhookURL    | String | Yes      | Webhook URL to receive event notifications. Must be an `http`/`https` URL whose host resolves to a publicly routable address (v6.0.0; previously a four-literal host check) |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/webhooks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eg_live_xxxxxxxxxxxx" \
  -d '{
    "Event": "delivered",
    "WebhookURL": "https://example.com/webhooks/email-events"
  }'
```

```json [Success Response]
{
  "NewWebhookID": 999
}
```

```json [Error Response]
{
  "Errors": [
    {"Code": 3, "Message": "Invalid Event value"}
  ]
}
```

```txt [Error Codes]
2: Event is missing
3: Invalid Event value, or malformed WebhookURL
5: WebhookURL is missing
6: WebhookURL must be a valid HTTP or HTTPS URL (rejects ftp://, gopher://, etc.)
7: WebhookURL cannot point to localhost, loopback, or .local addresses
13: Invalid SenderAPIKey
14: The SenderAPIKey was created by a team member who has no audience data access (HTTP 403, v6.0.7)
429: Too many requests
```

:::

## Get Webhooks (Public API)

<Badge type="info" text="GET" /> `/api/v1/webhooks`

::: tip API Usage Notes
- Authentication required: Bearer token
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

A sender API key or SMTP credential a team member created is refused like an unknown one while that member is suspended or removed.

**Request Body Parameters:**

| Parameter    | Type   | Required | Description                                |
|--------------|--------|----------|--------------------------------------------|
| SenderAPIKey | String | Yes      | API key for the sender domain (Bearer token) |

::: code-group

```bash [Example Request]
curl -X GET https://example.com/api/v1/webhooks \
  -H "Authorization: Bearer eg_live_xxxxxxxxxxxx"
```

```json [Success Response]
{
  "Webhooks": [
    {
      "WebhookID": 999,
      "Event": "delivered",
      "WebhookURL": "https://example.com/webhooks/email-events"
    }
  ]
}
```

```json [Error Response]
{
  "Errors": [
    {"Code": 13, "Message": "Invalid SenderAPIKey"}
  ]
}
```

```txt [Error Codes]
2: Invalid user account
13: Invalid SenderAPIKey
429: Too many requests
```

:::

## Delete Webhook (Public API)

<Badge type="info" text="DELETE" /> `/api/v1/webhooks`

::: tip API Usage Notes
- Authentication required: Bearer token
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

A sender API key or SMTP credential a team member created is refused like an unknown one while that member is suspended or removed.

**Request Body Parameters:**

| Parameter    | Type    | Required | Description                                |
|--------------|---------|----------|--------------------------------------------|
| SenderAPIKey | String  | Yes      | API key for the sender domain (Bearer token) |
| WebhookID    | Integer | Yes      | Webhook ID to delete                       |

::: code-group

```bash [Example Request]
curl -X DELETE https://example.com/api/v1/webhooks \
  -H "Authorization: Bearer eg_live_xxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "WebhookID": 999
  }'
```

```json [Success Response]
{}
```

```json [Error Response]
{
  "Errors": [
    {"Code": 4, "Message": "Invalid WebhookID"}
  ]
}
```

```txt [Error Codes]
1: WebhookID is missing
2: Invalid user account
4: Invalid WebhookID
13: Invalid SenderAPIKey
429: Too many requests
```

:::

## Get Email Events

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

::: info Cross-domain queries
`DomainID` is optional. When a `DomainID` is supplied, events are scoped to that single domain and ownership is verified against the authenticated user. When `DomainID` is omitted, the query spans every sender domain owned by the authenticated user. Tenant isolation is inherent: events are stored in the ClickHouse `eg_events` table and every query filters by the authenticated user's ID, whether or not a `DomainID` is provided.

Note that the public variant (`emailgateway.getevents.public`) still requires `DomainID` because it is authenticated by a domain-scoped API key.
:::

**Request Body Parameters:**

| Parameter     | Type    | Required | Description                                              |
|---------------|---------|----------|----------------------------------------------------------|
| Command       | String  | Yes      | API command: `emailgateway.getevents`                    |
| SessionID     | String  | No       | Session ID obtained from login                           |
| APIKey        | String  | No       | API key for authentication                               |
| DomainID      | Integer | No       | Sender domain ID to scope the query to. Omit to return events across all of the authenticated user's sender domains. |
| StartFrom     | Integer | Yes      | Starting record index for pagination (0 to 1,000,000)    |
| RetrieveCount | Integer | Yes      | Number of records to retrieve (1 to 100). A larger value returns 100 |
| StartDate     | String  | No       | Start date filter (Y-m-d format)                         |
| EndDate       | String  | No       | End date filter (Y-m-d format)                           |
| Event         | String  | No       | Filter by event type (delivery, bounce, open, click, etc.). `deferred` (new in v6.0.11) returns the deferrals reported through the [MTA event endpoint](/v6.0.11/using-octeth/email-deliverability/bounce-processing#mta-event-endpoint). Deferrals are returned only when you filter for them by name: a request with no `Event` filter returns the same events as before |
| Query         | String  | No       | Search query string, at most 256 bytes                   |
| MessageID     | String  | No       | A `MessageID` returned by the send endpoint, at most 256 bytes. Without `ExactMessageID` it is matched as free text anywhere in the event |
| ExactMessageID | Boolean | No      | Since v6.0.2. `true` matches `MessageID` exactly against the message's ID, so only that message's events are returned. Without it `MessageID` keeps its free-text behaviour |

::: code-group

```bash [Example Request — Single Domain]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.getevents",
    "SessionID": "your-session-id",
    "DomainID": 123,
    "StartFrom": 0,
    "RetrieveCount": 50,
    "Event": "delivery"
  }'
```

```bash [Example Request — All Domains]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.getevents",
    "SessionID": "your-session-id",
    "StartFrom": 0,
    "RetrieveCount": 50,
    "Event": "delivery"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "TotalRecords": 150,
  "Events": [
    {
      "event": "delivery",
      "timestamp": 1640000000,
      "message": {
        "headers": {
          "from": "sender@example.com",
          "to": "recipient@example.com",
          "subject": "Test Email"
        }
      }
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
2: Domain not found or access denied (only when DomainID is supplied)
4: Missing required parameter (StartFrom)
5: Missing required parameter (RetrieveCount)
15: Query, MessageID or Event is not a string, or Query or MessageID is longer than 256 bytes (v6.0.10)
```

:::

## Get Email Events (Public API)

<Badge type="info" text="GET" /> `/api/v1/events`

::: tip API Usage Notes
- Authentication required: Bearer token
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

A sender API key or SMTP credential a team member created is refused like an unknown one while that member is suspended or removed.

**Request Body Parameters:**

| Parameter     | Type    | Required | Description                                              |
|---------------|---------|----------|----------------------------------------------------------|
| SenderAPIKey  | String  | Yes      | API key for the sender domain (Bearer token)             |
| StartFrom     | Integer | No       | Starting record index for pagination (default: 0, at most 1,000,000) |
| RetrieveCount | Integer | No       | Number of records to retrieve (default: 5, 1 to 100). Since v6.0.10 a larger value returns 100 |
| StartDate     | Integer | No       | Start date filter (Unix timestamp)                       |
| EndDate       | Integer | No       | End date filter (Unix timestamp)                         |
| Event         | String  | No       | Filter by event type                                     |
| MessageID     | String  | No       | Filter by message ID, at most 256 bytes. Overrides `Query` |
| Query         | String  | No       | Free-text search over the event, at most 256 bytes       |

::: code-group

```bash [Example Request]
curl -X GET https://example.com/api/v1/events \
  -H "Authorization: Bearer eg_live_xxxxxxxxxxxx" \
  -d '{
    "StartFrom": 0,
    "RetrieveCount": 50,
    "Event": "delivery"
  }'
```

```json [Success Response]
{
  "TotalRecords": 150,
  "Events": [
    {
      "Event": "delivery",
      "LoggedAt": 1640000000,
      "Message": {
        "Headers": {
          "From": "sender@example.com",
          "To": "recipient@example.com",
          "Subject": "Test Email"
        }
      }
    }
  ]
}
```

```json [Error Response]
{
  "Errors": [
    {"Code": 13, "Message": "Invalid SenderAPIKey"}
  ]
}
```

```txt [Error Codes]
1: Missing SenderAPIKey
2: Invalid sender domain
4: Missing StartFrom
5: Missing RetrieveCount
13: Invalid SenderAPIKey
14: The SenderAPIKey was created by a team member who has no audience data access (HTTP 403, v6.0.7)
15: Invalid Query, MessageID or Event: not a string, or longer than 256 bytes (HTTP 422, v6.0.10)
429: Too many requests
```

:::

## Get Aggregated Event Statistics

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter        | Type    | Required | Description                                  |
|------------------|---------|----------|----------------------------------------------|
| Command          | String  | Yes      | API command: `emailgateway.aggrevents`       |
| SessionID        | String  | No       | Session ID obtained from login               |
| APIKey           | String  | No       | API key for authentication                   |
| DomainID         | Integer | Yes      | Sender domain ID                             |
| StartDate        | String  | No       | Start date filter (Y-m-d format)             |
| EndDate          | String  | No       | End date filter (Y-m-d format)               |
| AggregatedField  | String  | No       | Field to aggregate by                        |
| AggregateSize    | Integer | No       | Number of aggregation buckets                |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.aggrevents",
    "SessionID": "your-session-id",
    "DomainID": 123,
    "StartDate": "2024-01-01",
    "EndDate": "2024-01-31"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "AggBuckets": [
    {
      "key": "delivery",
      "doc_count": 1000
    },
    {
      "key": "bounce",
      "doc_count": 50
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID)
2: Domain not found or access denied
```

:::

## Get Daily Event Time-Series

<Badge type="info" text="POST" /> `/api.php`

Returns a daily time-series of email-gateway activity sourced from MySQL `eg_queue`, used to render the "Events Over Time" chart on the user dashboard. For each day in the requested range it reports `Sent` (count of rows with `Status='Sent'`), `Bounced`, `Opened`, and `Clicked` counts, bucketed by the day each email was queued (`QueuedAtDay`). When `DomainID` is supplied the series is scoped to that single domain (ownership validated); when omitted it spans all of the caller's sender domains. Days with no activity are omitted from the response — callers zero-fill the date range. The range defaults to the last 30 days when `StartDate`/`EndDate` are not provided.

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                                                                       |
|-----------|---------|----------|-----------------------------------------------------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.dailyseries`                                           |
| SessionID | String  | No       | Session ID obtained from login                                                    |
| APIKey    | String  | No       | API key for authentication                                                        |
| DomainID  | Integer | No       | Sender domain ID. When omitted, the series spans all of the caller's domains      |
| StartDate | String  | No       | Start date filter (Y-m-d format). Defaults to 30 days before the end date         |
| EndDate   | String  | No       | End date filter (Y-m-d format). Defaults to today                                 |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.dailyseries",
    "SessionID": "your-session-id",
    "DomainID": 123,
    "StartDate": "2024-01-01",
    "EndDate": "2024-01-31"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Series": {
    "2024-01-30": {
      "Sent": 2453,
      "Bounced": 0,
      "Opened": 661,
      "Clicked": 77
    },
    "2024-01-31": {
      "Sent": 625,
      "Bounced": 0,
      "Opened": 4,
      "Clicked": 2
    }
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
2: Domain not found or access denied (only when DomainID is supplied)
```

:::

## Send Email via API

<Badge type="info" text="POST" /> `/api/v1/email`

::: tip API Usage Notes
- Authentication required: Bearer token
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

A sender API key or SMTP credential a team member created is refused like an unknown one while that member is suspended or removed.

**Request Body Parameters:**

| Parameter     | Type    | Required | Description                                                |
|---------------|---------|----------|------------------------------------------------------------|
| SenderAPIKey  | String  | Yes      | API key for the sender domain (Bearer token)               |
| Subject       | String  | Yes      | Email subject line                                         |
| ContentType   | String  | Yes      | Content type: html or plain                                |
| HTMLContent   | String  | Conditional | HTML email content (required if ContentType is html)    |
| PlainContent  | String  | Conditional | Plain text email content (required if ContentType is plain) |
| From          | Object  | Yes      | Sender information: {name, email}                          |
| To            | Array   | Conditional | Array of recipients: [{name, email}] (required unless TargetListID is set) |
| CC            | Array   | No       | Array of CC recipients: [{name, email}]                    |
| BCC           | Array   | No       | Array of BCC recipients: [{name, email}]                   |
| ReplyTo       | Array   | No       | Array of reply-to addresses: [{name, email}]               |
| Tags          | Array   | No       | Array of custom tags for tracking                          |
| Headers       | Object  | No       | Custom email headers as key-value pairs                    |
| TrackLinks    | String  | No       | Enable link tracking: true or false                        |
| TrackOpens    | String  | No       | Enable open tracking: true or false                        |
| SendAt        | Integer | No       | Schedule send time (Unix timestamp)                        |
| Attachments   | Array   | No       | Array of attachments: [{filename, content, type, disposition, contentid}] |
| TemplateID    | Integer | No       | Email template ID to use                                   |
| TargetListID  | Integer | No       | Send to subscribers in a list. **By default this delivers to the first 250 recipients only**; set `EMAILGATEWAY_SENDEMAIL_FULL_LIST=true` to deliver to the entire list (see note below) |
| ListID        | Integer | No       | List ID for subscriber context                             |
| SubscriberID  | Integer | No       | Subscriber ID for personalization                          |
| JourneyID     | Integer | No       | Journey ID for tracking                                    |
| ActionID      | Integer | No       | Journey action ID for tracking                             |
| IdempotencyKey | String | No       | Since v6.0.2. 1 to 128 letters, digits, dots, colons, underscores or hyphens. A repeat with the same key from the same account and sending domain within 24 hours returns the first `MessageID` with `IdempotentReplay: true` and sends nothing. Applies only to sends to explicit recipients, not `TargetListID` |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/email \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eg_live_xxxxxxxxxxxx" \
  -d '{
    "Subject": "Welcome to Our Service",
    "ContentType": "html",
    "HTMLContent": "<h1>Welcome!</h1><p>Thank you for signing up.</p>",
    "From": {
      "name": "John Doe",
      "email": "john@example.com"
    },
    "To": [
      {
        "name": "Jane Smith",
        "email": "jane@example.com"
      }
    ]
  }'
```

```json [Success Response]
{
  "MessageID": "550e8400-e29b-41d4-a716-446655440000"
}
```

```json [Error Response]
{
  "Errors": [
    {"Code": 8, "Message": "Missing Subject"}
  ]
}
```

```txt [Error Codes]
1: Missing SenderAPIKey
2: Invalid DomainID or invalid user account
3: From parameter is missing or invalid
8: Missing Subject or To email address
9: Missing ContentType
10: Missing HTMLContent
11: Missing PlainContent
12: Invalid or deactivated user account
13: Invalid SenderAPIKey
14: Email address is in the suppression list
15: Invalid TemplateID
16: Invalid TargetListID
17: Email sending limit reached (monthly, lifetime or daily limit of the user group)
18: Recipient name or email address is missing
19: Recipient email address is invalid
20: There is no recipient set or count exceeds limit
21-22: CC email validation errors
23: Invalid from email address format
24-26: BCC email validation errors
27: BCC count exceeds limit
28-30: Reply-To email validation errors
31: Reply-To count exceeds limit
32: Domain is not activated
34: User account is not verified
35: Invalid ListID
36: Invalid SubscriberID
37: Invalid JourneyID
38: Invalid ActionID
39: Failed to resolve list recipients (returned with HTTP 502)
40: Account pending approval (the account is not Trusted, returned with HTTP 403)
41: A send with this IdempotencyKey is still in progress (HTTP 409)
42: Invalid IdempotencyKey, or IdempotencyKey with TargetListID (HTTP 422)
43: AI agent key only: the From address domain is not a sender domain of the account (HTTP 422)
44: The IdempotencyKey could not be checked because Redis is unavailable, nothing was sent (HTTP 503)
45: The From address is on the administrator's forbidden From addresses list, nothing was sent (HTTP 422)
46: CC or BCC recipients on a TargetListID send by a team member without audience data access, or with a sender API key such a member created, nothing was sent (HTTP 403, v6.0.7)
47: ListID and SubscriberID personalization by a team member without audience data access, or with a sender API key such a member created, nothing was sent (HTTP 403, v6.0.7)
429: Email send rate limit exceeded (or the send-rate counters could not be read and EMAILGATEWAY_RATE_LIMIT_FAIL_CLOSED is true)
```

::: tip HTTP status codes
Every error is returned inside an `Errors` array, and the HTTP status depends on the error code. Check the status before reading the body.

| HTTP status | Error codes |
|-------------|-------------|
| `401` | `13`. A request with no API key at all is also rejected with `13`, before the required-field check, so code `1` is not returned in practice |
| `403` | `12` (the sender domain owner's account is disabled), `32`, `34`, `40` |
| `404` | `2`, and `12` when the sender domain owner's account cannot be found |
| `409` | `14` |
| `422` | `3`, `8` to `11`, `15`, `16`, `18` to `31`, `35` to `38`, `45` |
| `429` | `17`, `429` |
| `502` | `39` |
:::

::: warning Error code 39 is returned with HTTP 502
Code `39` is returned with HTTP status **`502`**. It means the recipient set behind `TargetListID` could not be resolved (the internal recipient-resolution request failed, timed out, returned a non-2xx status, returned no usable query, or the recipient query itself failed to execute).

This condition is **not transient**: retrying the same request with the same unresolvable recipient set fails identically. Treat it as a permanent failure for that payload and investigate the list/segment rather than retrying in a loop.

Previously this same condition returned HTTP `200` with `{"MessageID": []}` — a silent drop in which the caller was told the send had succeeded while no email was queued. Callers that only checked for a `200` status should now also handle `502`.
:::

:::

::: tip A disabled account or an inactive sender domain stops sending
If the sender domain owner's account is disabled, the request is rejected with HTTP `403` and error code `12`. If the sender domain is not active (for example `Approval Pending`, `Suspended` or `Blocked`), the request is rejected with HTTP `403` and error code `32`. Before v6.0.1, a request for a disabled account was accepted and queued.

The same check also runs when queued email is delivered. If the account is disabled or the domain stops being active while email is waiting in the queue, that email is not sent and no credit is charged. Its status becomes `Failed` with the message `Sending blocked: account disabled` or `Sending blocked: sender domain <status>`. Re-enabling the account or the domain does not resend it. Tracked links in email already delivered from an inactive sender domain return HTTP `404`.
:::

::: tip An Untrusted account cannot send
From v6.0.1, the sender domain owner's account must be `Trusted`. A request for an `Untrusted` account is rejected with HTTP `403` and error code `40` (`Account pending approval`), and nothing is queued. The administrator is notified by email, at most once a day per account. Journey "Send email" actions send through this endpoint, so they stop for an `Untrusted` account too.

The same check runs when queued email is delivered: email already queued for an account that is moved to `Untrusted` is not sent, and its status becomes `Failed` with the message `Sending blocked: account pending approval`. Marking the account `Trusted` in the administration area allows sending again. A disabled account or an inactive sender domain is reported with its own error code (`12` or `32`) first.

New accounts start at the reputation level set in **New account reputation** on the staff **Settings > Sign-up** screen, which is `Untrusted` on a default install, so an administrator approves each new account by marking it `Trusted`. To let `Untrusted` accounts send through this endpoint as before, set `EMAILGATEWAY_REQUIRE_TRUSTED=false`. See the [configuration guide](../getting-started/octeth-configuration.md). The SMTP relay requires a `Trusted` account either way.
:::

::: tip Forbidden From addresses
From v6.0.6, a From address on the administrator's forbidden From addresses list (staff **Settings > Preferences**, **Lists and senders** section) is refused with HTTP `422` and error code `45`, and nothing is queued or charged. The address is checked as you send it and as it is sent on the sender domain (`<local part>@<sender domain>`). The refusal is recorded as a `rejected-by-oempro` event. An empty list refuses nothing.
:::

::: tip Send rate limits and the daily limit
Send rate limits come from the sender domain owner's user group (`DefaultRateLimits`). An administrator can set a per-account override, which replaces the group's limits for that account. A send over a rate limit is rejected with HTTP `429` and error code `429`.

The user group's daily email limit (`LimitEmailSendPerDay`) applies to this endpoint from v6.0.1. A send that would take the account's gateway email for the current day over the limit is rejected with HTTP `429` and error code `17`. The day is the server's calendar day, and email that is queued but not yet delivered counts toward it.

If the send-rate counters cannot be read (Redis is unavailable), the send is allowed and the event is logged at ERROR. Set `EMAILGATEWAY_RATE_LIMIT_FAIL_CLOSED=true` to reject it with error code `429` instead. See the [configuration guide](../getting-started/octeth-configuration.md).
:::

::: tip Sending with an AI agent key
Since v6.0.2 an AI agent key (an API key created with `IsAgentKey` and the `send` scope) can call this endpoint with `APIKey` instead of a sender key. The owner's user group needs the `EmailGateway.ManageDomain` permission (otherwise `Code 99999`, HTTP 403). Octeth finds the account's sender domain whose name is the From address domain (otherwise `Code 43`, HTTP 422) and checks the account status, the `Trusted` requirement, the domain status and phone verification before it looks at any sender key, so a refused send creates and changes nothing. The send then uses the domain's existing enabled sender key on the server, or, when the domain has none, an authorisation that lasts only for this request. No sender key is ever created for an agent send, and no key is ever returned. Every check above still applies. An agent key may send only `From`, `To`, `CC`, `BCC`, `ReplyTo`, `Subject`, `ContentType`, `HTMLContent`, `PlainContent`, `Tags`, `TrackLinks`, `TrackOpens` and `IdempotencyKey`; any other parameter, `SenderAPIKey` included, is refused with `ErrorCode 100016`. Each send counts against the key's daily send budget, and its To, CC and BCC addresses count as recipients for the recipients cap and the confirm step (`ErrorCode 100012`). See [AI agent keys](./users.md).
:::

::: tip A `TargetListID` send delivers to the first 250 recipients unless full-list mode is enabled
By default a list send resolves and delivers to **at most the first 250 recipients** of the list (ordered by email address) and returns HTTP `200` with one `MessageID` per delivered recipient — a list larger than 250 is silently truncated, and the only hint is that the `MessageID` array length is 250. To deliver to the **entire** list, set `EMAILGATEWAY_SENDEMAIL_FULL_LIST=true` in the install's configuration; the send then paginates through the whole list (ordered by subscriber ID so no recipient is skipped or duplicated) and returns a `MessageID` for every recipient. This is an install-wide, opt-in setting — not a per-request parameter — because enabling it increases how many emails (and delivery credits) each call consumes. See the [configuration guide](../getting-started/octeth-configuration.md).
:::

## Send Email via SMTP Relay

<Badge type="info" text="POST" /> `/api/v1/emailgateway.smtprelay`

::: tip API Usage Notes
- Authentication required: Admin API Key
- Required permissions: `EmailGateway.ManageDomain`
- v1 REST alias: `POST /api/v1/emailgateway.smtprelay`. Legacy access via `/api.php` is also supported
- This is an internal endpoint used by the SMTP relay server
:::

A sender API key or SMTP credential a team member created is refused like an unknown one while that member is suspended or removed.

**Request Body Parameters:**

| Parameter     | Type   | Required | Description                                |
|---------------|--------|----------|--------------------------------------------|
| Command       | String | Yes      | API command: `emailgateway.smtprelay`      |
| AdminAPIKey   | String | Yes      | Admin API key for authentication           |
| SMTPUsername  | String | Yes      | SMTP username for authentication           |
| SMTPPassword  | String | Yes      | SMTP password for authentication           |
| UUID          | String | No       | Unique message identifier                  |
| MailFrom      | String | No       | MAIL FROM envelope address                 |
| RcptTo        | String | No       | RCPT TO envelope addresses (comma-separated) |
| Subject       | String | No       | Email subject line                         |
| RawEmail      | String | No       | Raw email content (RFC 822 format)         |

::: code-group

```bash [Example Request - Auth Only]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.smtprelay",
    "AdminAPIKey": "your-admin-key",
    "SMTPUsername": "smtp_user_xxx",
    "SMTPPassword": "smtp_password"
  }'
```

```bash [Example Request - Send Email]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.smtprelay",
    "AdminAPIKey": "your-admin-key",
    "SMTPUsername": "smtp_user_xxx",
    "SMTPPassword": "smtp_password",
    "UUID": "550e8400-e29b-41d4-a716-446655440000",
    "MailFrom": "sender@example.com",
    "RcptTo": "recipient@example.com",
    "Subject": "Test Email",
    "RawEmail": "From: sender@example.com..."
  }'
```

```json [Success Response - Auth]
{
  "Success": true,
  "ErrorCode": 0,
  "SMTPUsername": "smtp_user_xxx",
  "SMTPPassword": "smtp_password"
}
```

```json [Success Response - Send]
{
  "Success": true,
  "ErrorCode": 0,
  "SMTPResponse": "250 2.0.0 Ok: queued",
  "SMTPUsername": "smtp_user_xxx",
  "SMTPPassword": "smtp_password"
}
```

```json [Error Response]
{
  "Success": false,
  "SMTPResponse": "500 5.0.0 AUTH ERROR",
  "ErrorCode": 3
}
```

```txt [Error Codes]
0: Success
1: Missing SMTPUsername
2: Missing SMTPPassword
3: Invalid SMTP credentials
4: Invalid sender domain
5: Sender domain is not active
6: Invalid user account
7: User is not trusted or not enabled
8: Phone verification required but not completed (auth) / Recipient email address is suppressed (send)
9: Maximum number of TO addresses exceeded
10: Maximum number of CC addresses exceeded
11: Maximum number of BCC addresses exceeded
12: Email send rate limit reached
13: Email delivery limit reached (monthly, lifetime or daily limit of the user group)
14: The header From or the envelope MAIL FROM is on the forbidden From addresses list (send)
```

::: tip Rejection reasons on the send path
Error codes `9`-`14` are returned on the send (mail-fetch) path with `Success: false` and the corresponding `SMTPResponse` string. Previously these rejections returned an empty `ErrorCode: []`, so a caller could not tell why a relay attempt had been refused — the code now identifies the specific limit that was hit. Code `14` (from v6.0.6) is answered with `550 5.7.1 From address is forbidden by the administrator`: the header From and the envelope `MAIL FROM` are checked against the administrator's forbidden From addresses list, each as the client sent it and as it is sent on the sender domain.
:::

::: tip Phone verification gate
On the auth path, error code `8` is returned only when `PHONE_VERIFICATION_REQUIRED_TO_SEND_EG_EMAILS` is `true` and the owner user's `PhoneVerified` is not `1`. When the flag is `false` (default), the phone-verification check is skipped — matching the `Send Email via API` endpoint.
:::

:::

## Get All Sender Domains for MTA Configuration

<Badge type="info" text="POST" /> `/api/v1/sender.domains`

Returns every enabled sender domain on the install, either as a JSON list or as a ready-to-load configuration file for PowerMTA, KumoMTA or GreenArrow. Octeth does not DKIM-sign messages or receive bounces itself: the MTA does, so each new sender domain needs matching MTA configuration. Fetch the file on a schedule and reload the MTA to keep its domains, DKIM keys and bounce domains in step with Octeth.

::: tip API Usage Notes
- Authentication required: Admin API Key
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
- The KumoMTA and GreenArrow formats are <Badge type="tip" text="New in v6.0.11" />
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description |
|-----------|--------|----------|-------------|
| Command   | String | No       | API command: `sender.domains` (only required for legacy endpoint) |
| AdminAPIKey | String | No     | Admin API key for authentication (only required for legacy endpoint) |
| DomainsResponseFormat | String | No | `json` (default), `powermta-bounce-domains`, `powermta-relay-domains`, `kumomta-dkim`, `kumomta-listener-domains`, `greenarrow-domains` or `ses-identities` <Badge type="tip" text="New in v6.0.11" />. See the format table below. |
| DKIMKeyPath | String | No | `kumomta-dkim` and `greenarrow-domains` only. The private key path written into each DKIM entry. Defaults to one shared key: `/opt/kumomta/etc/dkim/octeth.key` for KumoMTA, `/var/hvmail/control/dkim/octeth.pem` for GreenArrow. May contain the placeholders `{domain}` and `{selector}` for one key per domain, for example `/opt/kumomta/etc/dkim/{domain}/{selector}.key`. Must be an absolute path of letters, digits, `.`, `_`, `-` and `/`, without `..`. |

**Formats:**

| Format | Output | Contents |
|--------|--------|----------|
| `json` | JSON | The sender domain names |
| `powermta-bounce-domains` | Plain text | A PowerMTA `<bounce-processor>` block listing each return-path (bounce) domain |
| `powermta-relay-domains` | Plain text | One PowerMTA `relay-domain <domain>` line per return-path (bounce) domain, the same domains as `powermta-bounce-domains`, so PowerMTA accepts asynchronous bounces addressed to them. Sender domains themselves are not listed: a return-path domain is left out when the account it belongs to also uses it as a sender domain. Another account's sender domain on the same name does not remove it |
| `kumomta-dkim` | TOML | A data file for KumoMTA's `dkim_sign` policy helper: one `[domain."<domain>"]` block per sender domain with the selector and key path |
| `kumomta-listener-domains` | TOML | A data file for KumoMTA's `listener_domains` policy helper, for the listener that receives out-of-band bounces and complaints: each bounce domain with `log_oob` and `log_arf`, so those bounces and complaints are logged. It grants no relaying |
| `greenarrow-domains` | greenarrow.conf fragment | A `dkim_domain` block per sender domain and an `incoming_email_domain` block per bounce domain (bounce mailbox `return`, complaint mailbox `fbl`) |
| `ses-identities` | JSON | The built-in Amazon SES sender identities: one row per sender domain that is not deleted and has been placed in an Amazon SES region, pending domains included. See [Amazon SES identities](#amazon-ses-identities) |

The DKIM formats sign with the sender domain itself, the domain in the From header, which is what KumoMTA's `dkim_sign` helper and GreenArrow do by default. The selector is the `DNS_DKIM_KEY` setting (default `key1`). Publish the public key at `<selector>._domainkey.<sender domain>` for each domain, for example as a CNAME to one shared key record. The private key never leaves the MTA host: the output names its path only.

GreenArrow signs with the domain of the `Sender` header when a message has one. Octeth adds a `Sender` header when a centralized sender domain is configured, on that domain or the sender domain's return-path domain, so in that case the `greenarrow-domains` output also has a `dkim_domain` block for the centralized sender domain and for each return-path domain, and the public key must be published at `<selector>._domainkey.<domain>` for those too.

KumoMTA's `dkim_sign` helper only signs when the policy calls it. Add `dkim_signer(msg)` to the policy's existing `smtp_server_message_received` and `http_message_generated` handlers, as the comment at the top of the file shows. Registering a second handler for the same event replaces the first.

Every format lists enabled sender domains only, with their bounce domains. A domain that is pending approval, disabled, suspended or blocked is left out until it is enabled. <Badge type="warning" text="Changed in v6.0.11" />

A domain name that is not a plain hostname is left out of the KumoMTA and GreenArrow output.

With `define_dkim_keys_in_config_file` and `define_incoming_email_domains_in_config_file` on, GreenArrow takes its DKIM keys and incoming email domains from the configuration file only, and ignores those created in its web interface. Move any you still need into `greenarrow.conf` before switching.

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/sender.domains \
  -H "Content-Type: application/json" \
  -d '{
    "AdminAPIKey": "your-admin-api-key",
    "DomainsResponseFormat": "kumomta-dkim"
  }'
```

```json [JSON Response]
{
  "Success": true,
  "Domains": [
    "example.com",
    "another.com"
  ]
}
```

```toml [kumomta-dkim Response]
# KumoMTA DKIM signing data generated by Octeth (sender.domains, kumomta-dkim).
# Load it in the policy with the dkim_sign helper:
#   local dkim_signer = require('policy-extras.dkim_sign'):setup({ '/opt/kumomta/etc/policy/octeth_dkim.toml' })
# and call it from the message hooks (add the call to an existing handler, a second one replaces it):
#   kumo.on('smtp_server_message_received', function(msg) dkim_signer(msg) end)
#   kumo.on('http_message_generated', function(msg) dkim_signer(msg) end)
# Publish the public key at <selector>._domainkey.<domain> for each domain below.

[base]
selector = "key1"
headers = ["From", "To", "Subject", "Date", "MIME-Version", "Content-Type", "Sender"]

[domain."example.com"]
selector = "key1"
filename = "/opt/kumomta/etc/dkim/octeth.key"

[domain."another.com"]
selector = "key1"
filename = "/opt/kumomta/etc/dkim/octeth.key"
```

```toml [kumomta-listener-domains Response]
# KumoMTA listener domains generated by Octeth (sender.domains, kumomta-listener-domains).
# Each return-path domain below accepts and logs out-of-band bounces and ARF complaints.
# Load it in the policy with the listener_domains helper:
#   kumo.on('get_listener_domain', require('policy-extras.listener_domains'):setup({ '/opt/kumomta/etc/policy/octeth_listener_domains.toml' }))

["sl.example.com"]
log_oob = true
log_arf = true
```

```txt [greenarrow-domains Response]
# GreenArrow configuration generated by Octeth (sender.domains, greenarrow-domains).
# Include it from greenarrow.conf:  include "/var/hvmail/control/octeth-domains.conf"
# It needs these two settings in the general context of greenarrow.conf:
#   define_dkim_keys_in_config_file yes
#   define_incoming_email_domains_in_config_file yes
# Then run: greenarrow config validate && greenarrow config reload
# GreenArrow signs with the Sender header domain when present, else the From domain.
# Publish the public key at <selector>._domainkey.<domain> for each dkim_domain below.

dkim_domain example.com {
  dkim_key key1 "/var/hvmail/control/dkim/octeth.pem" default=yes
}

incoming_email_domain sl.example.com {
  bounce_mailbox return
  spam_complaint_mailbox fbl
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2,
  "ErrorText": "Invalid DKIMKeyPath"
}
```

```txt [Error Codes]
0: Success
1: Invalid DomainsResponseFormat
2: Invalid DKIMKeyPath
3: DNS_DKIM_KEY is not a valid DKIM selector
```

:::

### Keeping the MTA in Step

Run a cron job on the MTA host that fetches the file, checks it, and reloads only when it changed. KumoMTA example, every 10 minutes:

```bash
*/10 * * * * curl -fsS -X POST https://example.com/api/v1/sender.domains -H "Content-Type: application/json" -d '{"AdminAPIKey":"your-admin-api-key","DomainsResponseFormat":"kumomta-dkim"}' -o /tmp/octeth_dkim.toml && ! cmp -s /tmp/octeth_dkim.toml /opt/kumomta/etc/policy/octeth_dkim.toml && mv /tmp/octeth_dkim.toml /opt/kumomta/etc/policy/octeth_dkim.toml && systemctl restart kumomta
```

For GreenArrow, write `greenarrow-domains` to `/var/hvmail/control/octeth-domains.conf` the same way, include it once from `greenarrow.conf`, and finish with `greenarrow config validate && greenarrow config reload`. Keep the Admin API key in a file readable only by root rather than in the crontab line on a shared host.

The `oempro:generate-dns-records` command prints the same KumoMTA or GreenArrow configuration for new domains with `--mta=kumomta` or `--mta=greenarrow` (default `powermta`), and `--dkim-key-path` sets the key path. Each run generates a new key pair, so without `--dkim-key-path` the key file name carries the run's timestamp (for example `/opt/kumomta/etc/dkim/octeth_1796703012.key`) and never overwrites the key of domains set up earlier.

### Amazon SES identities <Badge type="tip" text="New in v6.0.11" /> {#amazon-ses-identities}

`ses-identities` returns JSON, unlike the MTA config formats, and includes pending domains. An administrator limited to some user groups sees only the domains of accounts in those groups.

```json
{
  "Success": true,
  "Identities": [
    {
      "DomainID": 50,
      "UserID": 7,
      "SenderDomain": "acme.test",
      "Status": "Approval Pending",
      "Region": "us-west-2",
      "Identity": "acme.test",
      "MailFromDomain": "sl.acme.test",
      "IdentityState": "Verified",
      "IdentityCheckedAt": "2026-12-08 10:15:00"
    }
  ]
}
```

| Field | Description |
|---|---|
| `DomainID`, `UserID`, `SenderDomain`, `Status` | The sender domain and its Octeth status |
| `Region` | The Amazon SES region the identity lives in: the domain's assigned region, else the default region |
| `Identity` | The SES identity name, the domain itself |
| `MailFromDomain` | The custom MAIL FROM domain set on the identity |
| `IdentityState` | What the last verification saw: `Verified`, `Pending`, `Failed` (DKIM or MAIL FROM verification failed), `Missing` (no identity in the region), `Skipped` (a whitelisted account or a group that skips Amazon SES identity management), or `null` when no check has run yet |
| `IdentityCheckedAt` | When that check ran, in server time, or `null` |

## Check Inbound Relay Domain Authorization

<Badge type="info" text="GET" /> `/api/v1/inbound-relay-domain-check`

::: tip API Usage Notes
- Authentication required: Bearer token (Admin API Key)
- This endpoint is designed for MX server integration to validate relay domains
- Returns HTTP status codes to indicate relay authorization
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                                                    |
|-----------|--------|----------|----------------------------------------------------------------|
| Domain    | String | Yes      | Domain name to check for relay authorization (can be full email address) |

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/inbound-relay-domain-check?domain=example.com" \
  -H "Authorization: Bearer your-admin-api-key"
```

```json [Success Response - Relay Allowed]
{
  "Success": true,
  "RelayDomain": "example.com"
}
```

```json [Error Response - Auth Failed]
{
  "Errors": [
    {
      "Code": 1,
      "Message": "Authentication failed. Invalid admin API key."
    }
  ]
}
```

```json [Error Response - Relay Denied]
{}
```

```txt [HTTP Status Codes]
200: Relay allowed - domain is authorized for relay
403: Temporary error - authentication failed
500: Relay access denied - domain is not authorized
```

```txt [Error Codes]
1: Authentication failed - Invalid admin API key
```

:::

## Get Recipient Domain Statistics

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

Returns delivery statistics for a single recipient domain, broken down by queue status: summary counts with queue-latency statistics, and a delivery-speed histogram. Pairs with [`emailgateway.listrecipientdomains`](#list-recipient-domains), which returns the leaderboard these statistics drill into.

::: warning Changed in v5.9.5: results are now scoped to the sender domain
`DomainID` was previously used only to verify ownership and was then discarded, so the statistics covered **all** of the account's sender domains for the given recipient domain, while the leaderboard above them was scoped to one sender domain. The two disagreed on totals. `DomainID` is now applied as a filter, so both are scoped identically and reconcile.

The response **shape is unchanged**. Accounts with a single sender domain see no difference. Accounts with **more than one** sender domain will see lower numbers here than before, because the response no longer aggregates across their other sender domains.
:::

**Reading `SummaryStats` and `DeliverySpeedHistogram`:** both are keyed **dynamically by the queue statuses actually present** in the requested window. There is no fixed key set and no zero-fill. A status with no messages in the window is simply absent, and within a status, buckets with a count of zero are omitted. Do **not** zero-fill against a hard-coded status list; iterate whatever keys are present. In practice you will see `Sent` and `Failed`, and occasionally `Sending`. Note that `Bounced` is never a key here: it is tracked separately from queue status. Histogram buckets are always returned in the fixed order `< 1s`, `1-5s`, `5-10s`, `10-30s`, `30-60s`, `1-5m`, `5-10m`, `> 10m`.

Delivery seconds measure **queue latency** (queued to processed), and only messages that have actually been processed are included.

**Request Body Parameters:**

| Parameter        | Type    | Required | Description                                              |
|------------------|---------|----------|----------------------------------------------------------|
| Command          | String  | Yes      | API command: `emailgateway.recipientdomainstats`         |
| SessionID        | String  | No       | Session ID obtained from login                           |
| APIKey           | String  | No       | API key for authentication                               |
| DomainID         | Integer | Yes      | Sender domain ID. Must be owned by the caller. Scopes the results (changed in v5.9.5) |
| RecipientToDomain | String | Yes      | Recipient domain to filter by (e.g., `gmail.com`)        |
| StartDate        | String  | No       | Start date (Y-m-d format, default: 28 days ago)         |
| EndDate          | String  | No       | End date (Y-m-d format, default: today)                  |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.recipientdomainstats",
    "SessionID": "your-session-id",
    "DomainID": 123,
    "RecipientToDomain": "gmail.com",
    "StartDate": "2026-01-01",
    "EndDate": "2026-02-11"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "SummaryStats": [
    {
      "Status": "Sent",
      "TotalEmails": 1523,
      "AvgDeliverySeconds": 4.32,
      "MinDeliverySeconds": 0,
      "MaxDeliverySeconds": 187
    },
    {
      "Status": "Failed",
      "TotalEmails": 42,
      "AvgDeliverySeconds": 12.58,
      "MinDeliverySeconds": 1,
      "MaxDeliverySeconds": 95
    }
  ],
  "DeliverySpeedHistogram": {
    "Sent": [
      { "DeliveryBucket": "< 1s", "EmailCount": 312, "Percentage": 20.49 },
      { "DeliveryBucket": "1-5s", "EmailCount": 845, "Percentage": 55.48 },
      { "DeliveryBucket": "5-10s", "EmailCount": 200, "Percentage": 13.13 },
      { "DeliveryBucket": "10-30s", "EmailCount": 100, "Percentage": 6.57 },
      { "DeliveryBucket": "30-60s", "EmailCount": 40, "Percentage": 2.63 },
      { "DeliveryBucket": "1-5m", "EmailCount": 20, "Percentage": 1.31 },
      { "DeliveryBucket": "5-10m", "EmailCount": 4, "Percentage": 0.26 },
      { "DeliveryBucket": "> 10m", "EmailCount": 2, "Percentage": 0.13 }
    ],
    "Failed": [
      { "DeliveryBucket": "1-5s", "EmailCount": 30, "Percentage": 71.43 },
      { "DeliveryBucket": "5-10s", "EmailCount": 12, "Percentage": 28.57 }
    ]
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID or RecipientToDomain)
2: Domain not found or access denied
```

:::

## Export Events as CSV

<Badge type="info" text="GET" /> `/api.php` &nbsp; <Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
- Response is `text/csv; charset=utf-8` (streamed), not JSON. The dispatcher's JSON wrapping is bypassed.
:::

Streams the email-gateway event log as CSV. Accepts the same filters as [`emailgateway.getevents`](#get-email-gateway-events) but bypasses the 100-row browse cap (hard cap at 10,000 rows). Designed to be embedded directly in a browser download link — when the user clicks "Export CSV", the browser streams the file to disk.

Data is read from the ClickHouse event store in chunks of 1,000 rows. Each chunk is flushed to the client immediately, so closing the browser tab stops the export before the next chunk is read.

**Response headers:**

- `Content-Type: text/csv; charset=utf-8`
- `Content-Disposition: attachment; filename="transactional-events-YYYY-MM-DD.csv"`
- `X-Octeth-Export-Total: <int>` — total matching events reported by ES.
- `X-Octeth-Export-Truncated: 1` — present only when `Total > 10000`; the CSV body contains the first 10,000 rows.
- `X-Octeth-Export-Limit: 10000` — present only when truncated.

**CSV columns:** `Time` (ISO 8601 UTC), `Event`, `MessageID`, `From`, `To`, `Subject`, `Domain`, `SMTPCode`. The file begins with a UTF-8 BOM so Excel opens it with the correct encoding. Address-like cells starting with `=`, `+`, `-`, `@`, tab, or carriage return are prefixed with a single quote to neutralize spreadsheet formula injection.

**Request Body Parameters:**

| Parameter | Type    | Required | Description                                                                                                                            |
|-----------|---------|----------|----------------------------------------------------------------------------------------------------------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.exportevents`                                                                                               |
| SessionID | String  | No       | Session ID obtained from login                                                                                                         |
| APIKey    | String  | No       | API key for authentication                                                                                                             |
| DomainID  | Integer | No       | Scope to a single sender domain. Omit (or pass `0`) to export across all of the caller's gateway domains                               |
| Event     | String  | No       | Filter by event type. Possible values: same as [`emailgateway.getevents`](#get-email-gateway-events) — `accepted`, `rejected`, `delivered`, `bounced`, `opened`, `clicked`, `unsubscribed`, `complained`, `accepted-by-oempro`, `accepted-by-mta`, `rejected-by-oempro`, `rejected-by-mta`, and from v6.0.11 `deferred`, which is exported only when you filter for it |
| MessageID | String  | No       | Filter by message-id (takes precedence over `Query` when both are supplied)                                                            |
| Query     | String  | No       | Free-text search across message metadata (subject, from, to, IP, MX host, SMTP response, etc.). Ignored when `MessageID` is supplied   |
| StartDate | String  | No       | Start date (`Y-m-d` strict). Defaults to 30 days ago. Invalid formats fall back to the default                                         |
| EndDate   | String  | No       | End date (`Y-m-d` strict). Defaults to today. Clamped to `>= StartDate`                                                                |

::: code-group

```bash [Example Request]
# Browser-friendly GET — drop this into an <a href> or window.location:
curl -OJ -G https://example.com/api.php \
  --data-urlencode 'Command=emailgateway.exportevents' \
  --data-urlencode 'SessionID=your-session-id' \
  --data-urlencode 'DomainID=123' \
  --data-urlencode 'Event=bounced' \
  --data-urlencode 'StartDate=2026-01-01' \
  --data-urlencode 'EndDate=2026-01-31'
```

```text [Success Response (CSV body)]
Time,Event,MessageID,From,To,Subject,Domain,SMTPCode
2026-01-31T18:42:11Z,bounced,bb1a701c-dcf0-4948-81eb-62726da0d67d,sender@apex.com,"Recipient <recipient@example.com>","Welcome to Apex",example.com,550
2026-01-31T18:41:55Z,bounced,162a101e-0c78-491a-9403-94dad8a3e1ca,sender@apex.com,"recipient2@example.org",,example.org,553
...
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success (CSV streamed)
2: DomainID supplied but not owned by the caller
```

:::

## Get the Saved Content of an Email

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key or session
- Required permissions: `EmailGateway.ManageDomain`
- Team members need the `Audience.Read` access, the same as for the event log
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
- Available in v6.0.7 and later
:::

Returns the saved content of one of your Email Gateway emails: the subject, the HTML as it was submitted (before open and click tracking were added), the plain text part, and the names, types and sizes of its attachments. Attachment files are never kept.

Content is saved only when your user group has **Save email gateway content** turned on, and only for that group's retention period (1 to 31 days). Each email keeps the retention that applied when it was sent. HTML and plain text parts longer than 1 MB are cut at 1 MB and flagged as truncated.

The lookup is always scoped to your account. An email that belongs to another account reads as `NotStored`.

::: warning
`HTMLBody` is the sender's markup, unchanged. Display it only inside a sandboxed iframe, never inline in your own page.
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description |
|-----------|---------|----------|-------------|
| Command   | String  | Yes      | API command: `emailgateway.getmessagecontent` |
| SessionID | String  | No       | Session ID obtained from login |
| APIKey    | String  | No       | API key for authentication |
| QueueID   | Integer | One of   | The gateway queue ID of the email |
| MessageID | String  | One of   | The message ID the event log shows for the email (`message.headers.message-id` in [`emailgateway.getevents`](#get-email-events)). Used when `QueueID` is not supplied |

**Response fields:**

| Field | Description |
|-------|-------------|
| ContentStatus | `Stored`, `Expired` or `NotStored`. `Expired` means the saved copy is past its retention and has not been removed yet. `NotStored` means saving was off when the email was sent, the saved copy was already removed, or the email is not yours |
| QueueID, UUID, DomainID | The email's identifiers. Returned with `Stored` and `Expired` |
| StoredAt, ExpiresAt | When the content was saved and when it is removed, ISO 8601. Returned with `Stored` and `Expired` |
| Subject, HTMLBody, TextBody | The saved content. Returned with `Stored` only |
| HTMLTruncated, TextTruncated | `true` when that part was longer than 1 MB and was cut. Returned with `Stored` only |
| Attachments | List of `name`, `type` and `size` (bytes). Returned with `Stored` only |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -d 'Command=emailgateway.getmessagecontent' \
  -d 'SessionID=your-session-id' \
  -d 'MessageID=bb1a701c-dcf0-4948-81eb-62726da0d67d'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ContentStatus": "Stored",
  "QueueID": 88123,
  "UUID": "bb1a701c-dcf0-4948-81eb-62726da0d67d",
  "DomainID": 7,
  "StoredAt": "2026-11-14T09:12:00+00:00",
  "ExpiresAt": "2026-11-28T09:12:00+00:00",
  "Subject": "Reset your password",
  "HTMLBody": "<p>Choose a new password: ...</p>",
  "TextBody": "Choose a new password: ...",
  "HTMLTruncated": false,
  "TextTruncated": false,
  "Attachments": [
    { "name": "receipt.pdf", "type": "application/pdf", "size": 48213 }
  ]
}
```

```json [Not Saved Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ContentStatus": "NotStored"
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1,
  "ErrorText": "QueueID or MessageID is required"
}
```

```txt [Error Codes]
0: Success
1: QueueID or MessageID is required
2: The saved content could not be read (content store unavailable)
```

:::

## Regenerate the Webhook Signing Key for a Domain

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

Generates a fresh per-domain HMAC-SHA256 signing key, stores it atomically against the domain row, and returns it once. Subsequent calls to [`emailgateway.getwebhooks`](#get-domain-webhooks) for the same domain return the new key, and outgoing webhook payloads from that domain are signed with it.

**Backwards compatibility:** until you call this endpoint for a given domain, that domain continues to sign and verify webhooks with the legacy installation-wide secret (formatted as `XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX`). It was originally derived from `LICENSE_KEY`, and since v6.0.1 it is fixed the first time it is used, so setting or changing the license key does not change it. Existing integrations that haven't rotated are entirely unaffected by the rollout of this endpoint. Once you rotate a domain, the consumer of *that* domain's webhooks must update its verification key. Every other domain's consumer keeps working unchanged.

The new key format is a 64-character uppercase hex string (256 bits of entropy from `random_bytes(32)`). It's shown once in the response and stored in the `SigningKey` column of the sender-domain row. There's no way to retrieve it later other than via `getwebhooks` for the same domain.

**Request Body Parameters:**

| Parameter | Type    | Required | Description                                            |
|-----------|---------|----------|--------------------------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.regeneratesigningkey`       |
| SessionID | String  | No       | Session ID obtained from login                         |
| APIKey    | String  | No       | API key for authentication                             |
| DomainID  | Integer | Yes      | The sender domain to rotate. Must be owned by the caller |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.regeneratesigningkey",
    "SessionID": "your-session-id",
    "DomainID": 123
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "SigningKey": "7F94D1EF4F798E4E1F306F06DC3DF317424D60C91B2C4DC7F11D13A8D1B1C5FC"
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID)
2: Domain not found or not owned by the caller
3: Rotation failed — the UPDATE matched zero rows (typically because the domain was deleted between the ownership check and the rotation). No key was persisted; safe to retry.
```

:::

## List Top Recipient Domains for a Sender Domain

<Badge type="info" text="POST" /> `/api.php` &nbsp; <Badge type="info" text="GET" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

Returns a leaderboard of the recipient domains (e.g. `gmail.com`, `yahoo.com`, `outlook.com`) for emails sent from a single sender domain over a date range, grouped from the email gateway's own send queue. Rows are sorted by `Sent` descending, then by `Domain` ascending.

::: warning Changed in v5.9.5: data source and counting semantics
Before v5.9.5 this endpoint read the ClickHouse event stream and counted MTA-level events. It returned an **empty `RecipientDomains` array for every account that sends through the gateway API** rather than the SMTP relay, because the recipient-domain field it grouped on and the MTA-acceptance event it counted are only ever produced by the SMTP relay ingress. It now reads the send queue, which records the recipient domain on every message on both send paths.

Two consequences for existing integrations. The response **shape is unchanged**, but:

1. **`Sent` and `Failed` changed meaning** (see below). `Sent` is now acceptance by Octeth's delivery server, not by the receiving MTA, and `Failed` counts failed send attempts (including outright SMTP rejections) rather than MTA-reported bounces.
2. **Delivery-time fields changed quantity.** They were the SMTP session duration; they are now queue latency, the same measurement [`emailgateway.recipientdomainstats`](#retrieve-recipient-domain-statistics) reports. The two endpoints previously reported different quantities under the same unit while being rendered on the same page.

The endpoint now also reports **retroactively**: the send queue has no retention window, so historical data is available immediately with no backfill.
:::

Counts semantics:

- **Sent** = messages accepted by the Octeth delivery server for delivery (queue status `Sent` or `Delivered`). This is **not** confirmation that the receiving MTA accepted the message.
- **Failed** = messages whose send attempt failed (queue status `Failed`). This covers failures on our side (sender domain, API key or SMTP configuration not found, credit or rate limits reached, message unparseable, every recipient suppressed) **and** messages the receiving mail server rejected outright during the SMTP conversation. What it does **not** include is a bounce reported back later, after the message had already been accepted for delivery. Those are recorded separately and are not part of this leaderboard.
- **Sending** = messages queued but not yet in a terminal state (queue status `Pending` or `Sending`).

Delivery-time fields (`AvgDeliverySec`, `MinDeliverySec`, `MaxDeliverySec`) measure **queue latency**: the seconds between a message being queued and being processed. They are computed only over messages counted in `Sent` that have actually been processed, and are `null` when a recipient domain has no such messages in the window. A `null` therefore means "no delivery data yet", which is distinct from `0` ("delivered within the same second").

The `Domain` grouping key is returned **lowercased**, so `Gmail.com` and `gmail.com` are one row.

Known limitation: a single SMTP-relay message addressed to several recipients records only the **first** recipient's domain, while credit usage counts every recipient. Such messages are therefore under-represented on this leaderboard relative to the account's credit consumption.

**Request Body Parameters:**

| Parameter | Type    | Required | Description                                                                                                  |
|-----------|---------|----------|--------------------------------------------------------------------------------------------------------------|
| Command   | String  | Yes      | API command: `emailgateway.listrecipientdomains`                                                             |
| SessionID | String  | No       | Session ID obtained from login                                                                               |
| APIKey    | String  | No       | API key for authentication                                                                                   |
| DomainID  | Integer | Yes      | Sender domain ID. Must be owned by the caller                                                                |
| StartDate | String  | No       | Start date (`Y-m-d` strict). Defaults to 30 days ago. Invalid formats fall back to the default. The window is capped at 365 days: a longer range has its start trimmed forward, and the response reports the range actually queried |
| EndDate   | String  | No       | End date (`Y-m-d` strict). Defaults to today. Clamped to `>= StartDate`                                      |
| Limit     | Integer | No       | Maximum number of recipient-domain rows. Default `50`, clamped to `[1, 1000]`                                |

::: code-group

```bash [Example Request]
curl -G https://example.com/api.php \
  --data-urlencode 'Command=emailgateway.listrecipientdomains' \
  --data-urlencode 'SessionID=your-session-id' \
  --data-urlencode 'DomainID=123' \
  --data-urlencode 'StartDate=2026-04-01' \
  --data-urlencode 'EndDate=2026-04-30' \
  --data-urlencode 'Limit=20'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "StartDate": "2026-04-01 00:00:00",
  "EndDate": "2026-04-30 23:59:59",
  "Limit": 20,
  "RecipientDomains": [
    {
      "Domain": "gmail.com",
      "Sent": 28126,
      "Failed": 35,
      "Sending": 0,
      "AvgDeliverySec": 0.26,
      "MinDeliverySec": 0,
      "MaxDeliverySec": 502
    },
    {
      "Domain": "yahoo.com",
      "Sent": 2291,
      "Failed": 4,
      "Sending": 0,
      "AvgDeliverySec": 0.06,
      "MinDeliverySec": 0,
      "MaxDeliverySec": 26
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (DomainID)
2: Domain not found or not owned by the caller
```

:::

## Atomically Replace a Domain API Key

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `EmailGateway.ManageDomain`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

Atomically rotates the API key for a sender domain. Hard-deletes every prior row for the `(UserID, DomainID)` slot and inserts a new `Enabled` key — all inside a single MySQL transaction.

Kills the race the legacy "delete then create" flow had against the `uk_user_domain_status (UserID, DomainID, Status)` unique constraint, which would occasionally fail with "the slot may still be reserved in the database" when the two calls overlapped. Response shape mirrors [`emailgateway.addapi`](#create-api-key-for-domain) exactly, so callers can migrate by changing the `Command` name only. If the domain has no existing key the DELETE is a no-op and behaviour is identical to `addapi`.

Trade-off — the prior key row (including its `Description` and `CreatedAt`) is removed entirely, not soft-deleted. Audit-trail callers that need history should record it externally before invoking this endpoint.

**Request Body Parameters:**

| Parameter   | Type    | Required | Description                                                                |
|-------------|---------|----------|----------------------------------------------------------------------------|
| Command     | String  | Yes      | API command: `emailgateway.replaceapi`                                     |
| SessionID   | String  | No       | Session ID obtained from login                                             |
| APIKey      | String  | No       | API key for authentication                                                 |
| DomainID    | Integer | Yes      | Sender domain ID. Must be owned by the caller                              |
| Description | String  | Yes      | Description for the new key (same semantics as `emailgateway.addapi`)      |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emailgateway.replaceapi",
    "SessionID": "your-session-id",
    "DomainID": 123,
    "Description": "Rotated 2026-05-16"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "NewAPIKeyID": 92,
  "APIKey": {
    "APIKeyID": "92",
    "UserID": "1",
    "DomainID": "123",
    "CreatedAt": "2026-05-16 04:26:31",
    "APIKey": "4D196964-B909FDD7-134A4E29-6B0E923E",
    "Description": "Rotated 2026-05-16",
    "Status": "Enabled",
    "Options": []
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 3
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter (Description)
2: Missing required parameter (DomainID)
3: Domain not found or not owned by the caller
4: Atomic rotate failed — the transaction rolled back; no key was persisted. Safe to retry. Also returned when the key could not be recorded for the team member who created it (the v6.0.5 database migration has not run). Nothing was created.
```

:::

## List a User's Email Gateway API Keys (Admin)

<Badge type="info" text="GET" /> `/api/v1/admin.user.emailgateway.apikeys.get`

<Badge type="tip" text="New in v6.0.2" />

::: tip API Usage Notes
- Authentication is done by Admin API Key or admin SessionID
- Required privilege: `User.Edit`
- v1 REST alias: `GET /api/v1/admin.user.emailgateway.apikeys.get`. Legacy access via `/api.php` is also supported
:::

Lists every email gateway API key of one user, in every status, so an administrator can find the key to take out of service. The full key is a credential and is never returned: `APIKeyPrefix` holds its first 8 characters. `SenderDomain` is `null` for a key of the default sender domain (`DomainID` 0). Keys are ordered `Enabled`, then `Disabled`, then `Deleted`, newest first within each status. Deleted keys are listed as a record. A domain holds at most one key per status, so at most one `Deleted` key per domain is kept. A restricted sub-admin can only list users in the user groups they may access.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `admin.user.emailgateway.apikeys.get` |
| AdminAPIKey | String | Yes | Admin API key (or admin `SessionID`) |
| UserID | Integer | Yes | Owner of the keys |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "admin.user.emailgateway.apikeys.get",
    "AdminAPIKey": "your-admin-api-key",
    "UserID": 42
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "UserID": 42,
  "APIKeys": [
    {
      "APIKeyID": 71,
      "DomainID": 7,
      "SenderDomain": "mail.example.com",
      "Status": "Enabled",
      "Description": "Production",
      "CreatedAt": "2026-10-01 10:00:00",
      "APIKeyPrefix": "3F9A1C2B"
    },
    {
      "APIKeyID": 64,
      "DomainID": 7,
      "SenderDomain": "mail.example.com",
      "Status": "Disabled",
      "Description": "Old integration",
      "CreatedAt": "2026-08-12 09:30:00",
      "APIKeyPrefix": "88D0E417"
    }
  ],
  "TotalAPIKeys": 2
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 5003,
  "ErrorText": "User is outside the user groups this admin account may access"
}
```

```txt [Error Codes]
0: Success
1: The API keys could not be read
5001: UserID is required
5002: User not found
5003: User is outside the user groups this admin account may access
99998: Authentication failure
99999: Not enough privileges
```

:::

## Disable or Re-enable a User's Email Gateway API Key (Admin)

<Badge type="info" text="POST" /> `/api/v1/admin.user.emailgateway.apikey.status.update`

<Badge type="tip" text="New in v6.0.2" />

::: tip API Usage Notes
- Authentication is done by Admin API Key or admin SessionID
- Required privilege: `User.Edit`
- v1 REST alias: `POST /api/v1/admin.user.emailgateway.apikey.status.update`. Legacy access via `/api.php` is also supported
:::

Sets one of a user's email gateway API keys to `Disabled` or back to `Enabled` without deleting it, so the key and its description stay as a record and a mistaken disable can be undone. The change takes effect at once: `emailgateway.sendemail` refuses a `Disabled` key on the next call (error 13, "Invalid SenderAPIKey"), and mail already queued with it fails in the delivery worker. `Status` is matched case-insensitively.

A domain can hold only one key per status:

- Disabling a key when another key of the same domain is already `Disabled` moves that older key to `Deleted`, and removes the domain's previous `Deleted` key. The older key can no longer be re-enabled. Both changes are reported in `ChangedKeys`.
- Re-enabling a key is refused (error 6) while another key of the same domain is `Enabled`, for example one the user created after the disable. Disable or delete that key first.

A `Deleted` key is never re-enabled (error 5). Disabling a key does not stop the user from creating a new one. To stop a user sending, disable the account ([`user.update`](./users#update-user) with `AccountStatus` set to `Disabled`) or suspend the sender domain ([`admin.senderdomain.status.update`](./user-senderdomains#moderate-a-sender-domain-admin)).

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `admin.user.emailgateway.apikey.status.update` |
| AdminAPIKey | String | Yes | Admin API key (or admin `SessionID`) |
| UserID | Integer | Yes | Owner of the key |
| APIKeyID | Integer | Yes | Key to change, from `admin.user.emailgateway.apikeys.get` |
| Status | String | Yes | `Enabled` or `Disabled` |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "admin.user.emailgateway.apikey.status.update",
    "AdminAPIKey": "your-admin-api-key",
    "UserID": 42,
    "APIKeyID": 71,
    "Status": "Disabled"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "UserID": 42,
  "APIKeyID": 71,
  "Status": "Disabled",
  "PreviousStatus": "Enabled",
  "Changed": true,
  "APIKey": {
    "APIKeyID": 71,
    "DomainID": 7,
    "SenderDomain": "mail.example.com",
    "Status": "Disabled",
    "Description": "Production",
    "CreatedAt": "2026-10-01 10:00:00",
    "APIKeyPrefix": "3F9A1C2B"
  },
  "ChangedKeys": [
    { "APIKeyID": 64, "From": "Disabled", "To": "Deleted" },
    { "APIKeyID": 71, "From": "Enabled", "To": "Disabled" }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 6,
  "ErrorText": "Another API key of this sender domain is enabled. Disable it first."
}
```

```txt [Error Codes]
0: Success
1: APIKeyID is missing or not a positive integer
2: Status is missing
3: Status must be Enabled or Disabled
4: API key not found for this user
5: A deleted API key cannot be changed
6: Another API key of this sender domain is enabled
7: The status change could not be saved
8: The API key changed while its status was being updated. Nothing was changed
5001: UserID is required
5002: User not found
5003: User is outside the user groups this admin account may access
99998: Authentication failure
99999: Not enough privileges
```

:::

`Changed` is `false` when the key already had the requested status. `ChangedKeys` lists every key the call changed, in the order it changed them, as `APIKeyID`, `From` and `To`. When a disable retires an older key, the list starts with the domain's previous `Deleted` key if there was one (`To` is `Purged`, the row no longer exists), then the older key (`Disabled` to `Deleted`), and ends with the requested key. It is an empty list when nothing changed. Record every entry when you audit a containment action, not only the key you asked about.

The call locks all of the domain's keys before it reads and changes the requested key, so a delete or replacement by the user at the same moment either finishes first (the call then answers 4 or 5) or waits for this change. Error 8 means the key or another key of its domain changed between the check and the write. Nothing was changed: reload the keys with `admin.user.emailgateway.apikeys.get` and try again.

When `APIKeyID` or `Status` is missing, `ErrorCode` is an array of the codes above, for example `[1, 2]`.
