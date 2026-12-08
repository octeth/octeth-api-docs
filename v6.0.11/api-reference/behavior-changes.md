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

### Amazon SES plugin: SNS events are accepted only from the configured topics

The Amazon SES plugin's SNS endpoints (`/plugins/amazonses/sns/delivery`, `/bounce` and `/complaint`) now act on a message only when Amazon SNS signed it and its topic is one this install uses for that event: the region's SNS Topic Delivery, Bounce or Complaint ARN in the plugin settings, or `ARN_SNS_TOPIC_DELIVERY`, `ARN_SNS_TOPIC_BOUNCE` and `ARN_SNS_TOPIC_COMPLAINT` in the plugin's `.env` file. A message from any other topic, a subscription confirmation included, is answered with 403 and logged as "Rejected a signed SNS message from a topic not configured for this event". When no topic is configured for an event, every message for that event is refused. The endpoints also refuse a message whose `Timestamp` is more than 65 minutes old or more than 5 minutes in the future, so keep the host clock in sync, and fetch the signing certificate only from a regional SNS host (`sns.us-east-1.amazonaws.com`, or `.amazonaws.com.cn` in China). Before v6.0.11 any message posted to these endpoints was processed (octeth/oempro#4566, octeth/oempro#4589).

### `user.update` needs `CurrentPassword` to change the email address or username

A caller authenticated as the user (a user API key or a `SessionID`) must now send `CurrentPassword` to change `EmailAddress` or `Username` with [`user.update`](/v6.0.11/api-reference/users#changing-the-email-address-or-username) while `USER_UPDATE_REQUIRE_CURRENT_PASSWORD` is on, as it already had to for `Password`. Without it the call answers `ErrorCode 9` and nothing is saved. Resending the stored values unchanged needs no password. A wrong `CurrentPassword` now also counts as a failed sign-in for the account's username, so repeated wrong values answer `ErrorCode 429` until the lock expires, whatever the setting says. After an email change the previous address receives a notice. Admin-authenticated calls are not asked for the password. Before v6.0.11 a user API key could change the account email with no password (octeth/oempro#4598).

### Sender domain creation refuses public suffixes, mailbox-provider domains and invalid hostnames

[`user.senderdomain.create`](/v6.0.11/api-reference/user-senderdomains#create-a-sender-domain) used to refuse only `localhost`. It now also refuses, with HTTP 422, a value that is not a plain hostname of two or more labels, such as an IP address, a URL or an email address (`ErrorCode 10`), a public suffix such as `co.uk` (`ErrorCode 11`), and a mailbox provider's domain such as `gmail.com`, `outlook.com` or `yahoo.com`, or a subdomain of one (`ErrorCode 12`). The domain is stored trimmed and in lowercase. [`emailgateway.adddomain`](/v6.0.11/api-reference/emailgateway) applies the same rule: `localhost` and IP addresses now answer `ErrorCode 2`, a public suffix `ErrorCode 5` and a mailbox-provider domain `ErrorCode 6`. An administrator can allow listed mailbox-provider domains with `SENDER_DOMAIN_ALLOWED_MAILBOX_DOMAINS`. Sender domains created before v6.0.11 are not changed (octeth/oempro#4652).

### Journey free-text senders and upsender onboarding refuse the same domains

A journey Send Email action in free-text sender mode (a user group without Sender Domain Management) used to turn the domain of the From address into an Enabled sender domain whatever it was. It now refuses `localhost`, a value that is not a plain hostname, a public suffix such as `co.uk`, and a mailbox provider's domain such as `gmail.com` unless it is allowed in `SENDER_DOMAIN_ALLOWED_MAILBOX_DOMAINS`. The entry fails with the error code `SenderDomainRefused` and the reason in the journey log, creates no sender domain and is retried like any other failed send. Enabled sender domains created this way before v6.0.11 are not changed, but a journey no longer sends from one. The upsender plugin's `upsender.onboard.enterprise` command and Onboard User screen refuse the same domains with `ErrorCode 1` before any onboarding step runs (octeth/oempro#4656).

### UpdateRows() accepts a raw SET expression only as a DatabaseExpression

`UpdateRows()` in the database layer used to read an array field value as `array(<ignored>, <expression>)` and write the expression into the SET clause unquoted. It now accepts a raw expression only wrapped in the `DatabaseExpression` class, for example `array('TotalDelivered' => new DatabaseExpression('TotalDelivered + 1'))`. Any other array or object value refuses the whole update: nothing is written, the call returns false, and the error log records "Refused an UpdateRows() SET value that is an array or object". In-tree code is migrated. A custom plugin that passes `array(false, '<expression>')` to an update must switch to `new DatabaseExpression('<expression>')`. The public `unsubscribe.php` form now takes only `CustomField<ID>` keys from `FormValue_Fields`, and `Subscriber.Unsubscribe` refuses a non-numeric `ListID`, `SubscriberID`, `CampaignID` or `AutoResponderID` with the error code that parameter already answers when it names no record (octeth/oempro#4608).

### Unsubscribe links are signed, and `unsubscribe.php` no longer selects a subscriber by ID

Unsubscribe and suppression links (`/u/`, `u.php`, `/s/`) and the `List-Unsubscribe` header URL now carry a keyed tag over the IDs they name. A link whose IDs were changed, or whose tag is malformed, opts nobody out: the page answers HTTP 404 with "Link not valid", for a one-click POST too. Links in mail sent before the upgrade keep working for 90 days after it when Octeth's own send records show the mail went to that subscriber: a campaign that started sending before the upgrade with the subscriber in its send queue, an autoresponder email to the subscriber that was due before the upgrade, or an email gateway message queued before it. Any other untagged list link, and every untagged list link after the 90 days, opens a form that asks for the email address and unsubscribes it from that list, while a one-click POST on such a link opts nobody out. An untagged email gateway link that does not qualify shows the "Link not valid" page. A direct POST to `unsubscribe.php`, such as the unsubscribe form [`listintegration.generateunsubscriptionformhtmlcode`](/v6.0.11/api-reference/lists) builds, now selects the subscriber by `FormValue_EmailAddress` only: `FormValue_SubscriberID`, `FormValue_CampaignID`, `FormValue_AutoResponderID` and `FormValue_EmailID` are ignored there, so a form that posts only a subscriber ID is refused. Before v6.0.11 anyone could build an unsubscribe link, or post to `unsubscribe.php`, for any subscriber of any account (octeth/oempro#4623).

### `sender.domains` `powermta-relay-domains` lists return-path domains only

The `powermta-relay-domains` output of [`sender.domains`](/v6.0.11/api-reference/emailgateway#get-all-sender-domains-for-mta-configuration) now prints one `relay-domain <domain>` line per return-path (bounce) domain of an enabled sender domain, for example `relay-domain mail.example.com`, the same domains `powermta-bounce-domains` lists. Before v6.0.11 it printed `relay-domain [*.]<sender domain>` for each sender domain. A PowerMTA configuration that includes this output accepts asynchronous bounces for the return-path domains, and no longer accepts mail for the sender domains or their other subdomains through it (octeth/oempro#4651).

### Email gateway `Headers` no longer sets From, Sender, DKIM-Signature or other reserved headers

[`emailgateway.sendemail`](/v6.0.11/api-reference/emailgateway#send-email-via-api) now drops these entries of `Headers` and still sends the message: `From`, `Sender`, `To`, `Cc`, `Bcc`, `Reply-To`, `Subject`, `Date`, `Message-ID`, `MIME-Version`, `Return-Path`, `Received`, `Delivered-To`, `DKIM-Signature`, `DomainKey-Signature`, `Authentication-Results`, every `Content-` header and every `ARC-` header, in any letter case. It also drops a header whose name contains a colon, a space or a control character, and one whose value contains a line break or is not a single text value. Octeth logs a warning with the dropped names. Use the `From`, `ReplyTo`, `To`, `CC`, `BCC` and `Subject` parameters for those fields. The SMTP relay applies the same list, so a relayed message's top-level `Content-` headers other than the MIME structure (such as `Content-Language`) are no longer carried over, and the delivery worker drops these headers from mail queued before the upgrade. Before v6.0.11 every `Headers` entry went out as sent, so a `Sender` header could make the MTA sign the message as another domain (octeth/oempro#4661).

## Tier 2: shape and value changes

### A failed opt-in confirmation email no longer fails the subscription

When the double opt-in confirmation email fails to send (the delivery transport is unreachable or misconfigured), [`subscriber.subscribe`](/v6.0.11/api-reference/subscribers#subscribe-to-a-list) and [`subscriber.create`](/v6.0.11/api-reference/subscribers#create-a-subscriber) now answer success with `ConfirmationEmailSent: false`, and the rest of the subscription (statistics, web services, auto responders, list behaviours, journeys) still runs. Before v6.0.11 the contact was already added as `Opt-In Pending`, but `subscriber.subscribe` answered `ErrorCode 10` and `subscriber.create` answered HTTP 422 with an empty `Errors` array, and every retry was refused as a duplicate. There is no flag for the old answer: no caller could act on it, because a retry always failed. Both endpoints also gain `ConfirmationEmailSent` on every success (`true`, `false`, or `null` when no confirmation was due), `subscriber.create` answers error 29 instead of an empty `Errors` array for any failure with no more specific code, and the new [`subscriber.resendconfirmation`](/v6.0.11/api-reference/subscribers#resend-the-opt-in-confirmation-email) sends the confirmation again to a contact left pending (octeth/oempro#4484).

### Double opt-in confirmation emails are limited per account

Each account may now send at most 1,000 double opt-in confirmation emails an hour (`OPTIN_CONFIRMATION_LIMIT_PER_USER`, `OPTIN_CONFIRMATION_LIMIT_WINDOW_SECONDS`), counted across [`subscriber.subscribe`](/v6.0.11/api-reference/subscribers#subscribe-to-a-list), [`subscriber.create`](/v6.0.11/api-reference/subscribers#create-a-subscriber), imports, subscription forms and [`subscriber.resendconfirmation`](/v6.0.11/api-reference/subscribers#resend-the-opt-in-confirmation-email). Over the limit the subscription still succeeds and the contact is added as `Opt-In Pending`, but the email is not sent and `ConfirmationEmailSent` is `false`. Before v6.0.11 confirmation emails had no limit. `subscriber.resendconfirmation` also stops after 3 resends to one subscriber in 30 days (`OPTIN_CONFIRMATION_RESEND_LIMIT`, `ErrorCode 10`), answers `ErrorCode 9` when the account limit stops it, and refuses the resend when the limits cannot be checked (octeth/oempro#4456).

### `journey.actions.update` keeps YesNo branch actions and stores YesNo criteria as sent

[`journey.actions.update`](/v6.0.11/api-reference/journeys#update-journey-actions) now stores a [YesNo](/v6.0.11/api-reference/journey-actions#yesno) action's branch actions under `Actions.True` and `Actions.False`, the keys a Decision uses (`Actions.Yes` and `Actions.No` are still accepted when those are absent), and validates and numbers them like a Decision's. Before v6.0.11 every save deleted the actions under a YesNo step, added a backslash before each quote in its criteria, replaced an array `CriteriaRight` with `or` and replaced an operator outside the documented list with `Is`. The criteria are now stored as sent; an array `CriteriaRight` is kept only for an `Opens` or `Clicks` condition. There is no flag for the old answer: it lost data on every save (octeth/oempro#4523).

### Delivery feedback from the MTA event endpoint

- [`emailgateway.getevents`](/v6.0.11/api-reference/emailgateway#get-email-gateway-events) accepts `Event=deferred`. Before v6.0.11 that value was not recognized, so the filter was ignored and every event was returned. Requests without an `Event` filter, the CSV export without one, and `emailgateway.aggrevents` leave deferrals out and are unchanged.
- An MTA complaint for a gateway message now writes a `complained` event, through both the new [MTA event endpoint](/v6.0.11/using-octeth/email-deliverability/bounce-processing#mta-event-endpoint) and `process_pmta_log_file` (`f` records). Event listings, complaint counts in the account risk score and the operator complaint-rate alert include these complaints.
- `process_pmta_log_file` `d` records for autoresponder messages now increase the autoresponder's Delivered count (octeth/oempro#4148).

### `journey.action.subscribers` lists who reached any step with the opt-in `Browse`

[`journey.action.subscribers`](/v6.0.11/api-reference/journeys#browse-mode) accepts an opt-in `Browse` parameter that lists who reached any journey step, not only a Send email step, with a `SearchTerm` and `CompletionDate` ordering, and answers with `ActionType` (octeth/oempro#4516). Requests without it return exactly what they did before.

### Custom `X-GreenArrow-*` headers are removed from outgoing mail

Octeth now removes every `X-GreenArrow-*` header a sender adds (an email gateway `headers` value, a custom header on a campaign or template) from every message, on every delivery server type. On a delivery server with `MtaType` `greenarrow`, Octeth then adds its own `X-GreenArrow-MtaID`, `X-GreenArrow-InstanceID`, `X-GreenArrow-Click-Tracking-ID` and `X-GreenArrow-MailClass`, with `TrackClicks: no` and `TrackOpens: no`. Before v6.0.11 a sender's `X-GreenArrow-*` headers went out as sent, so a sender could pick a GreenArrow pool. [`deliveryserver.create`](/v6.0.11/api-reference/deliveryservers#create-a-delivery-server) and [`deliveryserver.update`](/v6.0.11/api-reference/deliveryservers#update-a-delivery-server) accept the new optional `MtaType`, `MtaPool` and `MtaMailClass`, and `ConnectionParams` in `deliveryserver.get` and `deliveryservers.get` gains `mta_type`, `pool` and `mail_class` only for a server whose type is `greenarrow`, so responses for existing servers do not change (octeth/oempro#4152).

### Custom `X-Tenant`, `X-Campaign` and `X-KumoRef` headers are removed from outgoing mail

Octeth now removes every `X-Tenant`, `X-Campaign` and `X-KumoRef` header a sender adds (an email gateway `headers` value, a custom header on a campaign or template) from every message, on every delivery server type. KumoMTA routes by these headers, so a sender's own copy could pick another customer's pool, including through a KumoMTA host saved as a plain SMTP server. On a delivery server with the new `MtaType` `kumomta`, Octeth then adds its own: `X-Tenant` is the server's `MtaPool` and `X-Campaign` is `u<UserID>-<sender>`. Before v6.0.11 these headers went out as sent. [`deliveryserver.create`](/v6.0.11/api-reference/deliveryservers#create-a-delivery-server) and [`deliveryserver.update`](/v6.0.11/api-reference/deliveryservers#update-a-delivery-server) accept `kumomta` for `MtaType`, and `ConnectionParams` gains `mta_type` and `pool` only for a `kumomta` server (octeth/oempro#4632).

### Campaign return path uses base 36 IDs

The envelope sender of campaign and autoresponder mail changes from `bounce-<six numbers>@<bounce domain>` to `bounce-b2-<six IDs>-<signature>@<bounce domain>`, with each ID in lower-case base 36 and a signature of ten hexadecimal characters. The old numbers grew two to three digits per ID and could pass the 64-character limit SMTP sets on the local part, so a receiving server could reject or rewrite the address and the bounce would not be attributed. The new local part is at most 62 characters. Bounces, deliveries and complaints for mail sent in the earlier format are still applied, under the rules on the [bounce processing page](/v6.0.11/using-octeth/email-deliverability/bounce-processing#mta-event-endpoint) (octeth/oempro#4563).

### `sender.domains` lists enabled sender domains only

Every [`sender.domains`](/v6.0.11/api-reference/emailgateway#get-all-sender-domains-for-mta-configuration) format now lists only sender domains whose status is Enabled, with their bounce domains. Before v6.0.11 the `json`, `powermta-bounce-domains` and `powermta-relay-domains` outputs also listed domains that were pending approval, disabled, suspended, blocked or deleted. A domain appears in the output once it is enabled, the same moment Octeth starts sending from it. The new `kumomta-listener-domains` output lists the bounce domains only, with `log_oob` and `log_arf` (octeth/oempro#4650).

### Amazon SES delivery servers: per-region health and routing

For a delivery server of the Amazon SES type, Email Gateway mail now goes to the SES region of its sender domain with that region's SMTP credentials, and Octeth sets the custom MAIL FROM domain, the From domain and the `X-SES-Variables` header itself, without the Amazon SES plugin. Failed connections are counted per region: when one region is unreachable, only the sender domains in that region wait (their messages stay queued and are retried every minute until the region recovers, without using up their retry count), and the delivery server stays up for every other region. The server is marked down, and its fallback takes over, only when every enabled region is down. Each region is brought back by the recovery probe on its own. Campaign sends through an Amazon SES server still use the server's own region. Servers saved before the Amazon SES type keep the plugin's behaviour until they are migrated (octeth/oempro#4646, octeth/oempro#4276).

### Amazon SES notifications go through the MTA event pipeline

Amazon SNS messages for the delivery, bounce and complaint topics set in the Amazon SES settings are now verified and queued by Octeth at `/system/mta_events/ses/{delivery|bounce|complaint}`, then applied by the MTA event worker with deduplication, a dead-letter queue and the shared bounce classification. The plugin URLs `/app/amazonses/sns/{event}` keep working with no change in AWS. While the Amazon SES plugin is enabled, a message from a topic that only the plugin's settings name is still handled by the plugin. Bounce classification follows the pipeline: a Permanent bounce is hard (suppressed system-wide), a Transient bounce is soft or a block, so a gateway message is not suppressed or reported as a failed event and a campaign message counts as a soft bounce, and an Undetermined bounce is classified by its status code (the plugin treated it as hard). A campaign or autoresponder bounce is still applied by the bounce engine, so bounce counters, list statistics and the soft to hard threshold keep advancing, and it is now applied only when the bounced address is the subscriber the return path names (octeth/oempro#4648).

### Amazon SES sender identities are managed by Octeth

For accounts whose user group sends through an Amazon SES delivery server while the Amazon SES account is configured on the staff Delivery > Amazon SES screen, Octeth now places each new sender domain in a region, creates its SES identity (DKIM with your key, custom MAIL FROM, SNS topics), checks it during verification and deletes it with the domain. The Amazon SES plugin no longer does this for those accounts. Two jobs run from the core cron: `cli/ses_identity_status_checker.php` (hourly) and `cli/ses_regions_availability_checker.php` (daily), and the plugin's jobs stop doing the same work once the Amazon SES account is configured. Deleting an address from the email suppression list in the staff area also removes it from the AWS account suppression list of every configured region, without the Admin Tools plugin. The user group option "Disable the Amazon SES plug-ins for this group" is now "Skip Amazon SES identity management", with the stored setting unchanged, and the per-user switch that skips the Amazon SES identity check is on the staff user edit screen (octeth/oempro#4647).

## Upgrade checklist

- If you use the Amazon SES plugin, enter every SNS topic your SES configuration sets publish to in the plugin settings for its region (or in the plugin `.env` for the default region), and check the host clock is synced by NTP.
- If your integration retries `subscriber.subscribe` on `ErrorCode 10`, or `subscriber.create` on HTTP 422, read `ConfirmationEmailSent` on success instead, and call `subscriber.resendconfirmation` when it is `false`.
- If you import contacts into double opt-in lists with confirmation emails on, or run a form that collects more than 1,000 signups an hour for one account, raise `OPTIN_CONFIRMATION_LIMIT_PER_USER` before upgrading.
- If you call `journey.actions.update` with YesNo actions, send their branch actions under `actions.true` and `actions.false` (or `yes` and `no`). A YesNo branch you leave out or send empty now removes its stored actions, as it does for a Decision.
- If an integration changes a user's own email address or username through `user.update` with a user API key or session, send `CurrentPassword` with it.
- If you run a custom plugin, search its log for "Refused an UpdateRows() SET value" after upgrading, and wrap any raw SET expression it names in `DatabaseExpression`.
- If you route mail to GreenArrow pools by adding `X-GreenArrow-MtaID` yourself, set the pool on the delivery server with `MtaType` `greenarrow` and `MtaPool` instead.
- If Octeth sends through KumoMTA, set the delivery server's `MtaType` to `kumomta` and its `MtaPool`, and set `require_authz` on each tenant in `queues.toml`.
- If a downstream system reads an `X-Campaign`, `X-Tenant` or `X-KumoRef` header your senders set, it no longer receives it.
- If you run a custom unsubscribe form that posts to `unsubscribe.php`, make it send `FormValue_EmailAddress` and `FormValue_ListID`: a subscriber ID alone is refused.
- If you load `sender.domains` output into an MTA to set up a domain before it is approved, expect the domain to appear only once it is enabled.
- If you pass `From`, `Sender`, `Reply-To` or another reserved header in the email gateway `Headers` object, move it to the dedicated parameter. Search the Octeth log for "emailgateway.sendemail dropped caller-supplied headers" after upgrading.
- If your PowerMTA configuration includes the `powermta-relay-domains` output of `sender.domains`, regenerate it after upgrading. It now lists return-path domains only.
- If an MTA rule, log parser or mailbox filter matches the campaign return path with a pattern of digits only, allow letters and the `b2-` marker, see [bounce processing](/v6.0.11/using-octeth/email-deliverability/bounce-processing#mta-event-endpoint).

---

Previous releases: [v6.0.10](/v6.0.10/api-reference/behavior-changes), [v6.0.9](/v6.0.9/api-reference/behavior-changes), [v6.0.8](/v6.0.8/api-reference/behavior-changes), [v6.0.7](/v6.0.7/api-reference/behavior-changes), [v6.0.6](/v6.0.6/api-reference/behavior-changes), [v6.0.5](/v6.0.5/api-reference/behavior-changes), [v6.0.2](/v6.0.2/api-reference/behavior-changes), [v6.0.1](/v6.0.1/api-reference/behavior-changes), [v6.0.0](/v6.0.0/api-reference/behavior-changes)
