---
layout: doc
---

# Monitoring

Octeth system and infrastructure can be monitored by using Octeth's health check API endpoint and command tool.

### Health Check via CLI Tool

SSH to the server:

```bash
ssh root@203.0.113.10 -p 22
cd /opt/octeth/
```

Run the health check command:

```bash
/opt/octeth/cli/octeth.sh health:check
```

This should return "✓ Health check completed successfully (HTTP 200)" response with a detailed overview of the system health:

```
ℹ Using API endpoint: http://203.0.113.10/api/v1/system-health-check
ℹ Using API key: sk_xxxxxxxx... (truncated for security)

ℹ Checking system health...

✓ Health check completed successfully (HTTP 200)

System Health Status:

┌───────────────────────┬────────────────────────────────────┬────────────┐
│ Service               │ Status                             │ Time (ms)  │
├───────────────────────┼────────────────────────────────────┼────────────┤
│ MySQL                 │ ✓ OK                               │       0.21 │
│ Redis                 │ ✓ OK                               │       0.56 │
│ RabbitMQ              │ ✓ OK                               │      47.26 │
│ RabbitMQ Queues       │ ✓ OK                               │      10.22 │
│ ClickHouse            │ ✓ OK                               │       4.93 │
│ Session               │ ✓ OK                               │       0.25 │
│ System Container      │ ✓ OK                               │      29.98 │
│ Vector                │ ✓ OK                               │       0.69 │
│ Website Event Routing │ ✓ OK                               │        0.9 │
│ HAProxy               │ ✓ OK                               │      52.31 │
│ Cron                  │ ✓ OK                               │       0.09 │
│ Supervisor            │ ✓ OK                               │       3.99 │
│ Send Engine           │ ✓ OK                               │       1.33 │
│ Admin Frontend        │ ✓ OK                               │      31.52 │
│ User Frontend         │ ✓ OK                               │      36.74 │
│ File Permissions      │ ✓ OK                               │       0.22 │
├───────────────────────┼────────────────────────────────────┼────────────┤
│ Total                 │                                    │     221.28 │
└───────────────────────┴────────────────────────────────────┴────────────┘

Raw JSON response (for debugging):
{"Checks":{"MySQL":"OK","ClickHouse":"OK","RabbitMQ":"OK","RabbitMQ Queues":"OK","Redis":"OK","Session":"OK","SystemContainer":"OK","Vector":"OK","WebsiteEventRouting":"OK","Haproxy":"OK","Cron":"OK","Supervisor":"OK","SendEngine":"OK","AdminFrontend":"OK","UserFrontend":"OK","FilePermissions":"OK"}}

ℹ Health check completed
```

### Health Check, Monitoring and Alerts Programmatically

You can use Octeth's health check API endpoint for this purpose. [Cronitor](https://cronitor.io/), [Uptime Kuma](https://github.com/louislam/uptime-kuma), [Hyperping](https://hyperping.com/) or any similar uptime monitoring and alerting service can be used.

You will need to use Octeth's `/api/v1/system-health-check` API endpoint. You can learn more about API usage instructions [here](/v6.0.10/api-reference/system#check-system-health).

## Bulk SMS Prometheus Gauges <Badge type="tip" text="New in v6.0.0" />

The `prometheus` plugin exposes a `/metrics` endpoint in the Prometheus text format. With bulk SMS in use it publishes the gauges below, refreshed at scrape time.

::: warning A missing gauge is not a zero
Each family is only written when its query succeeds. If a query fails the gauge is left at its previous value and a warning goes to the log, rather than publishing a zero. This matters when you write alert rules: a zero here means the system measured zero, and a series that stops updating means the measurement failed. Alert on staleness as well as on value.
:::

| Gauge | What it counts |
|---|---|
| `oempro_sms_outbox_rows` | Rows waiting in the transactional event outbox |
| `oempro_sms_outbox_oldest_age_seconds` | Age of the oldest row in that outbox |
| `oempro_sms_rollup_dirty_keys{key_type}` | Rollup backlog, split into `campaign` and `subscriber` keys |
| `oempro_sms_campaign_queue_stuck_rows` | Queue rows released or sending longer than the stuck threshold |
| `oempro_sms_campaign_queue_stuck_threshold_seconds` | The threshold that count uses, so an alert does not have to guess it |
| `oempro_sms_inbound_problems_last_hour{kind}` | Inbound problems in the last hour: `failed`, `unattributed`, `unsubscribe_failed` |
| `oempro_sms_delivery_reports_exhausted_last_hour` | Delivery reports that ran out of match attempts in the last hour |
| `oempro_sms_campaign_queue_pmax_rows` | Rows in the campaign queue's catch-all `pMAX` partition |

### Reading three of these correctly

**The outbox has two gauges because one is not enough.** A steady small row count can mean a healthy pipeline draining as fast as it fills, or one row stuck since Tuesday with everything else flowing past it. Only the age separates them, so alert on `oempro_sms_outbox_oldest_age_seconds` rather than on the count.

**`oempro_sms_campaign_queue_stuck_rows` reads zero on a healthy system because the release worker repairs the condition it counts.** Its own sweep reclaims rows released longer ago than the threshold and returns them to the queue. So a sustained non-zero value does not mean some messages are slow: it means the sweep itself has stopped running or cannot keep up, which no other signal shows. Alert on it being non-zero for several consecutive scrapes, not on a single sample.

**`oempro_sms_campaign_queue_pmax_rows` must be zero.** `pMAX` is the catch-all partition above the last dated one. A row landing there means partition maintenance has not run far enough ahead, and retention can never drop that row's partition without taking `pMAX` with it. Any non-zero value is actionable immediately. On an install whose queue table is not partitioned the gauge is absent rather than zero, for the reason in the warning above.

`oempro_sms_inbound_problems_last_hour` is split by `kind` rather than summed because the three need different responses. `failed` is the worker erroring, `unattributed` is a reply that matched no contact, and `unsubscribe_failed` is an opt-out the system accepted and did not carry out, which is the one that carries compliance weight.

## Email Gateway Feedback Gauge <Badge type="tip" text="New in v6.0.1" />

`octeth_eg_feedback_last_event_age_seconds{event}` is the age in seconds of the newest MTA feedback event Octeth received for email gateway sends, refreshed at scrape time:

| `event` | Source |
|---|---|
| `delivered` | Delivery reports in the event store |
| `bounced` | Bounces in the event store |
| `complained` | Spam complaints in the event store |
| `bounce_webhook` | Bounces received on the bounce webhook (hourly accuracy) |

`-1` means no event of that kind is on record. The event store keeps 31 days. Like the other gauges, each source is written only when its query succeeds, so a failing query leaves the previous value in place and logs a warning. A useful rule is an age above a few hours for `delivered` or `bounced` while gateway traffic continues. The built-in monitor alert (configuration page, Email Gateway Queue Monitor) already combines the age with the send volume.

## Delivery Server Failover Metrics <Badge type="tip" text="New in v6.0.8" />

| Metric | Type | Meaning |
|---|---|---|
| `octeth_delivery_server_down{delivery_server_id}` | Gauge | `1` while the server is down, `0` while it is up. One series per delivery server, refreshed at scrape time |
| `octeth_delivery_server_connect_failures_total{delivery_server_id}` | Counter | Failed connections recorded by the Email Gateway and autoresponder workers |

## Bounce Webhook Refusals <Badge type="tip" text="New in v6.0.10" />

| Metric | Type | Meaning |
|---|---|---|
| `octeth_bounce_webhook_rejected_total{reason}` | Counter | Bounce POSTs to `/system/bounce_webhook` refused with HTTP 401 while `BOUNCE_WEBHOOK_AUTH_ENABLED` is on. `reason` is `missing` (no `X-Octeth-Signature` header), `mismatch` (wrong value) or `unconfigured` (no secret set) |

Any increase means a bounce sender's bounces are being dropped, so hard bounces are not suppressed. Alert on `increase(octeth_bounce_webhook_rejected_total[15m]) > 0`. The `BounceWebhookAuth` row of `./cli/octeth.sh health:check` reports the same refusals over the last hour.

## Access Logs <Badge type="tip" text="New in v6.0.10" />

Every access log Octeth ships now records the visitor's address, not the address of the proxy in front of the application.

**Apache.** Each application container writes its own access log:

| Container | Log file | Serves |
|---|---|---|
| `oempro_app` | `/var/log/apache2/access.log` | the classic user and admin areas, the API, tracking and public pages |
| `oempro_ui` | `/var/log/apache2/ui-access.log` | the new user interface |
| `oempro_system` | `/var/log/apache2/system-access.log` | `/system/` routes such as the bounce webhook |

The lines use Apache's standard combined format with two fields added at the end:

```
192.168.99.100 - - [02/Dec/2026:06:18:36 +0000] "GET /app/user/ HTTP/1.1" 200 233 "-" "Mozilla/5.0 ..." 203.0.113.9 "203.0.113.9, 192.168.99.104"
```

- The first field is always HAProxy (`192.168.99.100`), because every request reaches Apache through it.
- The second-to-last field is the visitor's address as Octeth resolved it, with the same trusted-proxy rules it uses everywhere else (`TRUSTED_PROXIES`, `TRUST_CLOUDFLARE_CONNECTING_IP`). A visitor cannot change it by sending its own `X-Forwarded-For` header. It is `-` for a request that never reached the application, such as a static image.
- The last field is the raw `X-Forwarded-For` header as received. Part of it can be supplied by the visitor, so do not rely on it alone.

**HAProxy.** HAProxy now writes an access log to the container's output. Read it with:

```bash
docker logs oempro_haproxy
```

For web traffic the first field of each line is the visitor's address, resolved with the same `TRUSTED_PROXIES` and `TRUST_CLOUDFLARE_CONNECTING_IP` rules as the application (HAProxy applies only IPv4 entries of `TRUSTED_PROXIES` and `INTERNAL_PROXY_NETWORKS`), followed by the connecting address and port, HAProxy's standard timing and status fields, the raw `X-Forwarded-For` header and the request line. HTTPS connections also log a TCP line whose first field is the connecting address. Docker keeps three files of 10 MB for this container, so on a busy install the HAProxy log covers a short window. Use the Apache logs for anything you need to keep.

::: warning Log parsers
If you feed the Apache access logs into a parser that expects the plain combined format with nothing after the user agent, update it for the two added fields before upgrading.
:::
