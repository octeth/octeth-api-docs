---
layout: doc
---

# Delivery Server API Documentation

Delivery server management endpoints for creating, updating, deleting, retrieving and verifying SMTP delivery servers. These endpoints are admin-only and manage the SMTP servers used to send email campaigns.

## Create a Delivery Server

<Badge type="info" text="POST" /> `/api/v1/deliveryserver.create`

::: tip API Usage Notes
- Authentication required: Admin API Key
- Required privilege: `DeliveryServers`, checked even when `ADMIN_API_ENFORCE_PRIVILEGES` is off, as the classic Delivery servers screen did (answers `99999` without it)
- v1 REST alias: `POST /api/v1/deliveryserver.create`. Legacy access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `deliveryserver.create` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| DeliveryServerName | String | Yes | Name of the delivery server |
| SendMethodSMTPHost | String | Yes | SMTP server hostname or IP address |
| SendMethodSMTPPort | Integer | Yes | SMTP server port (e.g., 25, 587, 465) |
| SendMethodSMTPSecure | String | Yes | Security protocol: "false", "ssl", or "tls" |
| SendMethodSMTPTimeout | Integer | Yes | Connection timeout in seconds (must be numeric) |
| SendMethodSMTPAuth | Boolean | Yes | Whether SMTP authentication is required: true or false |
| SendMethodSMTPUsername | String | Conditional | SMTP username (required if SendMethodSMTPAuth is true) |
| SendMethodSMTPPassword | String | No | SMTP password |
| DomainSettings_LinkTracking | String | Yes | Domain for link tracking (e.g., "track.example.com") |
| DomainSettings_OpenTracking | String | Yes | Domain for open tracking (e.g., "open.example.com") |
| DomainSettings_MFrom | String | Yes | Mail From domain (e.g., "bounce.example.com") |
| DomainSettings_EnforcedFrom | String | No | Enforced From email address (must be valid email format) |
| SenderInfoAsMFrom | String | No | Use sender info as MFrom: "Enabled" or "Disabled" (default: "Disabled") |
| SenderInfoAsFrom | String | No | Use sender info as From: "Enabled" or "Disabled" (default: "Disabled") |
| SenderRotation | String | No | `Enabled` to store `Domains.sender_rotation = true` (default false). Before v5.9.6 this parameter was accepted by `deliveryserver.update` only and silently dropped on create |
| SenderRotation_Settings | String | No | Stored as `Domains.sender_rotation_settings`. Before v5.9.6 this parameter was accepted by `deliveryserver.update` only and silently dropped on create |
| FallbackDeliveryServerID | Integer | No | <Badge type="tip" text="New in v6.0.8" /> The delivery server that takes over this server's Email Gateway and autoresponder email while it is down. Empty or `0` is none. It must be another, existing server that is not archived (error `18`) |
| MtaType | String | No | <Badge type="tip" text="New in v6.0.11" /> `smtp` (default), `greenarrow`, `kumomta`, `ses` or `powermta`. A `greenarrow` server adds GreenArrow's routing and attribution headers to every message it sends, see [GreenArrow servers](#greenarrow-delivery-servers), a `kumomta` server adds KumoMTA's tenant and campaign headers, see [KumoMTA servers](#kumomta-delivery-servers), a `powermta` server adds PowerMTA's virtual MTA and job headers, see [PowerMTA servers](#powermta-delivery-servers), and an `ses` server sends through the Amazon SES SMTP endpoint of `MtaRegion`, see [Amazon SES servers](#amazon-ses-delivery-servers). Error `20` for any other value |
| MtaPool | String | No | <Badge type="tip" text="New in v6.0.11" /> With `MtaType` `greenarrow`, the GreenArrow Virtual MTA or routing rule name sent as `X-GreenArrow-MtaID`. With `MtaType` `kumomta`, the KumoMTA tenant sent as `X-Tenant`. With `MtaType` `powermta`, the PowerMTA virtual MTA or virtual MTA pool sent as `X-Virtual-MTA`. 1 to 64 letters, digits, dots, hyphens or underscores, or empty for none (error `21`) |
| MtaMailClass | String | No | <Badge type="tip" text="New in v6.0.11" /> With `MtaType` `greenarrow`, the GreenArrow mail class sent as `X-GreenArrow-MailClass`. 1 to 64 letters, digits or underscores, or empty for none (error `22`). Ignored with `MtaType` `kumomta` or `powermta` |
| MtaRegion | String | With `MtaType` `ses` | <Badge type="tip" text="New in v6.0.11" /> The AWS region code of an `ses` server, for example `eu-west-1`. Octeth derives the SMTP host from it, so `SendMethodSMTPHost` is not needed and is replaced when sent. Error `23` when it is missing or not a region code. Ignored with the other types |
| MgmtUrl | String | No | <Badge type="tip" text="New in v6.0.11" /> With `MtaType` `powermta`, the base URL of PowerMTA's management API (web monitor), for example `http://10.0.0.5:8080`: http or https, a host and an optional port, with no username, password, query or fragment, at most 255 characters. Empty removes the management settings. Ignored with the other types. Error `24` when invalid. See [PowerMTA management API](#powermta-management-api) |
| MgmtUsername | String | No | <Badge type="tip" text="New in v6.0.11" /> Username for HTTP Basic authentication against the management API. 1 to 128 printable characters, no spaces or colons. Empty clears it. Error `25` when invalid |
| MgmtPassword | String | No | <Badge type="tip" text="New in v6.0.11" /> Password for HTTP Basic authentication against the management API. Up to 255 characters, no control characters. Write-only: stored encrypted and never returned. Error `26` when invalid |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "deliveryserver.create",
    "SessionID": "admin-session-id",
    "DeliveryServerName": "Primary SMTP Server",
    "SendMethodSMTPHost": "smtp.example.com",
    "SendMethodSMTPPort": 587,
    "SendMethodSMTPSecure": "tls",
    "SendMethodSMTPTimeout": 30,
    "SendMethodSMTPAuth": true,
    "SendMethodSMTPUsername": "smtp_user",
    "SendMethodSMTPPassword": "smtp_password",
    "DomainSettings_LinkTracking": "track.example.com",
    "DomainSettings_OpenTracking": "open.example.com",
    "DomainSettings_MFrom": "bounce.example.com",
    "DomainSettings_EnforcedFrom": "noreply@example.com"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "DeliveryServerID": 123
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [1, 2, 3],
  "ErrorText": ["Missing deliveryservername", "Missing sendmethodsmtphost", "Missing sendmethodsmtpport"]
}
```

```txt [Error Codes]
0: Success
1: Missing deliveryservername
2: Missing sendmethodsmtphost
3: Missing sendmethodsmtpport
4: Missing sendmethodsmtpsecure
5: Missing sendmethodsmtptimeout
6: Missing sendmethodsmtpauth
7: Missing sendmethodsmtpusername
8: Missing sendmethodsmtppassword
9: Missing domainsettings_linktracking
10: Missing domainsettings_opentracking
11: Missing domainsettings_mfrom
12: Missing domainsettings_enforcedfrom
13: Invalid sendmethodsmtpsecure value (must be: false, ssl, tls)
14: Invalid sendmethodsmtpauth value (must be: true, false)
15: Invalid sendmethodsmtptimeout value (must be numeric)
16: Invalid email address value for domainsettings_enforcedfrom
18: Invalid FallbackDeliveryServerID (New in v6.0.8)
19: A fallback server needs the database migration of this version (New in v6.0.8)
20: Invalid mtatype value (smtp, greenarrow, kumomta, ses, powermta) (New in v6.0.11)
21: Invalid mtapool value (New in v6.0.11)
22: Invalid mtamailclass value (New in v6.0.11)
23: Missing or invalid mtaregion value. An Amazon SES server needs an AWS region code such as us-east-1. (New in v6.0.11)
24: Invalid mgmturl value (New in v6.0.11)
25: Invalid mgmtusername value (New in v6.0.11)
26: Invalid mgmtpassword value (New in v6.0.11)
27: Invalid mgmturl value: its host resolves to a loopback, unspecified, link-local (cloud metadata), multicast or reserved address (New in v6.0.11)
28: Invalid mgmturl value: its host resolves to an address on Octeth's own Docker network (New in v6.0.11)
99999: Not enough privileges (the admin account does not hold DeliveryServers)
```

:::

### GreenArrow delivery servers <Badge type="tip" text="New in v6.0.11" /> {#greenarrow-delivery-servers}

A delivery server with `MtaType` `greenarrow` still connects over SMTP with the same settings. Octeth adds these headers to every message it sends through it, after removing any `X-GreenArrow-*` header the sender added:

| Header | Value |
|--------|-------|
| `X-GreenArrow-MtaID` | The server's `MtaPool`, when set |
| `X-GreenArrow-InstanceID` | The sender of the message: `c<CampaignID>`, `a<AutoResponderID>`, `j<JourneyID>`, `g<UserID>` for an email gateway message, or `u<UserID>` |
| `X-GreenArrow-Click-Tracking-ID` | The signed bounce token for a campaign or autoresponder message, or the email gateway queue token. GreenArrow returns it in its events, which is how Octeth matches an event to the message |
| `X-GreenArrow-MailClass` | The server's `MtaMailClass`, when set |
| `TrackClicks`, `TrackOpens` | `no`, so GreenArrow does not rewrite links and pixels Octeth already tracks |

GreenArrow removes the `X-GreenArrow-*` headers before delivery. `deliveryserver.get` and `deliveryservers.get` return `mta_type`, `pool` and `mail_class` in `ConnectionParams` for a `greenarrow` server, and leave them out for an `smtp` server.

### KumoMTA delivery servers <Badge type="tip" text="New in v6.0.11" /> {#kumomta-delivery-servers}

A delivery server with `MtaType` `kumomta` still connects over SMTP with the same settings. Octeth adds these headers to every message it sends through it:

| Header | Value |
|--------|-------|
| `X-Tenant` | The server's `MtaPool`, when set. Without it the message falls back to KumoMTA's `default_tenant` |
| `X-Campaign` | `u<UserID>-<sender>`, where the sender is `c<CampaignID>`, `a<AutoResponderID>`, `j<JourneyID>` or `g<UserID>` for an email gateway message, for example `u12-c345` |

These are the header names KumoMTA's queue helper (`policy-extras.queue`) reads, so the tenant maps to an egress pool with no custom Lua. Octeth removes any `X-Tenant`, `X-Campaign` or `X-KumoRef` header a sender adds on every delivery server type and the system send method, so a sender cannot pick a pool even through a KumoMTA host saved as `smtp`. KumoMTA keeps the envelope sender Octeth sends, which carries the signed bounce token, so the policy must not rewrite it. `deliveryserver.get` and `deliveryservers.get` return `mta_type` and `pool` in `ConnectionParams` for a `kumomta` server.

A minimal `queues.toml`:

```toml
tenant_header = "X-Tenant"
remove_tenant_header = true
campaign_header = "X-Campaign"
remove_campaign_header = true
default_tenant = "octeth-default"

[tenant.'octeth-default']
egress_pool = 'pool-default'

[tenant.'pool-eu']                 # the MtaPool entered in Octeth
egress_pool = 'pool-eu'            # the KumoMTA egress pool
require_authz = ["octeth"]         # only Octeth's SMTP AUTH user may pick this tenant
```

Call `queue_helper:apply(msg)` in `smtp_server_message_received`, before DKIM signing. Each campaign gets its own scheduled queue per tenant and domain, so a `max_message_rate` applies per campaign: use `overall_max_message_rate` on the tenant for a limit across all of them.

### PowerMTA delivery servers <Badge type="tip" text="New in v6.0.11" /> {#powermta-delivery-servers}

A delivery server with `MtaType` `powermta` still connects over SMTP with the same settings. Octeth adds these headers to every message it sends through it:

| Header | Value |
|--------|-------|
| `X-Virtual-MTA` | The server's `MtaPool`, when set. Without it PowerMTA uses the source's `default-virtual-mta` |
| `X-Job` | `u<UserID>-<sender>`, where the sender is `c<CampaignID>`, `a<AutoResponderID>`, `j<JourneyID>` or `g<UserID>` for an email gateway message. PowerMTA records it as the accounting `jobId` |

PowerMTA reads `X-Virtual-MTA` only when the SMTP source Octeth connects through sets `process-x-virtual-mta yes`. `oempro:generate-dns-records --vmta-routing` prints the source block with it. Octeth removes any `X-Virtual-MTA` or `X-Job` header a sender adds on every delivery server type and the system send method, so a sender cannot pick a virtual MTA even through a PowerMTA host saved as `smtp`. PowerMTA keeps the envelope sender Octeth sends, which carries the signed bounce token and stays the primary attribution key. `deliveryserver.get` and `deliveryservers.get` return `mta_type` and `pool` in `ConnectionParams` for a `powermta` server.

```
<source octeth_source>
    smtp-service yes
    require-auth yes
    process-x-virtual-mta yes
    default-virtual-mta vmta-default
</source>
```

#### PowerMTA management API <Badge type="tip" text="New in v6.0.11" /> {#powermta-management-api}

A `powermta` server can also carry the address of PowerMTA's management API in `MgmtUrl`, with `MgmtUsername` and `MgmtPassword` for HTTP Basic authentication. On `deliveryserver.update`, an omitted value keeps the stored one. When `MgmtUrl` changes to a different scheme, host or port and `MgmtPassword` is omitted, the stored password is cleared, so a password is never sent to an address it was not entered for.

Octeth resolves the host of `MgmtUrl` when it is saved and refuses it when any address it resolves to is loopback, unspecified (`0.0.0.0`, `::`), link-local (including the cloud metadata address `169.254.169.254`), multicast or reserved, or one of their IPv4-mapped forms (error 27), or lies in a subnet Octeth's own containers are attached to, such as the `oempro-network` Docker network (error 28). Private networks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), carrier-grade NAT and VPN ranges (`100.64.0.0/10`) and IPv6 unique local addresses are allowed, because the management port normally sits on one of them. A host that does not resolve yet is accepted. Octeth judges the address again before every read and connects only to the addresses it judged, so a DNS change after the save cannot point a read at a refused address: the read then records why and makes no connection. A host name that ends with a dot is refused with error 24.

If your PowerMTA really uses the same subnet as Octeth's Docker network, change the subnet of one of the two networks.

With an `http://` URL the Basic authentication password is sent unencrypted on every read. Use `https://`, or reach PowerMTA over a private network or VPN.

Octeth reads `/status?format=xml` and `/queues?format=xml` from that URL once a minute and shows the result to staff: whether PowerMTA answered, the queued recipients and domains, and the virtual MTAs with a paused queue, a queue in backoff or a delivery error. A read is kept for one hour and never marks the server down. PowerMTA answers only the addresses its `http-access` directive allows, so add Octeth's address with `monitor` access, and keep the port off the public internet:

```
http-access 203.0.113.10 monitor
```

`deliveryserver.get` and `deliveryservers.get` return `mgmt_url` and `mgmt_username` in `ConnectionParams` and a top-level `HasMgmtPassword` for a server with a management URL. The password is never returned. Responses for servers without a management URL are unchanged.

`admin.deliveryservers.health.get` adds `PowerMta` to such a server's entry:

| Field | Type | Description |
|-------|------|-------------|
| ReadAt | String | When the read ran, ISO 8601 |
| Reachable | Boolean | Whether `/status` answered with a readable document |
| Error | String | Why the read failed, empty when reachable |
| Version | String | PowerMTA version |
| QueuedRecipients | Integer | Recipients queued (SMTP plus pipe) |
| QueuedDomains | Integer | Domains queued |
| QueuesRead | Boolean | Whether `/queues` was read |
| QueuesError | String | Why `/queues` failed, empty otherwise |
| VirtualMtaCount | Integer | Virtual MTAs with mail queued |
| VirtualMtasWithProblems | Array | Up to 20 virtual MTAs with a paused queue, a queue in backoff or a delivery error, largest queue first. Each has `Name`, `QueuedRecipients`, `PausedQueues`, `BackoffQueues`, `QueuesWithErrors` and `LastError` |

#### PowerMTA detection <Badge type="tip" text="New in v6.0.11" /> {#powermta-detection}

Octeth reads the SMTP greeting and EHLO reply of each generic `smtp` delivery server, from the health check (once, then weekly) and from "Send test and check DNS" in the staff area, without logging in or sending mail. When they name PowerMTA, `deliveryserver.get` and `deliveryservers.get` return `detected_mta` `powermta` in `ConnectionParams`. It is a hint and does not change how Octeth sends. Switch the server with `deliveryserver.update` and `MtaType` `powermta`. `deliveryserver.update` keeps the hint while the server's host and port stay, and drops it when either changes. Servers with no hint return no `detected_mta` key.

### Amazon SES delivery servers <Badge type="tip" text="New in v6.0.11" /> {#amazon-ses-delivery-servers}

A delivery server with `MtaType` `ses` connects to the Amazon SES SMTP endpoint of its region, `email-smtp.<MtaRegion>.amazonaws.com`. Use the SES SMTP credentials of that region as `SendMethodSMTPUsername` and `SendMethodSMTPPassword`, port `587` with `tls`. Octeth adds no MTA header for it. `deliveryserver.get` and `deliveryservers.get` return `mta_type`, `region` and the derived `smtp_host` in `ConnectionParams` for an `ses` server.

A server saved before this type with an `amazonaws.com` host is still treated as an Amazon SES server, so it keeps working unchanged. The account and region settings, the DKIM key pair and the MAIL FROM subdomain are edited with [`admin.ses.settings.update`](./admin#update-the-amazon-ses-settings) or on the staff Delivery > Amazon SES screen.

```bash [Example Request]
curl -X POST https://example.com/api/v1/deliveryserver.create \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "deliveryserver.create",
    "APIKey": "your-admin-api-key",
    "DeliveryServerName": "SES Ireland",
    "MtaType": "ses",
    "MtaRegion": "eu-west-1",
    "SendMethodSMTPPort": 587,
    "SendMethodSMTPSecure": "tls",
    "SendMethodSMTPTimeout": 10,
    "SendMethodSMTPAuth": true,
    "SendMethodSMTPUsername": "AKIA...",
    "SendMethodSMTPPassword": "your-ses-smtp-password",
    "DomainSettings_LinkTracking": "click.example.com",
    "DomainSettings_OpenTracking": "track.example.com",
    "DomainSettings_MFrom": "bounces.example.com"
  }'
```

## Clone a Delivery Server <Badge type="tip" text="New in v6.0.1" />

<Badge type="info" text="POST" /> `/api/v1/deliveryserver.clone`

::: tip API Usage Notes
- Authentication required: Admin API Key
- Required privilege: `DeliveryServers`, checked even when `ADMIN_API_ENFORCE_PRIVILEGES` is off, as the classic Delivery servers screen did (answers `99999` without it)
- v1 REST alias: `POST /api/v1/deliveryserver.clone`. Legacy access via `/api.php` is also supported
- Creates a new delivery server from an existing one. The new server gets the source's `ConnectionParams`, including the stored SMTP password, and its `Domains` settings, copied on the server. The password is never returned.
- The verification results are reset to `false` and the last-checked time is cleared, as for a newly created server. Run [`deliveryserver.verify`](#verify-a-delivery-server) on the clone.
- Not copied: email headers scoped to the source server, user group channel assignments and delivery routes.
- Fires the `DeliveryServers.Create.Post` plugin hook with the new server's ID, the same hook `deliveryserver.create` fires.
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `deliveryserver.clone` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| DeliveryServerID | Integer | Yes | ID of the delivery server to copy. Must be an integer or a string of digits greater than `0`. Any other value, such as `true` or `1.0`, returns error `2` |
| DeliveryServerName | String | No | Name of the new server. Leading and trailing whitespace is trimmed and the name is cut to 250 characters. When it is omitted or empty after trimming, the name is the source server's name followed by ` (Copy)` |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "deliveryserver.clone",
    "SessionID": "admin-session-id",
    "DeliveryServerID": 123,
    "DeliveryServerName": "Secondary SMTP Server"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "DeliveryServerID": 124
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [2],
  "ErrorText": ["Delivery server not found"]
}
```

```txt [Error Codes]
0: Success
1: Missing deliveryserverid
2: Delivery server not found
3: Delivery server could not be created
99999: Not enough privileges (the admin account does not hold DeliveryServers)
```

:::

## Save Delivery Server Test Results

<Badge type="info" text="GET" /> `/api/v1/deliveryserver.testresults`

::: tip API Usage Notes
- Authentication required: Admin API Key
- v1 REST alias: `GET /api/v1/deliveryserver.testresults`. Legacy access via `/api.php` is also supported
- Since v5.9.6 this command runs the real verification (a test message through the server's own SMTP
  credentials, then the SPF, DKIM and DMARC TXT checks and the CNAME checks on the MFROM, link-tracking and
  open-tracking hosts) and stores what the check found. The `test_results` and `last_checked_at` values you
  send are accepted for backward compatibility and ignored. Before v5.9.6 the command stored those values as
  sent, with no check, so any admin caller could mark a server verified (issue #2769).
- The test message is sent to the authenticated admin's email address, with the admin's name as sender name.
  To pick another recipient, and to receive the results in the response instead of reading them back with
  `deliveryserver.get`, call `deliveryserver.verify`.
- Every call sends real mail and performs six DNS lookups, so since v5.9.6 this command is rate limited the
  same way as `deliveryserver.verify`: 10 calls per 300 seconds per caller.
- In demo mode the command answers `Success: true` without running or storing anything.
- The recipient is always the authenticated admin's stored email address. If that address is empty or
  invalid the test send fails and `email_delivery` is stored as false; the response does not say why, so
  check the admin record if `deliveryserver.verify` reports a send failure that names the recipient.
- Parameter names are matched after lowercasing, so send them exactly as `test_results` and `last_checked_at`
  (with the underscores). Earlier versions of this page showed `TestResults` and `LastCheckedAt`; those
  lowercase to `testresults` / `lastcheckedat`, never matched the handler, and always answered
  `ErrorCode [2, 4]`.
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `deliveryserver.testresults` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| DeliveryServerID | Integer | Yes | ID of the delivery server to verify |
| test_results | Object | Yes | Accepted for backward compatibility, ignored. Any non-empty value satisfies the check (for example `{"spf": false}`) |
| last_checked_at | String | Yes | Accepted for backward compatibility, ignored. The stored `VerificationLastCheckedAt` is the time the check ran |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "deliveryserver.testresults",
    "SessionID": "admin-session-id",
    "DeliveryServerID": 123,
    "test_results": {"spf": false},
    "last_checked_at": "2025-12-28 10:30:00"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": ""
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [3],
  "ErrorText": ["Invalid deliveryserverid"]
}
```

```txt [Error Codes]
0: Success
1: Missing deliveryserverid
2: Missing test_results
3: Invalid deliveryserverid
4: Missing last_checked_at
```

:::

Read the stored outcome back with `deliveryserver.get`: `VerificationResults` holds the seven booleans
(`email_delivery`, `spf`, `dkim`, `dmarc`, `sender_domain`, `link_domain`, `open_domain`) and
`VerificationLastCheckedAt` the time of the check.

## Update a Delivery Server

<Badge type="info" text="POST" /> `/api/v1/deliveryserver.update`

::: tip API Usage Notes
- Authentication required: Admin API Key
- Required privilege: `DeliveryServers`, checked even when `ADMIN_API_ENFORCE_PRIVILEGES` is off, as the classic Delivery servers screen did (answers `99999` without it)
- v1 REST alias: `POST /api/v1/deliveryserver.update`. Legacy access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `deliveryserver.update` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| DeliveryServerID | Integer | Yes | ID of the delivery server to update |
| DeliveryServerName | String | Yes | Name of the delivery server |
| SendMethodSMTPHost | String | Yes | SMTP server hostname or IP address |
| SendMethodSMTPPort | Integer | Yes | SMTP server port (e.g., 25, 587, 465) |
| SendMethodSMTPSecure | String | Yes | Security protocol: "false", "ssl", or "tls" |
| SendMethodSMTPTimeout | Integer | Yes | Connection timeout in seconds (must be numeric) |
| SendMethodSMTPAuth | Boolean | Yes | Whether SMTP authentication is required: true or false |
| SendMethodSMTPUsername | String | Conditional | SMTP username (required if SendMethodSMTPAuth is true) |
| SendMethodSMTPPassword | String | No | SMTP password. **Changed in v6.0.1:** omit it to keep the stored password. A sent value, including an empty string, replaces it |
| ClearPasswordOnHostChange | Boolean | No | <Badge type="tip" text="New in v6.0.2" /> With `true` (also `1`, `yes` or `Enabled`), an omitted `SendMethodSMTPPassword` keeps the stored password only while `SendMethodSMTPHost` matches the stored host, compared without case or surrounding spaces. A different host stores an empty password instead. Default `false`: an omitted password is always kept. A sent `SendMethodSMTPPassword` is written either way |
| DomainSettings_LinkTracking | String | Yes | Domain for link tracking (e.g., "track.example.com") |
| DomainSettings_OpenTracking | String | Yes | Domain for open tracking (e.g., "open.example.com") |
| DomainSettings_MFrom | String | Yes | Mail From domain (e.g., "bounce.example.com") |
| DomainSettings_EnforcedFrom | String | No | Enforced From email address (must be valid email format) |
| SenderRotation_Settings | String | No | Sender rotation configuration (JSON, stored as `Domains.sender_rotation_settings`) |
| SenderInfoAsMFrom | String | No | Use sender info as MFrom: "Enabled" or "Disabled" |
| SenderInfoAsFrom | String | No | Use sender info as From: "Enabled" or "Disabled" |
| SenderRotation | String | No | Enable sender rotation: "Enabled" or "Disabled" |
| FallbackDeliveryServerID | Integer | No | <Badge type="tip" text="New in v6.0.8" /> The delivery server that takes over this server's Email Gateway and autoresponder email while it is down. Empty or `0` is none. It must be another, existing server that is not archived (error `18`). Omit it to keep the stored fallback |
| MtaType | String | No | <Badge type="tip" text="New in v6.0.11" /> `smtp` (default), `greenarrow`, `kumomta`, `ses` or `powermta`. A `greenarrow` server adds GreenArrow's routing and attribution headers to every message it sends, see [GreenArrow servers](#greenarrow-delivery-servers), a `kumomta` server adds KumoMTA's tenant and campaign headers, see [KumoMTA servers](#kumomta-delivery-servers), a `powermta` server adds PowerMTA's virtual MTA and job headers, see [PowerMTA servers](#powermta-delivery-servers), and an `ses` server sends through the Amazon SES SMTP endpoint of `MtaRegion`, see [Amazon SES servers](#amazon-ses-delivery-servers). Error `20` for any other value. Omit it to keep the stored type, pool and mail class |
| MtaPool | String | No | <Badge type="tip" text="New in v6.0.11" /> With `MtaType` `greenarrow`, the GreenArrow Virtual MTA or routing rule name sent as `X-GreenArrow-MtaID`. With `MtaType` `kumomta`, the KumoMTA tenant sent as `X-Tenant`. With `MtaType` `powermta`, the PowerMTA virtual MTA or virtual MTA pool sent as `X-Virtual-MTA`. 1 to 64 letters, digits, dots, hyphens or underscores, or empty for none (error `21`). Omit it to keep the stored pool, unless `MtaType` changes the server's type |
| MtaMailClass | String | No | <Badge type="tip" text="New in v6.0.11" /> With `MtaType` `greenarrow`, the GreenArrow mail class sent as `X-GreenArrow-MailClass`. 1 to 64 letters, digits or underscores, or empty for none (error `22`). Ignored with `MtaType` `kumomta` or `powermta`. Omit it to keep the stored mail class |
| MtaRegion | String | No | <Badge type="tip" text="New in v6.0.11" /> The AWS region code of an `ses` server. Omit it to keep the stored region. Sent alone, it moves a stored `ses` server to another region. Octeth derives the SMTP host from it, so a region change is a host change: a blank `SendMethodSMTPPassword` then clears the stored password, as for any host change. Error `23` when it is not a region code |
| MgmtUrl | String | No | <Badge type="tip" text="New in v6.0.11" /> With `MtaType` `powermta`, the base URL of PowerMTA's management API (web monitor), for example `http://10.0.0.5:8080`: http or https, a host and an optional port, with no username, password, query or fragment, at most 255 characters. Empty removes the management settings. Ignored with the other types. Error `24` when invalid. See [PowerMTA management API](#powermta-management-api) |
| MgmtUsername | String | No | <Badge type="tip" text="New in v6.0.11" /> Username for HTTP Basic authentication against the management API. 1 to 128 printable characters, no spaces or colons. Empty clears it. Error `25` when invalid |
| MgmtPassword | String | No | <Badge type="tip" text="New in v6.0.11" /> Password for HTTP Basic authentication against the management API. Up to 255 characters, no control characters. Write-only: stored encrypted and never returned. Error `26` when invalid |

::: tip The stored SMTP password is kept when omitted (v6.0.1)
`deliveryserver.update` replaces the server's `ConnectionParams` and `Domains` as a whole. `deliveryserver.get` and `deliveryservers.get` never return `smtp_password`, so an integration cannot read it back and resend it. When the request omits `SendMethodSMTPPassword`, the stored password is kept. Before v6.0.1 an omitted password was stored as empty, which broke the server's sending.
:::

::: tip Clear the password when the host changes (v6.0.2)
A password belongs to one SMTP server. Send `ClearPasswordOnHostChange: true` with an update that may move a server to another host, and leave `SendMethodSMTPPassword` out unless you have the new server's password: Octeth then keeps the stored password for the same host and clears it for a different one, so it is never sent to a server it was not meant for. The classic edit page always worked this way, and the staff Delivery servers screen sends the flag on every save.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "deliveryserver.update",
    "SessionID": "admin-session-id",
    "DeliveryServerID": 123,
    "DeliveryServerName": "Updated SMTP Server",
    "SendMethodSMTPHost": "smtp2.example.com",
    "SendMethodSMTPPort": 587,
    "SendMethodSMTPSecure": "tls",
    "SendMethodSMTPTimeout": 30,
    "SendMethodSMTPAuth": true,
    "SendMethodSMTPUsername": "new_user",
    "SendMethodSMTPPassword": "new_password",
    "DomainSettings_LinkTracking": "track.example.com",
    "DomainSettings_OpenTracking": "open.example.com",
    "DomainSettings_MFrom": "bounce.example.com",
    "SenderRotation": "Enabled"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "DeliveryServerID": 123
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [17],
  "ErrorText": ["Delivery server not found"]
}
```

```txt [Error Codes]
0: Success
1: Missing deliveryservername
2: Missing sendmethodsmtphost
3: Missing sendmethodsmtpport
4: Missing sendmethodsmtpsecure
5: Missing sendmethodsmtptimeout
6: Missing sendmethodsmtpauth
7: Missing sendmethodsmtpusername
8: Missing sendmethodsmtppassword
9: Missing domainsettings_linktracking
10: Missing domainsettings_opentracking
11: Missing domainsettings_mfrom
12: Missing domainsettings_enforcedfrom
13: Invalid sendmethodsmtpsecure value (must be: false, ssl, tls)
14: Invalid sendmethodsmtpauth value (must be: true, false)
15: Invalid sendmethodsmtptimeout value (must be numeric)
16: Invalid email address value for domainsettings_enforcedfrom
17: Delivery server not found
18: Invalid FallbackDeliveryServerID (New in v6.0.8)
19: A fallback server needs the database migration of this version (New in v6.0.8)
20: Invalid mtatype value (smtp, greenarrow, kumomta, ses, powermta) (New in v6.0.11)
21: Invalid mtapool value (New in v6.0.11)
22: Invalid mtamailclass value (New in v6.0.11)
23: Missing or invalid mtaregion value. An Amazon SES server needs an AWS region code such as us-east-1. (New in v6.0.11)
24: Invalid mgmturl value (New in v6.0.11)
25: Invalid mgmtusername value (New in v6.0.11)
26: Invalid mgmtpassword value (New in v6.0.11)
27: Invalid mgmturl value: its host resolves to a loopback, unspecified, link-local (cloud metadata), multicast or reserved address (New in v6.0.11)
28: Invalid mgmturl value: its host resolves to an address on Octeth's own Docker network (New in v6.0.11)
99999: Not enough privileges (the admin account does not hold DeliveryServers)
```

:::

## Delete Delivery Servers

<Badge type="info" text="POST" /> `/api/v1/deliveryservers.delete`

::: tip API Usage Notes
- Authentication required: Admin API Key
- Required privilege: `DeliveryServers`, checked even when `ADMIN_API_ENFORCE_PRIVILEGES` is off, as the classic Delivery servers screen did (answers `99999` without it)
- v1 REST alias: `POST /api/v1/deliveryservers.delete`. Legacy access via `/api.php` is also supported
- Deleting a server resets every user group whose `TargetDeliveryServerID_Marketing`, `TargetDeliveryServerID_Transactional` or `TargetDeliveryServerID_AutoResponder` option pointed at it back to `0` (system default), after invalidating the Email Gateway per-user cache for those groups. `UserGroupsReset` in the response lists the user group ids that were updated.
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `deliveryservers.delete` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| DeliveryServerID | String | Yes | Comma-separated list of delivery server IDs to delete (e.g., "123,456,789") |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "deliveryservers.delete",
    "SessionID": "admin-session-id",
    "DeliveryServerID": "123,456"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "UserGroupsReset": [2, 5]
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
1: Missing deliveryserverid
99999: Not enough privileges (the admin account does not hold DeliveryServers)
```

:::

## Get Delivery Servers

<Badge type="info" text="GET" /> `/api/v1/deliveryservers.get`

::: tip API Usage Notes
- Authentication required: Admin API Key
- v1 REST alias: `GET /api/v1/deliveryservers.get`. Legacy access via `/api.php` is also supported
- The filter, ordering and paging parameters are all optional. The defaults reproduce the previous response: every server, `Name ASC`, unpaged.
- ArchiveFilter is optional. Without it the response is unchanged: every server, archived ones included, and no IsArchived field.
:::

::: warning The SMTP password is not returned (changed in v6.0.1)
`ConnectionParams.smtp_password` is no longer returned. Each server carries `HasSMTPPassword` instead, which is `true` when a password is stored, and `DeliveryServerID` is an integer. `ConnectionParams` carries only `smtp_host`, `smtp_port`, `smtp_secure`, `smtp_timeout`, `smtp_auth` and `smtp_username`, and any other stored key is withheld. Each server in the list is the same object `deliveryserver.get` returns for it. To change the password, use `deliveryserver.update`, which keeps the stored password when it is omitted.
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `deliveryservers.get` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| DeliveryServerID | Integer | No | Return only this server (still keyed by id) |
| OrderField | String | No | `Name` (default), `DeliveryServerID`, `VerificationLastCheckedAt` |
| OrderType | String | No | `ASC` (default) or `DESC` |
| RecordsFrom | Integer | No | Offset (default 0) |
| RecordsPerRequest | Integer | No | Page size (default 0 = all, max 1000) |
| ArchiveFilter | String | No | <Badge type="tip" text="New in v6.0.5" /> `Active` (servers that are not archived), `Archived` or `All`. When set, `TotalDeliveryServerCount` counts the filtered list and each server carries `IsArchived`. Any other value is ignored |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "deliveryservers.get",
    "SessionID": "admin-session-id"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "TotalDeliveryServerCount": 1,
  "RecordsFrom": 0,
  "RecordsPerRequest": 0,
  "OrderField": "Name",
  "OrderType": "ASC",
  "DeliveryServers": {
    "123": {
      "DeliveryServerID": 123,
      "Name": "Primary SMTP Server",
      "ConnectionParams": {
        "smtp_host": "smtp.example.com",
        "smtp_port": 587,
        "smtp_secure": "tls",
        "smtp_timeout": 30,
        "smtp_auth": true,
        "smtp_username": "smtp_user"
      },
      "HasSMTPPassword": true,
      "Domains": {
        "link_tracking": "track.example.com",
        "open_tracking": "open.example.com",
        "mfrom_domain": "bounce.example.com",
        "enforced_from": "noreply@example.com",
        "senderinfo_as_mfrom": false,
        "senderinfo_as_from": false
      },
      "VerificationResults": {
        "email_delivery": true,
        "spf": true,
        "dkim": true,
        "dmarc": true,
        "sender_domain": true,
        "link_domain": true,
        "open_domain": true
      },
      "VerificationLastCheckedAt": "2025-12-28 10:30:00",
      "UserGroupAssignments": [
        {
          "UserGroupID": "1",
          "GroupName": "Default User Group",
          "Channels": ["Marketing", "Transactional"]
        },
        {
          "UserGroupID": "5",
          "GroupName": "Enterprise Users",
          "Channels": ["AutoResponder"]
        }
      ],
      "IsAllocated": true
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
2: No delivery servers found
```

:::

**Response Field Reference:**

| Field | Type | Description |
|-------|------|-------------|
| TotalDeliveryServerCount | Integer | Real total number of servers matching the filter, independent of paging |
| RecordsFrom | Integer | Offset in effect |
| RecordsPerRequest | Integer | Page size in effect (0 = all) |
| OrderField | String | Ordering field in effect |
| OrderType | String | Ordering direction in effect |
| DeliveryServers | Object | Map of delivery servers keyed by DeliveryServerID |
| DeliveryServerID | Integer | Unique identifier for the delivery server (a string before v6.0.1) |
| Name | String | Display name of the delivery server |
| ConnectionParams | Object | SMTP connection configuration: `smtp_host`, `smtp_port`, `smtp_secure`, `smtp_timeout`, `smtp_auth` and `smtp_username`. `smtp_password` is not returned (v6.0.1) |
| HasSMTPPassword | Boolean | `true` when the server stores an SMTP password (v6.0.1) |
| Domains | Object | Domain settings for tracking and sender identity |
| VerificationResults | Object | DNS and delivery verification test results |
| VerificationLastCheckedAt | String | Timestamp of last verification check |
| UserGroupAssignments | Array | List of user groups assigned to this delivery server. Each entry contains `UserGroupID`, `GroupName`, and `Channels` (array of channel names: `Marketing`, `Transactional`, `AutoResponder`) |
| IsAllocated | Boolean | Whether the delivery server is assigned to at least one user group channel |
| FallbackDeliveryServerID | Integer or null | <Badge type="tip" text="New in v6.0.8" /> The server that takes over this server's Email Gateway and autoresponder email while it is down, `null` for none. `deliveryserver.get` returns it too |
| IsArchived | Boolean | Only when `ArchiveFilter` is sent: whether the server is archived |

## Get a Delivery Server

<Badge type="info" text="GET" /> `/api/v1/deliveryserver.get`

::: tip API Usage Notes
- Authentication required: Admin API Key
- Required privilege: `DeliveryServers`, checked even when `ADMIN_API_ENFORCE_PRIVILEGES` is off, as the classic Delivery servers screen did (answers `99999` without it)
- v1 REST alias: `GET /api/v1/deliveryserver.get`. Legacy access via `/api.php` is also supported
- `ConnectionParams.smtp_password` is never returned; `HasSMTPPassword` says whether one is stored. <Badge type="warning" text="Changed in v6.0.1" /> `ConnectionParams` carries only `smtp_host`, `smtp_port`, `smtp_secure`, `smtp_timeout`, `smtp_auth` and `smtp_username`, plus `mta_type`, `pool` and `mail_class` for a GreenArrow server (v6.0.11), `detected_mta` for a generic SMTP server Octeth detected as PowerMTA (v6.0.11, see [PowerMTA detection](#powermta-detection)), and only those the server has stored. Any other stored key is left out. Credential keys nested inside a returned value (such as `smtp_password`, `ConnectionParams`, `Password` or `APIKey`) are also removed, and the same removal applies to `Domains` and `VerificationResults`. Since v6.0.1, `deliveryserver.update` keeps the stored password when `SendMethodSMTPPassword` is omitted, so a client editing a server does not need to hold it.
- Since v6.0.1, `deliveryservers.get` returns the same object for each server.
- `UserGroupAssignments` / `IsAllocated` are the same reverse map `deliveryservers.get` computes from every user group's `TargetDeliveryServerID_*` options.
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `deliveryserver.get` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| DeliveryServerID | Integer | Yes | ID of the delivery server |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "deliveryserver.get",
    "AdminAPIKey": "your-admin-api-key",
    "DeliveryServerID": 123
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "DeliveryServer": {
    "DeliveryServerID": 123,
    "Name": "Primary SMTP Server",
    "ConnectionParams": {
      "smtp_host": "smtp.example.com",
      "smtp_port": "587",
      "smtp_secure": "tls",
      "smtp_timeout": "30",
      "smtp_auth": true,
      "smtp_username": "smtp_user"
    },
    "HasSMTPPassword": true,
    "Domains": {
      "link_tracking": "track.example.com",
      "open_tracking": "open.example.com",
      "mfrom_domain": "bounce.example.com",
      "enforced_from": "",
      "sender_rotation_settings": "",
      "senderinfo_as_mfrom": false,
      "senderinfo_as_from": false,
      "sender_rotation": false
    },
    "VerificationResults": {
      "email_delivery": true,
      "spf": true,
      "dkim": true,
      "dmarc": false,
      "sender_domain": true,
      "link_domain": true,
      "open_domain": true
    },
    "VerificationLastCheckedAt": "2026-09-04 10:12:33",
    "FallbackDeliveryServerID": 4,
    "UserGroupAssignments": [
      {"UserGroupID": "2", "GroupName": "Agencies", "Channels": ["Marketing", "Transactional"]}
    ],
    "IsAllocated": true
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [2],
  "ErrorText": ["Delivery server not found"]
}
```

```txt [Error Codes]
0: Success
1: Missing DeliveryServerID
2: Delivery server not found
99999: Not enough privileges (the admin account does not hold DeliveryServers)
```

:::

## Verify a Delivery Server

<Badge type="info" text="POST" /> `/api/v1/deliveryserver.verify`

::: tip API Usage Notes
- Authentication required: Admin API Key
- Required privilege: `DeliveryServers`, checked even when `ADMIN_API_ENFORCE_PRIVILEGES` is off, as the classic Delivery servers screen did (answers `99999` without it)
- Rate limited: 10 calls per 300 seconds. Every call sends a real test message through the server's SMTP credentials and performs six DNS lookups.
- v1 REST alias: `POST /api/v1/deliveryserver.verify`. Legacy access via `/api.php` is also supported
- Not available when `DEMO_MODE_ENABLED` is on (error 4).
- Runs the same verification as the admin screen's "Test" button (`DeliveryServers::Verify`): a test send, then SPF, DKIM (`DNS_DKIM_KEY._domainkey.<mfrom>`) and DMARC TXT checks on the MFROM domain, and CNAME checks on the MFROM, link-tracking and open-tracking hosts against `DNS_SENDER_DOMAIN`, `DNS_LINK_TRACKER` and `DNS_OPEN_TRACKER`. The seven booleans are persisted to `VerificationResults` together with `VerificationLastCheckedAt`, exactly as the screen does.
- The test message goes to the authenticated admin's email address unless `To` is given.
- `deliveryserver.testresults` runs the same verification since v5.9.6 but answers only the `Success` envelope; prefer this command for a UI, it returns the results and the per-check messages.
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `deliveryserver.verify` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| DeliveryServerID | Integer | Yes | ID of the delivery server |
| To | String | No | Recipient of the test message (defaults to the admin's email address) |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "deliveryserver.verify",
    "AdminAPIKey": "your-admin-api-key",
    "DeliveryServerID": 123,
    "To": "postmaster@example.com"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "DeliveryServerID": 123,
  "AllPassed": false,
  "VerificationResults": {
    "email_delivery": true,
    "spf": true,
    "dkim": true,
    "dmarc": false,
    "sender_domain": true,
    "link_domain": true,
    "open_domain": true
  },
  "Messages": {
    "email_delivery": "",
    "spf": "",
    "dkim": "",
    "dmarc": "DMARC record not found",
    "sender_domain": "",
    "link_domain": "",
    "open_domain": ""
  },
  "VerificationLastCheckedAt": "2026-09-04 10:12:33",
  "TestEmailSentTo": "postmaster@example.com"
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [2],
  "ErrorText": ["Delivery server not found"]
}
```

```txt [Error Codes]
0: Success
1: Missing DeliveryServerID
2: Delivery server not found
3: Invalid To email address
99999: Not enough privileges (the admin account does not hold DeliveryServers)
4: Not available in demo mode
```

:::

## Get What Uses a Delivery Server <Badge type="tip" text="New in v6.0.2" />

<Badge type="info" text="GET" /> `/api/v1/admin.deliveryserver.references.get`

Lists everything that still sends through one delivery server, so a client can warn before it deletes the server or changes its connection. Read-only.

::: tip API Usage Notes
- Authentication required: Admin API Key
- Required privilege: `DeliveryServers`, checked even when `ADMIN_API_ENFORCE_PRIVILEGES` is off (answers `99999` without it)
- v1 REST alias: `GET /api/v1/admin.deliveryserver.references.get`. Legacy access via `/api.php` is also supported
- Rate limit: 100 requests per 60 seconds
- A sub-admin limited to some user groups sees by name only those groups and the users in them. Other groups and users are counted in `OtherUserGroups` and `OtherUsers`, never named
- `deliveryservers.delete` resets only the user group assignments to the system default. Users, global segments, recipient domain routes and IP pools keep pointing at a deleted server, and their email falls back to the system default server without a warning. This command names all of them.
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `admin.deliveryserver.references.get` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| DeliveryServerID | Integer | Yes | ID of the delivery server |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "admin.deliveryserver.references.get",
    "SessionID": "admin-session-id",
    "DeliveryServerID": 3
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "DeliveryServerID": 3,
  "InUse": true,
  "TotalReferences": 5,
  "UserGroups": [
    {"UserGroupID": 2, "GroupName": "Growth", "Channels": ["Marketing", "Transactional"]}
  ],
  "UsersInGroups": 41,
  "AffectedUsers": 41,
  "OtherUserGroups": 0,
  "OtherUsers": 0,
  "Users": [
    {"UserID": 12, "Username": "acme"}
  ],
  "GlobalSegments": [
    {"SegmentID": 5, "SegmentName": "Engaged"}
  ],
  "DeliveryRoutes": [
    {"MXHost": "gmail-smtp-in.l.google.com"}
  ],
  "IPPools": [],
  "IPAddresses": [],
  "FallbackFor": [
    {"DeliveryServerID": 4, "Name": "Primary"}
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [2],
  "ErrorText": ["Delivery server not found"]
}
```

```txt [Error Codes]
0: Success
1: Missing DeliveryServerID
2: Delivery server not found
3: The references of this delivery server could not be read
99999: Not enough privileges (the admin account does not hold DeliveryServers)
```

:::

**Response Fields:**

| Field | Type | Description |
|-------|------|-------------|
| InUse | Boolean | Whether anything below references the server |
| TotalReferences | Integer | The number of entries in `UserGroups`, `Users`, `GlobalSegments`, `DeliveryRoutes`, `IPPools`, `IPAddresses` and `FallbackFor` together |
| UserGroups | Array | User groups that send through the server, each with `UserGroupID`, `GroupName` and `Channels` (`Marketing`, `Transactional`, `AutoResponder`) |
| UsersInGroups | Integer or null | The number of users in those user groups, or `null` when it could not be counted |
| AffectedUsers | Integer or null | The distinct users that send through the server: members of those user groups or users with their own override, each counted once. `null` when it could not be counted |
| OtherUserGroups | Integer | User groups that use the server but are outside the user groups a restricted sub-admin may manage. Counted in `TotalReferences`, never listed |
| OtherUsers | Integer | Users with their own override whose user group is outside the ones a restricted sub-admin may manage. Counted in `TotalReferences`, never listed |
| Users | Array | Users whose own delivery server override is this server, each with `UserID` and `Username` |
| GlobalSegments | Array | Global segments whose user group settings name the server, each with `SegmentID` and `SegmentName` |
| DeliveryRoutes | Array | Recipient domain routes (Delivery Routes) that send to an MX host through the server, each with `MXHost` |
| IPPools | Array | IP pools of the IP pool plug-in whose default server this is, each with `PoolID` and `PoolName`. Empty when the plug-in is not installed |
| IPAddresses | Array | IP addresses of the IP pool plug-in bound to the server, each with `IPID` and `IPAddress`. Empty when the plug-in is not installed |
| FallbackFor | Array | <Badge type="tip" text="New in v6.0.8" /> Active delivery servers whose fallback is this server, each with `DeliveryServerID` and `Name` |

Error `3` means a query failed or a stored user group, user or segment holds settings that cannot be decoded. The command does not guess: treat the server as possibly in use.

## Archive a Delivery Server <Badge type="tip" text="New in v6.0.5" />

<Badge type="info" text="POST" /> `/api/v1/admin.deliveryserver.archive`

Archives a delivery server you no longer use. An archived server is hidden from the Delivery servers list (it has its own Archived view), is left out of every screen that picks a delivery server, and is never selected for sending. Restore it with `admin.deliveryserver.restore`.

::: tip API Usage Notes
- Authentication required: Admin API Key
- Required privilege: `DeliveryServers`, checked even when `ADMIN_API_ENFORCE_PRIVILEGES` is off (answers `99999` without it)
- v1 REST alias: `POST /api/v1/admin.deliveryserver.archive`. Legacy access via `/api.php` is also supported
- Refused with error `4` while anything still sends through the server: a user group channel, a user's own delivery server, a global segment, a recipient domain route, or (with the IP pool plug-in) an IP pool or IP address, or (from v6.0.8) another active server that falls back to it. `ErrorText` names them, the same references `admin.deliveryserver.references.get` lists. Move them to another server first.
- The check covers the whole install. A sub-admin limited to some user groups sees only those groups and their users by name; the others are counted.
- Archiving an archived server succeeds and changes nothing.
- Once archived, `usergroup.options.patch` (error `7`), `usergroup.update` (error `37`) and `usergroup.patch` (error `41`) (changed in v6.0.6), `global.segment.create` and `global.segment.update` (error `7`) and `deliveryroutes.update` refuse the server as a target, as they refuse a server that does not exist.
- Admin agent keys (AI assistants) cannot call this command.
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `admin.deliveryserver.archive` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| DeliveryServerID | Integer | Yes | ID of the delivery server |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "admin.deliveryserver.archive",
    "SessionID": "admin-session-id",
    "DeliveryServerID": 3
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "DeliveryServerID": 3,
  "IsArchived": true
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [4],
  "ErrorText": ["The delivery server is still in use by user group Growth; delivery route gmail-smtp-in.l.google.com. Move them to another delivery server first."]
}
```

```txt [Error Codes]
0: Success
1: Missing DeliveryServerID
2: Delivery server not found
3: What uses this delivery server could not be read, so it was not archived
4: The delivery server is still in use (ErrorText names what uses it)
5: Archiving needs the database migration of this version. Run the upgrade first
6: The delivery server could not be archived. Try again
99999: Not enough privileges (the admin account does not hold DeliveryServers)
```

:::

## Restore a Delivery Server <Badge type="tip" text="New in v6.0.5" />

<Badge type="info" text="POST" /> `/api/v1/admin.deliveryserver.restore`

Restores an archived delivery server. It shows on the Delivery servers list and in every screen that picks a server again, and can be assigned and used for sending. Nothing is reassigned to it.

::: tip API Usage Notes
- Authentication required: Admin API Key
- Required privilege: `DeliveryServers`, checked even when `ADMIN_API_ENFORCE_PRIVILEGES` is off (answers `99999` without it)
- v1 REST alias: `POST /api/v1/admin.deliveryserver.restore`. Legacy access via `/api.php` is also supported
- Restoring an active server succeeds and changes nothing.
- Admin agent keys (AI assistants) cannot call this command.
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `admin.deliveryserver.restore` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| DeliveryServerID | Integer | Yes | ID of the delivery server |

::: code-group

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "DeliveryServerID": 3,
  "IsArchived": false
}
```

```txt [Error Codes]
0: Success
1: Missing DeliveryServerID
2: Delivery server not found
3: The delivery server could not be restored. Try again
99999: Not enough privileges (the admin account does not hold DeliveryServers)
```

:::

## Get Delivery Server Health <Badge type="tip" text="New in v6.0.8" />

<Badge type="info" text="GET" /> `/api/v1/admin.deliveryservers.health.get`

Lists which delivery servers are down and where their Email Gateway and autoresponder email goes. Read-only.

::: tip API Usage Notes
- Authentication required: Admin API Key
- Required privilege: `DeliveryServers`, checked even when `ADMIN_API_ENFORCE_PRIVILEGES` is off (answers `99999` without it)
- v1 REST alias: `GET /api/v1/admin.deliveryservers.health.get`. Legacy access via `/api.php` is also supported
- Rate limit: 100 requests per 60 seconds
- Admin agent keys (AI assistants) cannot call this command.
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `admin.deliveryservers.health.get` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "admin.deliveryservers.health.get",
    "SessionID": "admin-session-id"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "HealthAvailable": true,
  "Servers": [
    {
      "DeliveryServerID": 3,
      "IsDown": true,
      "DownSince": "2026-11-25T10:00:00+00:00",
      "Reason": "3 failed connections in a row",
      "Source": "auto",
      "MarkedDownBy": "",
      "FallbackDeliveryServerID": 4,
      "FallbackUsable": true,
      "RoutesToDeliveryServerID": 4
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 99999,
  "ErrorText": "Not enough privileges"
}
```

```txt [Error Codes]
0: Success
99999: Not enough privileges (the admin account does not hold DeliveryServers)
```

:::

**Response Fields:**

| Field | Type | Description |
|-------|------|-------------|
| HealthAvailable | Boolean | `false` when Redis could not be read. Every server then counts as up for sending, and `IsDown` is `false` on every entry |
| IsDown | Boolean | Whether the server is down |
| DownSince | String or null | When it went down, UTC, ISO 8601. `null` while it is up |
| Reason | String | Why it is down |
| Source | String or null | `auto` (Octeth could not connect) or `manual` (an administrator marked it down) |
| MarkedDownBy | String | The administrator's username for `manual` |
| FallbackDeliveryServerID | Integer or null | The stored fallback server |
| FallbackUsable | Boolean | `false` when there is no fallback, or it is archived or deleted |
| RoutesToDeliveryServerID | Integer | Where its email goes now: the fallback while it is down and the fallback can send, otherwise itself |
| PowerMta | Object or null | <Badge type="tip" text="New in v6.0.11" /> Only on a PowerMTA server with a management URL: the last read of its management API, or `null` before the first read. It never changes `IsDown`. See [PowerMTA management API](#powermta-management-api) |

## Mark a Delivery Server Down <Badge type="tip" text="New in v6.0.8" />

<Badge type="info" text="POST" /> `/api/v1/admin.deliveryserver.markdown`

Marks a delivery server down for planned maintenance. Its Email Gateway and autoresponder email goes to its fallback server until `admin.deliveryserver.markup`.

::: tip API Usage Notes
- Authentication required: Admin API Key
- Required privilege: `DeliveryServers`, checked even when `ADMIN_API_ENFORCE_PRIVILEGES` is off (answers `99999` without it)
- v1 REST alias: `POST /api/v1/admin.deliveryserver.markdown`. Legacy access via `/api.php` is also supported
- The recovery probe leaves the server alone. A server that is already down automatically is taken over and keeps its start time.
- Without a usable fallback, email keeps going to the server. Campaign email is never rerouted.
- Posts a Slack message with the admin's username when `DELIVERY_SERVER_FAILOVER_SLACK_WEBHOOK_URL` is set
- Admin agent keys (AI assistants) cannot call this command.
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `admin.deliveryserver.markdown` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| DeliveryServerID | Integer | Yes | ID of the delivery server |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "admin.deliveryserver.markdown",
    "SessionID": "admin-session-id",
    "DeliveryServerID": 3
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "DeliveryServerID": 3,
  "IsDown": true
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [2],
  "ErrorText": ["Delivery server not found"]
}
```

```txt [Error Codes]
0: Success
1: Missing DeliveryServerID
2: Delivery server not found
3: Redis is not available, so the state could not be written
4: The server is archived
99999: Not enough privileges (the admin account does not hold DeliveryServers)
```

:::

## Mark a Delivery Server Up <Badge type="tip" text="New in v6.0.8" />

<Badge type="info" text="POST" /> `/api/v1/admin.deliveryserver.markup`

Marks a delivery server up, whichever way it went down. New email goes through it again at once. Marking up a server that is up succeeds and changes nothing.

::: tip API Usage Notes
- Authentication required: Admin API Key
- Required privilege: `DeliveryServers`, checked even when `ADMIN_API_ENFORCE_PRIVILEGES` is off (answers `99999` without it)
- v1 REST alias: `POST /api/v1/admin.deliveryserver.markup`. Legacy access via `/api.php` is also supported
- Posts a Slack message with the admin's username when `DELIVERY_SERVER_FAILOVER_SLACK_WEBHOOK_URL` is set
- Admin agent keys (AI assistants) cannot call this command.
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `admin.deliveryserver.markup` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| DeliveryServerID | Integer | Yes | ID of the delivery server |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "admin.deliveryserver.markup",
    "SessionID": "admin-session-id",
    "DeliveryServerID": 3
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "DeliveryServerID": 3,
  "IsDown": false
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [2],
  "ErrorText": ["Delivery server not found"]
}
```

```txt [Error Codes]
0: Success
1: Missing DeliveryServerID
2: Delivery server not found
3: Redis is not available, so the state could not be written
99999: Not enough privileges (the admin account does not hold DeliveryServers)
```

:::
