---
layout: doc
title: API Behavior Changes in v6.0.12
description: Deliberate API behavior changes in Octeth v6.0.12 that an existing integration can observe, with an upgrade checklist
---

# API Behavior Changes in v6.0.12

This page lists every deliberate change in v6.0.12 that an existing integration can observe, so you can check your code against it before upgrading.

::: info Release in progress
This page is written as changes merge during the release cycle, not at release time. A deliberate contract change reads as an ordinary bug fix in the commit log, so a page assembled from commit subjects at the end of a cycle will miss it.

If this notice is still here when the release ships, there were no observable API behavior changes in v6.0.12.
:::

## Tier 1: changes that can break an integration

### `list.update` accepts only http and https redirect URLs

[`list.update`](/v6.0.12/api-reference/lists#update-a-list) now checks the five redirect URL parameters: `SubscriptionConfirmationPendingPageURL`, `SubscriptionConfirmedPageURL`, `SubscriptionErrorPageURL`, `UnsubscriptionConfirmedPageURL` and `UnsubscriptionErrorPageURL`. Each must be an empty value, which clears the redirect, or an absolute `http://` or `https://` URL with a host. Any other scheme, a relative path such as `/thanks`, a value without a scheme such as `www.example.com/thanks`, and a value that holds a space, a double quote, a backslash or an angle bracket is refused with `ErrorCode 28` to `32` (one per parameter), and nothing on the list is changed. Encode such characters in the URL (`%20`, `%22`) instead. The list settings screen in the new interface applies the same rule. Redirect URLs stored before v6.0.12 are not changed, but when `POST_SUBSCRIPTION_DATA_TRANSFER_TYPE` is `POST-JSON` the subscription form no longer posts to a stored subscription URL that fails the rule and shows the built-in success or error page instead (octeth/oempro#4770).

### Signed inbound webhooks refuse a `check_time` more than 60 seconds ahead

A signed inbound webhook call (`/system/webhook` with `code`, `token` and `verify`) is now refused when the encrypted payload's `check_time` is more than 60 seconds ahead of the Octeth server's clock. The response is the existing `{"StatusCode": 502, "StatusMsg": "Webhook payload expired"}`, and the call is not queued. Before v6.0.12 a future `check_time` was accepted, which kept a captured payload valid until that time plus five minutes. The past bound is unchanged: a payload whose `check_time` is five minutes old or more is still refused. A `check_time` that is not a number (for example `"abc"`) is now refused with `{"StatusCode": 501, "StatusMsg": "Invalid webhook payload"}` instead of an HTTP 500 error (octeth/oempro#4785).

### Inbound webhooks and subscribe-by-email requests are rate limited

Inbound subscription and unsubscription webhooks (`/system/webhook`) now answer HTTP 429 with a `Retry-After` header once a budget is used up in a ten-minute window: 3,000 accepted requests per webhook, per client address and per client address and list, and 20 requests per client address with an unknown key or a token that does not decrypt. A refused request queues nothing. Subscribe-by-email requests are limited to 100 per list and 3 per sender and list in ten minutes; a request over a budget subscribes nobody. Operators set the budgets with the `WEBHOOK_INCOMING_RATE_LIMIT_*` and `SUBSCRIBE_BY_EMAIL_RATE_LIMIT_*` settings. New inbound webhooks also get a randomly generated key in the same dashed format, and existing keys keep working (octeth/oempro#4455). Keys created before v6.0.12 were derived from predictable inputs, so v6.0.12 adds [`user.webhook.regeneratekey`](/v6.0.12/api-reference/user-webhooks#regenerate-a-webhook-key) and a **Regenerate key** button on the webhook's settings in the new interface. Both replace a webhook's key and keep its settings and statistics, and the old URL stops working at once (octeth/oempro#4791).

### Async bulk deletes and unsubscribes are rate limited

[`subscribers.delete`](/v6.0.12/api-reference/subscribers#delete-subscribers) and [`subscriber.unsubscribe`](/v6.0.12/api-reference/subscribers#unsubscribe-from-a-list) called with `Async=true` are limited to 20 calls per 60 seconds per account. A call over the limit answers HTTP 429 with a `Retry-After` header and the standard rate-limit error. `subscriber.unsubscribe` calls with `Preview=1` count too. Calls without `Async` and opt-outs from email links are not limited. A call identical to a job that is queued and has not started yet now answers `Success: true` and `Queued: true` as before, but does not queue a second job (octeth/oempro#4573).

## Tier 2: shape and value changes

### Confirmation emails from anonymous sign-ups use a share of the account limit

Double opt-in confirmation emails that [`subscriber.subscribe`](/v6.0.12/api-reference/subscribers#subscribe-to-a-list) triggers (the command `subscribe.php` and public subscription forms call) now also count against an anonymous share of the account's confirmation email limit, 200 per hour by default (`OPTIN_CONFIRMATION_ANONYMOUS_LIMIT_PER_USER`). Over the share, the contact is still added as `Opt-In Pending` and the response carries `ConfirmationEmailSent: false`. `subscriber.create`, imports and resends keep the rest of the account limit (octeth/oempro#4573).

### Resend limits hold per address, and removal counts stop after 20 seconds

The [`subscriber.resendconfirmation`](/v6.0.12/api-reference/subscribers#resend-the-opt-in-confirmation-email) limits (one resend every 10 minutes, at most `OPTIN_CONFIRMATION_RESEND_LIMIT` in 30 days) now also hold per address on the list, so deleting and re-adding an address does not reset them. [`subscribers.remove`](/v6.0.12/api-reference/subscribers#remove-subscribers-by-status-segment-or-address) with `CountOnly=true` runs one count query that stops after 20 seconds and answers the usual count error when it does not finish (octeth/oempro#4573).

### Automated clicks no longer raise unique clicks or create opens

The click worker now classifies a click before it updates the campaign and auto responder counters. A click classified as automated (a link scanner or a privacy proxy) still raises `TotalClicks`, but no longer raises `UniqueClicks`, and no longer records an open for a recipient who had none. `UniqueClicks` now rises on a recipient's first click that was not classified as automated. A human click from a recipient whose only opens were automated now records a human open, so the recipient counts as an opener in reports that exclude automated opens. Counts stored before v6.0.12 are not recalculated. [`campaign.get`](/v6.0.12/api-reference/campaigns#get-campaign-details) gains the opt-in `ExcludeAutomatedOpens` parameter, which returns open and click counts per recipient that leave automated activity out (octeth/oempro#4739).

### A blank `Feedback-ID` custom header no longer replaces Octeth's own

When an email header set, a user group or a user custom header block adds a `Feedback-ID` header whose value renders empty (for example a merge tag the header does not support, or a subscriber field that is empty for the recipient), Octeth now removes that blank header and adds its own `Feedback-ID`, so Gmail's Feedback Loop can still group complaints. Before v6.0.12 the message went out with an empty `Feedback-ID:` header and without Octeth's value. A non-blank `Feedback-ID` an administrator sets is still kept in place of Octeth's. This applies to campaigns, auto responders, journeys, the email gateway, opt-in confirmation emails and system notifications. A blank `Feedback-ID` was never a supported way to stop the header (octeth/oempro#4805).

### `Access=subscriber` acts as the subscriber even when the session also holds a user login

[`subscriber.update`](/v6.0.12/api-reference/subscribers#update-a-subscriber) and [`subscriber.get`](/v6.0.12/api-reference/subscribers#get-a-subscriber) called with `Access=subscriber` now act as the logged-in subscriber only, even when the same session also holds a user or admin login. Before v6.0.12 such a call ran as the user, without the user group's `Subscriber.Update` or `Subscribers.Get` permission. `subscriber.update` now changes only the logged-in subscriber's own record, under the same limits as any subscriber session, and another `SubscriberID` answers `ErrorCode 5`. `subscriber.get` answers as it does for a subscriber-only session. Calls with no `Access`, or with `Access=user` or `Access=admin`, are unchanged, and so are the subscriber area's own calls (octeth/oempro#4467).

### Changing the phone number resets phone verification

[`user.update`](/v6.0.12/api-reference/users#update-user) called as the user (a user API key or session) now sets `PhoneVerified` to `0` when it changes the account's phone number, or clears it with `ClearEmptyFields=true`, on an account whose phone is verified. The new number is not the one staff verified. When `PHONE_VERIFICATION_REQUIRED_TO_SEND_EG_EMAILS` is on, `emailgateway.sendemail` and the SMTP relay then refuse mail until staff verify the account again. Sending the stored number unchanged keeps the flag, and admin-authenticated calls are not affected (octeth/oempro#4729).

### `settings.update` and `email.template.update` refuse a field sent as an array

[`settings.update`](/v6.0.12/api-reference/settings#update-system-settings) and [`email.template.update`](/v6.0.12/api-reference/emails#update-email-template) now refuse a field sent as an array or object, for example `ProductName[]=a` or a JSON object, with `ErrorCode 24` and `ErrorCode 5` respectively and an `ErrorText` that names the field. Nothing is written. Before v6.0.12 such a call answered `Success: true`, although since the SET-clause fix of octeth/oempro#4608 nothing in that call's settings or template update was stored. `ENABLED_PLUGINS` still accepts a list. A field sent as a single value behaves exactly as before (octeth/oempro#4615).

### The open, click, activity, email gateway event, saved content and PowerMTA accounting workers run on PHP 8.4

Six event ingestion worker programs now run on PHP 8.4 instead of PHP 5.6. Opens, clicks, subscriber activity, email gateway events, saved message content and PowerMTA accounting records give the same results as on PHP 5.6: campaign and autoresponder counters, open and click rows, activity history, journey triggers, gateway events, suppressions and saved content are identical. The API and the classic interface still run on PHP 5.6. The workers load your enabled plugins, so plugin code they run, such as a `Worker.Opens.PreProcess` or `Worker.Clicks.PreProcess` hook, now runs on PHP 8.4 too.

A message that makes one of the open, click or PowerMTA accounting workers raise a PHP error is now logged and removed from the queue. Before, the worker stopped on it and supervisord restarted it into the same message.

Each program's binary is a setting in `.oempro_supervisor_env`, so a rollback survives later upgrades:

| Program in `oempro.conf` | Script | Setting in `.oempro_supervisor_env` |
|---|---|---|
| `oempro_opens` | `cli/opens.php` | `OEMPRO_PHP_BIN_OPENS` |
| `oempro_clicks` | `cli/clicks.php` | `OEMPRO_PHP_BIN_CLICKS` |
| `oempro_subscriber_activity` | `cli/activity.php` | `OEMPRO_PHP_BIN_SUBSCRIBER_ACTIVITY` |
| `oempro_emailgateway_events` | `cli/emailgateway_events.php` | `OEMPRO_PHP_BIN_EMAILGATEWAY_EVENTS` |
| `oempro_emailgateway_content` | `cli/emailgateway_content.php` | `OEMPRO_PHP_BIN_EMAILGATEWAY_CONTENT` |
| `oempro_fluentd_processor` | `cli/fluentd.php` | `OEMPRO_PHP_BIN_FLUENTD_PROCESSOR` |

To roll a program back to PHP 5.6, set its setting to `/usr/bin/php5.6` in `.oempro_supervisor_env`, then recreate the container with `docker compose up -d --force-recreate oempro_supervisor` (`supervisorctl reread` alone does not pick up the change). The upgrade keeps the value, so the program stays on PHP 5.6 until you set it back to `/usr/bin/php8.4`. A missing or unrecognised value runs PHP 8.4, and the container log names it (octeth/oempro#4375).

## Upgrade checklist

- If you set list redirect URLs through `list.update`, send absolute `http://` or `https://` URLs and handle `ErrorCode 28` to `32`. If you use `POST_SUBSCRIPTION_DATA_TRANSFER_TYPE=POST-JSON`, check that each list's subscription redirect URLs are absolute web URLs.
- If you push bulk syncs through an inbound webhook, retry on HTTP 429 after `Retry-After` seconds, or ask your operator to raise `WEBHOOK_INCOMING_RATE_LIMIT_PER_WEBHOOK`.
- Regenerate the keys of inbound webhooks created before v6.0.12, starting with `Unsubscription` webhooks and those with `UnsubscribeAll` turned on, then update each integration with the new URL or secret key.
- If you call `subscribers.delete` or `subscriber.unsubscribe` with `Async=true` in a loop, retry on HTTP 429 after `Retry-After` seconds, and send one call per filter instead of repeating it.
- If you call inbound webhooks with a signed payload, set `check_time` to the current Unix time when you sign the call and keep the sending host's clock synced (NTP). A clock that runs more than 60 seconds fast now gets `StatusCode 502`.
- If your integration updates a customer's phone number through `user.update` with the customer's credentials and the operator requires phone verification for email gateway sending, expect the account to need verification again after the change.
- If `ENABLED_PLUGINS` is not empty, check your plugins on PHP 8.4 right after upgrading: `docker exec oempro_supervisor /usr/bin/php8.4 /var/www/html/cli/php84_plugin_smoke.php`. If a plugin fails, set the six `OEMPRO_PHP_BIN_*` settings named in "The open, click, activity, email gateway event, saved content and PowerMTA accounting workers run on PHP 8.4" to `/usr/bin/php5.6` and recreate `oempro_supervisor` until the plugin passes.

---

Previous releases: [v6.0.11](/v6.0.11/api-reference/behavior-changes), [v6.0.10](/v6.0.10/api-reference/behavior-changes), [v6.0.9](/v6.0.9/api-reference/behavior-changes), [v6.0.8](/v6.0.8/api-reference/behavior-changes), [v6.0.7](/v6.0.7/api-reference/behavior-changes), [v6.0.6](/v6.0.6/api-reference/behavior-changes), [v6.0.5](/v6.0.5/api-reference/behavior-changes), [v6.0.2](/v6.0.2/api-reference/behavior-changes), [v6.0.1](/v6.0.1/api-reference/behavior-changes), [v6.0.0](/v6.0.0/api-reference/behavior-changes)
- If you compare `UniqueClicks` from `campaign.get` with your own click counts, expect it to be lower for campaigns sent to domains behind link scanners. Pass `ExcludeAutomatedOpens=true` with `RetrieveStatistics=true` for open and click counts per recipient that leave automated activity out.
