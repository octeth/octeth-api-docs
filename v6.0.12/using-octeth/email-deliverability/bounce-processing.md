---
layout: doc
---

# Bounce Processing

When you send an email to a recipient, the email may not always reach the destination inbox. The recipient's email address might be invalid, their mailbox could be full, or the receiving mail server might reject the message for another reason. When this happens, the receiving server sends a notification back — this notification is called a **bounce**. Bounce processing is the system that detects these failed deliveries, classifies them, and takes action to protect your sending reputation.

This article covers what bounces are, why they matter, how Octeth processes them, how to configure bounce handling, and how to integrate with third-party mail transfer agents (MTAs) like PowerMTA.

## Why Bounce Processing Matters

Your **sender reputation** is the single most important factor in email deliverability. Internet service providers (ISPs) and receiving mail servers track how many of your emails bounce. Repeatedly sending to invalid email addresses signals poor list hygiene and damages your reputation over time.

The consequences of ignoring bounces include:

- Lower inbox placement rates — more of your emails land in spam folders
- Increased rejections by receiving mail servers
- Potential blacklisting of your sending IP addresses or domains
- Reduced open and click rates across all campaigns

Bounce processing automatically removes invalid email addresses from your subscriber lists so you stop sending to them. This keeps your lists clean and protects your long-term sending reputation.

::: danger
If your bounce rate consistently exceeds 2–3%, receiving mail servers may begin rejecting your email outright. Set up bounce processing before sending any campaigns and monitor your bounce rates regularly.
:::

## Types of Bounces

Bounced emails fall into two categories based on the severity and permanence of the delivery failure.

### Hard Bounces (Permanent Failures)

A hard bounce means the delivery failure is permanent and there is no reason to attempt delivery again. Hard bounces return a `5.x.x` DSN (Delivery Status Notification) code as defined in [RFC 3463](https://datatracker.ietf.org/doc/html/rfc3463).

Common causes of hard bounces:

| Cause | Example |
|---|---|
| **Invalid email address** | The recipient address does not exist on the mail server. |
| **Invalid domain** | The recipient domain has no MX (mail exchange) DNS records. |
| **Account closed** | The recipient's mailbox has been permanently removed. |
| **Blacklisting** | The receiving server rejected the message due to sender reputation. |

::: warning
Hard bounced email addresses should be removed from your lists immediately. Octeth automatically suppresses hard bounced addresses to prevent further delivery attempts.
:::

### Soft Bounces (Temporary Failures)

A soft bounce means the delivery failed temporarily. The problem may resolve on its own, and a future delivery attempt could succeed. Soft bounces return a `4.x.x` DSN code.

Common causes of soft bounces:

| Cause | Example |
|---|---|
| **Mailbox full** | The recipient's mailbox has exceeded its storage quota. |
| **Server temporarily unavailable** | The receiving mail server is experiencing a temporary outage. |
| **Message too large** | The email exceeds the recipient server's size limit. |
| **Temporary DNS failure** | The domain's DNS records could not be resolved at that moment. |
| **Content or policy rejection** | The email was rejected by a spam or content filter. |

Octeth does not immediately suppress soft-bounced addresses because the issue may resolve. However, if the same address soft bounces repeatedly, Octeth escalates it to a hard bounce to protect your reputation.

## How Bounce Processing Works

Bounces occur through two different mechanisms depending on when the receiving mail server reports the failure.

### Synchronous Bounces

A synchronous bounce happens during the SMTP conversation between your sending server and the receiving server. When your MTA connects to deliver an email, the receiving server immediately responds with a rejection code. Your MTA knows right away that the delivery failed.

**Example flow:**

1. Your MTA connects to the recipient's mail server.
2. Your MTA sends the recipient address.
3. The receiving server responds: `550 5.1.1 User unknown`.
4. Your MTA records this as a synchronous bounce.

Synchronous bounces are the most common type and provide immediate feedback. They are processed through the **webhook integration** between your MTA and Octeth.

### Asynchronous Bounces

An asynchronous bounce happens after the receiving server initially accepts the email. The server returns a `2.x.x` success code during the SMTP conversation, but later sends a separate DSN email back to the sender address reporting the failure.

**Example flow:**

1. Your MTA connects to the recipient's mail server.
2. The receiving server accepts the email with `250 OK`.
3. Minutes or hours later, the receiving server discovers a problem (e.g., the internal mailbox does not exist).
4. The receiving server sends a DSN email to the return-path address.
5. Your MTA receives the DSN email and logs it as an asynchronous bounce.

Most modern MTAs like PowerMTA capture both synchronous and asynchronous bounces in their accounting logs. When you integrate your MTA with Octeth's bounce webhook, both bounce types are forwarded to Octeth for processing.

[[SCREENSHOT: Diagram showing synchronous bounce (immediate rejection during SMTP handshake) and asynchronous bounce (acceptance followed by a later DSN email)]]

## Soft-to-Hard Bounce Threshold

To prevent ongoing delivery attempts to consistently failing addresses, Octeth converts soft bounces to hard bounces when a threshold is reached. The default threshold is **3** — meaning if the same email address soft bounces three or more times, Octeth treats it as a hard bounce and suppresses the address.

You can adjust this threshold on the staff [Email delivery](/v6.0.12/new-user-interface/staff-email-delivery) screen (**Delivery > Email delivery**), **Bounces** section, in the **Soft bounces before a hard bounce** field.

::: tip
A threshold of 3 works well for most sending operations. Setting it lower (e.g., 1 or 2) is more aggressive and removes addresses faster. Setting it higher (e.g., 5 or more) gives addresses more chances but risks your reputation if addresses are genuinely invalid.
:::

## What Happens When a Bounce Is Processed

When Octeth detects a bounce — whether synchronous or asynchronous — it follows a multi-step process:

1. **Parse the bounce notification** — Extract the recipient email address, DSN code, and diagnostic message from the bounce report.
2. **Identify the subscriber** — Match the bounced address to a specific subscriber, subscriber list, campaign (or autoresponder), and user account.
3. **Classify the bounce** — Compare the diagnostic message against the bounce pattern database to determine whether it is a hard or soft bounce.
4. **Check the soft-to-hard threshold**: For soft bounces, check the subscriber's bounce history. If the count exceeds the threshold, escalate to hard bounce.
5. **Update the subscriber record** — Set the subscriber's bounce status to `Hard` or `Soft`.
6. **Add to suppression list** — For hard bounces, add the email address to the global suppression list to prevent future delivery.
7. **Update campaign statistics** — Increment the campaign's hard bounce or soft bounce counter.
8. **Log the activity** — Record the bounce in the subscriber's activity history and the system bounce statistics.

::: info
Hard bounced email addresses are automatically added to the global suppression list. Even if the same address is added to a new subscriber list in the future, Octeth checks the suppression list before sending and skips suppressed addresses. For more details, see the [Suppression Lists](./suppression-lists) article.
:::

## Bounce Pattern Matching

When Octeth receives a bounce notification, it needs to determine whether the bounce is hard or soft. It does this by scanning the DSN message text against a database of known patterns.

Octeth ships with over 600 built-in patterns that cover the most common bounce responses from major email providers. Each pattern is associated with a classification — either `Hard` or `Soft`.

**Examples of hard bounce patterns:**

| Pattern | Classification |
|---|---|
| `User unknown` | Hard |
| `No such user` | Hard |
| `mailbox unavailable` | Hard |
| `account closed` | Hard |
| `Recipient address rejected` | Hard |
| `550 5.1.1` | Hard |

**Examples of soft bounce patterns:**

| Pattern | Classification |
|---|---|
| `quota exceeded` | Soft |
| `mailbox is full` | Soft |
| `temporarily deferred` | Soft |
| `Connection timed out` | Soft |
| `Resources temporarily unavailable` | Soft |
| `Blocked by policy` | Soft |

### Managing Bounce Patterns

You can view and customize bounce patterns in **Admin Area** > **Bounce Processing** > **Patterns** tab.

Patterns use the format:

```
pattern text==>Hard
pattern text==>Soft
```

Each line contains a pattern on the left side, followed by `==>`, followed by the classification (`Hard` or `Soft`). One pattern per line.

**Example:**

```
User unknown==>Hard
No such user==>Hard
mailbox is full==>Soft
quota exceeded==>Soft
```

To add a custom pattern:

1. Navigate to **Admin Area** > **Bounce Processing**.
2. Click the **Patterns** tab.
3. Add your new pattern lines to the editor.
4. Click **Save**.

[[SCREENSHOT: Bounce Processing page showing the Patterns tab with the pattern editor containing multiple bounce patterns in the format pattern==>Hard or pattern==>Soft]]

::: tip
If you notice bounces being classified incorrectly or new bounce responses from specific email providers not being detected, add custom patterns to improve classification accuracy.
:::

## Setting Up Bounce Processing

Octeth processes bounces through a **webhook endpoint** that receives bounce data from your MTA (mail transfer agent). Your MTA captures both synchronous and asynchronous bounces during email delivery and forwards them to Octeth via HTTP POST requests.

The webhook endpoint URL is:

```
https://<your-octeth-domain>/system/bounce_webhook
```

The setup involves two parts:

1. **Configure your MTA** to log bounce events to accounting files or event hooks.
2. **Forward bounce data** from your MTA to Octeth's webhook endpoint using a log-forwarding tool like Logstash or Fluentd.

The integration method depends on which MTA you are using. See the [Integrating with Third-Party MTAs](#integrating-with-third-party-mtas) section below for detailed setup instructions.

The campaign return path signature described under [MTA Event Endpoint](#mta-event-endpoint) is checked on every bounce path, not only that endpoint. A bounce email delivered to the bounce domain or read from a POP3 bounce mailbox, a manual bounce line and an Amazon SES notification change a contact, list or campaign only when their `bounce-…` return path carries a valid signature. Return paths of mail sent before v6.0.11 carry none. They are applied for bounces and deliveries, never for complaints, only for the first 30 days after the upgrade (`VERP_LEGACY_WINDOW_DAYS`), and a hard bounce matched only by such a return path updates the contact and the campaign counts without adding the address to the system-wide suppression list. After those 30 days they are ignored. From v6.0.11 an Amazon SES `Transient` bounce is recorded as a soft bounce. Before, every Amazon SES bounce was recorded as hard. A bounce email that carries no valid campaign return path no longer adds the first address found in its body to the suppression list. Octeth logs such a message and removes it from the spool. An Amazon SES notification is applied only when its SNS signature verifies, see [Complaint Processing](./complaint-processing#third-party-email-service-webhooks).

## Monitoring Bounce Processing

The **Admin Area** > **Bounce Processing** page provides several tools for monitoring bounce activity.

### MTA Feedback Freshness <Badge type="tip" text="New in v6.0.1" />

Below the summary metrics, the **Email gateway MTA feedback, newest event** box shows how long ago Octeth last received each kind of feedback for email gateway sends:

- **Delivered**: the newest delivery report from your MTA.
- **Bounced**: the newest bounce reported through MTA accounting.
- **Spam complaint**: the newest complaint. Complaints are rare, so an old value here is normal.
- **Bounce webhook**: the newest bounce received on the bounce webhook. The webhook keeps hourly counters, so this value is accurate to the hour.

An age that keeps growing while your email gateway is still sending means the feedback pipeline is broken somewhere between your MTA and Octeth. Check the MTA accounting post, the `process_pmta_log_file` API command, the bounce webhook authentication, the `emailgateway_events` worker and ClickHouse.

**None on record** means Octeth holds no event of that kind. Delivery, bounce and complaint events are kept for 31 days. On an install whose MTA does not report back, every row reads **None on record**, and that is expected. **Event store unavailable** means Octeth could not read the event store when the page loaded.

To be alerted instead of having to look, see the MTA feedback silence settings of the Email Gateway Queue Monitor on the configuration page, and the `octeth_eg_feedback_last_event_age_seconds` gauge below.

### Statistics Tab

The **Statistics** tab shows a summary of bounce processing activity over the last 30 days. A chart displays daily bounce volume and connection counts, giving you a quick overview of bounce trends.

[[SCREENSHOT: Bounce Processing Statistics tab showing the 30-day activity chart with daily bounce volume]]

### Webhooks Tab

The **Webhooks** tab shows bounce statistics from the webhook integration with your MTA:

- **Hard Bounces** — Total hard bounces received via webhook.
- **Soft Bounces** — Total soft bounces received via webhook.
- **Unidentified** — Bounces that could not be classified.

A 30-day chart breaks down webhook bounce volume by type. This tab also shows the webhook URL and signature for MTA integrations. The PowerMTA card points to the delivery server: a PowerMTA delivery server's setup panel holds the event URL, the accounting directives and the bounce and relay domain files. The Logstash recipe is no longer shown on the screen. <Badge type="warning" text="Changed in v6.0.11" /> The tab also shows the GreenArrow event destination for `greenarrow.conf`, with the URL token hidden until you reveal it.

[[SCREENSHOT: Bounce Processing Webhooks tab showing the 30-day bounce webhook chart with hard bounces, soft bounces, and unidentified bounces]]

### Patterns Tab

The **Patterns** tab provides an editor for managing bounce pattern rules. See the [Bounce Pattern Matching](#bounce-pattern-matching) section for details on how patterns work and how to customize them.

### Process Tab

The **Process** tab provides a manual bounce processing interface. You can submit bounce, complaint, or opt-out records directly, one per line, in this format:

```
bounce,bounce-id@example.com,Hard
bounce,bounce-id@example.com,Soft
complaint,user@example.com
optout,unsubscribe-token
```

This is useful for manually processing bounces from external sources that are not connected through the webhook integration.

A `bounce` line must name the full return path Octeth wrote, including its last signature segment. A line whose signature does not match is not applied.

[[SCREENSHOT: Bounce Processing Process tab showing the manual processing text area with example input format]]

## Integrating with Third-Party MTAs

When using an external MTA (mail transfer agent) to deliver your emails, you need to configure the MTA to report bounce information back to Octeth. This section covers integration with popular MTAs.

### MTA Event Endpoint <Badge type="tip" text="New in v6.0.11" />

Octeth accepts delivery feedback from PowerMTA, KumoMTA and GreenArrow Engine on one endpoint, and applies it to every kind of message: campaigns, autoresponders, journeys and email gateway sends.

```
POST https://{host}/system/mta_events/{source}
```

`{source}` is `pmta`, `kumomta` or `greenarrow`. The body is one JSON object (one event record) or a JSON array of records in the MTA's own format.

- **Authentication.** Every request must carry the `X-Octeth-Signature` header with the bounce webhook secret (`BOUNCE_WEBHOOK_SECRET`, shown on the staff Bounce processing screen). This endpoint always requires it, whatever `BOUNCE_WEBHOOK_AUTH_ENABLED` says. A missing or wrong value gets HTTP 401 and is counted like a refused bounce POST. GreenArrow Engine cannot add a header, so it uses a token in the URL instead, see [GreenArrow Engine Integration](#greenarrow-engine-integration).
- **Batch size.** A request may hold up to `BOUNCE_WEBHOOK_FLUENTD_MAX_EVENTS` records (default 1000). Above that the endpoint answers HTTP 413 and queues nothing.
- **Responses.** HTTP 200 once every event is queued. HTTP 503 when the queue is unavailable: retry the request. HTTP 400 when the body is not JSON. HTTP 404 for an unknown source.
- **Retries are safe.** A retried request does not apply an event twice.

| Event | PowerMTA record | KumoMTA record | GreenArrow event | What Octeth does |
|---|---|---|---|---|
| Delivered | `d` | `Delivery` | `delivery_attempt` with status `success` | Counts the message as delivered (campaign and autoresponder Delivered, sender domain counter). For gateway messages it also records a `delivered` event and sends the delivery webhook. |
| Deferred | `t`, `tq` | `TransientFailure` | `delivery_attempt` with status `deferral` | Records a `deferred` event for gateway messages. Nothing is suppressed. |
| Bounced | `b`, `rb` | `Bounce`, `Expiration`, `AdminBounce`, `OOB` | `bounce_all` | Hard bounces suppress the recipient. Soft and policy bounces are counted and not suppressed. |
| Complained | `f` | `Feedback` | `scomp` | Suppresses the recipient, records the complaint and, for gateway messages, a `complained` event. |

Octeth decides whether a bounce is hard from the enhanced status code (for example `5.1.1` is hard, `5.2.2` mailbox full is soft, `5.7.1` policy is a block and is not suppressed). When the code says only `5.0.0` or is missing, it uses the MTA's own category: PowerMTA `bounceCat`, KumoMTA `bounce_classification`, GreenArrow `bounce_type`.

Octeth matches each event to its message through the return path it sets on every send (`eg-…` for gateway messages, `bounce-…` for campaigns and autoresponders). From v6.0.11 the campaign return path ends in a signature segment, and an event whose `bounce-…` return path has a wrong signature is ignored. Mail sent before the upgrade carries no signature. For 30 days after the upgrade (`VERP_LEGACY_WINDOW_DAYS` in `.oempro_env`) its bounces, deferrals and deliveries are still applied when the MTA reports them through the envelope sender, and a hard bounce among them updates the contact and the campaign counts but does not add the address to the system-wide suppression list. A real bad address is suppressed the next time it bounces on signed mail. Its complaints are always ignored, and after the 30 days all of its events are ignored. A delayed soft bounce of such mail that arrives later is dropped. Events for messages Octeth did not send are ignored. Keep the MTA reporting the envelope sender (PowerMTA `orig`, KumoMTA `sender`), because Octeth reads it before any header. A KumoMTA complaint report that does not name the original recipient is ignored.

The gateway prefix is matched in lower case only. A return path starting with `EG-` or any other mixed case is neither a gateway nor a campaign return path, and its events are ignored. A remote bounce (a PowerMTA `rb` accounting record or a KumoMTA `OOB` record) is applied only when its campaign return path carries a valid signature, because its envelope sender comes from the bounce message, not from Octeth. The same signature check applies to records posted to the `process_pmta_log_file` API command: a record whose `bounce-…` originator has a wrong signature, or no signature on a complaint or remote bounce, is reported under `FailedEvents` and not applied.

Octeth derives the signature key from `OEMPRO_PASSWORD_SALT`. When that value is empty, Octeth sends campaign return paths without a signature, applies no campaign bounce, delivery or complaint from any bounce path, and logs an error. Set `OEMPRO_PASSWORD_SALT` in `.oempro_env` before upgrading if it is empty.

A bounce or complaint is applied only when its recipient is an address the matched message was sent to, and a complaint suppresses the address only for the account that sent the message. Octeth removes `X-Octeth-Token` and `X-GreenArrow-Click-Tracking-ID` headers from every message it sends, so a sender cannot set them.

From v6.0.11 the campaign and autoresponder return path has the form `bounce-b2-<six IDs>-<signature>@<bounce domain>`: the marker `b2`, six IDs in lower-case base 36 (digits and the letters a to z), and a signature of ten hexadecimal characters, all separated by hyphens. The local part is at most 62 characters, within the 64 that SMTP allows. If an MTA or log parser matches the campaign return path with a fixed pattern of six numbers, change it to accept letters as well as digits, or match `bounce-` followed by any run of letters, digits and hyphens. Octeth still reads mail sent in the earlier formats.

Do not send the same records to this endpoint and to `/system/bounce_webhook` or `process_pmta_log_file`: each path applies them, so bounces and delivered counts would be recorded twice.

The `oempro_mta_events_processor` worker applies the queued events. Events it cannot read or apply are kept in the `mta.events.normalized.dlq` RabbitMQ queue for inspection.

### GreenArrow Engine Integration <Badge type="tip" text="New in v6.0.11" />

GreenArrow Engine reports deliveries, deferrals, bounces and complaints through its Event Notification System, which posts JSON events to a URL. GreenArrow cannot sign a request or add a header, so it authenticates with a secret token at the end of the URL instead of `X-Octeth-Signature`:

```
POST https://{host}/system/mta_events/greenarrow/{token}
```

`{token}` is `MTA_EVENTS_URL_TOKEN` in `.oempro_env`. A fresh install and the upgrade to v6.0.11 generate it. The staff **Bounce processing** screen, Webhooks tab, shows the ready-to-paste GreenArrow configuration and reveals the token on request (every reveal is recorded in the staff audit log). The URL token works for the `greenarrow` source only. PowerMTA and KumoMTA keep the signature header.

::: warning The event feed is the only bounce source for a GreenArrow server
GreenArrow writes its own return path and processes bounces and complaints itself. A rejection during the SMTP session is reported only as an event. So for mail sent through GreenArrow, Octeth's bounce mailbox sees nothing, and without this event feed no bounce or complaint is ever suppressed.
:::

#### Setting up GreenArrow

[GreenArrow Engine Setup](./greenarrow) takes you through the whole setup: the Mail Class for Octeth's mail, the bounce and complaint mailboxes, the `event_delivery_destination` block for `greenarrow.conf` with what each of its settings does, and the GreenArrow delivery server in Octeth.

Octeth sets `X-GreenArrow-Click-Tracking-ID` on mail it sends through a delivery server of MTA type GreenArrow, and GreenArrow returns that value as `click_tracking_id` on every event. It carries the same signed token as Octeth's own return path, so each event maps back to the campaign or autoresponder, list and subscriber, or to the email gateway message. GreenArrow's own return path (the `sender` it reports) is never used. An event without a valid `click_tracking_id` is ignored and nothing is suppressed for it, so a GreenArrow server shared with other software cannot suppress Octeth subscribers.

#### How each failure is counted once

GreenArrow reports a failure twice: as a `delivery_attempt` with status `failure` (or `failure_toolong` when a deferred message expires) and as a `bounce_all` event, with `synchronous` set when the receiver refused the message during the SMTP session or GreenArrow gave up. Octeth applies the `bounce_all` event and ignores the failed `delivery_attempt`, so every failure is counted once.

#### Rotating the token

1. Copy the current value of `MTA_EVENTS_URL_TOKEN` to `MTA_EVENTS_URL_TOKEN_PREVIOUS`.
2. Set `MTA_EVENTS_URL_TOKEN` to a new random value, for example `openssl rand -hex 32`.
3. Recreate the containers: `./cli/octeth.sh docker:up`. Both tokens are accepted now.
4. Update `event_delivery_url` on every GreenArrow server and reload its configuration.
5. Clear `MTA_EVENTS_URL_TOKEN_PREVIOUS` and recreate the containers again.

A request with a wrong or missing token gets HTTP 401 and is counted like a refused bounce POST, so the health check and `octeth_bounce_webhook_rejected_total` show a server still on the old token.

Octeth's own HAProxy and Apache access logs replace the token with `REDACTED`. Logs Octeth does not control can still record the full URL: GreenArrow's, and a CDN's or load balancer's in front of Octeth. Rotate the token if one of them leaks.

Operators who want mutual TLS can add it at their own proxy in front of Octeth with GreenArrow's `event_delivery_client_certificate_file`. Octeth does not check client certificates itself.

### KumoMTA Integration <Badge type="tip" text="New in v6.0.11" />

KumoMTA writes one JSON log record for every delivery, deferral, bounce and complaint. A log hook in its policy posts those records to Octeth's [MTA event endpoint](#mta-event-endpoint), signed with `X-Octeth-Signature`:

```
POST https://{host}/system/mta_events/kumomta
```

| KumoMTA record | What it means | Octeth event |
|---|---|---|
| `Delivery` | The receiving server accepted the message. | Delivered |
| `TransientFailure` | A temporary failure. KumoMTA retries. | Deferred |
| `Bounce` | The receiving server refused the message during the SMTP session. | Bounced |
| `Expiration` | The message stayed in the queue longer than its `max_age`. Reported as a soft bounce (`5.4.7`), so the address is not suppressed. | Bounced |
| `AdminBounce` | An operator removed the message from the queue. | Bounced |
| `OOB` | A bounce message (DSN) arrived after the receiving server had accepted the message. | Bounced |
| `Feedback` | A feedback loop (ARF) complaint report. Octeth suppresses the report's original recipient, never the mailbox the report was sent to. | Complained |

Other record types (`Reception`, `Rejection` and the rest) are ignored, so filter them out in the policy to save traffic.

#### Setting up KumoMTA

[KumoMTA Setup](./kumomta) takes you through the whole setup: the tenants and pools that `X-Tenant` selects, DKIM signing, the log hook that posts these records to Octeth with what each of its settings does, the bounce domain, and the KumoMTA delivery server in Octeth. The log hook there is the reference copy.

In short: the log hook reads the URL and the signature from files on the KumoMTA server, posts up to 100 records per request, and retries when Octeth answers with a 5xx status. Keep its `batch_size` at or below `BOUNCE_WEBHOOK_FLUENTD_MAX_EVENTS` (default 1000), or Octeth refuses every batch with HTTP 413. KumoMTA must not rewrite the envelope sender: Octeth matches every record to its message through it. A failed post is recorded by KumoMTA as a `Bounce` record in the hook's own `octeth.log_hook` queue. Octeth ignores records from any `.log_hook` queue, so such a record never bounces a subscriber even if it reaches Octeth some other way.

#### Bounce messages and complaint reports

A bounce message that arrives after delivery (an `OOB` record) and a complaint report (a `Feedback` record) reach Octeth only when KumoMTA receives them, so point the MX record of your bounce domain (the domain of Octeth's return path) at the KumoMTA host and make it a listener domain that logs both. See [Bounce Messages and Complaint Reports](./kumomta#step-7-bounce-messages-and-complaint-reports) in the setup article.

Both records are matched through the original message's return path, which KumoMTA reads from the report: the envelope sender of an `OOB` record, and the original envelope sender of a `Feedback` record. Because the report's sender writes that return path, an `OOB` bounce or a complaint about a campaign is applied only when its return path carries a valid signature, so mail sent before v6.0.11 gets neither. KumoMTA names the complaint's original recipient `original_rcpto_to`; Octeth also reads `original_rcpt_to` and `supplemental_trace.recipient`. A complaint report that names no original recipient is ignored.

If the bounce domain's MX stays with Octeth's own bounce mailbox, out-of-band bounces and complaints keep arriving there instead. Use one route per domain: a report processed both ways is counted twice.

KumoMTA's `bounce_classification` is `Uncategorized` unless KumoMTA has a bounce classifier configured, as the policy in [KumoMTA Setup](./kumomta) does. Octeth decides hard or soft from the enhanced status code first, and uses the classification only when the code does not say.

### PowerMTA Integration

[PowerMTA](https://www.sparkpost.com/powermta/) writes an accounting record for every delivery, deferral, bounce, remote bounce and feedback loop report. <Badge type="tip" text="New in v6.0.11" /> A forwarder on the PowerMTA server posts those records to Octeth's [MTA event endpoint](#mta-event-endpoint), signed with `X-Octeth-Signature`:

```
POST https://{host}/system/mta_events/pmta
```

| PowerMTA record | What it means | Octeth event |
|---|---|---|
| `d` | The receiving server accepted the message. | Delivered |
| `t` | A temporary failure. PowerMTA retries. | Deferred |
| `b` | The message bounced: the receiving server refused it, or PowerMTA gave up. | Bounced |
| `rb` | A bounce message that arrived after the receiving server had accepted the message. PowerMTA writes it only when it has a `<bounce-processor>`. | Bounced |
| `f` | A feedback loop (complaint) report. PowerMTA writes it only when it has a `<feedback-loop-processor>`. | Complained |

Octeth also reads `tq` records as deferrals, but they name no recipient, so the accounting block Octeth prints does not write them. Other record types are ignored.

#### Setting up PowerMTA

[PowerMTA Setup](./powermta) takes you through the whole setup: the SMTP user and source with `process-x-virtual-mta yes` and `process-x-job yes`, virtual MTAs and pools, DKIM signing, the accounting file, what the forwarder must do, the bounce and relay domain files, the PowerMTA delivery server in Octeth and the management API that shows PowerMTA's queue to staff. A PowerMTA delivery server's setup panel, on the Create page and the Edit page's Connection tab, shows the event URL, the accounting directives, the Vector configuration and the commands that fetch the bounce and relay domain files.

The setup panel also shows a ready-made [Vector](https://vector.dev/) configuration that forwards the accounting file to the event URL. <Badge type="tip" text="New in v6.0.11" /> The same file ships as `_dockerfiles/examples/vector-powermta.yaml`. Any other log shipper that reads the accounting file and posts each record as a JSON object keyed by the accounting field names, with the signature header, also works.

#### Legacy: the Logstash pipeline

Installs set up before v6.0.11 may run the Logstash pipeline below, which posts PowerMTA bounces to `/system/bounce_webhook?type=pmta`, and a shipper that posts `f` records to the `process_pmta_log_file` API command (see [Complaint Processing](./complaint-processing#powermta-integration)). Both keep working. The Logstash pipeline records bounces only: no deliveries, deferrals or complaints.

Both routes are deprecated. <Badge type="warning" text="Changed in v6.0.11" /> They keep accepting records, and Octeth logs a warning naming the replacement at most once an hour for each route that receives records: `/system/bounce_webhook?type=pmta`, `/system/bounce_webhook?type=fluentd` and `process_pmta_log_file`. Move to the Vector configuration of [PowerMTA Setup](./powermta#step-6-forward-the-accounting-records-to-octeth) and stop the old route at the same time.

Run one forwarder per PowerMTA server. Each route applies what it receives, so running Logstash or the `process_pmta_log_file` shipper next to the event forwarder counts every bounce or complaint twice. Stop them when the forwarder starts.

#### Step 1: Configure PowerMTA Accounting Files

Edit your PowerMTA configuration file (typically `/etc/pmta/config`) and add the following accounting file directives:

```
<acct-file /var/log/pmta/bounces.csv>
    move-interval 1h
    move-to /var/log/pmta/accounting/bounces/
    records b, rb
    record-fields b timeQueued,timeLogged,orig,rcpt,bounceCat,dsnStatus,dsnAction,dsnDiag,dsnMta,jobId,vmta,header_X-FBLId
    record-fields rb timeLogged,orig,rcpt,bounceCat,dsnStatus,dsnAction,dsnDiag,dsnMta,header_X-FBLId
    world-readable yes
</acct-file>

<acct-file /var/log/pmta/fbl.csv>
    move-interval 24h
    move-to /var/log/pmta/accounting/fbl/
    records feedback-loop
    record-fields f timeLogged,format,header_To,header_Return-Path,reportedDomain,header_X-FBLId
    world-readable yes
</acct-file>
```

This tells PowerMTA to log:

- **`b` records** — Synchronous bounces with full details including DSN status and bounce category.
- **`rb` records** — Asynchronous bounces reported back by receiving servers.
- **`f` records** — Feedback loop (complaint) reports from ISPs. These do not go to the bounce webhook. See [Complaint Processing](./complaint-processing#powermta-integration).

Reload your PowerMTA configuration to apply the changes:

```bash
pmta reload
```

#### Step 2: Install and Configure Logstash

Install [Logstash](https://www.elastic.co/logstash) on your PowerMTA server. Logstash monitors the PowerMTA accounting files and forwards bounce events to Octeth's webhook endpoint in real time.

Create a Logstash pipeline configuration file (e.g., `/etc/logstash/conf.d/pmta-bounces.conf`) with the following content:

```
####################################
## PowerMTA Logstash Configuration
##
## Octeth, Inc.
##
####################################

# ------------------
# Input
# ------------------
input {
    file {
        type => "pmta"
        tags => "pmta"
        mode => "tail"
        sincedb_path => "/var/log/logstash/sincedb_pmta_logs.db"
        sincedb_write_interval => 5
        ignore_older => 0
        path => [ "/var/log/pmta/bounces.csv" ]
    }
}

# ------------------
# Filter
# ------------------
filter {
    # High level filtering
    if [type] == "pmta" {
        if ([message] =~ "^(d),") {
            drop {}
        } else if ([message] =~ "^(b),") {
            csv {
                source => "message"
                columns => [
                    "logType", "timeQueued", "timeLogged", "orig",
                    "rcpt", "bounceCat", "dsnStatus", "dsnAction",
                    "dsnDiag", "dsnMta", "jobId", "vmta",
                    "header_X-FBLId"
                ]
                separator => ","
                add_tag => [ "pmta_sync_bounce" ]
                skip_empty_columns => true
            }
        } else if ([message] =~ "^(rb),") {
            csv {
                source => "message"
                columns => [
                    "logType", "timeLogged", "orig", "rcpt",
                    "bounceCat", "dsnStatus", "dsnAction",
                    "dsnDiag", "dsnMta", "header_X-FBLId"
                ]
                separator => ","
                add_tag => [ "pmta_async_bounce" ]
                skip_empty_columns => true
            }
        } else if ([message] =~ "^(f),") {
            # Complaints must not reach the bounce webhook, which registers every row as a bounce.
            drop {}
        } else if ([message] =~ "^(t),") {
            drop {}
        } else if ([message] =~ "^(tq),") {
            drop {}
        }
    } else {
        drop {}
    }
}

# ------------------
# Output
# ------------------
output {
    http {
        url => "https://octeth.example.com/system/bounce_webhook?type=pmta"
        http_method => "post"
    }
}
```

::: warning
Replace `octeth.example.com` in the output URL with your actual Octeth server domain. The URL must be reachable from your PowerMTA server over HTTPS.
:::

#### Step 3: Start Logstash

Start the Logstash service:

```bash
systemctl start logstash
```

Logstash will begin monitoring the PowerMTA accounting files and forwarding bounce events to Octeth. Each time PowerMTA logs a bounce, Logstash parses the CSV entry, extracts the bounce details, and sends them to Octeth's bounce webhook.

#### How the PowerMTA Data Flow Works

The data flow of the legacy Logstash pipeline:

1. **Email is sent** — PowerMTA delivers the email to the recipient's mail server.
2. **Bounce occurs** — The recipient server rejects the email (sync bounce) or sends a DSN email later (async bounce).
3. **PowerMTA logs the event** — The bounce is written to `/var/log/pmta/bounces.csv` with the record type, recipient address, DSN status, and bounce category.
4. **Logstash detects the new log entry** — Logstash tails the accounting file in real time.
5. **Logstash sends to Octeth** — The parsed bounce data is POSTed to the Octeth bounce webhook endpoint.
6. **Octeth processes the bounce** — The webhook handler registers the bounce through the internal API, updates the subscriber status, and records statistics.

PowerMTA uses the following record types in its accounting files:

| Record Type | Description |
|---|---|
| `b` | Synchronous bounce — delivery rejected during the SMTP conversation. |
| `rb` | Asynchronous bounce — DSN email received after initial acceptance. |
| `d` | Delivered — email was successfully delivered (ignored by Logstash). |
| `f` | Feedback loop — ISP complaint report (dropped by Logstash, see [Complaint Processing](./complaint-processing#powermta-integration)). |
| `t` | Transient — temporary status (ignored by Logstash). |
| `tq` | Transient queue — temporary queue status (ignored by Logstash). |

### Integrating with Other MTAs

If you use an MTA other than PowerMTA, you can integrate with Octeth's bounce webhook using the same general approach:

1. **Configure your MTA to log bounce events** — Most MTAs support bounce logging to files, databases, or event hooks.
2. **Forward bounce data to Octeth's webhook** — Send an HTTP POST request to `https://<your-octeth-domain>/system/bounce_webhook?type=pmta` with the bounce details.

The webhook endpoint accepts the following parameters:

| Parameter | Description |
|---|---|
| `type` | Data source type. Use `pmta` for direct bounce submissions. |
| `orig` | The original sender (return-path/MFROM) email address. |
| `rcpt` | The recipient email address that bounced. |
| `bounceCat` | The bounce category from your MTA (e.g., `bad-mailbox`, `inactive-mailbox`, `bad-domain`). |
| `dsnStatus` | The DSN status code (e.g., `5.1.1`, `4.2.2`). |
| `dsnAction` | The DSN action (e.g., `failed`, `transient`). |
| `logType` | The log type (`b` for sync bounce, `rb` for async bounce). |
| `timeLogged` | Timestamp when the bounce was logged. |
| `timeQueued` | Timestamp when the original email was queued (sync bounces only). |

**Example HTTP request:**

```bash
curl -X POST "https://octeth.example.com/system/bounce_webhook?type=pmta" \
  -d "orig=bounce-123@bounces.example.com" \
  -d "rcpt=invalid-user@example.org" \
  -d "bounceCat=bad-mailbox" \
  -d "dsnStatus=5.1.1" \
  -d "dsnAction=failed" \
  -d "logType=b" \
  -d "timeLogged=2026-01-15 10:30:00"
```

::: tip
You can use any log-forwarding tool to send bounce data to Octeth — not just Logstash. Tools like [Fluentd](https://www.fluentd.org/), [Filebeat](https://www.elastic.co/beats/filebeat), or a custom script can monitor your MTA's bounce logs and POST the data to the webhook endpoint.
:::

### Sending Batches with `type=fluentd`

Octeth also accepts batches of PowerMTA accounting records at `https://<your-octeth-domain>/system/bounce_webhook?type=fluentd`. Send the records as a JSON array in the request body. The batch is queued through RabbitMQ and processed asynchronously. Only email gateway records (return path starting with `eg-`) are queued.

Send at most 1,000 records per request, the default value of [`BOUNCE_WEBHOOK_FLUENTD_MAX_EVENTS`](/v6.0.12/getting-started/octeth-configuration). The webhook answers:

| Response | Meaning |
|---|---|
| HTTP `200` (`StatusCode 250`) | Every eligible record in the request was queued. |
| HTTP `413` | The request has more records than `BOUNCE_WEBHOOK_FLUENTD_MAX_EVENTS`. Nothing from it was queued. Reduce the sender's batch size. |
| HTTP `503` | The records could not be queued. Retry the request. |
| HTTP `401` | The `X-Octeth-Signature` header is missing or wrong while bounce webhook authentication is enabled. |

The following [Vector](https://vector.dev/) `http` sink sends PowerMTA accounting records parsed by an upstream source named `pmta_accounting`. Include the `X-Octeth-Signature` header only when bounce webhook authentication is enabled. The admin **Bounce Processing** page shows the current secret.

```toml
[sinks.octeth_bounce_webhook]
type = "http"
inputs = ["pmta_accounting"]
uri = "https://octeth.example.com/system/bounce_webhook?type=fluentd"
method = "post"
encoding.codec = "json"
batch.max_events = 1000          # must not exceed BOUNCE_WEBHOOK_FLUENTD_MAX_EVENTS
request.headers.X-Octeth-Signature = "your-bounce-webhook-secret"
request.retry_attempts = 10      # 503 means the records were not queued; retry
```

For Fluentd, set `chunk_limit_records 1000` in the output's buffer section. For Logstash, keep `pipeline.batch.size` at or below the limit.

::: warning
Vector's default batch has no event limit and can carry several thousand records, so leaving `batch.max_events` unset makes large batches fail with HTTP `413`. A retry after a `503` can queue some records twice, because records queued before the failure are not yet deduplicated.
:::

## Administrator Email Delivery Settings

Several bounce-related settings are in the **Bounces** section of the staff [Email delivery](/v6.0.12/new-user-interface/staff-email-delivery) screen (**Delivery > Email delivery**):

| Setting | Description |
|---|---|
| **Bounce domain** | The domain used as the fallback bounce address in email headers. This should match your primary Mail From domain. |
| **Soft bounces before a hard bounce** | The number of soft bounces before an address is escalated to hard bounce. Default: `3`. |
| **Forward postmaster mail to** | An optional email address where email to `abuse@`, `postmaster@` and `root@` of your sender domains is forwarded. |
| **Failure notifications** | When enabled, Octeth sends notification emails to the administrator when unrecognized bounce patterns are detected. This helps you identify new patterns to add. |

The same section holds the **Bounce mailbox**, the IMAP mailbox Octeth reads delivery reports from. Its password is never shown: leave it blank to keep the stored one while the host stays the same.

[[SCREENSHOT: Staff Email delivery screen, Bounces section, showing the bounce domain, the soft bounce threshold and the bounce mailbox]]

## Tips and Best Practices

::: tip Monitor Your Bounce Rate After Every Campaign
Check your campaign reports for the hard bounce and soft bounce counts. A hard bounce rate above 2% on a single campaign suggests list quality issues. Investigate where those addresses came from and consider implementing double opt-in for future subscriptions.
:::

::: tip Use Double Opt-In to Prevent Bounces
Double opt-in confirmation requires subscribers to verify their email address before being added to your list. This eliminates typos, fake addresses, and invalid domains from ever entering your list — dramatically reducing bounce rates.
:::

::: tip Review Bounce Webhook Statistics Regularly
Check the **Webhooks** tab in the Bounce Processing section periodically. If you see a high number of unidentified bounces, review the bounce responses and add new patterns to improve detection accuracy.
:::

::: tip Ensure Your MTA Reports Both Sync and Async Bounces
Most MTAs like PowerMTA capture both synchronous bounces (immediate rejections) and asynchronous bounces (delayed DSN emails) in their accounting logs. Ensure your MTA integration forwards both types for comprehensive bounce coverage.
:::

::: tip Keep Bounce Patterns Updated
Email providers occasionally change their bounce response messages. If you notice a new bounce format that is not being classified, add it as a custom pattern. This keeps your classification accuracy high.
:::

## Troubleshooting

### Bounces Are Not Being Processed

1. **Verify the webhook URL** — Confirm your MTA or Logstash is sending to the correct URL: `https://<your-octeth-domain>/system/bounce_webhook?type=pmta`.
2. **Check network connectivity** — Ensure your MTA server can reach the Octeth server over HTTPS.
3. **Check Logstash status** — If using Logstash, verify it is running: `systemctl status logstash`. Check the Logstash logs for errors.
4. **Review webhook statistics** — Check the **Webhooks** tab in the Bounce Processing section. If the chart shows zero activity, the webhook is not receiving data.

### Bounces Are Not Being Classified Correctly

1. **Check the bounce patterns** — Review the **Patterns** tab to ensure the relevant pattern exists. If a specific bounce response is being misclassified, add or update the pattern.
2. **Check the MTA bounce category** — Your MTA may provide its own bounce classification (e.g., PowerMTA's `bounceCat` field). Verify that the category mapping aligns with Octeth's hard/soft classification.
3. **Enable bounce notification emails**: Turn on **Failure notifications** in the **Bounces** section of the staff [Email delivery](/v6.0.12/new-user-interface/staff-email-delivery) screen (**Delivery > Email delivery**) so you are alerted when unrecognized bounce formats are received.

### High Bounce Rate on Campaigns

1. **Check list quality** — A high bounce rate typically indicates poor list hygiene. Remove subscribers who have not engaged in over 12 months.
2. **Enable double opt-in** — Switch your subscriber lists to double opt-in to prevent invalid addresses from being added.
3. **Review the suppression list** — Verify that previously hard-bounced addresses are in the suppression list and not being re-added. See the [Suppression Lists](./suppression-lists) article.
4. **Check the soft-to-hard threshold**: If soft bounces are accumulating without being escalated, review the threshold in the **Bounces** section of the staff [Email delivery](/v6.0.12/new-user-interface/staff-email-delivery) screen (**Delivery > Email delivery**).

## Related Features

- **[Email Sending](./email-sending)** — Configure delivery servers, Mail From domains, and the email delivery pipeline that generates bounces.
- **[Suppression Lists](./suppression-lists)** — How hard bounced addresses are suppressed to prevent future delivery.
- **[Complaint Processing](./complaint-processing)** — How spam complaints (feedback loops) from ISPs are processed alongside bounces.
- **[Email Tracking](./email-tracking)** — How open and click tracking work with your delivery infrastructure.
- **[SPF/DKIM/DMARC](./spf-dkim-dmarc)** — Email authentication protocols that affect deliverability and bounce rates.
- **[Unsubscriptions](./unsubscriptions)** — How unsubscribe requests are handled separately from bounces.
