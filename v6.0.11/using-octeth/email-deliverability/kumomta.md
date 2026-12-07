---
layout: doc
---

# KumoMTA Setup <Badge type="tip" text="New in v6.0.11" />

This guide takes you from an empty server to Octeth sending through KumoMTA, with every delivery, bounce and spam complaint reported back to Octeth. You install KumoMTA, give it a policy for Octeth's mail (sending pools, DKIM signing, a log hook that posts to Octeth), point your bounce domain at it, and add a KumoMTA delivery server in Octeth.

KumoMTA is open source and needs no license key. Its own [documentation](https://docs.kumomta.com/) covers installation, traffic shaping and operations. This guide adds only what Octeth needs.

::: info Tested version
Every configuration block on this page was run on KumoMTA **2026.09.29-b90d8bc1** (`ghcr.io/kumocorp/kumomta:2026.09.29-b90d8bc1`) with Octeth v6.0.11. A campaign sent through it was queued under its tenant and campaign, left from the tenant's pool with one DKIM signature and Octeth's return path, without `X-Tenant` or `X-Campaign`. Its delivery, an in-session hard bounce, a bounce message that arrived after delivery and a spam complaint reached Octeth and were applied to the right contacts.
:::

## How the Pieces Fit Together

1. Octeth's send engine connects to KumoMTA on port 587, starts TLS, logs in with SMTP AUTH and hands over each message with two headers: `X-Tenant` (the delivery server's pool) and `X-Campaign` (the sending user and campaign).
2. KumoMTA's policy reads both headers, removes them, puts the message in the tenant's queue and sends it from the tenant's IP pool. It signs the message with DKIM for its From domain and keeps Octeth's return path as the envelope sender.
3. KumoMTA logs every delivery, deferral and in-session bounce. A log hook posts these records to Octeth, signed with the `X-Octeth-Signature` header.
4. Bounce messages that arrive later and spam complaint reports go to Octeth's bounce domain, whose MX points at KumoMTA. KumoMTA logs them too, and the same log hook posts them to Octeth.
5. Octeth matches every record to its message through the return path it wrote, which carries a signed token for the campaign or autoresponder, list and contact, or the email gateway message.

For mail sent through KumoMTA, the log hook is Octeth's only source of bounces and complaints. Octeth's own bounce mailbox does not see them.

## Before You Start

You need:

- A **separate server for KumoMTA** on one of the Linux distributions KumoMTA supports, see [Installing KumoMTA](https://docs.kumomta.com/userguide/installation/overview/). Octeth's HAProxy container already publishes port 25 on the Octeth server, and KumoMTA needs port 25 of its own. The examples below use `mail.example.com` for KumoMTA, with the sending IPs `203.0.113.20` and `203.0.113.21`, and `octeth.example.com` for Octeth.
- A **sending hostname**, such as `mail.example.com`, with an A record to the KumoMTA server and a reverse DNS (PTR) record on each sending IP that returns a hostname with a matching A record.
- A **bounce domain**, such as `bounce.example.com`. It is the **Mail From Domain** of the delivery server in Octeth, so it is the domain of every return path. It needs:
  - an MX record pointing to `mail.example.com`, so bounce messages and complaint reports reach KumoMTA,
  - an SPF record that allows the sending IPs, for example `v=spf1 ip4:203.0.113.20 ip4:203.0.113.21 -all`.
- **DNS access** for each domain you send from (the domain of the From address), to publish DKIM keys.
- A **TLS certificate** for `mail.example.com`, for example from Let's Encrypt.
- Inbound port **25** open to the internet on the KumoMTA server, and port **587** open from the Octeth server (or every server that runs Octeth's send engine).

## Step 1: Install KumoMTA

Install KumoMTA from its packages, following [Installing KumoMTA](https://docs.kumomta.com/userguide/installation/overview/). The package installs the `kumomta` service, which runs as the `kumod` user and reads its policy from `/opt/kumomta/etc/policy/init.lua`. Do not start sending until Step 4 is done: the package's sample policy is not meant for production.

Create the directories Octeth's setup uses:

```bash
mkdir -p /opt/kumomta/etc/octeth /opt/kumomta/etc/tls/mail.example.com /opt/kumomta/etc/dkim
```

Copy the certificate and its private key for `mail.example.com` to `/opt/kumomta/etc/tls/mail.example.com/fullchain.pem` and `privkey.pem`. KumoMTA reads them again every five minutes, so a renewal needs no restart. With Let's Encrypt, a `certbot` deploy hook that copies the two files after each renewal keeps them current.

## Step 2: Store Octeth's Secrets

The policy reads three values from files, so none of them sits in `init.lua`:

| File | Content |
|---|---|
| `/opt/kumomta/etc/octeth/events-url` | Octeth's KumoMTA event URL, `https://octeth.example.com/system/mta_events/kumomta`. The delivery server form in Octeth shows it as **Event webhook URL** once you choose MTA type **KumoMTA** (Step 6). |
| `/opt/kumomta/etc/octeth/signature` | The bounce webhook signature. In Octeth's staff area, go to **Deliverability** > **Bounce processing**, open the **Webhooks** tab and reveal **Signature (X-Octeth-Signature header)**. Every reveal is recorded in the staff audit log. The value is `BOUNCE_WEBHOOK_SECRET` in Octeth's `.oempro_env`. |
| `/opt/kumomta/etc/octeth/smtp-password` | A new, random password for the SMTP user Octeth logs in as, for example from `openssl rand -hex 24`. |

Each file holds the value on one line. Make them readable by KumoMTA only:

```bash
chown -R root:kumod /opt/kumomta/etc/octeth /opt/kumomta/etc/tls /opt/kumomta/etc/dkim
chmod 750 /opt/kumomta/etc/octeth /opt/kumomta/etc/tls/mail.example.com
chmod 640 /opt/kumomta/etc/octeth/* /opt/kumomta/etc/tls/mail.example.com/*
```

Use an `https://` URL: the signature travels in a header of every request.

## Step 3: Sending IPs, Pools and Tenants

Save the sending IPs and the pools that group them as `/opt/kumomta/etc/policy/sources.toml`:

```toml
# Sending IPs: one [source] per IP, with the hostname its PTR record returns.
[source.'ip-1']
source_address = '203.0.113.20'
ehlo_domain = 'mail.example.com'

[source.'ip-2']
source_address = '203.0.113.21'
ehlo_domain = 'mail2.example.com'

# Pools: the IPs a tenant sends from.
[pool.'pool-default'.'ip-1']

[pool.'pool-a'.'ip-2']
```

Save the tenants as `/opt/kumomta/etc/policy/queues.toml`:

```toml
# Octeth sends the delivery server's Pool as X-Tenant and
# u<user ID>-<campaign> as X-Campaign. Both are removed before delivery.
tenant_header = "X-Tenant"
remove_tenant_header = true
campaign_header = "X-Campaign"
remove_campaign_header = true

# Messages without X-Tenant: a delivery server with an empty Pool, and the
# bounce messages and complaint reports this server receives.
default_tenant = "default"

[tenant.'default']
egress_pool = 'pool-default'

# One entry per Pool value used in Octeth.
[tenant.'pool-a']
egress_pool = 'pool-a'
require_authz = ["octeth"]

[queue.default]
max_age = '3 days'
```

What the settings do:

- **A tenant per pool.** The **Pool** you enter on a delivery server in Octeth is sent as `X-Tenant`, and the `[tenant]` entry with that name picks the egress pool. A Pool value with no `[tenant]` entry makes KumoMTA refuse the message, see [Troubleshooting](#troubleshooting).
- **`remove_tenant_header` and `remove_campaign_header`.** Both headers are removed before delivery. Keep them on: `X-Campaign` carries Octeth's internal user ID, which recipients would otherwise see.
- **`require_authz`.** Only a client logged in as `octeth` may choose the tenant. Octeth removes any `X-Tenant`, `X-Campaign` or `X-KumoRef` header a sender adds to a message, so a sender cannot pick a pool either. Leave it off the `default` tenant: the bounce messages and complaint reports KumoMTA receives use that tenant and arrive without a login.
- **Campaigns.** KumoMTA keeps a separate queue for each campaign, named like `u12-c345:pool-a@gmail.com` for campaign 345 of user 12. A rate limit set on a queue applies per campaign. Use `overall_max_message_rate` on the tenant for a limit across all of them.
- **`max_age`.** How long KumoMTA retries a deferred message before it gives up with an `Expiration` record, which Octeth counts as a soft bounce.

Per-provider connection limits and rates (traffic shaping) are KumoMTA settings that Octeth does not depend on. See [Traffic Shaping](https://docs.kumomta.com/userguide/configuration/trafficshaping/).

## Step 4: DKIM Signing

Octeth does not sign messages with DKIM itself, so KumoMTA signs them. One signature, by the server that delivers the message, is the setup to aim for.

For each From domain, create a key in `/opt/kumomta/etc/dkim/<domain>/<selector>.key`, and publish its public key:

```bash
mkdir -p /opt/kumomta/etc/dkim/example.com
openssl genrsa -out /opt/kumomta/etc/dkim/example.com/key1.key 2048
openssl rsa -in /opt/kumomta/etc/dkim/example.com/key1.key -pubout -outform der 2>/dev/null | openssl base64 -A
chown -R root:kumod /opt/kumomta/etc/dkim && chmod 640 /opt/kumomta/etc/dkim/*/*.key
```

Publish a TXT record at `key1._domainkey.example.com` with the value `v=DKIM1; k=rsa; p=` followed by the printed key. Then save `/opt/kumomta/etc/policy/dkim_data.toml`:

```toml
[base]
selector = 'key1'
# The headers to sign. KumoMTA refuses messages if this list is missing.
headers = [
  "From", "Reply-To", "Subject", "Date", "To", "Message-ID",
  "MIME-Version", "Content-Type",
  "List-Unsubscribe", "List-Unsubscribe-Post", "Feedback-ID",
]

# One entry per From domain. The key file is
# /opt/kumomta/etc/dkim/<domain>/<selector>.key.
[domain.'example.com']
```

- **The signing domain is the From domain.** The envelope sender is on your bounce domain, so DMARC alignment rests on DKIM unless the bounce domain is a subdomain of the From domain.
- **Sign `List-Unsubscribe` and `List-Unsubscribe-Post`.** Gmail and Yahoo honor Octeth's one-click unsubscribe only when the DKIM signature covers both headers.
- **Without the `headers` list**, KumoMTA cannot sign and refuses every message with `421 4.3.0 technical difficulties`.
- **Master sender domain.** If your sender domains follow Octeth's [master sender domain](./spf-dkim-dmarc#the-master-sender-domain-strategy) setup, where each domain's `key1` DKIM record is a CNAME to the master domain's key, add a `[domain]` entry per sender domain with `filename` set to the master domain's key file. See KumoMTA's [DKIM signing](https://docs.kumomta.com/userguide/configuration/dkim/) for more options.

## Step 5: The Policy

Save this as `/opt/kumomta/etc/policy/init.lua`, with your own hostname and bounce domains. This is the reference copy of Octeth's KumoMTA log hook. The [Bounce Processing](./bounce-processing#kumomta-integration) and [Complaint Processing](./complaint-processing#kumomta) articles link here.

```lua
-- KumoMTA policy for sending Octeth's email.
-- Save as /opt/kumomta/etc/policy/init.lua.
local kumo = require 'kumo'
local sources = require 'policy-extras.sources'
local dkim_sign = require 'policy-extras.dkim_sign'
local log_hooks = require 'policy-extras.log_hooks'
local queue_module = require 'policy-extras.queue'

-- The SMTP AUTH user Octeth's delivery server logs in as.
local OCTETH_USER = 'octeth'
-- Octeth's bounce domains: the Mail From Domain of each KumoMTA delivery server.
-- Their MX points at this server, which logs the bounce messages and complaint
-- reports sent there and posts them to Octeth.
local BOUNCE_DOMAINS = {
  ['bounce.example.com'] = true,
}
-- The record types Octeth reads. Everything else is not posted.
local POSTED_TYPES = {
  Delivery = true,
  TransientFailure = true,
  Bounce = true,
  Expiration = true,
  AdminBounce = true,
  Feedback = true,
  OOB = true,
}

-- Reads a one-line secret file, without its line break.
local function read_secret(path)
  local value = kumo.secrets.load(path)
  return (tostring(value):gsub('%s+$', ''))
end

-- Sending IPs and pools: sources.toml.
sources:setup { '/opt/kumomta/etc/policy/sources.toml' }

-- DKIM keys: dkim_data.toml.
local dkim_signer = dkim_sign:setup { '/opt/kumomta/etc/policy/dkim_data.toml' }

-- Posts delivery, bounce and complaint records to Octeth.
log_hooks:new {
  name = 'octeth',
  -- Up to 100 records per request, sent at least every 2 seconds.
  batch_size = 100,
  max_batch_latency = '2s',
  -- Return true to leave a record out.
  filter = function(msg, hook_name)
    local record = msg:get_meta 'log_record'
    return not POSTED_TYPES[record.type]
  end,
  constructor = function(domain, tenant, campaign)
    local connection = {}
    local client = kumo.http.build_client {}
    local url = read_secret '/opt/kumomta/etc/octeth/events-url'
    local signature = read_secret '/opt/kumomta/etc/octeth/signature'

    function connection:send_batch(messages)
      local records = {}
      for _, msg in ipairs(messages) do
        table.insert(records, msg:get_data())
      end
      local response = client
        :post(url)
        :header('Content-Type', 'application/json')
        :header('X-Octeth-Signature', signature)
        :body('[' .. table.concat(records, ',') .. ']')
        :send()

      local disposition = string.format(
        '%d %s: %s',
        response:status_code(),
        response:status_reason(),
        response:text()
      )
      if response:status_is_success() then
        return disposition
      end
      -- Octeth answers 503 when it could not queue the records: retry later.
      -- Other failures (401 wrong signature, 413 batch too large) would fail
      -- again, so they are permanent.
      local status = response:status_code()
      if status >= 500 or status == 429 then
        kumo.reject(400, disposition)
      end
      kumo.reject(500, disposition)
    end

    function connection:close()
      client:close()
    end

    return connection
  end,
}

-- Tenants, pools and queues: queues.toml. Set up after the log hook, so
-- the queue helper is the last get_queue_config handler.
local queue_helper = queue_module:setup { '/opt/kumomta/etc/policy/queues.toml' }

kumo.on('init', function()
  kumo.define_spool {
    name = 'data',
    path = '/var/spool/kumomta/data',
    kind = 'RocksDB',
  }
  kumo.define_spool {
    name = 'meta',
    path = '/var/spool/kumomta/meta',
    kind = 'RocksDB',
  }

  kumo.configure_local_logs {
    log_dir = '/var/log/kumomta',
    max_segment_duration = '1 minute',
  }

  kumo.configure_bounce_classifier {
    files = { '/opt/kumomta/share/bounce_classifier/iana.toml' },
  }

  -- Injection API and metrics, local only.
  kumo.start_http_listener {
    listen = '127.0.0.1:8000',
  }

  -- Port 25: bounce messages and complaint reports from the internet.
  -- Port 587: Octeth, with STARTTLS and SMTP AUTH.
  for _, port in ipairs { 25, 587 } do
    kumo.start_esmtp_listener {
      listen = '0.0.0.0:' .. port,
      hostname = 'mail.example.com',
      tls_certificate = '/opt/kumomta/etc/tls/mail.example.com/fullchain.pem',
      tls_private_key = '/opt/kumomta/etc/tls/mail.example.com/privkey.pem',
      relay_hosts = { '127.0.0.1', '::1' },
    }
  end
end)

-- Octeth's login. KumoMTA accepts AUTH PLAIN only after STARTTLS.
kumo.on('smtp_server_auth_plain', function(authz, authc, password, conn_meta)
  if authc ~= OCTETH_USER or authz ~= OCTETH_USER or password == '' then
    return false
  end
  return password == read_secret '/opt/kumomta/etc/octeth/smtp-password'
end)

kumo.on('get_listener_domain', function(domain, listener, conn_meta)
  -- Log bounce messages and complaint reports to the bounce domains, then
  -- drop them: the log hook passes them to Octeth.
  if BOUNCE_DOMAINS[domain] then
    return kumo.make_listener_domain {
      log_oob = 'LogThenDrop',
      log_arf = 'LogThenDrop',
    }
  end
  -- Octeth, logged in, may send to any domain. Nobody else may relay.
  if conn_meta:get_meta 'authz_id' == OCTETH_USER then
    return kumo.make_listener_domain {
      relay_to = true,
    }
  end
end)

kumo.on('smtp_server_message_received', function(msg)
  -- Refuse a message with bare line feeds (SMTP smuggling).
  local failed = msg:check_fix_conformance('NON_CANONICAL_LINE_ENDINGS', '')
  if failed then
    kumo.reject(552, string.format('5.6.0 %s', failed))
  end
  -- Tenant from X-Tenant, campaign from X-Campaign, both headers removed.
  queue_helper:apply(msg)
  -- Sign last, so nothing changes the message after the signature.
  dkim_signer(msg)
end)
```

Check the policy, then restart KumoMTA to load it:

```bash
/opt/kumomta/sbin/kumod --policy /opt/kumomta/etc/policy/init.lua --validate --user kumod
systemctl restart kumomta
```

The validation prints nothing and exits with status 0 when the policy and its TOML files load. Restart KumoMTA after every later change to them.

### The listeners and relaying

Octeth logs in on port 587, after STARTTLS. KumoMTA refuses `AUTH PLAIN` on an unencrypted connection, and the `get_listener_domain` handler lets only the `octeth` login send to other domains. Every other client may deliver only to the bounce domains: a relay attempt gets `550 5.7.1 relaying not permitted`, and a wrong password `535 5.7.8 AUTH invalid`. `relay_hosts` lists only the server itself, so no network address can relay without logging in.

Keep `relay_hosts` that short. KumoMTA logs a bounce message or complaint report only when it comes from a host outside `relay_hosts`.

### The log hook

The `policy-extras.log_hooks` helper creates the hook's own queue, `octeth.log_hook`, and never posts records about that queue back into the hook, so the hook cannot loop. The queue helper (`queues.toml`) must be the last `get_queue_config` handler, which is why the log hook is set up before it. If you add your own `get_queue_config` handler, return nothing for that queue:

```lua
kumo.on('get_queue_config', function(domain, tenant, campaign, routing_domain)
  if domain:find('%.log_hook$') then
    return
  end
  -- your own queue configuration
end)
```

What the hook does:

- **Record types.** It posts `Delivery`, `TransientFailure`, `Bounce`, `Expiration`, `AdminBounce`, `OOB` (a bounce message received after delivery) and `Feedback` (a complaint report). Octeth ignores the rest, such as `Reception`, so the filter leaves them out. See [KumoMTA Integration](./bounce-processing#kumomta-integration) for what Octeth does with each type.
- **Batches.** Up to 100 records per request. Keep `batch_size` at or below Octeth's `BOUNCE_WEBHOOK_FLUENTD_MAX_EVENTS` (default 1000): Octeth refuses a larger batch with HTTP 413 and queues nothing from it.
- **Retries.** Octeth answers HTTP 200 once every record is queued, and HTTP 503 when its queue is unavailable. A 503 or any other 5xx is retried, starting after a minute and backing off to every 20 minutes, so an outage on Octeth's side delays records without losing them. A 401 (wrong signature) or 413 is not retried. KumoMTA then logs a `Bounce` record in the `octeth.log_hook` queue, which Octeth ignores if it ever receives one, so no contact is bounced by it.
- **Attribution.** Octeth matches each record through its `sender`, the envelope sender Octeth wrote. The policy must never rewrite it.

## Step 6: Add the Delivery Server in Octeth

1. In Octeth's staff area, go to **Settings** > **Delivery servers** and create a delivery server, or edit an existing one.
2. Fill in the connection, see [Delivery Method Settings](./email-sending#delivery-method-settings):

| Field | Value |
|---|---|
| **SMTP host** | `mail.example.com` |
| **Port** | `587` |
| **Encryption** | **TLS (STARTTLS)** |
| **Authentication** | On |
| **Username** | `octeth` |
| **Password** | The value of `/opt/kumomta/etc/octeth/smtp-password` |
| **MTA type** | **KumoMTA** |
| **Pool** | Optional. A tenant name from `queues.toml`, such as `pool-a`, sent as `X-Tenant`. Leave it empty to use the `default` tenant |

3. On the **Domains** tab, set **Mail From Domain** to `bounce.example.com`, a domain listed in `BOUNCE_DOMAINS` whose MX points at KumoMTA. Leave **Use Sender Info as MFROM** off: with it on, the return path uses each sender's own domain, whose bounces never reach KumoMTA. The link and open tracking domains stay as for any delivery server, see [Domain Settings](./email-sending#domain-settings).
4. Copy the **Event webhook URL** the form shows under the connection fields into `/opt/kumomta/etc/octeth/events-url`, if you have not done so in Step 2.
5. Save, then [test the delivery server](./email-sending#testing-a-delivery-server).
6. Assign the server to the user groups that should send through KumoMTA, see [Delivery Server Assignment](./email-sending#delivery-server-assignment).

With MTA type **KumoMTA**, Octeth adds these headers to every message it sends through the server:

| Header | Value |
|---|---|
| `X-Tenant` | The **Pool** field, when set |
| `X-Campaign` | `u` and the user ID, a hyphen, then the send: `c` and the campaign ID, `a` and the autoresponder ID, `j` and the journey ID, or `g` and the user ID for an email gateway message. For example `u12-c345` |

The policy removes both before delivery. The same settings are available through the API, see [KumoMTA delivery servers](../../api-reference/deliveryservers#kumomta-delivery-servers).

To use several pools, add one delivery server per pool in Octeth, each with its own **Pool** value and a matching `[tenant]` entry in `queues.toml`, and assign them to different user groups.

## Step 7: Bounce Messages and Complaint Reports

Bounce messages that arrive after delivery and spam complaint reports reach Octeth through KumoMTA, because the bounce domain's MX points at it:

- **Bounce messages.** A receiving server that accepts a message and rejects it later sends a bounce message to the return path, on `bounce.example.com`. KumoMTA logs it as an `OOB` record and drops it.
- **Complaints.** Register an address on the bounce domain, such as `fbl@bounce.example.com`, with the feedback loop programs of the mailbox providers you send to, see [Registering for Feedback Loops](./complaint-processing#registering-for-feedback-loops). KumoMTA logs each report sent there as a `Feedback` record and drops it.

Octeth applies a bounce message or a complaint only when the return path it names carries a valid Octeth signature, so a forged report cannot bounce or suppress your contacts. A complaint suppresses the address only for the account that sent the message.

Use one route per bounce domain. If the bounce domain's MX stays with Octeth's own bounce mailbox, KumoMTA never sees these reports and Octeth processes them there instead. Do not run both: a report processed twice is counted twice.

## Step 8: Check It Works

Send a campaign to a small test list with an address you can read, then check each part of the loop.

**The message arrived without the routing headers.** Open the received message's source. It has no `X-Tenant` or `X-Campaign` header, exactly one `DKIM-Signature` with `d=` set to the From domain, and a `Return-Path` that starts with `bounce-` on `bounce.example.com`. KumoMTA adds its own `X-KumoRef` header, which it uses to match complaint reports.

**It went through the right pool.** KumoMTA's log record for the message names the tenant and campaign in its queue and the pool and IP it left from. Follow the log while you send:

```bash
/opt/kumomta/sbin/tailer --tail /var/log/kumomta
```

A `Delivery` record for campaign 345 of user 12 sent with Pool `pool-a` has `"queue":"u12-c345:pool-a@<recipient domain>"`, `"egress_pool":"pool-a"` and `"egress_source":"ip-2"`. A queue that starts with `default@` means the message carried no `X-Tenant` header.

**KumoMTA delivered its records to Octeth.** Each post to Octeth appears in the same log as a `Delivery` record in the `octeth.log_hook` queue, with Octeth's answer as its response, for example `200 OK: {"StatusCode":250,"StatusMsg":"Received 2 records, queued 2 events."}`. The `octeth.log_hook` queue should stay empty:

```bash
/opt/kumomta/sbin/kcli --endpoint http://127.0.0.1:8000 queue-summary
```

A count that keeps growing in the `octeth.log_hook` row means Octeth is refusing the requests, see [Troubleshooting](#troubleshooting).

**Octeth applied them.** The campaign report counts the delivery. Then send to an address that does not exist at a domain you control. Within a minute of the bounce, the contact shows as hard bounced and the address is on the suppression list with the source **Hard Bounced**. A complaint about a test message puts the address on the account's suppression list with the source **SPAM complaint**.

## Troubleshooting

### Octeth refuses the log hook's requests

Find the refused posts in KumoMTA's log: `Bounce` records in the `octeth.log_hook` queue, with Octeth's status code in the response.

- **HTTP 401.** The signature in `/opt/kumomta/etc/octeth/signature` does not match `BOUNCE_WEBHOOK_SECRET`, or the file has extra characters. Copy it again from the **Bounce processing** screen. Octeth counts each refused request in its bounce webhook health check and in `octeth_bounce_webhook_rejected_total`. The file is read when KumoMTA opens a connection to Octeth, so restart KumoMTA after you change it.
- **HTTP 413.** `batch_size` is larger than `BOUNCE_WEBHOOK_FLUENTD_MAX_EVENTS`. Lower it and restart KumoMTA.
- **HTTP 503.** Octeth could not queue the records, usually because RabbitMQ is down. KumoMTA retries on its own.
- **No connection.** The KumoMTA server cannot reach `octeth.example.com` on port 443, or the certificate is not valid for that name. The `octeth.log_hook` queue grows while this lasts.

### Octeth accepts the records but nothing changes

Octeth queues the records and applies them with the `oempro_mta_events_processor` worker. Check that it runs:

```bash
docker exec oempro_supervisor supervisorctl status oempro_mta_events_processor:*
```

A record is applied only when its `sender` is a return path Octeth wrote, with a valid signature. If none is applied, check that nothing in the KumoMTA policy rewrites the envelope sender, and that the delivery server's **Mail From Domain** is the bounce domain. Records Octeth could not read or apply are kept in the `mta.events.normalized.dlq` RabbitMQ queue for inspection.

### Octeth's send fails with a KumoMTA error

The campaign's failed recipients show KumoMTA's answer:

- **`tenant 'pool-b' specified by 'X-Tenant' header is not defined in your queue config`.** The delivery server's **Pool** has no `[tenant]` entry in `queues.toml`. Add it, or correct the Pool.
- **`535 5.7.8 AUTH invalid`.** The username is not `octeth` or the password does not match `/opt/kumomta/etc/octeth/smtp-password`.
- **`AUTH PLAIN requires an encrypted channel`.** The delivery server's **Encryption** is not **TLS (STARTTLS)**.
- **`550 5.7.1 relaying not permitted`.** Octeth did not log in. Turn **Authentication** on.
- **`421 4.3.0 technical difficulties`.** The policy failed while handling the message. `journalctl -u kumomta` shows the Lua error, for example a `dkim_data.toml` without a `headers` list or a missing key file.

### Bounce messages or complaints never arrive

KumoMTA logs them only for mail to a domain in `BOUNCE_DOMAINS` from a host outside `relay_hosts`. Check the MX record of the bounce domain, that port 25 is open from the internet, and that the domain in `BOUNCE_DOMAINS` matches the **Mail From Domain** exactly.

## Upgrading KumoMTA

Read KumoMTA's [changelog](https://docs.kumomta.com/changelog/) for every version between yours and the new one, then upgrade the package and restart the service as [Upgrading](https://docs.kumomta.com/userguide/installation/upgrading/) describes. Run the `--validate` command from Step 5 with the new version before you restart.

The policy on this page relies on these KumoMTA interfaces, so look for changes to them in the changelog: the `policy-extras.sources`, `policy-extras.queue`, `policy-extras.dkim_sign` and `policy-extras.log_hooks` helpers, `kumo.secrets.load`, the `smtp_server_auth_plain`, `get_listener_domain` and `smtp_server_message_received` events, `kumo.make_listener_domain` with `log_oob` and `log_arf`, and the log record fields `type`, `sender`, `recipient`, `response` and `feedback_report`, which Octeth reads.

## Related Features

- [Bounce Processing](./bounce-processing) explains how Octeth classifies and applies bounces, and what it does with each KumoMTA record type.
- [Complaint Processing](./complaint-processing) covers what happens when a recipient reports spam.
- [Email Sending](./email-sending) covers delivery servers and user group assignment.
- [SPF, DKIM, and DMARC](./spf-dkim-dmarc) covers the DNS records of your sender domains.
- [GreenArrow Engine Setup](./greenarrow) is the same guide for GreenArrow Engine.
