---
layout: doc
---

# Subscriber API Documentation

Subscriber management endpoints for managing email list subscribers, including creation, updates, imports, exports, tagging, and journey management.

## Create a Subscriber

<Badge type="info" text="POST" /> `/api/v1/subscriber.create`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Import`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.create`      |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| EmailAddress | String | Yes   | Email address of the subscriber       |
| Status    | String | No       | Subscription status: Opt-In Pending, Subscribed, Opt-Out Pending, Unsubscribed (default: Subscribed) |
| OptInDate | String | No       | Opt-in date in Y-m-d or Y-m-d H:i:s format |
| SubscriptionDate | String | Conditional | Required if Status is Subscribed or Opt-In Pending (Y-m-d or Y-m-d H:i:s format) |
| SubscriptionIP | String | Conditional | Required if Status is Subscribed or Opt-In Pending (IP address) |
| UnsubscriptionDate | String | Conditional | Required if Status is Unsubscribed or Opt-Out Pending (Y-m-d or Y-m-d H:i:s format) |
| UnsubscriptionIP | String | Conditional | Required if Status is Unsubscribed or Opt-Out Pending (IP address) |
| BounceType | String | No      | Bounce type: Not Bounced, Soft, Hard (default: Not Bounced) |
| CustomFields | Object | No     | Custom field values (key: CustomFieldID, value: field value). Accepts both list-specific and global custom field IDs. |
| EnforceRequiredFields | Boolean | No | <Badge type="tip" text="New in v5.9.3" /> Opt in to strict custom-field enforcement. When `true`, the endpoint rejects a request whose custom-field values violate the list's own rules: a required (`IsRequired`) field that is empty **or omitted with no usable default**, a value that fails its `ValidationMethod`, or a duplicate value on a unique (`IsUnique`) field. Defaults to `false`, in which case custom-field values are accepted exactly as before (ownership and existence of each field ID are still validated). The same flag exists on `subscriber.subscribe` and `subscriber.update`. See the warning below. |
| OptInConfirmationEmailID | Integer | No | Email ID to send for opt-in confirmation |
| UpdateIfDuplicate | Boolean | No | Update subscriber if email already exists (default: false) |
| UpdateIfUnsubscribed | Boolean | No | Update subscriber if previously unsubscribed (default: false) |
| ApplyBehaviors | Boolean | No | Apply list subscription behaviors (default: false) |
| SendConfirmationEmail | Boolean | No | Send opt-in confirmation email (default: false) |
| UpdateStatistics | Boolean | No | Update list statistics (default: false) |
| TriggerWebServices | Boolean | No | Trigger web service integrations (default: false) |
| TriggerAutoResponders | Boolean | No | Trigger autoresponders (default: false) |
| Source    | String | No       | Acquisition source bucket persisted on the subscriber row. Possible values: `CSVImport`, `API`, `Webhook`, `Manual`, `Other`, `Unknown`. Defaults to `API` for this endpoint. Anything outside this set is coerced to `Unknown`. |
| SourceRef | String | No       | Optional free-text source reference (e.g., a custom label or integration id). Truncated server-side to 64 characters. |
| SMSPhoneNumber | String | No | <Badge type="tip" text="New in v6.0.0" /> Mobile number of a **phone-only contact**, in place of `EmailAddress`. The normalized number is also written to the list's configured mobile phone custom field, so the field and the address always agree. The number is normalized to E.164 and the contact's address is derived from it as `<digits>@sms.invalid`, a domain RFC 2606 reserves so it can never receive email. Supplying both this and `EmailAddress` is an error (`8007`), and supplying a raw `@sms.invalid` address as `EmailAddress` is refused (`8001`). |
| Verify | Boolean | No | <Badge type="tip" text="New in v6.0.6" /> `true` to check the address with email verification before it is created, spending one verification credit. Default `false`: no check and an unchanged response |

::: tip Phone-only contacts
`SMSPhoneNumber` addresses a contact that has a mobile number and no email address, for SMS campaigns and SMS journey actions.

Two spellings of one number always resolve to the same contact: `+1 (555) 010-0100`, `15550100100` and `5550100100` all normalize to `15550100100@sms.invalid`. A number without a country code is resolved using `SMS_SUPPRESSION_DEFAULT_COUNTRY_CODE`. A national number written with a trunk-prefix zero, such as the UK `07700900123`, is **not** converted and is rejected with `8002`; strip the trunk prefix or pass the number in international form.

A phone-only contact is never sent email. Its address reads as suppressed everywhere in the product, it is excluded from every email campaign audience, and no opt-in confirmation is sent to it.
:::

::: warning Custom-field content rules are only enforced on request
By default `subscriber.create` validates that each submitted custom-field ID belongs to the caller and applies to the target list, but it does **not** check the field's own content rules — so a subscriber can be created that violates every required, unique and validation rule on the list. Pass `EnforceRequiredFields=true` to also enforce `IsRequired`, `IsUnique` and `ValidationMethod`.

Precedence, per submitted field, is required (`26`) → validation (`28`) → uniqueness (`27`). Required fields the request omits entirely are reported after all submitted fields have been checked.

A required **list-specific** field that is omitted but has a non-empty default value is considered satisfied — the default is written for you. A required **global** field (one that applies to all lists) is never defaulted, so omitting it is always an error.

`"0"` and `0` are real values and never count as empty.

Note that these error codes differ from the equivalents on `subscriber.subscribe` and `subscriber.update` (`6`/`7`/`8` and `8`/`9`/`10` respectively). `subscriber.create` already used `0`–`25` for other conditions, so its custom-field codes start at `26`.
:::

**Email verification before create:** <Badge type="warning" text="Changed in v6.0.6" /> with `Verify` set to `true`, the address is checked with the list's reject set (`VerifyRejectGroups` and `VerifyRejectRiskyReasons`, default: refuse `invalid`), whether or not the list checks its signups. A refused address answers HTTP 422 with `ErrorCode` 101 and is not created. When the check cannot run (it times out, verification is unavailable, the account has no credits or the list reached its daily cap), or the address is already on the list, the subscriber is created as usual. The success response then carries `Verification.Outcome`: `passed` (checked and accepted), `failed_open` (not checked, created anyway), `existing` (already on the list, not checked) or `off` (verification is not available for the account), and `Verification.Result` with the result fields of [`email.verify`](/v6.0.12/api-reference/email-verification#verify-an-email-address) when there was a check. Without `Verify` the response is unchanged.

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/subscriber.create \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.create",
    "SessionID": "your-session-id",
    "ListID": 123,
    "EmailAddress": "subscriber@example.com",
    "Status": "Subscribed",
    "SubscriptionDate": "2025-01-01 12:00:00",
    "SubscriptionIP": "192.168.1.1",
    "Source": "API",
    "SourceRef": "campaign-abc-2025",
    "CustomFields": {
      "1": "John",
      "2": "Doe"
    }
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "SubscriberInformation": {
    "SubscriberID": 456,
    "EmailAddress": "subscriber@example.com",
    "SubscriptionStatus": "Subscribed",
    "SubscriptionDate": "2025-01-01 12:00:00"
  },
  "Suppressed": false,
  "SubscriberTags": [],
  "SubscriberSegments": [],
  "SubscriberJourneys": [],
  "SubscriberWebsiteEvents": [],
  "ConfirmationEmailSent": null
}
```

```json [Success Response with Verify]
{
  "Success": true,
  "ErrorCode": 0,
  "SubscriberInformation": {"SubscriberID": "1201", "EmailAddress": "ayse@acme.com"},
  "Suppressed": false,
  "SubscriberTags": [],
  "SubscriberSegments": [],
  "SubscriberJourneys": [],
  "SubscriberWebsiteEvents": [],
  "Verification": {
    "Outcome": "passed",
    "Result": {"Group": "safe", "Reasons": [], "Flags": {"accept_all": false, "role": false, "disposable": false, "free": false, "mailbox_full": false, "no_reply": false}, "DidYouMean": null, "Reason": "accepted", "Domain": "acme.com", "MailServer": "mx1.acme.com", "Duration": 1.2, "Cached": false, "CheckedAt": "2026-11-07 15:00:00"}
  }
}
```

```json [Rejected by Email Verification]
{
  "Success": false,
  "ErrorCode": 101,
  "Errors": [{"Code": 101, "Message": "The email address was rejected by email verification"}],
  "Verification": {"Group": "invalid", "Reasons": [], "DidYouMean": ""}
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2,
  "Errors": [
    {
      "Code": 2,
      "Message": "Missing EmailAddress parameter"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Missing EmailAddress parameter
3: Invalid EmailAddress
4: Invalid ListID
5: Invalid BounceType value
6: Invalid Status value
7: Invalid SubscriptionDate value
8: Missing SubscriptionDate parameter
9: Missing SubscriptionIP parameter
10: Invalid SubscriptionIP value
11: Missing UnsubscriptionDate parameter
12: Missing UnsubscriptionIP parameter
13: Invalid UnsubscriptionDate value
14: Invalid UnsubscriptionIP value
15: Missing OptInDate parameter
16: Invalid OptInDate value
17: Invalid Custom Field value
18: Subscriber create limit is exceeded
19: Invalid EmailAddress
20: Duplicate EmailAddress
21: Previously unsubscribed EmailAddress
22: Invalid user information
23: Invalid list information
24: Invalid OptInConfirmationEmailID value
25: Invalid OptInConfirmationEmailID (email does not exist or does not belong to user)
26: Required custom field is empty or was omitted (EnforceRequiredFields only)
27: Unique custom field value already exists (EnforceRequiredFields only)
28: Custom field value failed its validation method (EnforceRequiredFields only)
29: Subscriber could not be created (any other failure; Errors is never empty)
101: The email address was rejected by email verification (only with Verify)
8001: A sms.invalid address was supplied as EmailAddress. Use SMSPhoneNumber instead
8002: Invalid SMSPhoneNumber (not E.164 or convertible to it, or outside 8 to 15 digits)
8003: The list has no mobile phone number field configured in its SMS settings
8004: A phone-only contact cannot be added to a double opt-in list
8005: A real email address cannot be added to an SMS-only list
8006: Another contact on this list already has that phone number
8007: Both EmailAddress and SMSPhoneNumber were supplied
```

:::

`Suppressed` is `true` when a send to this list would drop the address. See [Get a Subscriber](#get-a-subscriber) for the full definition (changed in v6.0.1).

<Badge type="tip" text="New in v6.0.11" /> `ConfirmationEmailSent` reports the double opt-in confirmation email: `true` when it was sent, `false` when one was due but was not sent (the delivery transport failed, the From address is on the forbidden From addresses list, or the account reached its confirmation email limit, `OPTIN_CONFIRMATION_LIMIT_PER_USER`), and `null` when none was due (no `SendConfirmationEmail`, a single opt-in list, or a status other than `Opt-In Pending`). With `false` the subscriber is created as `Opt-In Pending`, and [`subscriber.resendconfirmation`](#resend-the-opt-in-confirmation-email) sends the email again.

<Badge type="warning" text="Changed in v6.0.11" /> A confirmation email that fails to send no longer fails the call. Before v6.0.11 the subscriber was created, but the call answered HTTP 422 with an empty `Errors` array, skipped statistics, web services, auto responders, list behaviours and journeys, and every retry was refused as a duplicate (error 20). A failure with no more specific code now answers error 29 instead of an empty `Errors` array.

## Subscribe to a List

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- No authentication required. <Badge type="warning" text="Changed in v6.0.10" /> An anonymous call over HTTP is rate limited and, for a list that requires it, Turnstile checked (see below)
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.subscribe`   |
| ListID    | String | Yes      | ID of the subscriber list. Can be a comma-separated set of lists; every list in the set must belong to the same account as the first one. <Badge type="warning" text="Changed in v6.0.6" /> A set that includes another account's list is refused with `ErrorCode 13` and nothing is written. Each list follows its own opt-in mode: a double opt-in list gets `Opt-In Pending` and sends its confirmation email. A list ID that does not exist is skipped. <Badge type="warning" text="Changed in v6.0.6" /> At most 10 distinct lists per call (set by `SUBSCRIBE_MAX_LISTS_PER_REQUEST`): a larger set is refused with `ErrorCode 14`. Spaces around IDs, empty entries and repeated IDs are ignored, and an ID that is not made of digits only is refused with `ErrorCode 4`. |
| EmailAddress | String | Yes   | Email address of the subscriber       |
| IPAddress | String | Yes      | IP address of the subscriber          |
| CustomFieldN | String | No    | Custom field values (N = CustomFieldID) |
| EnforceRequiredFields | Boolean | No | <Badge type="tip" text="New in v5.9.3" /> When `true`, every custom field the list marks `IsRequired = Yes` is validated, **including fields whose `CustomFieldN` key is not present in the request at all**. Omitting a required field then returns `ErrorCode 6` with `ErrorCustomFieldID` / `ErrorCustomFieldTitle`. Defaults to `false`, which keeps the historical behaviour where a required field is only checked when its key is submitted. <Badge type="warning" text="Changed in v6.0.1" /> The flag no longer changes how a submitted value is tested for emptiness: that test is always the corrected one (see below). |
| Source    | String | No       | Acquisition source bucket persisted on the subscriber row. Possible values: `CSVImport`, `API`, `Webhook`, `Manual`, `Other`, `Unknown`. Defaults to `API` for this endpoint. Anything outside this set is coerced to `Unknown`. |
| SourceRef | String | No       | Optional free-text source reference (e.g., a custom label or integration id). Truncated server-side to 64 characters. |
| UpdateIfUnsubscribed | Boolean | No | <Badge type="tip" text="New in v6.0.6" /> When `true`, an email address that has **unsubscribed** from the list is subscribed again: its status returns to `Subscribed` (or `Opt-In Pending` on a double opt-in list, which sends the confirmation email) and its list suppression entry is deleted. Defaults to `false`, which refuses the call with `ErrorCode 12` and changes nothing. Pass `true` only when you hold fresh consent from the contact. Applies to the first list in `ListID`; the other lists never re-subscribe an unsubscribed address. |
| cf-turnstile-response | String | No | <Badge type="tip" text="New in v6.0.10" /> The Cloudflare Turnstile token from a widget on your sign-up page. Required for an anonymous call when any list in `ListID` has `PublicSubscribeTurnstile` on and the operator set `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. Without a token Cloudflare accepts, the call is refused with HTTP 403 and `ErrorCode 16`. |

<Badge type="warning" text="Changed in v6.0.6" /> **Email verification at signup:** when the list (or any list in a comma-separated `ListID`) has `VerifyOnSubscribe` on (see [`list.verification.settings.update`](/v6.0.12/api-reference/email-verification#update-a-list-s-verification-settings)) and email verification is available to the list owner, a new address is checked before it is added and costs the owner one verification credit. An address whose result is in the list's reject set is refused with `ErrorCode` 101 and is not added. `Verification` carries the result group, the risky reasons and a suggested correction (`DidYouMean`, empty when there is none), so a form can ask "Did you mean ...?". An address already on the list (for a comma-separated `ListID`, already on the first list or on every list that checks) is not checked again. When the check cannot run (it times out, verification is unavailable, the owner has no credits or the list reached its daily cap) the address is added as usual. Lists without the setting behave exactly as before.

::: danger Anonymous calls are rate limited and can require Turnstile
<Badge type="warning" text="Changed in v6.0.10" /> A call to `api.php` without a credential now gets the same protection as the public sign-up form (`subscribe.php`). Each client address has two budgets, shared with the form: by default 30 calls to any list and 10 calls to one list in 10 minutes (`SUBSCRIBE_RATE_LIMIT_PER_IP`, `SUBSCRIBE_RATE_LIMIT_PER_IP_PER_LIST`, `SUBSCRIBE_RATE_LIMIT_WINDOW_SECONDS`). A call over either is refused with HTTP 429, a `Retry-After` header and `ErrorCode 15`. When any list in `ListID` has `PublicSubscribeTurnstile` on, the call must send a valid `cf-turnstile-response` token, or it is refused with HTTP 403 and `ErrorCode 16`. Nothing is written and no email is sent for a refused call.

The limits use the address Octeth sees the request come from, not the `IPAddress` parameter. A call authenticated with the account's `APIKey` or session is not limited or challenged when that account owns every list in `ListID`, and neither is a call with the admin API key. If your server forwards sign-ups from many visitors to this endpoint, authenticate those calls with the account's API key, or ask the operator to raise the limits. See [API Behavior Changes in v6.0.10](/v6.0.10/api-reference/behavior-changes#anonymous-subscriber-subscribe-calls-are-rate-limited-and-turnstile-checked).
:::

::: danger Unsubscribed contacts are no longer re-subscribed by default
<Badge type="warning" text="Changed in v6.0.6" /> Before v6.0.6 this endpoint always re-subscribed an address that had unsubscribed from the list, deleted its list suppression entry and answered exactly as for a new subscription. A contact sync could therefore undo every opt-out it touched. The call is now refused with `ErrorCode 12` and `PreviousSubscriptionStatus: "Unsubscribed"`, and the subscriber row and its suppression entry are left as they were. To keep the old behaviour for a contact who has asked to subscribe again, send `UpdateIfUnsubscribed=true`. See [API Behavior Changes in v6.0.6](/v6.0.6/api-reference/behavior-changes#subscriber-subscribe-no-longer-re-subscribes-an-unsubscribed-contact).

The public signup form (`subscribe.php`), the re-subscribe action on the subscriber page of the user area and subscribe requests sent by email pass `UpdateIfUnsubscribed=true`, so a person who subscribes again through them is re-subscribed as before. The journey **Subscribe to list** action and incoming subscription webhooks do not, so a contact who unsubscribed from the target list is skipped.
:::

::: danger Multiple lists must belong to one account
<Badge type="warning" text="Changed in v6.0.6" /> Before v6.0.6 every list after the first in a comma-separated `ListID` was written as `Subscribed` with no confirmation email and no check of which account owned it. A request whose lists belong to more than one account is now refused with `ErrorCode 13`, before anything is written, and each list after the first follows its own opt-in mode. Custom field values and `UpdateIfUnsubscribed` still apply only to the first list. An address already on one of the other lists, or unsubscribed from it, is left as it is there. See [API Behavior Changes in v6.0.6](/v6.0.6/api-reference/behavior-changes#subscriber-subscribe-refuses-a-listid-set-that-spans-accounts-and-every-list-honours-double-opt-in).
:::

::: danger At most 10 lists per call
<Badge type="warning" text="Changed in v6.0.6" /> Every double opt-in list in `ListID` sends its own confirmation email, so the set is capped. It is validated before any list is looked up: each ID is trimmed, empty entries are dropped and a repeated ID counts once, keeping the first list first. A set with more than 10 distinct lists is refused with `ErrorCode 14`, and an ID that is not made of digits only with `ErrorCode 4`. Nothing is written and no email is sent. An install can change the limit with `SUBSCRIBE_MAX_LISTS_PER_REQUEST` in `.oempro_env`. Before v6.0.6 there was no limit and a non-numeric ID after the first was skipped. See [API Behavior Changes in v6.0.6](/v6.0.6/api-reference/behavior-changes#subscriber-subscribe-refuses-a-listid-set-of-more-than-10-lists).
:::

::: info ErrorCode 9 is not an update
An address that is already on the list (subscribed, pending confirmation or pending opt-out) returns `ErrorCode 9` and **nothing is changed**, including the custom field values in the request. This endpoint is not an upsert. To update an existing subscriber use [`subscriber.update`](#update-a-subscriber), or [`subscriber.create`](#create-a-subscriber) with `UpdateIfDuplicate=true`.
:::

<Badge type="tip" text="Fixed in v6.0.6" /> A unique custom field (`IsUnique = Yes`) no longer counts the contact's own stored value as a duplicate. Before v6.0.6 an address already on the list that resubmitted its own unique value got `ErrorCode 7`, and an address joining a new list with a global unique value it already holds on another list was refused the same way. Now `ErrorCode 7` means a **different** subscriber holds the value. An address already on the list gets the code for its status: `ErrorCode 9` when it is subscribed or pending, `ErrorCode 12` when it has unsubscribed (or success with `UpdateIfUnsubscribed=true`).

::: warning Required custom fields are only fully enforced on request
By default this endpoint validates `IsRequired` custom fields **only when the caller submits the field's key**. A required field that is omitted entirely is not checked, and the subscriber is created without it. Set `EnforceRequiredFields=true` to validate every required field on the list.

The parameter is opt-in precisely because enabling it by default would turn existing, currently-successful integrations into `ErrorCode 6` failures.

When `EnforceRequiredFields=true`:

- **All** required fields applicable to the list are checked — both list-specific fields and the account's global custom fields, using the same ownership scoping as the rest of the endpoint.
- **`Visibility` is not considered.** A required field marked `User Only` or `Hidden` is enforced too, so a caller opting in must be able to supply every required field on the list.
- **A list-specific required field that is omitted but has a non-empty `FieldDefaultValue` is accepted**, because that default is written to the subscriber row — the stored value ends up non-empty, so the requirement is genuinely satisfied.
- **A global required field is not excused by its `FieldDefaultValue`.** Global custom-field values are only written from what the request submits — no default is backfilled — so an omitted global field would be stored empty and is reported.
- Error precedence is unchanged: a submitted-but-empty required field (`6`), a validation failure (`8`) or a uniqueness conflict (`7`) is still reported before any omitted-field error.
- Only the **first** list in a comma-separated `ListID` is validated. Subsequent lists never receive custom-field values from this endpoint and are not checked.

`EnforceRequiredFields` accepts the usual boolean spellings — `true`, `1`, `"1"`, `"true"`, `"yes"`, `"on"`. Anything else is treated as false. No new error codes are introduced: omitted required fields reuse `ErrorCode 6` with the same `ErrorCustomFieldID` / `ErrorCustomFieldTitle` keys the present-but-empty case already returns.
:::

::: warning Empty values for a required field
<Badge type="warning" text="Changed in v6.0.1" /> A submitted required custom field is missing when its value is an array with no non-empty member (`[]`, `[""]`, `[" "]`, or an unselected Date field's `["", "", ""]`) or a scalar that is empty once trimmed (`""`, `" "`, a tab or a newline). The request then returns `ErrorCode 6` with `ErrorCustomFieldID` / `ErrorCustomFieldTitle` and no subscriber is created. A submitted `"0"` is a real value and is never treated as missing.

This applies with or without `EnforceRequiredFields`. Before v6.0.1 it applied only with `EnforceRequiredFields=true`, and without it an empty array or a whitespace-only value was accepted and stored blank. See [API Behavior Changes in v6.0.1](/v6.0.1/api-reference/behavior-changes#required-custom-fields-reject-empty-values).

The public signup form (`subscribe.php`) calls this endpoint, so a visitor who leaves a required Date field unselected or answers a required text field with spaces only now gets the required-field error.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.subscribe",
    "ListID": "123",
    "EmailAddress": "subscriber@example.com",
    "IPAddress": "192.168.1.1",
    "Source": "API",
    "SourceRef": "campaign-abc-2025",
    "CustomField1": "John",
    "CustomField2": "Doe"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "SubscriberID": 456,
  "RedirectURL": "https://example.com/confirmation",
  "Subscriber": {
    "SubscriberID": 456,
    "EmailAddress": "subscriber@example.com",
    "SubscriptionStatus": "Opt-In Pending"
  },
  "PreviousSubscriptionStatus": "",
  "ConfirmationEmailSent": true
}
```

```json [Error Response (unsubscribed contact)]
{
  "Success": false,
  "ErrorCode": 12,
  "PreviousSubscriptionStatus": "Unsubscribed"
}
```

```json [Error Response (lists of different accounts)]
{
  "Success": false,
  "ErrorCode": 13
}
```

```json [Error Response (too many lists)]
{
  "Success": false,
  "ErrorCode": 14
}
```

```json [Error Response (rate limited, HTTP 429)]
{
  "Success": false,
  "ErrorCode": 15,
  "ErrorText": "Too many subscription requests from this address. Try again later."
}
```

```json [Error Response (Turnstile, HTTP 403)]
{
  "Success": false,
  "ErrorCode": 16,
  "ErrorText": "This list requires a valid Cloudflare Turnstile token in the cf-turnstile-response parameter."
}
```

```json [Rejected by Email Verification]
{
  "Success": false,
  "ErrorCode": 101,
  "ErrorText": "Rejected by email verification",
  "EmailAddress": "Rejected by email verification",
  "Verification": {
    "Group": "invalid",
    "Reasons": [],
    "DidYouMean": "ayse@gmail.com"
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1
}
```

```json [Error Response — missing required field]
{
  "Success": false,
  "ErrorCode": 6,
  "ErrorCustomFieldID": 5,
  "ErrorCustomFieldTitle": "Company"
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Missing EmailAddress parameter
3: Missing IPAddress parameter
4: Invalid ListID (the first list does not exist, or an ID in ListID
   is not made of digits only)
5: Invalid EmailAddress
6: Required custom field missing (returned with ErrorCustomFieldID and
   ErrorCustomFieldTitle)
7: Custom field value is not unique (another subscriber holds it;
   returned with ErrorCustomFieldID and ErrorCustomFieldTitle)
8: Invalid custom field value
9: Email address is already on the list, nothing changed
10: Subscription failed (no longer returned when only the confirmation
    email failed to send, see ConfirmationEmailSent)
11: Invalid user information
12: Email address has unsubscribed from the list and
    UpdateIfUnsubscribed is not true, nothing changed (returned with
    PreviousSubscriptionStatus)
13: A list in ListID belongs to a different account than the first
    list, nothing changed
14: ListID holds more distinct lists than
    SUBSCRIBE_MAX_LISTS_PER_REQUEST allows (default 10), nothing changed
15: Too many anonymous calls from this client address (HTTP 429,
    Retry-After header), nothing changed
16: A list in ListID requires Cloudflare Turnstile and the call has no
    valid cf-turnstile-response token (HTTP 403), nothing changed
101: The email address was refused by email verification (Verification
     is returned) or by a plugin's own check
```

:::

**Response fields:**

| Field | Description |
|-------|-------------|
| PreviousSubscriptionStatus | <Badge type="tip" text="New in v6.0.6" /> The address's status on the list before the call. On success it is empty for a new contact and `Unsubscribed` when `UpdateIfUnsubscribed=true` re-subscribed it. Returned as `Unsubscribed` with `ErrorCode 12`. |
| ConfirmationEmailSent | <Badge type="tip" text="New in v6.0.11" /> Whether the first list's double opt-in confirmation email went out: `true` sent, `false` due but not sent (the delivery transport failed, the From address is forbidden, or the account reached its confirmation email limit), `null` when none was due (a single opt-in list). With `false` the contact stays `Opt-In Pending`; send the email again with [`subscriber.resendconfirmation`](#resend-the-opt-in-confirmation-email). <Badge type="tip" text="New in v6.0.12" /> Confirmation emails this command triggers also count against the account's anonymous share of that limit (`OPTIN_CONFIRMATION_ANONYMOUS_LIMIT_PER_USER`). <Badge type="warning" text="Changed in v6.0.11" /> Before v6.0.11 a failed send answered `ErrorCode 10` although the contact was already added as `Opt-In Pending`, and a retry answered `ErrorCode 9`. |

## Unsubscribe from a List

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: user `APIKey` or `SessionID`, or an admin credential. **Changed in v6.0.0**, see the warning below
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

::: danger Behavior change (v6.0.0)
**This command now requires a credential.** It was previously dispatched with no authorization test, and it took the acting account from the `ListID` in the request rather than from a credential, so an anonymous request could name any list on the install and, through the `RulesJSON` branch, unsubscribe that list's entire audience in one call.

Four changes:

1. **A credential is required.** A user `APIKey` or `SessionID`, or an admin credential. Anything else answers HTTP 401 with `ErrorCode 99998`. (Octeth's own internal processes present a shared-secret header instead, which the gate also accepts; it is not a credential a customer integration can use.)
2. **A user may only act on a list they own.** Another account's `ListID` answers `ErrorCode 4`, the same code an unknown list has always returned, so the response does not reveal whether that list exists. An admin credential still reaches any account's list.
3. **The `RulesJSON` bulk branch requires a credential**, refused with the new `ErrorCode 12`.
4. **`AddToGlobalSuppression=true` no longer suppresses across accounts.** The account-scoped suppression entry is still written for every caller, so the opt-out is fully honoured wherever that account sends. The install-wide entry is now written only for an admin credential.

**Customer opt-outs are unaffected.** RFC 8058 one-click unsubscribe still works with no credential and no confirmation step, because Gmail and Yahoo POST to `u.php`, which never passes through `api.php`. Every unsubscribe link already delivered keeps working, the link format is unchanged, and the embeddable unsubscribe form posts to `unsubscribe.php`.

You are affected only if you built an integration that posts this command to `api.php` with no credential. Add a user `APIKey`.

This is separate from the `RulesJSON` validation added in v5.9.3, which is unchanged and still applies to every caller including an authenticated owner.
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.unsubscribe` |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| IPAddress | String | Yes      | IP address of the subscriber          |
| EmailAddress | String | Conditional | Email address (required if SubscriberID and RulesJSON not provided) |
| SubscriberID | Integer | Conditional | Subscriber ID (required if EmailAddress and RulesJSON not provided) |
| RulesJSON | String | Conditional | JSON rules for bulk unsubscription (required if EmailAddress and SubscriberID not provided). A **non-empty** value selects the bulk path; an empty value is treated as not supplied (see below). |
| RulesOperator | String | Conditional | Rules operator: and, or (required if RulesJSON provided) |
| CampaignID | Integer | No      | ID of the campaign (for tracking)     |
| EmailID   | Integer | No       | ID of the email (for tracking)        |
| AutoResponderID | Integer | No | ID of the autoresponder (for tracking) |
| Channel   | String | No       | Unsubscription channel (for tracking) |
| AddToGlobalSuppression | Boolean | No | Add to global suppression list (default: false) |
| BypassListSuppressionSettings | Boolean | No | When `true`, skip the list-level `OptOutAddToSuppressionList` and `OptOutAddToGlobalSuppressionList` auto-add (default: `false`). Used by admin-initiated unsubscribe actions in the subscriber edit page so the explicit "Add to suppression list" menu item is the only way an admin action writes suppression rows. End-user opt-outs from email links and journey actions leave this unset and keep honoring the list settings. Gated by the `ADMIN_UNSUBSCRIBE_BYPASSES_LIST_SUPPRESSION_SETTINGS` feature flag; an explicit `AddToGlobalSuppression=true` still adds the global suppression row even when the bypass is on. |
| Preview   | Integer | No       | Preview mode (1 = don't actually unsubscribe) |
| Async     | Boolean | No       | With `RulesJSON`: count the matching subscribers and unsubscribe them in the background (default: `false`). `Preview=1` counts and queues nothing. Refused with `ErrorCode 14` together with `AddToGlobalSuppression=true` and an admin credential. |

::: info Async unsubscribes (changed in v6.0.12)
`Async=true` calls, `Preview=1` included, are limited to 20 per 60 seconds per account. A call over the limit answers HTTP 429 with a `Retry-After` header and `{"success": false, "errors": [{"code": 429, "message": "Too many requests. ..."}]}`, the same response every rate-limited command gives. Calls without `Async` and opt-outs from email links (`u.php`) are not limited.

A call identical to a job that is queued and has not started yet (same list, `RulesJSON`, `RulesOperator`, `Channel`, `IPAddress`, `AddToGlobalSuppression` and `BypassListSuppressionSettings`) answers as before, `Success: true` and `Queued: true`, but does not queue a second job: the job already queued does the work. Once a job has started, an identical call queues a new job, so subscribers that matched after the first job started are still processed.
:::

::: warning RulesJSON validation (new in v5.9.3)
When `RulesJSON` is supplied it is validated **before** anything is modified. A payload that cannot produce a filter is rejected with `ErrorCode 7` and the request has **no effect**.

Rejected payloads:

- anything that is not a JSON **string** (send `RulesJSON` as a JSON-encoded string, not as a nested array/object, even when posting an `application/json` body);
- a string that is not syntactically valid JSON;
- a structurally empty payload in which no rule carries a `type` key — e.g. `[]`, `[[]]`, `[[{}]]`.

Previously such a payload silently degraded to *no filter at all*, so the unsubscribe ran against **every subscriber in the list** and still returned `"Success": true`.

An **omitted** `RulesJSON` is unchanged: it keeps its existing meaning.
:::

::: warning A failed matching query is an error (changed in v6.0.1)
If the `RulesJSON` matching query fails in the database (for example a statement timeout, a deadlock or a lost connection), the command returns `Success: false` with `ErrorCode 11` and `ErrorText "Invalid query builder response"`, and writes the database error to the application error log. Before v6.0.1 it returned `Success: true` having unsubscribed nobody. Retry the request.
:::

::: tip `RulesJSON` validation is shared across five commands
`RulesJSON` is validated identically on `subscribers.search`, `subscribers.delete`, `subscriber.unsubscribe`, `subscriber.tag` and `subscriber.untag`. The accepted payload shapes and the message text are the same on all five; only the error **code** differs — `6` on `subscribers.search`, `7` on the other four.

<Badge type="warning" text="Changed in v6.0.8" /> An `sms-events` rule (SMS activity) is accepted in `RulesJSON` on all of these commands and on `subscribers.journey.bulk`. Before v6.0.8 a payload whose only typed rules were `sms-events` was refused as invalid (`ErrorCode` `6` on `subscribers.search`, `8` on `subscribers.journey.bulk`, `7` on the others), so an SMS activity filter in the subscriber browse showed "Couldn't load subscribers". The rule follows the same format as in [`segment.create`](/v6.0.12/api-reference/segments#create-a-segment). A malformed `sms-events` rule (an unknown operator, a campaign you do not own) matches nobody rather than being refused.
:::

::: warning Empty RulesJSON no longer takes the bulk path (new in v5.9.3)
A **present-but-empty** `RulesJSON` (`RulesJSON=`) is now treated as **not supplied**.

Previously the bulk branch was selected on presence alone. Because an empty string is
"present", a request sending an empty `RulesJSON` together with `RulesOperator` **and** a single
`EmailAddress`/`SubscriberID` entered the bulk path with no filter — unsubscribing the **entire
list** while silently discarding the one subscriber the caller named, and still returning
`"Success": true`.

Behaviour now:

| Request | Result |
|---|---|
| Empty `RulesJSON` + `EmailAddress`/`SubscriberID` | Only that subscriber is unsubscribed |
| Empty `RulesJSON`, no selector | `ErrorCode 3` (unchanged) |
| Omitted `RulesJSON` + selector | Only that subscriber (unchanged) |
| Non-empty, valid `RulesJSON` | Bulk unsubscribe (unchanged) |

Note `RulesJSON=0` is **not** treated as empty — it is a supplied-but-unusable payload and is
rejected with `ErrorCode 7` by the validation above.

This precedence applies to `subscriber.unsubscribe` only. On `subscribers.delete`,
`subscriber.tag` and `subscriber.untag` an empty `RulesJSON` with no selector already returned a
missing-parameter error and is unaffected.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.unsubscribe",
    "ListID": 123,
    "EmailAddress": "subscriber@example.com",
    "IPAddress": "192.168.1.1"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "RedirectURL": "https://example.com/unsubscribe-confirmed"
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
1: Missing ListID parameter
2: Missing IPAddress parameter
3: Missing EmailAddress/SubscriberID parameter
4: Invalid ListID
5: Invalid user information
6: Invalid EmailAddress
7: Subscriber not found
   -- OR -- "Invalid RulesJSON syntax. It must be a properly formatted JSON payload"
   (distinguish by the ErrorText field, which is only present for the RulesJSON rejection)
8: Invalid CampaignID
9: Subscriber already unsubscribed
10: Invalid EmailID
11: Invalid query builder response (also returned when the RulesJSON matching query fails in the database, v6.0.1)
```

:::

## Delete Subscribers

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Delete`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscribers.delete`     |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| SubscriberListID | Integer | Yes | ID of the subscriber list           |
| Subscribers | String | Conditional | Comma-separated subscriber IDs (required if RulesJSON not provided). Each ID must be a positive integer; a value containing a non-integer ID is rejected (error code `8`). |
| RulesJSON | String | Conditional | JSON rules for bulk deletion (required if Subscribers not provided). Must be a JSON **string** describing at least one rule (each rule object requires a `type` key). An unparseable or rule-less payload returns error code `7` and deletes nothing. |
| RulesOperator | String | Conditional | Rules operator: and, or (required if RulesJSON provided) |
| Async | Boolean | No | With `RulesJSON`: count the matching subscribers and delete them in the background instead of during the request (default: `false`). The response carries `MatchingSubscribers` and `Queued`. |
| Suppressed | Boolean | No      | Delete from suppression list instead (default: false) |

::: warning RulesJSON validation (new in v5.9.3)
When `RulesJSON` is supplied it is validated **before** anything is deleted. A payload that cannot produce a filter is rejected with `ErrorCode 7` and the request has **no effect**.

Rejected payloads:

- anything that is not a JSON **string** (send `RulesJSON` as a JSON-encoded string, not as a nested array/object, even when posting an `application/json` body);
- a string that is not syntactically valid JSON;
- a structurally empty payload in which no rule carries a `type` key — e.g. `[]`, `[[]]`, `[[{}]]`.

Previously such a payload silently degraded to *no filter at all*, so the deletion ran against **every subscriber in the list** and still returned `"Success": true`.

An **omitted or empty** `RulesJSON` is unchanged: it keeps its existing meaning.
:::

::: warning A failed matching query is an error (changed in v6.0.1)
If the `RulesJSON` matching query fails in the database (for example a statement timeout, a deadlock or a lost connection), the command returns `Success: false` with `ErrorCode 6` and `ErrorText "Invalid query builder response"`, and writes the database error to the application error log. Before v6.0.1 it returned `Success: true` having deleted nobody. Retry the request.
:::

::: info Async deletes (changed in v6.0.12)
`Async=true` calls are limited to 20 per 60 seconds per account. A call over the limit answers HTTP 429 with a `Retry-After` header and `{"success": false, "errors": [{"code": 429, "message": "Too many requests. ..."}]}`, the same response every rate-limited command gives. The synchronous form keeps no limit.

A call identical to a job that is queued and has not started yet (same list, `RulesJSON` and `RulesOperator`) answers as before, `Success: true` and `Queued: true`, but does not queue a second job: the job already queued does the work. Once a job has started, an identical call queues a new job, so subscribers that matched after the first job started are still processed.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscribers.delete",
    "SessionID": "your-session-id",
    "SubscriberListID": 123,
    "Subscribers": "456,789,101"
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
  "ErrorCode": 2,
  "ErrorText": "Missing subscriber list id"
}
```

```txt [Error Codes]
0: Success
2: Missing subscriber list id
5: Invalid list id
6: Invalid query builder response (also returned when the RulesJSON matching query fails in the database, v6.0.1)
7: Invalid RulesJSON syntax. It must be a properly formatted JSON payload
8: Invalid Subscribers value (contains a non-integer subscriber ID)
```

:::

## Delete All Subscribers from a List

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Delete`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscribers.delete.all` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| DeleteListTags | Boolean | No | Also delete tag entities (default: false; tag associations always deleted) |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscribers.delete.all",
    "SessionID": "your-session-id",
    "ListID": 123,
    "DeleteListTags": false
  }'
```

```json [Success Response]
{
  "Success": true
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
3: Invalid list ID
4: Access denied to this list
5: Failed to delete subscribers
6: Failed to delete tag associations
7: Failed to delete tag entities
8: An error occurred during deletion
```

:::

## Remove Subscribers by Status, Segment or Address <Badge type="tip" text="New in v6.0.11" />

<Badge type="info" text="POST" /> `/api.php`

Removes subscribers from a list by subscription status, by segment or by a pasted list of email addresses, and can add the removed addresses to the list's suppression list. The request checks the list, counts the subscribers who match and returns. The removal itself runs in the background, and the matching set is resolved again when it runs, so the number removed can differ from `MatchingSubscribers`.

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Delete`
- Team member role: `write:Audience.Manage`
- Rate limit: 60 requests per 60 seconds
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `subscribers.remove` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| ListID | Integer | Yes | ID of the list to remove subscribers from |
| Mode | String | Yes | Which subscribers to remove: `active`, `suppressed`, `softbounced`, `hardbounced`, `notoptedin`, `segment` or `emails` (see below) |
| Days | Integer | Conditional | Required for `notoptedin`. Removes subscribers who are still pending opt-in at least this many days after signing up. A whole number from 1 to 3650 |
| SegmentID | Integer | Conditional | Required for `segment`. A segment of this list owned by the user |
| EmailAddresses | String | Conditional | Required for `emails`. Addresses one per line, or separated by commas, semicolons or spaces. Up to 50,000 addresses. Entries that are not email addresses are skipped and counted in `InvalidEmailAddresses` |
| AddToSuppression | Boolean | No | Also add each removed address to this list's suppression list (default: false). Ignored for `suppressed`. In `emails` mode every valid pasted address is suppressed, including ones that are not on the list |
| CountOnly | Boolean | No | Count the matching subscribers and queue nothing (default: false) |

**Modes:**

| Mode | Removes |
|------|---------|
| `active` | Subscribed subscribers who have not hard bounced |
| `suppressed` | Subscribers whose exact address is on this list's or the account's suppression list. Domain entries are not expanded |
| `softbounced` | Subscribers who soft bounced |
| `hardbounced` | Subscribers who hard bounced |
| `notoptedin` | Subscribers pending opt-in for at least `Days` days |
| `segment` | Members of the segment `SegmentID`. A segment with no rules, mixed rule formats, a random sample or a reference to another segment is refused (error `11`) |
| `emails` | Subscribers of this list whose address is in `EmailAddresses` |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscribers.remove",
    "SessionID": "your-session-id",
    "ListID": 123,
    "Mode": "notoptedin",
    "Days": 30,
    "AddToSuppression": false
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "ListID": 123,
  "Mode": "notoptedin",
  "MatchingSubscribers": 214,
  "InvalidEmailAddresses": 0,
  "AddToSuppression": false,
  "Queued": true
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 11,
  "ErrorText": "This segment cannot be used for removal: it has no rules, mixes rule formats, picks a random sample or refers to another segment"
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter (HTTP 422)
2: Missing Mode parameter (HTTP 422)
3: Invalid ListID parameter (HTTP 422)
4: Invalid Mode parameter (HTTP 422)
5: Invalid Days parameter, use a whole number from 1 to 3650 (HTTP 422)
6: Invalid SegmentID parameter (HTTP 422)
7: No valid email address in the EmailAddresses parameter (HTTP 422)
8: EmailAddresses holds more than 50,000 addresses (HTTP 422)
9: List not found (HTTP 404)
10: Segment not found (HTTP 404)
11: This segment cannot be used for removal (HTTP 422)
12: Could not count the subscribers to remove (HTTP 500)
13: Could not queue the removal (HTTP 500)
```

:::

**Response fields:**

| Field | Description |
|-------|-------------|
| MatchingSubscribers | Subscribers who match right now |
| InvalidEmailAddresses | Entries in `EmailAddresses` that were skipped because they are not email addresses |
| AddToSuppression | Whether the removal also suppresses the addresses (always false for `suppressed`) |
| Queued | True when the removal was queued. False for `CountOnly`, and when nothing matches (except `emails` with `AddToSuppression`, which still suppresses the pasted addresses) |

<Badge type="warning" text="Changed in v6.0.12" /> `CountOnly` runs one count query that the database stops after 20 seconds. A count that does not finish in time answers the same error as any count that could not be taken. The `segment` and `suppressed` modes no longer stage the whole segment or page through the suppression list to count.

## Search Subscribers

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Get`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscribers.search`     |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| Operator  | String | Yes      | Rules operator: and, or               |
| Rules     | String | No       | Legacy rules format                   |
| RulesJSON | String | No       | JSON rules format. Optional — omit it (or send an empty string) to search the whole list. When supplied it must be a JSON **string** describing at least one rule, and each rule object requires a `type` key. An unparseable or rule-less payload returns error code `6` and no results. |
| RecordsPerRequest | Integer | No | Number of records to return (default: 25) |
| RecordsFrom | Integer | No   | Offset for pagination (default: 0)    |
| OrderField | String | No      | Field to order by (default: EmailAddress). Possible values: `SubscriberID`, `EmailAddress`, `EmailDomain`, `BounceType`, `SubscriptionStatus`, `SubscriptionDate`, `SubscriptionIP`, `UnsubscriptionDate`, `UnsubscriptionIP`, `OptInDate`, `SubscriptionSource`, `SubscriptionSourceRef`, or `CustomField<ID>` for a custom field on this list or a system-wide global field created by the administrator. Any other value, including an account-level global custom field, falls back to `EmailAddress` (changed in v6.0.1). |
| OrderType | String | No       | Order direction: ASC, DESC (default: ASC) |
| OnlyTotal | Boolean | No      | Return only total count (default: false) |
| AddMustHaveFilters | Boolean | No | Add mandatory filters for segment rules (default: false) |
| DebugQueryBuilder | Boolean | No | Return SQL query for debugging (default: false) |
| SMSPhoneNumber | String | No | <Badge type="tip" text="New in v6.0.0" /> Look up a **phone-only contact** by mobile number. The number is normalized to E.164 and matched against the derived `<digits>@sms.invalid` address, so any spelling of one number finds the same contact. Cannot be combined with `RulesJSON` or `Rules`: it is a lookup for one number, and silently ANDing it into a filter the caller wrote would be worse than refusing. |

::: warning RulesJSON validation (new in v5.9.3)
When `RulesJSON` is supplied it is validated **before** the search runs. A payload that cannot produce a filter is rejected with `ErrorCode 6`.

Rejected payloads:

- anything that is not a JSON **string** (send `RulesJSON` as a JSON-encoded string, not as a nested array/object, even when posting an `application/json` body);
- a string that is not syntactically valid JSON;
- a structurally empty payload in which no rule carries a `type` key — e.g. `[]`, `[[]]`, `[[{}]]`, `[[[]]]`;
- a payload whose only rules use a `type` the segment engine does not recognise, or whose rules are nested more than three levels deep (the engine does not evaluate level 3 or deeper).

Previously such a payload silently degraded to *no filter at all*, so the search returned **every subscriber in the list** together with `"Success": true` — indistinguishable from a deliberate whole-list search. Callers that relied on that response were receiving unfiltered results without any indication the filter had been discarded.

Omitting `RulesJSON`, or sending it as an empty string, is unaffected: that remains the documented "no filter, return the whole list" call. Filtering via the legacy `Rules` string parameter is also unaffected.
:::

::: warning `RecordsPerRequest: 0` is not supported here
`0` is **not** interpreted as "all records" on this command, unlike the admin campaign endpoints. Always pass a positive page size and paginate with `RecordsFrom`.

A JSON integer `0` falls back to the default of 25. A form-encoded `0` or the JSON string `"0"` reaches the segment engine as `LIMIT 0` and returns **no rows at all**.
:::

::: warning A failed subscriber query is an error (changed in v6.0.1)
If the subscriber listing query fails in the database (for example a statement timeout, a deadlock or a lost connection), the command returns `Success: false` with `ErrorCode 7` and `ErrorText "Subscriber query failed"`, and writes the database error to the application error log. Before v6.0.1 it returned `Success: true` with an empty `Subscribers` array, while `TotalSubscribers` still carried the correct non-zero count. Treat `ErrorCode 7` as a server-side failure and retry, not as an empty page.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscribers.search",
    "SessionID": "your-session-id",
    "ListID": 123,
    "Operator": "and",
    "RulesJSON": "[[{\"type\":\"fields\",\"field_id\":\"EmailAddress\",\"operator\":\"contains\",\"value\":\"example\"}]]",
    "RecordsPerRequest": 50,
    "RecordsFrom": 0
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "TotalSubscribers": 150,
  "Subscribers": [
    {
      "SubscriberID": 456,
      "EmailAddress": "user@example.com",
      "SubscriptionStatus": "Subscribed",
      "SubscriberTags": [],
      "Suppressed": false,
      "TotalRevenue": 0
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [6],
  "ErrorText": ["Invalid RulesJSON syntax. It must be a properly formatted JSON payload"]
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Missing Operator parameter
3: ListID not found
4: Problem with the segment engine
5: Segment recursion limit exceeded
6: Invalid RulesJSON syntax. It must be a properly formatted JSON payload
7: Subscriber query failed (the listing query failed in the database; see the application error log) (v6.0.1)
8002: Invalid SMSPhoneNumber (not E.164 or convertible to it, or outside 8 to 15 digits)
8007: SMSPhoneNumber was combined with RulesJSON or Rules
```

:::

Each subscriber's `Suppressed` flag is computed for the addresses on the returned page. It is `true` when a send to this list would drop the address. See [Get a Subscriber](#get-a-subscriber) for the full definition (changed in v6.0.1). If that lookup fails in the database, the call answers error code `7`.

## Import Subscribers (Legacy Multi-Step)

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Import`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

::: warning DEPRECATED
This is a legacy multi-step import endpoint. **Use [`subscribers.import.post`](#import-subscribers-modern-single-step) (via `/api/v1/subscribers.import`) for new integrations.**

The modern endpoint provides:
- Single-step import (no multi-step workflow)
- Support for CSV, Mailchimp, ActiveCampaign, and Drip imports
- Better error handling and validation
- Webhook notifications on completion
- Tag assignment during import
:::

**Request Body Parameters (Step 1):**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscribers.import`     |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ImportStep | Integer | Yes     | Import step: 1 or 2                   |
| ListID    | Integer| No       | ID of the subscriber list             |
| ImportType | String | Yes      | Import type: Copy or File. `MySQL` was removed in v6.0.9 and returns error code 17 |
| ImportData | String | Conditional | CSV data (required if ImportType = Copy) |
| ImportFileName | String | Conditional | File name within the imports directory (required if ImportType = File). Provide a bare filename only — any path components are stripped (`basename`), so a value containing `/` or `..` is reduced to just the filename. |
| FieldTerminator | String | No | Field delimiter (default: ,)          |
| FieldEncloser | String | No  | Field encloser (default: ")           |
| MappedFields | Object | Conditional | Step 2 only. Maps each import column to a target field, **keyed by the column identifiers (`FIELD1`, `FIELD2`, …) returned in the Step 1 `ImportFields` response** — e.g. `{"FIELD1": "EmailAddress", "FIELD2": "5"}`. At least one column must map to `EmailAddress`. |

::: danger Removed in v6.0.9 (#4287)
The `MySQL` import type and its `ImportMySQLHost`, `ImportMySQLPort`, `ImportMySQLUsername`, `ImportMySQLPassword`, `ImportMySQLDatabase` and `ImportMySQLQuery` parameters are removed. It let the caller point the server at any MySQL host and run any SQL statement there. `ImportType=MySQL` now returns error code `17` before any connection is made. To import contacts from an external MySQL database, use [List Sync](/v6.0.12/api-reference/lists#list-sync) instead.
:::

::: warning Fixed in v5.9.3 (#2338)
Prior to v5.9.3, `File`-type imports through the public API always failed at Step 2 with error code `8` ("EmailAddress field not mapped"), because the nested `MappedFields` keys were case-folded and no longer matched the uppercase `FIELD1`/`FIELD2`/… column identifiers. This is fixed — send `MappedFields` keyed by the `FIELDn` identifiers exactly as returned in the Step 1 `ImportFields` response (case is normalized for you).
:::

::: code-group

```bash [Example Request - Step 1]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscribers.import",
    "SessionID": "your-session-id",
    "ImportStep": 1,
    "ListID": 123,
    "ImportType": "Copy",
    "ImportData": "email,name\nuser@example.com,John Doe",
    "FieldTerminator": ",",
    "FieldEncloser": "\""
  }'
```

```json [Success Response - Step 1]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "ImportID": 789,
  "ImportFields": [
    {
      "FIELD1": "email",
      "FIELD2": "name"
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1
}
```

```txt [Error Codes]
0: Success
1: Missing ImportType parameter
2: Missing ImportData parameter
3: Invalid ImportStep
4: Invalid ListID
5: Failed to parse CSV data
6: Import record already processed
7: EmailAddress field mapped more than once
8: EmailAddress field not mapped
9: Missing ImportFileName parameter
13: Import file does not exist
17: Import type not supported (includes MySQL, removed in v6.0.9)
18: File size exceeds maximum allowed size
```

:::

## Export Subscribers (Create Export Job)

<Badge type="info" text="POST" /> `/api/v1/subscribers.export`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Import`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscribers.export.post` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| RulesJSON | Array  | Yes      | JSON rules for filtering subscribers  |
| RulesOperator | String | Yes   | Rules operator: and, or               |
| ExportFormat | String | Yes   | Export format: `csv`, `tab` (tab-separated), `xml` or `json`. <Badge type="tip" text="New in v6.0.10" /> `tab` and `xml` are accepted |
| FieldsToExport | Array | Yes  | Array of field names to export. Each element must be a string (v6.0.10) |
| Target    | String | No       | What to export: Active, Suppressed, Unsubscribed, Soft bounced, Hard bounced, a segment ID, or empty. See "Choosing what to export" below |

**Choosing what to export:**

- **A status** (`Active`, `Suppressed`, `Unsubscribed`, `Soft bounced`, `Hard bounced`): exports every contact of the list with that status. `RulesJSON` and `RulesOperator` are ignored.
- **A segment ID**: exports the contacts that match `RulesJSON`. The segment must belong to the list.
- **Omitted or empty**: exports the contacts of the list that match `RulesJSON`, combined with `RulesOperator`. An empty `RulesJSON` (`[]`) exports **every contact of the list**, including unsubscribed and bounced contacts. If `RulesJSON` is not empty but holds no rule that can be applied, the export job ends as `Failed` instead of exporting the whole list.

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/subscribers.export \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscribers.export.post",
    "SessionID": "your-session-id",
    "ListID": 123,
    "RulesJSON": [],
    "RulesOperator": "and",
    "ExportFormat": "csv",
    "FieldsToExport": ["EmailAddress", "SubscriptionDate"],
    "Target": "Active"
  }'
```

```json [Success Response]
{
  "ExportID": 456
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 1,
      "Message": "Missing ListID parameter"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Missing RulesJSON parameter
3: Missing RulesOperator parameter
4: Missing ExportFormat parameter
5: Missing FieldsToExport parameter
6: Invalid ListID parameter
7: Invalid RulesJSON syntax
8: RulesOperator must be either "and" or "or"
9: ExportFormat must be one of "csv", "json", "xml" or "tab"
10: List not found
11: Target must be valid status or segment ID
12: Segment not found
13: FieldsToExport must be a list of field names (v6.0.10)
```

:::

## Get Export Job Status

<Badge type="info" text="GET" /> `/api/v1/subscribers.export`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Import`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscribers.export.get` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| ExportID  | Integer| No       | ID of the export job (omit to list all export jobs) |
| Download  | Boolean| No       | Download the export file (only when ExportID provided and status is Completed). <Badge type="warning" text="Changed in v6.0.10" /> A `json` export is served as `application/json` with a `.json` file name; before, it was labelled as CSV |

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/subscribers.export?Command=subscribers.export.get&SessionID=your-session-id&ListID=123&ExportID=456"
```

```json [Success Response]
{
  "ExportJob": {
    "ExportID": 456,
    "Module": "SubscriberExport",
    "Status": "Completed",
    "ExportOptions": {
      "Command": "ExportSubscribers",
      "ListID": 123,
      "FileFormat": "csv",
      "Fields": ["EmailAddress", "SubscriptionDate"]
    },
    "SubmittedAt": "2025-01-01 12:00:00",
    "FinishedAt": "2025-01-01 12:05:00",
    "DownloadSize": 1024000
  }
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 1,
      "Message": "Missing ListID parameter"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Invalid ListID parameter
3: Invalid ExportID parameter
4: List not found
5: Invalid ExportID parameter
6: Export job not found
7: Export file has expired and is no longer available for download (HTTP 410)
```

:::

::: warning Export file retention
Completed export result files are removed automatically after `EXPORT_FILE_RETENTION_DAYS` (default 30 days) by the export cleanup cron. When a `Download` is requested for a `Completed` export whose file has already been cleaned up, this endpoint responds with **HTTP 410 Gone** and error `Code 7`. The export job record itself is preserved, so listing export jobs still returns the (now file-less) row. Re-submit the export to obtain a fresh file.
:::

::: tip Listing export jobs
<Badge type="tip" text="New in v6.0.10" /> When `ExportID` is omitted, each row of `ExportJobs` also carries `DownloadSize`: the size of the result file in bytes when the job is `Completed` and its file still exists, otherwise `false`. A `Completed` row with `DownloadSize: false` is an export whose file the retention cleanup removed. Rows include exports queued from the legacy export screen, whose `ExportOptions` carry `ExportListID` instead of `ListID`. A renamed job carries its name in `ExportOptions.ProcessName`.
:::

## Rename Export Job

<Badge type="info" text="PATCH" /> `/api/v1/subscribers.export` <Badge type="tip" text="New in v6.0.10" />

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Import`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Renames one of your subscriber export jobs. The name is stored in the job's `ExportOptions.ProcessName` and is returned by `subscribers.export.get`. Export jobs of other accounts are never found.

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscribers.export.update` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ExportID  | Integer| Yes      | ID of the export job                  |
| Name      | String | Yes      | New name, 1 to 255 characters after trimming |

::: code-group

```bash [Example Request]
curl -X PATCH https://example.com/api/v1/subscribers.export \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscribers.export.update",
    "SessionID": "your-session-id",
    "ExportID": 456,
    "Name": "Q4 CRM sync"
  }'
```

```json [Success Response]
{
  "ExportID": 456,
  "Name": "Q4 CRM sync"
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 5,
      "Message": "Export job not found"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing ExportID parameter
2: Missing Name parameter
3: Invalid ExportID parameter
4: Name must be 255 characters or fewer
5: Export job not found (HTTP 404)
6: The export job could not be renamed (HTTP 500)
```

:::

## Delete Export Job

<Badge type="info" text="DELETE" /> `/api/v1/subscribers.export` <Badge type="tip" text="New in v6.0.10" />

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Import`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Deletes one of your finished subscriber export jobs and its result file. Only a job whose status is `Completed` or `Failed` can be deleted. A job that is still pending or running is refused with HTTP 409. Export jobs of other accounts are never found. Send the parameters in the query string: a `DELETE` request to `/api/v1/subscribers.export` reads no request body.

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscribers.export.delete` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ExportID  | Integer| Yes      | ID of the export job                  |

::: code-group

```bash [Example Request]
curl -X DELETE "https://example.com/api/v1/subscribers.export?SessionID=your-session-id&ExportID=456"
```

```json [Success Response]
{
  "ExportID": 456
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 4,
      "Message": "The export job is still running and cannot be deleted"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing ExportID parameter
2: Invalid ExportID parameter
3: Export job not found (HTTP 404)
4: The export job is still running and cannot be deleted (HTTP 409)
5: The export job could not be deleted (HTTP 500)
```

:::

## Import Subscribers (Modern Single-Step)

<Badge type="info" text="POST" /> `/api/v1/subscribers.import`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Import`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscribers.import.post` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| AddToGlobalSuppressionList | Boolean | Yes | Add failed imports to global suppression |
| AddToSuppressionList | Boolean | Yes | Add failed imports to list suppression |
| UpdateDuplicates | Boolean | Yes | Update existing subscribers on duplicate |
| TriggerActions | Boolean | Yes | Trigger autoresponders and journeys   |
| Tags      | Array  | Yes      | Array of tag names to apply to imported subscribers |
| ImportFrom | Object | Yes     | Import source configuration           |
| ImportFrom.CSV.URL | String | Conditional | URL to fetch CSV data (required if ImportFrom.CSV.Data not provided). **Changed in v6.0.0:** must be a publicly reachable `http` or `https` URL. Any other scheme, or a host resolving to a loopback, private, link-local or carrier-grade NAT address, or a host that cannot be resolved, is refused with error 18 before the fetch is attempted |
| ImportFrom.CSV.Data | String | Conditional | CSV data string (required if ImportFrom.CSV.URL not provided) |
| ImportFrom.CSV.FieldTerminator | String | Yes (for CSV) | Field delimiter |
| ImportFrom.CSV.FieldEncloser | String | No | Field encloser (default: empty) |
| ImportFrom.CSV.EscapedBy | String | Yes (for CSV) | Escape character |
| ImportFrom.CSV.MappedFields | Object | Yes (for CSV) | Field mapping (FieldName: CustomFieldID or EmailAddress) |
| ImportStatusUpdateWebhookURL | String | No | Webhook URL to notify on import completion. **Changed in v6.0.0:** validated by the same rule as `ImportFrom.CSV.URL` and refused with the new error 28. This parameter had no validation before |

::: tip Importing phone-only contacts
<Badge type="tip" text="New in v6.0.0" /> Map a column to `SMSPhoneNumber` instead of `EmailAddress` to import **phone-only contacts**. Each number is normalized to E.164, the subscriber's address is derived from it as `<digits>@sms.invalid`, and the normalized number is also written to the list's configured mobile phone custom field.

Exactly one identity column is required, so a file mapping both `EmailAddress` and `SMSPhoneNumber` is refused: it would be supplying the identity twice.

The target list must have a mobile phone number field configured in its SMS settings first, through `list.sms.settings.update`.

A row whose number cannot be normalized is skipped rather than imported with a broken address, and counted in the processed total.

Header detection differs for these files and you do not need to do anything about it. An ordinary CSV is treated as having a header when its first row contains no email address; a phone-only file contains none in any row, so the first row is instead judged by whether its phone column holds something that normalizes. A label does not, a number does, so a headerless file keeps its first contact.
:::

::: tip Row count and immediate or background import
For `ImportFrom.CSV.Data`, the endpoint counts the rows before it creates the import, and stores the count as the import's `TotalSubscribers`. Lines are split on `\n` and trailing empty lines are ignored. A file with one line counts as one row. Otherwise the first row is a header, and is not counted, unless one of its fields is a valid email address. <Badge type="warning" text="Changed in v6.0.1" /> When a column is mapped to `SMSPhoneNumber`, a first row whose phone column normalizes to a phone number is also counted as data, so a headerless phone-only file is no longer counted one row short. The first row is split with the request's `FieldTerminator` and `FieldEncloser` (`"` when the encloser is empty).

When that count is at most `RUN_IMPORT_IN_SYNC_FOR_SUBSCRIBERS_LESS_THAN` (default `50`), the import runs during the request and the response's `ImportType` is `sync`. A larger file, and every import from `ImportFrom.CSV.URL` or another source, is queued for the import worker and `ImportType` is `async`. For those other sources, `TotalSubscribers` is stored as `0` when the import is created. Because the phone-only count is now one higher, a headerless phone-only file with exactly one row more than the setting now runs in the background, where before v6.0.1 it ran during the request.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/subscribers.import \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscribers.import.post",
    "SessionID": "your-session-id",
    "ListID": 123,
    "AddToGlobalSuppressionList": false,
    "AddToSuppressionList": false,
    "UpdateDuplicates": true,
    "TriggerActions": true,
    "Tags": ["newsletter", "2025"],
    "ImportFrom": {
      "CSV": {
        "Data": "email,name\nuser@example.com,John Doe",
        "FieldTerminator": ",",
        "FieldEncloser": "\"",
        "EscapedBy": "\\",
        "MappedFields": {
          "FIELD1": "EmailAddress",
          "FIELD2": "1"
        }
      }
    }
  }'
```

```json [Success Response]
{
  "ImportID": 789,
  "ImportType": "async"
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 1,
      "Message": "Missing ListID parameter"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Missing FieldTerminator parameter
4: Missing AddToGlobalSuppressionList parameter
5: Missing AddToSuppressionList parameter
6: Missing UpdateDuplicates parameter
7: Missing TriggerActions parameter
8: Missing MappedFields parameter
9: Invalid AddToGlobalSuppressionList parameter
10: Invalid AddToSuppressionList parameter
11: Invalid UpdateDuplicates parameter
12: Invalid TriggerActions parameter
13: Invalid MappedFields parameter
14: ImportFrom source must be provided
15: Fields are not mapped
16: Missing EscapedBy parameter
17: Field mapping is invalid (v6.0.2: the error object also carries a Reason key naming the cause, see below)
18: ImportFrom.CSV.URL remote data fetch failure, or (v6.0.0) the URL is not a publicly reachable http or https URL
28: ImportStatusUpdateWebhookURL is not a publicly reachable http or https URL (v6.0.0)
19: List not found
20: Invalid ListID parameter / Failed to create import record
21: Missing Tags parameter
```

:::

### Error 17 and its Reason

Before it accepts the job, the import checks the mapping and the first two lines after the header line of the CSV (the first line is always read as the header). When that check fails, it returns error 17 with the unchanged message `Field mapping is invalid` and, since v6.0.2, an additional `Reason` key on that error object. The `Reason` names the row and the column, never the cell value. Other error objects carry no `Reason` key, so a client that reads only `Code` and `Message` sees no change.

| Reason | Meaning |
|---|---|
| `no column is mapped as EmailAddress or SMSPhoneNumber` | `MappedFields` has no identity column. |
| `both EmailAddress and SMSPhoneNumber are mapped` | `MappedFields` maps two identity columns. Map one. |
| `row N, column M (mapped as EmailAddress) is empty` | Line N after the header line has no value in identity column M. Both count from 1. A blank line counts as a line but is not checked. |
| `row N, column M (mapped as EmailAddress) is not a valid email address` | The value fails email validation. |
| `row N, column M (mapped as SMSPhoneNumber) is not a valid phone number` | The value cannot be normalized to an E.164 number. |
| `row N, column M (mapped as ...) is missing` | The row has fewer columns than the mapping. |
| `no CSV data rows to validate`, `no fields are mapped` | The CSV data or the field map is empty. |

```json [Error Response: empty identity column]
{
  "Errors": [
    {
      "Code": 17,
      "Message": "Field mapping is invalid",
      "Reason": "row 1, column 5 (mapped as EmailAddress) is empty"
    }
  ]
}
```

An empty or invalid identity value on one of those two lines still refuses the whole request. Later rows are checked by the import worker, which skips each bad row and imports the rest.

## Get Import Job Status

<Badge type="info" text="GET" /> `/api/v1/subscribers.import`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Import`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

::: info Import screening
A finished import is screened for the operator with fixed rules on a sample of up to 2,000 addresses (role mailboxes, invalid syntax, domains without mail servers, spam-trap patterns, addresses that bounced or complained anywhere on the platform, and the free-mail mix against your other lists). By default this only flags. Addresses that bounced or complained on other accounts only flag the import for the operator: they never hold it and never appear in the reason. When the operator set the user group's import screening to hold and the import scored at or above the threshold without that history, `ImportJob` adds `Screening` with `Status` (`held`, or `released` once the operator released it) and a plain `Reason`, and campaigns to the list wait for approval until the release. Otherwise the response is unchanged. Added in v6.0.2.
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscribers.import.get` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| ImportID  | Integer| Yes      | ID of the import job                  |

`ImportStatus` is one of `Not Ready`, `Pending`, `Importing`, `Completed` or `Failed`. `Completed` and `Failed` are final.

::: warning `Failed` import status (changed in v6.0.1)
An import that stops before it finishes (the account reached its subscriber limit, the import file could not be read, the email address field was not mapped, or subscriber data could not be fetched from the import source) now ends as `Failed`. Before v6.0.1 it ended as `Completed`, the same as a successful import. Subscribers imported before the failure stay on the list and are counted in `TotalImported`. Imports that failed before the upgrade keep the status `Completed`. The `ImportStatusUpdateWebhookURL` completion call is still sent only when an import completes, not when it fails.
:::

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/subscribers.import?Command=subscribers.import.get&SessionID=your-session-id&ListID=123&ImportID=789"
```

```json [Success Response]
{
  "ImportJob": {
    "ImportID": 789,
    "ImportDate": "2025-01-01 12:00:00",
    "FinishedAt": "2025-01-01 12:05:00",
    "ImportStatus": "Completed",
    "FailedData": "",
    "TotalSubscribers": 1000,
    "TotalImported": 950,
    "TotalDuplicates": 30,
    "TotalFailed": 20
  }
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 1,
      "Message": "Missing ListID parameter"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Missing ImportID parameter
3: Invalid ListID parameter
4: Invalid ImportID parameter
5: List not found
6: Invalid ImportID parameter
7: Import job not found
```

:::

## Get Duplicate or Failed Import Rows <Badge type="tip" text="New in v6.0.11" />

<Badge type="info" text="GET" /> `/api/v1/subscribers.import.rows`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Import`
- Rate limit: 120 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Returns the rows an import rejected: the duplicates, or the rows that failed for another reason. The set can be large, so it comes back one slice at a time. Call with `Offset` 0, then pass each response's `NextOffset` back as `Offset` until `HasMore` is `false`. A slice holds up to 1 MB of row data and always ends on a whole row. The one exception is a single row longer than a slice: it comes back in pieces over several slices, the earlier pieces with an empty `Reason`. Rows recorded by much older versions of the import worker also have an empty `Reason`. A value that spans more than 1,000 lines is not kept whole: each of its lines comes back as its own row, the earlier lines with an empty `Reason` and the last line with the reason.

Each row has `Value`, what the import file held in the identity column (an email address, or a phone number for an SMS import), and `Reason`, a machine-readable label such as `duplicate`, `invalid`, `unsubscribed`, `limit_exceeded`, `invalid_phone_number`, `email_address_on_sms_only_list` or `phone_only_on_double_optin_list`. `Value` is taken from the uploaded file as it is and may contain line breaks, so escape it before you display it or write it to a spreadsheet.

`TotalFailed` in [Get Import Job Status](#get-import-job-status) counts the duplicates as well, so the `failed` rows number `TotalFailed` minus `TotalDuplicates`.

**Request Body Parameters:**

| Parameter | Type    | Required | Description |
|-----------|---------|----------|-------------|
| Command   | String  | Yes      | API command: `subscribers.import.rows` |
| SessionID | String  | No       | Session ID obtained from login |
| APIKey    | String  | No       | API key for authentication |
| ListID    | Integer | Yes      | ID of the subscriber list the import ran on |
| ImportID  | Integer | Yes      | ID of the import job |
| Type      | String  | Yes      | Which rows to return. Possible values: `duplicates`, `failed` |
| Offset    | Integer | No       | Where the slice starts: 0 (the default) for the first slice, then the previous response's `NextOffset` |

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/subscribers.import.rows?Command=subscribers.import.rows&SessionID=your-session-id&ListID=123&ImportID=789&Type=failed&Offset=0"
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "ImportID": 789,
  "Type": "failed",
  "Rows": [
    { "Value": "not-an-address", "Reason": "invalid" },
    { "Value": "sam@example.com", "Reason": "unsubscribed" }
  ],
  "NextOffset": 1048570,
  "HasMore": true
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 7,
  "ErrorText": "Import job not found"
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Missing ImportID parameter
3: Invalid ListID parameter
4: Invalid ImportID parameter
5: Invalid Type parameter. Use duplicates or failed
6: Invalid Offset parameter
7: Import job not found (also for an import of another account or another list)
8: The import rows could not be read
```

:::

## Prepare Import from Third-Party Service

<Badge type="info" text="POST" /> `/api/v1/subscribers.import`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Import`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

This endpoint prepares import by fetching metadata from third-party services (Mailchimp, ActiveCampaign, Drip).

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscribers.import.prepare` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ImportFrom | Object | Yes     | Import source configuration           |
| ImportFrom.Mailchimp.APIKey | String | Conditional | Mailchimp API key |
| ImportFrom.Mailchimp.Server | String | Conditional | Mailchimp server (e.g., us1) |
| ImportFrom.ActiveCampaign.APIKey | String | Conditional | ActiveCampaign API key |
| ImportFrom.ActiveCampaign.AccountName | String | Conditional | ActiveCampaign account name |
| ImportFrom.Drip.APIKey | String | Conditional | Drip API key |

::: code-group

```bash [Example Request - Mailchimp]
curl -X POST https://example.com/api/v1/subscribers.import \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscribers.import.prepare",
    "SessionID": "your-session-id",
    "ImportFrom": {
      "Mailchimp": {
        "APIKey": "your-mailchimp-api-key",
        "Server": "us1"
      }
    }
  }'
```

```json [Success Response - Mailchimp]
{
  "Lists": [
    {
      "ID": "abc123",
      "Name": "Newsletter List",
      "ActiveSubscribersCount": 1500,
      "SubscribersCount": 2000,
      "MergeFields": [
        {
          "ID": "FNAME",
          "Name": "First Name",
          "Type": "text"
        }
      ],
      "Tags": [
        {
          "ID": 456,
          "Name": "VIP"
        }
      ],
      "Groups": []
    }
  ]
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 1,
      "Message": "ImportFrom.Mailchimp.APIKey, ImportFrom.ActiveCampaign.APIKey or ImportFrom.Drip.APIKey must be provided"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: ImportFrom source must be provided
2: Invalid ImportFrom source
3: ActiveCampaign API key is missing
4: ActiveCampaign account name is missing
5: ActiveCampaign Error
7: Mailchimp API key is missing
8: Mailchimp server is missing
9: Mailchimp Error / Drip Error
11: Mailchimp Error While Retrieving Lists
12: Mailchimp Error While Retrieving Merge Fields
13: Mailchimp Error While Retrieving Tags
14: Mailchimp Error While Retrieving Interest Categories
15: Mailchimp Error While Retrieving Interests
16-23: Various third-party API errors
```

:::

## Get Subscribers List

<Badge type="info" text="GET" /> `/api/v1/subscribers.get`

::: tip API Usage Notes
- Authentication required: User API Key. Admin authentication is also accepted with `Access=admin` and `UserID` (see Admin usage below)
- Required permissions: `Subscribers.Get`
- v1 REST alias: `GET /api/v1/subscribers.get`. Legacy access via `/api.php` is also supported
:::

::: tip Admin usage (v5.9.6, #2775)
This command also accepts admin authentication. Pass `AdminAPIKey` (or an admin `SessionID`), `Access=admin`, and `UserID` naming the account to act on; the response is exactly what that account's own API key would receive. Without `Access=admin` the call is treated as a user call, so existing integrations are unaffected. `UserID` is ignored under user authentication. Admin-only error codes: `5001` UserID missing or invalid, `5002` user not found, `5003` user outside the user groups a restricted sub-admin may access. Requires the `User.Edit` privilege when `ADMIN_API_ENFORCE_PRIVILEGES` is on.
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscribers.get`        |
| UserID | Integer | Admin only | Account to act on when calling with admin authentication and `Access=admin`. Ignored under user authentication (v5.9.6, #2775) |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| SubscriberListID | Integer | Yes | ID of the subscriber list           |
| SubscriberSegment | String | Yes | Segment: Active, Suppressed, Unsubscribed, Soft bounced, Hard bounced, Opt-in pending, or segment ID |
| RecordsPerRequest | Integer | No | Number of records to return (default: 25) |
| RecordsFrom | Integer | No   | Offset for pagination (default: 0)    |
| OrderField | String | No      | Field to order by (default: EmailAddress) |
| OrderType | String | No       | Order direction: ASC, DESC (default: ASC) |
| SearchField | String | No      | Field to search in. Must be a default search field (`EmailAddress`, `SubscriberID`, `SubscriptionDate`, `SubscriptionIP`, `OptInDate`) or the **numeric ID** of a custom field. Any other value is rejected with `ErrorCode 4`. |
| SearchKeyword | String | No    | Search keyword                        |

::: danger `RecordsPerRequest: 0` is not supported here
`0` is **not** interpreted as "all records" on this command, unlike the admin campaign endpoints. Always pass a positive page size and paginate with `RecordsFrom`.

What `0` actually does depends on how you send it and which segment you request, and neither outcome is useful:

- a JSON integer `0` falls back to the default of 25;
- a form-encoded `0` or the JSON string `"0"` on a **segment ID** produces `LIMIT 0, 0` and returns **no rows**;
- a form-encoded `0` or the JSON string `"0"` on any **named** segment (`Active`, `Suppressed`, `Unsubscribed`, …) drops the `LIMIT` entirely and reads the **whole subscriber table** for that list into memory. On a large list this will exhaust memory or time out.

Use `RecordsPerRequest` with `RecordsFrom` to page through a large list.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscribers.get",
    "SessionID": "your-session-id",
    "SubscriberListID": 123,
    "SubscriberSegment": "Active",
    "RecordsPerRequest": 50,
    "RecordsFrom": 0,
    "OrderField": "SubscriptionDate",
    "OrderType": "DESC"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Subscribers": [
    {
      "SubscriberID": 456,
      "EmailAddress": "user@example.com",
      "SubscriptionStatus": "Subscribed",
      "SubscriptionDate": "2025-01-01 12:00:00"
    }
  ],
  "TotalSubscribers": 1500
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1
}
```

```txt [Error Codes]
0: Success
1: Missing SubscriberListID parameter
2: Missing SubscriberSegment parameter
3: Invalid ListID or list does not belong to user
4: Invalid SearchField (not a default search field or a numeric custom-field ID)
```

:::

**`SubscriberSegment = Suppressed`:** `Subscribers` lists the list's [effective suppression view](./suppression.md#effective-suppression-view-of-a-list), one entry per address with the columns `SuppressionID`, `RelListID`, `RelOwnerUserID`, `SuppressionSource`, `EmailAddress`, `Reason` and the additive `Scope`. `OrderField` accepts one of those columns (other values order by `EmailAddress`). Before v6.0.1 only `PerList` entries were returned. `TotalSubscribers` counts the same set and is cached for up to 300 seconds. With `SearchField=EmailAddress` and a `SearchKeyword`, `Subscribers` holds the entries of that view whose address contains the keyword and `TotalSubscribers` counts them (before v6.0.1 this combination ended in a PHP fatal error). Suppression entries have no other searchable field, so any other `SearchField` returns no entries and `TotalSubscribers: 0`. A database failure answers with the API hard-failure envelope (HTTP 500, `ErrorCode: 100005`) instead of an empty segment, with or without a keyword.

## Update a Subscriber

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key or Subscriber session
- Required permissions: `Subscriber.Update`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.update`      |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| SubscriberID | Integer | Yes   | ID of the subscriber                  |
| SubscriberListID | Integer | Yes | ID of the subscriber list           |
| EmailAddress | String | No    | New email address. <Badge type="tip" text="Fixed in v6.0.6" /> Sending the stored address back, in any letter case, is not an address change: the other lists and global field values are left as they are. <Badge type="warning" text="Changed in v6.0.10" /> Refused for a subscriber session with `ErrorCode 12`. |
| SubscriptionStatus | String | No | New status: Opt-In Pending, Subscribed, Opt-Out Pending, Unsubscribed. <Badge type="warning" text="Changed in v6.0.10" /> A subscriber session (`Access=subscriber`) may only set `Unsubscribed` or `Opt-Out Pending`. Any other value answers `ErrorCode 12`. |
| UnsubscriptionIP | String | No | IP address for unsubscription. <Badge type="warning" text="Changed in v6.0.10" /> Ignored for a subscriber session, which records the request's IP address. |
| UnsubscriptionDate | String | No | Date for unsubscription (Y-m-d H:i:s). <Badge type="warning" text="Changed in v6.0.10" /> Ignored for a subscriber session, which records the request time. |
| BounceType | String | No      | Bounce type: Not Bounced, Soft, Hard. <Badge type="warning" text="Changed in v6.0.10" /> Refused for a subscriber session with `ErrorCode 12`. |
| Fields    | Object | No       | Custom field values (CustomFieldID: value). Keys are matched **case-insensitively** — see the note below. |
| EnforceRequiredFields | Boolean | No | <Badge type="tip" text="New in v5.9.3" /> Opt in to the corrected validation and uniqueness checks: when `true`, they are evaluated against the submitted value on their own, and `IgnoreAllOtherCustomFieldsExceptGivenOnes` filters on the keys of `Fields`. Defaults to `false`, which preserves historical behaviour for those checks. <Badge type="warning" text="Changed in v6.0.1" /> A required field submitted empty (`[]`, `[""]`, `["", "", ""]`, whitespace only) is rejected with `ErrorCode 8` whatever this flag says. Same flag name as `subscriber.subscribe` and `subscriber.create`. See the warning below. |
| IgnoreAllOtherCustomFieldsExceptGivenOnes | Boolean | No | Only update specified fields (default: false) |
| TriggerEvents | Boolean | No   | Trigger journey events (default: true) |
| SMSPhoneNumber | String | No | <Badge type="tip" text="New in v6.0.0" /> New mobile number for a phone-only contact. Changing it re-derives the contact's address and rewrites the list's mobile phone custom field together, so the two never disagree. Moving a contact onto a number another contact on the list already holds is refused (`8006`). The number is normalized to E.164 and the contact's address is derived from it as `<digits>@sms.invalid`, a domain RFC 2606 reserves so it can never receive email. Supplying both this and `EmailAddress` is an error (`8007`), and supplying a raw `@sms.invalid` address as `EmailAddress` is refused (`8001`). |

::: tip Phone-only contacts
`SMSPhoneNumber` addresses a contact that has a mobile number and no email address, for SMS campaigns and SMS journey actions.

Two spellings of one number always resolve to the same contact: `+1 (555) 010-0100`, `15550100100` and `5550100100` all normalize to `15550100100@sms.invalid`. A number without a country code is resolved using `SMS_SUPPRESSION_DEFAULT_COUNTRY_CODE`. A national number written with a trunk-prefix zero, such as the UK `07700900123`, is **not** converted and is rejected with `8002`; strip the trunk prefix or pass the number in international form.

A phone-only contact is never sent email. Its address reads as suppressed everywhere in the product, it is excluded from every email campaign audience, and no opt-in confirmation is sent to it.
:::

::: tip Custom-field names in `Fields` are matched case-insensitively
<Badge type="tip" text="Fixed in v5.9.3" /> The public API lowercases every request key, including the keys inside the nested `Fields` object. Until v5.9.3 this endpoint looked its custom-field values up in PascalCase, so **no** submission shape matched: on a list with a required custom field `subscriber.update` returned `ErrorCode 8` even when the value *was* submitted, and the validation and uniqueness checks were evaluated against an empty value rather than the submitted one (issue #2661).

`Fields` keys are now resolved case-insensitively, so `CustomField1`, `customfield1` and `CUSTOMFIELD1` are equivalent. The documented example below works verbatim.
:::

::: warning What `EnforceRequiredFields` changes
The key-casing fix is applied so that **no request that succeeded before can start failing** (the v6.0.1 required-field emptiness test in the first bullet is the one exception): with `EnforceRequiredFields` absent or false, a validation or uniqueness rejection requires the corrected check **and** the historical check to agree. In practice that means, by default:

- <Badge type="warning" text="Changed in v6.0.1" /> a **required** field submitted empty is rejected with `ErrorCode 8`, using the same test as `EnforceRequiredFields=true` (see the paragraph on missing values below). Before v6.0.1 an empty array or a whitespace-only value was accepted and stored blank by default. Exception: with `IgnoreAllOtherCustomFieldsExceptGivenOnes=true` and this flag off, the historical filter below skips almost every field, so the empty value is still accepted;
- a **required** field you submit is now accepted (previously `ErrorCode 8` regardless of what you sent);
- a value now seen to be **valid** is no longer rejected — e.g. a real URL in a `URL`-validated field previously failed with *"Custom field value is not an URL address"*;
- a value now seen to be **unique** is no longer rejected — previously a genuinely unique value could fail with `ErrorCode 9` because the empty lookup collided with another subscriber's empty value;
- but a value now seen to be **invalid** or a **duplicate** is still accepted, exactly as before. Rejecting those is new enforcement.

Set `EnforceRequiredFields=true` to apply the corrected checks on their own, which additionally:

- rejects a value that duplicates another subscriber's value in an `IsUnique` field (`ErrorCode 9`);
- rejects a value that fails the field's `ValidationMethod` (`ErrorCode 10`);
- makes `IgnoreAllOtherCustomFieldsExceptGivenOnes` filter on the **keys** present in `Fields` rather than on its values, so the fields you *did* submit are actually checked. With the flag off, that filter continues to skip effectively every field.

A required field counts as missing, with the flag on or off, when its value is an array with no non-empty member (`[]`, `[""]`, `[" "]`, `["", "", ""]`, evaluated recursively so the positional Date `(d, m, Y)` and Time `(H, i)` arrays are handled), a scalar that is empty once trimmed, or absent from `Fields`. A submitted `"0"` is always a real value and is never treated as missing. A request that sends `Fields` as a plain string instead of an object is treated as submitting no custom fields, so a list with a required field answers `ErrorCode 8`.

No new error codes are introduced. Two consequences worth calling out:

- On a list whose required field also has a `Numbers`, `Letters`, `Numbers and letters` or `Date` validation method, submitting an **invalid** value used to be rejected with `ErrorCode 8` and is now accepted and stored. `EnforceRequiredFields=true` rejects it with `ErrorCode 10`.
- Multi-value fields (Date, Time, checkbox groups) are checked for **presence** but not for validity or uniqueness, because those two helpers accept scalars only.

`EnforceRequiredFields` accepts the usual boolean spellings — `true`, `1`, `"1"`, `"true"`, `"yes"`, `"on"`. Anything else is treated as false.
:::

::: tip Removing the subscriber from suppression
<Badge type="tip" text="New in v6.0.1" /> Setting `SubscriptionStatus` to `Subscribed` or `Opt-In Pending`, or `BounceType` to `Soft` or `Not Bounced`, runs an unsuppress step that removes only the list owner's own suppression row for this list. Account-wide rows, system-wide rows, a list row recorded without an owner and suppression patterns stay in place. When the step runs, the response carries `StillSuppressed`, with the same shape as in [`suppression.delete`](./suppression.md#delete-from-suppression-list), for the subscriber's address on this list: an empty array when nothing suppresses it any more, or `null` when the lookup failed. `Success` is unchanged. Before v6.0.1 the step also deleted a list row recorded without an owner.

<Badge type="tip" text="Fixed in v6.0.6" /> Before v6.0.6 a request carrying the contact's current address was treated as an address change, and on an account that owns a list whose subscriber table no longer exists it failed with `ErrorCode 8008` ("The new address could not be written to every list holding this contact, so nothing was changed."). That made it impossible to re-subscribe a contact by sending the whole subscriber object back. An unchanged address now updates the status and fields directly, and a real address change skips lists that have no subscriber table, since they hold no contacts (issue #3882).
:::

::: warning What a subscriber session can change
<Badge type="warning" text="Changed in v6.0.10" /> When the call is made by the subscriber themself (`Access=subscriber`, the session `subscriber.login` opens), `subscriber.update` only lets the subscriber withdraw consent: `SubscriptionStatus` may be `Unsubscribed` or `Opt-Out Pending`. Setting `Subscribed` or `Opt-In Pending`, or sending any `BounceType` or `EmailAddress`, answers `ErrorCode 12` and changes nothing, because it would confirm a double opt-in without the confirmation link, lift a suppression, or carry the confirmed status onto an address that never confirmed (issues #4460 and #4466). `UnsubscriptionIP` and `UnsubscriptionDate` are ignored for a subscriber session. Profile edits that send only custom fields work as before. Calls made with the account's API key or session, and admin calls, are not affected.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.update",
    "SessionID": "your-session-id",
    "SubscriberID": 456,
    "SubscriberListID": 123,
    "EmailAddress": "newemail@example.com",
    "EnforceRequiredFields": true,
    "Fields": {
      "CustomField1": "Updated Value"
    }
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": ""
}
```

```json [Success Response (unsuppress step ran)]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "StillSuppressed": [
    { "EmailAddress": "foo@bar.com", "Scopes": ["AccountWide"] }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1
}
```

```txt [Error Codes]
0: Success
1: Missing SubscriberID parameter
2: Missing SubscriberListID parameter
3: Missing EmailAddress parameter
4: Invalid EmailAddress
5: Invalid ListID
6: Subscriber not found
7: Duplicate EmailAddress
8: Required custom field missing
9: Custom field value is not unique
10: Invalid custom field value
11: Unknown custom field ID(s) - ErrorCustomFieldIDs lists the invalid IDs
12: Not allowed for a subscriber session (SubscriptionStatus other than Unsubscribed or Opt-Out Pending, any BounceType, or any EmailAddress)
8001: A sms.invalid address was supplied as EmailAddress. Use SMSPhoneNumber instead
8002: Invalid SMSPhoneNumber (not E.164 or convertible to it, or outside 8 to 15 digits)
8003: The list has no mobile phone number field configured in its SMS settings
8004: A phone-only contact cannot be added to a double opt-in list
8005: A real email address cannot be added to an SMS-only list
8006: Another contact on this list already has that phone number
8007: Both EmailAddress and SMSPhoneNumber were supplied
```

:::

## Get a Subscriber

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key or Subscriber session
- Required permissions: `Subscribers.Get`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.get`         |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| EmailAddress | String | Conditional | Email address (required if SubscriberID not provided) |
| SubscriberID | Integer | Conditional | Subscriber ID (required if EmailAddress not provided) |
| IncludeJourneys | Boolean | No | Include journey data (default: true) |
| IncludeEvents | Boolean | No | Include website events (default: true) |
| IncludeActivity | Boolean | No | Include activity log (default: true) |
| IncludeRevenue | Boolean | No | Include revenue data (default: true) |
| IncludeTags | Boolean | No | Include tags (default: true)          |
| IncludeSegments | Boolean | No | Include segments (default: true)      |
| SMSPhoneNumber | String | No | <Badge type="tip" text="New in v6.0.0" /> Look the contact up by mobile number instead of `EmailAddress`. Normalized to the same address the contact was created with, so callers never need to know the address format. The number is normalized to E.164 and the contact's address is derived from it as `<digits>@sms.invalid`, a domain RFC 2606 reserves so it can never receive email. Supplying both this and `EmailAddress` is an error (`8007`), and supplying a raw `@sms.invalid` address as `EmailAddress` is refused (`8001`). |

::: tip Phone-only contacts
`SMSPhoneNumber` addresses a contact that has a mobile number and no email address, for SMS campaigns and SMS journey actions.

Two spellings of one number always resolve to the same contact: `+1 (555) 010-0100`, `15550100100` and `5550100100` all normalize to `15550100100@sms.invalid`. A number without a country code is resolved using `SMS_SUPPRESSION_DEFAULT_COUNTRY_CODE`. A national number written with a trunk-prefix zero, such as the UK `07700900123`, is **not** converted and is rejected with `8002`; strip the trunk prefix or pass the number in international form.

A phone-only contact is never sent email. Its address reads as suppressed everywhere in the product, it is excluded from every email campaign audience, and no opt-in confirmation is sent to it.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.get",
    "SessionID": "your-session-id",
    "ListID": 123,
    "EmailAddress": "user@example.com",
    "IncludeJourneys": true,
    "IncludeEvents": true
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "SubscriberInformation": {
    "SubscriberID": 456,
    "EmailAddress": "user@example.com",
    "SubscriptionStatus": "Subscribed",
    "SubscriptionDate": "2025-01-01 12:00:00"
  },
  "Suppressed": false,
  "SubscriberTags": [
    {
      "TagID": 1,
      "TagName": "VIP"
    }
  ],
  "SubscriberSegments": [],
  "SubscriberJourneys": {
    "InProgress": [
      {
        "JourneyID": 7,
        "JourneyName": "Welcome series",
        "EntryID": 42,
        "RelActionID": 13,
        "SnoozedUntil": null,
        "EnrolledAt": "2026-03-12 09:00:00",
        "CurrentStep": 3,
        "TotalSteps": 7
      }
    ],
    "Completed": [
      {
        "JourneyID": 9,
        "JourneyName": "Onboarding",
        "EntryID": 21,
        "RelActionID": 0,
        "EnrolledAt": "2026-02-14 11:30:00",
        "CompletedAt": "2026-02-28 11:30:00",
        "CurrentStep": 4,
        "TotalSteps": 4
      }
    ]
  },
  "SubscriberWebsiteEvents": [],
  "SubscriberActivity": [],
  "TotalRevenue": 0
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
1: Missing EmailAddress/SubscriberID parameter
2: Missing ListID parameter
3: Subscriber not found
4: Invalid ListID
429: Too many requests (rate limit exceeded)
8001: A sms.invalid address was supplied as EmailAddress. Use SMSPhoneNumber instead
8002: Invalid SMSPhoneNumber (not E.164 or convertible to it, or outside 8 to 15 digits)
8003: The list has no mobile phone number field configured in its SMS settings
8004: A phone-only contact cannot be added to a double opt-in list
8005: A real email address cannot be added to an SMS-only list
8006: Another contact on this list already has that phone number
8007: Both EmailAddress and SMSPhoneNumber were supplied
```

:::

**`Suppressed` flag:** `true` when a send to this list would drop the address: a `PerList` entry for the list, an `AccountWide` entry of the caller, a `SystemWide` entry (hard bounce or complaint), or a global suppression pattern. Always `false` when the account has Disable Suppression Check turned on. Phone-only contacts are not reported as suppressed because of their placeholder address. Before v6.0.1 only `PerList` entries counted. The same flag is returned by `subscriber.create`, `subscribers.search` and `journey.action.subscribers`.

::: info SubscriberJourneys fields

When `IncludeJourneys` is true and the subscriber is enrolled in at least one journey, the `SubscriberJourneys` object contains two buckets: `InProgress` and `Completed`. Each entry exposes:

- `JourneyID`, `JourneyName` — journey metadata
- `EntryID` — the per-subscriber enrollment row id
- `RelActionID` — the action the entry is currently parked on (0 on Completed entries)
- `SnoozedUntil` — Wait gate, if any (InProgress only)
- `EnrolledAt` — when the subscriber entered the journey
- `CompletedAt` — when the enrollment finished (Completed bucket only)
- `CurrentStep` — 1-based position in the journey's linearized execution path
- `TotalSteps` — length of the journey's longest linearized path; useful for rendering "Step k of n" UIs

`CurrentStep` and `TotalSteps` count only published actions. On Completed entries, `CurrentStep` equals `TotalSteps`.

:::

## Get Subscriber Website Events

<Badge type="tip" text="New in v6.0.1" /> <Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key or user session. Not available to subscriber sessions or admin credentials
- Required permissions: `Subscribers.Get`
- Rate limit: 100 requests per 60 seconds (HTTP `429` when exceeded)
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

Returns one page of a subscriber's website events, the events recorded by the list's website event tracker, with a total for pagination. It reads the same events as the `SubscriberWebsiteEvents` field of [Get a Subscriber](#get-a-subscriber), which is limited to the latest 500 events per tracked browser and has no total.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `subscriber.events` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| ListID | Integer | Yes | ID of a list owned by the caller |
| SubscriberID | Integer | One of the two | Subscriber ID in that list |
| EmailAddress | String | One of the two | Subscriber email address in that list. Ignored when `SubscriberID` is given |
| RecordsPerRequest | Integer | No | Events per page, 1 to 100 (default: 25) |
| RecordsFrom | Integer | No | Zero-based offset, 0 or more (default: 0) |
| OrderField | String | No | `event_created_at` (default) or `event`. Case-insensitive |
| OrderType | String | No | `DESC` (default) or `ASC`. Case-insensitive |

A value outside these ranges or lists is rejected with an error code, never replaced with the default. In a JSON request body, `true`, `false` and `null` are invalid for every parameter above and get the same error code as any other invalid value. Native JSON numbers are accepted. An omitted parameter or an empty string takes the default.

Ordering is total: after the requested field, every other stored column of the event follows as a tiebreaker in the same direction, so events that share a second keep one position and paging never skips or repeats a distinct event. Two events identical in every column are interchangeable.

`TotalEvents` is counted up to 10,000. When the subscriber has more, `TotalEvents` is `10000`, `TotalEventsIsCapped` is `true`, and later pages can still be requested with `RecordsFrom`.

On an error, `ErrorCode` is an array. The parameter checks (codes `1`, `2` and `5` to `8`) run together, so one response can list several codes, for example `[2, 5]`. Every other error returns a single code in the array. `ErrorCode` is the number `0` on success.

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.events",
    "SessionID": "your-session-id",
    "ListID": 124,
    "SubscriberID": 1,
    "RecordsPerRequest": 25,
    "RecordsFrom": 0
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ListID": 124,
  "SubscriberID": 1,
  "RecordsFrom": 0,
  "RecordsPerRequest": 25,
  "OrderField": "event_created_at",
  "OrderType": "DESC",
  "TotalEvents": 35,
  "TotalEventsIsCapped": false,
  "Events": [
    {
      "website_tracker_uuid": "0190b6a4-6a2e-7c1d-9f1e-2b7d3c9a1e55",
      "event": "checkout",
      "email": "jane@example.com",
      "parameters.keys": ["order_id"],
      "parameters.values": ["10021"],
      "event_created_at": "2026-10-02 14:12:09"
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [4]
}
```

```txt [Error Codes]
0: Success
1: Neither SubscriberID nor EmailAddress given, or SubscriberID is not a positive integer
2: ListID missing or not a positive integer
3: Subscriber not found in the list
4: List not found, or not owned by the caller
5: Invalid RecordsPerRequest
6: Invalid RecordsFrom
7: Invalid OrderField
8: Invalid OrderType
9: The list, the subscriber's tracker identifications or the event store could not be read (HTTP 503)
```

:::

## Get Subscriber Activity

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key or Subscriber session
- Required permissions: `Subscribers.Get`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.get.activity` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| SubscriberID | Integer | Yes   | ID of the subscriber                  |
| SubscriberListID | Integer | Yes | ID of the subscriber list           |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.get.activity",
    "SessionID": "your-session-id",
    "SubscriberID": 456,
    "SubscriberListID": 123
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Activity": [
    {
      "ActivityType": "EmailOpen",
      "CampaignID": 789,
      "EmailID": 101,
      "ActivityDate": "2025-01-15 10:30:00"
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1
}
```

```txt [Error Codes]
0: Success
1: Missing SubscriberID parameter
2: Missing SubscriberListID parameter
3: Subscriber not found
```

:::

## Get Subscriber Activity Timeline

<Badge type="info" text="POST" /> `/api.php` <Badge type="tip" text="New in v6.0.4" />

Returns one subscriber's complete activity history, newest first, in pages. It covers campaign, journey, transactional and auto responder sends, opens, clicks, hard and soft bounces, spam complaints, subscription changes, journey enrolments and exits, purchases, SMS sends and clicks, tag changes and custom field updates. Every source is merged before filtering and paging, so `TotalActivities` and the page boundaries count all of them.

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Get`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
- Campaign sends are read from campaigns that started sending in the last 3 months.
- The timeline is cached for 5 minutes per subscriber, so a new event can take up to 5 minutes to appear.
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `subscriber.activity.timeline` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| ListID | Integer | Yes | ID of the subscriber list. The list must belong to the authenticated user. |
| SubscriberID | Integer | Yes | ID of the subscriber in that list |
| ActivityType | String | No | `all` (default), one category or type, or a comma-separated list of them. Categories: `subscription`, `email`, `sms`, `journey`, `purchase`, `bounce`, `tag`, `custom_field`. Types are listed below. |
| DateFrom | String | No | First day to include, `YYYY-MM-DD` |
| DateTo | String | No | Last day to include, `YYYY-MM-DD` |
| Page | Integer | No | Page number, starting at 1 (default 1, at most 100000) |
| Limit | Integer | No | Rows per page, 1 to 100 (default 20) |

**Activity types:**

| Type | Subtype | Meaning |
|------|---------|---------|
| `subscribed` | | Subscribed to the list |
| `unsubscribed` | | Unsubscribed from the list |
| `double_optin` | | Confirmed a double opt-in subscription |
| `email_sent` | `campaign`, `journey`, `transactional`, `auto_responder` | An email was sent, by the source in `Subtype` |
| `email_opened` | | Opened an email. Repeated and automated opens of one email are grouped into a summary row. |
| `link_clicked` | | Clicked a link in an email |
| `email_bounced` | `hard`, `soft` | An email bounced, permanently (`hard`) or temporarily (`soft`) |
| `spam_complaint` | | Reported an email as spam |
| `journey_enrolled` | | Entered a journey |
| `journey_exited` | | Left a journey through an exit action |
| `conversion` | | Made a purchase |
| `sms_sent`, `sms_delivered`, `sms_clicked` | | An SMS was sent, delivered, or a link in it was clicked |
| `tagged`, `untagged` | | A tag was added or removed |
| `custom_field_updated` | | A custom field value changed |

**Response fields:**

| Field | Type | Description |
|-------|------|-------------|
| Activities | Array | One page of rows, newest first. Each row has `Type`, `Subtype` (string or null), `Date` (`YYYY-MM-DD HH:MM:SS`), `Title`, `Description` and `Parameters` (an object of details that depends on the type). |
| TotalActivities | Integer | Number of rows matching the filters across all pages |
| Page | Integer | The page returned |
| Limit | Integer | Rows per page |
| HasMore | Boolean | Whether a later page exists |
| Incomplete | Boolean | `true` when the tag, custom field and journey exit events could not be read, or more than 5000 of them exist and only the newest 5000 are included |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.activity.timeline",
    "SessionID": "your-session-id",
    "ListID": 123,
    "SubscriberID": 456,
    "ActivityType": "email_sent,email_bounced",
    "Page": 1,
    "Limit": 20
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Activities": [
    {
      "Type": "email_bounced",
      "Subtype": "soft",
      "Date": "2026-10-20 11:02:00",
      "Title": "Soft Bounce",
      "Description": "Email bounced from campaign \"October Newsletter\"",
      "Parameters": {
        "Campaign": "October Newsletter",
        "Bounce Type": "Soft Bounce"
      }
    },
    {
      "Type": "email_sent",
      "Subtype": "campaign",
      "Date": "2026-10-20 11:00:00",
      "Title": "Campaign Email Sent",
      "Description": "Sent campaign \"October Newsletter\"",
      "Parameters": {
        "Campaign": "October Newsletter",
        "Status": "Sent",
        "Campaign Started": "2026-10-20 10:55:00"
      }
    }
  ],
  "TotalActivities": 2,
  "Page": 1,
  "Limit": 20,
  "HasMore": false,
  "Incomplete": false
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [7]
}
```

```txt [Error Codes]
0: Success
1: Missing or invalid ListID parameter
2: Missing or invalid SubscriberID parameter
3: Unknown ActivityType value
4: Invalid DateFrom or DateTo (must be YYYY-MM-DD, DateFrom not after DateTo)
5: Invalid Page parameter (1 to 100000)
6: Invalid Limit parameter (1 to 100)
7: List not found or not owned by the authenticated user
8: Subscriber not found in the list
```

:::

## Check if Subscriber Exists

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscribers.Get`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.exists`      |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| EmailAddress | String | Yes   | Email address to check                |
| SMSPhoneNumber | String | No | <Badge type="tip" text="New in v6.0.0" /> Look the contact up by mobile number instead of `EmailAddress`. Normalized to the same address the contact was created with. The number is normalized to E.164 and the contact's address is derived from it as `<digits>@sms.invalid`, a domain RFC 2606 reserves so it can never receive email. Supplying both this and `EmailAddress` is an error (`8007`), and supplying a raw `@sms.invalid` address as `EmailAddress` is refused (`8001`). |

::: tip Phone-only contacts
`SMSPhoneNumber` addresses a contact that has a mobile number and no email address, for SMS campaigns and SMS journey actions.

Two spellings of one number always resolve to the same contact: `+1 (555) 010-0100`, `15550100100` and `5550100100` all normalize to `15550100100@sms.invalid`. A number without a country code is resolved using `SMS_SUPPRESSION_DEFAULT_COUNTRY_CODE`. A national number written with a trunk-prefix zero, such as the UK `07700900123`, is **not** converted and is rejected with `8002`; strip the trunk prefix or pass the number in international form.

A phone-only contact is never sent email. Its address reads as suppressed everywhere in the product, it is excluded from every email campaign audience, and no opt-in confirmation is sent to it.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.exists",
    "SessionID": "your-session-id",
    "ListID": 123,
    "EmailAddress": "user@example.com"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Exists": true,
  "SubscriberID": 456
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Missing EmailAddress parameter
3: Invalid ListID
8001: A sms.invalid address was supplied as EmailAddress. Use SMSPhoneNumber instead
8002: Invalid SMSPhoneNumber (not E.164 or convertible to it, or outside 8 to 15 digits)
8003: The list has no mobile phone number field configured in its SMS settings
8004: A phone-only contact cannot be added to a double opt-in list
8005: A real email address cannot be added to an SMS-only list
8006: Another contact on this list already has that phone number
8007: Both EmailAddress and SMSPhoneNumber were supplied
```

:::

## Get Subscriber Lists

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: Subscriber session
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.getlists`    |
| SessionID | String | Yes      | Subscriber session ID                 |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.getlists",
    "SessionID": "subscriber-session-id"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Lists": [
    {
      "ListID": 123,
      "ListName": "Newsletter",
      "SubscriptionStatus": "Subscribed"
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1
}
```

```txt [Error Codes]
0: Success
1: Authentication failure or session expired
```

:::

## Subscriber Login

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- No authentication required
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.login`       |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| EmailAddress | String | Yes   | Email address of the subscriber       |

::: warning Behavior change (v6.0.2, #2986)
Repeated failed sign-ins are refused. Failures are counted for the `ListID` and `EmailAddress` pair and for the client address. After `LOGIN_THROTTLE_MAX_FAILURES_PER_IDENTITY` failures for one pair (default 10) or `LOGIN_THROTTLE_MAX_FAILURES_PER_IP` failures from one client address (default 50) within `LOGIN_THROTTLE_WINDOW_SECONDS` (default 900), further attempts are refused for `LOGIN_THROTTLE_LOCKOUT_SECONDS` (default 900) with **HTTP 429**, a `Retry-After` header and `{"Success":false,"ErrorCode":429,"ErrorText":"Too many failed attempts. Try again later.","RetryAfterSeconds":840}`. The check runs before the list and the subscriber are looked up, so the answer is identical when either does not exist, and valid credentials are refused too until the lock expires. A successful login clears the count for that pair, unless the caller already had a subscriber session. The settings are under **Login Brute-Force Protection** in [Octeth Configuration](/v6.0.12/getting-started/octeth-configuration#main-configuration-file-oempro-env).
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.login",
    "ListID": 123,
    "EmailAddress": "user@example.com"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "SessionID": "subscriber-session-id",
  "SubscriberInformation": {
    "SubscriberID": 456,
    "EmailAddress": "user@example.com",
    "SubscriptionStatus": "Subscribed"
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Missing EmailAddress parameter
3: Invalid EmailAddress
4: Subscriber not found
429: Too many failed attempts, try again after RetryAfterSeconds (HTTP 429, see above)
```

:::

## Confirm Opt-In

<Badge type="info" text="POST" /> `/api.php`

Confirms or rejects one subscriber whose status is `Opt-In Pending` on a double opt-in list. `Confirm` subscribes them and runs the list's subscription auto responders, web services and opt-in behaviors. `Reject` deletes the pending subscriber.

::: tip API Usage Notes
- Authentication required: User API Key or session (the list must belong to the user), or an admin credential
- The confirmation links in opt-in emails (`oc.php`) do not call this endpoint over HTTP and need no credential
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.optin`       |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| SubscriberID | Integer | Yes   | ID of the pending subscriber          |
| Mode      | String | Yes      | `Confirm` or `Reject`                 |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -d 'Command=subscriber.optin' \
  -d 'ResponseFormat=JSON' \
  -d 'APIKey=your-api-key' \
  -d 'ListID=123' \
  -d 'SubscriberID=456' \
  -d 'Mode=Confirm'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ProcessedMode": "Confirm",
  "RedirectURL": "https://example.com/welcome",
  "Subscriber": {
    "SubscriberID": "456",
    "EmailAddress": "jane@example.com",
    "SubscriptionStatus": "Subscribed"
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ProcessedMode": "Confirm",
  "ErrorCode": 8
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Missing SubscriberID parameter
3: Missing Mode parameter
4: List not found, or it does not belong to the authenticated user
5: List owner not found
6: Subscriber not found in the list
7: Mode is not Confirm or Reject
8: Subscriber is not Opt-In Pending
9: No credential and no valid confirmation token (in-process callers only)
99998: No credential on an api.php request (HTTP 401)
```

:::

`RedirectURL` is the list's confirmed-page URL for `Confirm` and empty for `Reject`. `Subscriber` is the subscriber row after the change, and is empty after `Reject`.

## Resend the Opt-In Confirmation Email <Badge type="tip" text="New in v6.0.11" />

<Badge type="info" text="POST" /> `/api.php`

Sends the double opt-in confirmation email again to a subscriber that is `Opt-In Pending` on a double opt-in list you own, for example after `subscriber.subscribe` or `subscriber.create` answered `ConfirmationEmailSent: false`. Each subscriber, and each address on the list, gets at most one successful resend every 10 minutes and at most 3 in 30 days (`OPTIN_CONFIRMATION_RESEND_LIMIT`), so deleting and re-adding the address does not reset these limits (<Badge type="warning" text="Changed in v6.0.12" />), and each resend counts against the account's confirmation email limit (`OPTIN_CONFIRMATION_LIMIT_PER_USER`). A send that fails, or that the account limit stops, does not count and does not start the wait, so you can retry as soon as the problem is fixed. When the limits cannot be checked (Redis is unreachable), the resend is refused.

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscriber.Update`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.resendconfirmation` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer | Yes     | ID of a double opt-in list you own    |
| SubscriberID | Integer | Conditional | ID of the subscriber on that list. Either `SubscriberID` or `EmailAddress` is required; `SubscriberID` wins when both are sent |
| EmailAddress | String | Conditional | Email address of the subscriber on that list (case-insensitive) |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.resendconfirmation",
    "SessionID": "your-session-id",
    "ListID": 123,
    "EmailAddress": "subscriber@example.com"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "SubscriberID": 456,
  "ConfirmationEmailSent": true
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 7,
  "Errors": [
    {
      "Code": 7,
      "Message": "A confirmation email was sent to this subscriber recently"
    }
  ],
  "RetryAfterSeconds": 540
}
```

```txt [Error Codes]
0: Success
1: Missing ListID (HTTP 422)
2: Missing SubscriberID or EmailAddress (HTTP 422)
3: List not found, or it belongs to another account (HTTP 422)
4: The list is not a double opt-in list (HTTP 422)
5: Subscriber not found on the list (HTTP 422)
6: The subscriber is not pending opt-in confirmation (HTTP 422,
   returned with SubscriptionStatus)
7: A confirmation email was sent to this subscriber in the last
   10 minutes (HTTP 429, Retry-After header, returned with
   RetryAfterSeconds)
8: The confirmation email could not be sent, or the resend limits
   cannot be checked right now (HTTP 503, returned with
   ConfirmationEmailSent: false); the wait does not start
9: The account reached its confirmation email limit (HTTP 429,
   Retry-After header, returned with RetryAfterSeconds and
   ConfirmationEmailSent: false); the wait does not start
10: The subscriber already had the most resends allowed in 30 days
   (HTTP 429, Retry-After header, returned with RetryAfterSeconds)
```

:::

## Tag a Subscriber

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscriber.Update`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.tag`         |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| SubscriberListID | Integer | Yes | ID of the subscriber list          |
| TagID     | Integer/Array | Yes | ID of the tag to apply. Accepts a single ID, a comma-separated string, or an array. |
| SubscriberID | Integer/String | Conditional | Subscriber ID, or a comma-separated list of IDs. Required unless `RulesJSON` is provided. |
| RulesJSON | String | Conditional | JSON rules for filter-based bulk tagging. Required when `SubscriberID` is not provided. Must be a JSON **string** describing at least one rule (each rule object requires a `type` key). |
| RulesOperator | String | Conditional | Rules operator: and, or. Required when `RulesJSON` is provided. |

::: warning RulesJSON validation (new in v5.9.3)
When `RulesJSON` is supplied it is validated **before** anything is modified. A payload that cannot produce a filter is rejected with `ErrorCode 7` and the request has **no effect**.

Rejected payloads:

- anything that is not a JSON **string** (send `RulesJSON` as a JSON-encoded string, not as a nested array/object, even when posting an `application/json` body);
- a string that is not syntactically valid JSON;
- a structurally empty payload in which no rule carries a `type` key — e.g. `[]`, `[[]]`, `[[{}]]`.

Previously such a payload silently degraded to *no filter at all*, so the tagging ran against **every subscriber in the list** and still returned `"Success": true`.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.tag",
    "SessionID": "your-session-id",
    "ListID": 123,
    "SubscriberID": 456,
    "TagID": 789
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
  "ErrorCode": 1
}
```

```txt [Error Codes]
0: Success
1: Missing TagID parameter
2: Missing SubscriberListID parameter
4: Invalid SubscriberListID
6: Missing RulesJSON parameter (when SubscriberID is not supplied)
   -- OR -- Invalid TagID (no matching tag found)
7: Missing RulesOperator parameter (when SubscriberID is not supplied)
   -- OR -- "Invalid RulesJSON syntax. It must be a properly formatted JSON payload"
   (distinguish by the ErrorText field, which is only present for the RulesJSON rejection)
8: Invalid query builder response
```

:::

## Untag a Subscriber

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Subscriber.Update`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.untag`       |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| SubscriberListID | Integer | Yes | ID of the subscriber list          |
| TagID     | Integer/Array | Yes | ID of the tag to remove. Accepts a single ID, a comma-separated string, or an array. |
| SubscriberID | Integer/String | Conditional | Subscriber ID, or a comma-separated list of IDs. Required unless `RulesJSON` is provided. |
| RulesJSON | String | Conditional | JSON rules for filter-based bulk untagging. Required when `SubscriberID` is not provided. Must be a JSON **string** describing at least one rule (each rule object requires a `type` key). |
| RulesOperator | String | Conditional | Rules operator: and, or. Required when `RulesJSON` is provided. |

::: warning RulesJSON validation (new in v5.9.3)
When `RulesJSON` is supplied it is validated **before** anything is modified. A payload that cannot produce a filter is rejected with `ErrorCode 7` and the request has **no effect**.

Rejected payloads:

- anything that is not a JSON **string** (send `RulesJSON` as a JSON-encoded string, not as a nested array/object, even when posting an `application/json` body);
- a string that is not syntactically valid JSON;
- a structurally empty payload in which no rule carries a `type` key — e.g. `[]`, `[[]]`, `[[{}]]`.

Previously such a payload silently degraded to *no filter at all*, so the untagging ran against **every subscriber in the list** and still returned `"Success": true`.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.untag",
    "SessionID": "your-session-id",
    "ListID": 123,
    "SubscriberID": 456,
    "TagID": 789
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
  "ErrorCode": 1
}
```

```txt [Error Codes]
0: Success
1: Missing TagID parameter
2: Missing SubscriberListID parameter
4: Invalid SubscriberListID
6: Missing RulesJSON parameter (when SubscriberID is not supplied)
   -- OR -- Invalid TagID (no matching tag found)
7: Missing RulesOperator parameter (when SubscriberID is not supplied)
   -- OR -- "Invalid RulesJSON syntax. It must be a properly formatted JSON payload"
   (distinguish by the ErrorText field, which is only present for the RulesJSON rejection)
8: Invalid query builder response
```

:::

## Create a Subscriber Tag

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `List.Update`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.tags.create` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| TagName   | String | Yes      | Name of the tag                       |
| TagDescription | String | No   | Description of the tag                |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.tags.create",
    "SessionID": "your-session-id",
    "ListID": 123,
    "TagName": "VIP Customer",
    "TagDescription": "High-value customers"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "TagID": 789
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Missing TagName parameter
3: Invalid tag format (only letters, numbers, spaces, hyphens and underscores allowed, and percent signs)
4: Invalid ListID
5: Tag name already exists
```

Tag names are trimmed of leading and trailing whitespace and must contain only letters, numbers, spaces, hyphens, underscores, or percent signs (`%`).

:::

## Update a Subscriber Tag

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `List.Update`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.tags.update` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| TagID     | Integer| Yes      | ID of the tag                         |
| TagName   | String | No       | New name of the tag                   |
| TagDescription | String | No   | New description of the tag            |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.tags.update",
    "SessionID": "your-session-id",
    "ListID": 123,
    "TagID": 789,
    "TagName": "Premium Customer"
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
  "ErrorCode": 1
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Missing TagID parameter
3: Invalid tag format (only letters, numbers, spaces, hyphens and underscores allowed, and percent signs)
4: Invalid ListID, Invalid TagID, or Tag cannot be empty after trimming whitespace
5: Tag name already exists
```

When provided, the tag name is trimmed of leading and trailing whitespace and must contain only letters, numbers, spaces, hyphens, underscores, or percent signs (`%`).

:::

## Get Subscriber Tags

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `List.Update`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.tags.get`    |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer| Yes      | ID of the subscriber list             |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.tags.get",
    "SessionID": "your-session-id",
    "ListID": 123
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Tags": [
    {
      "TagID": 789,
      "TagName": "VIP Customer",
      "TagDescription": "High-value customers",
      "SubscriberCount": 50
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Invalid ListID
```

:::

## Delete a Subscriber Tag

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `List.Update`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command          | String | Yes | API command: `subscriber.tags.delete` |
| SessionID        | String | No  | Session ID obtained from login        |
| APIKey           | String | No  | API key for authentication            |
| SubscriberListID | Integer| Yes | ID of the subscriber list             |
| TagIDs           | String | Yes | Comma-separated list of tag IDs to delete (e.g. `"12,15,20"`). Must contain at least one positive integer ID. |

::: warning Behavior change (v5.9.3, #2337)
`TagIDs` is now **required** and must contain at least one valid positive integer ID. In earlier versions, omitting `TagIDs` (or sending an empty value) silently deleted **every tag on the list**; it now returns error code `5` instead. Malformed values such as `","` or non-numeric IDs are also rejected. To remove tags, always send an explicit comma-separated ID list.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.tags.delete",
    "SessionID": "your-session-id",
    "SubscriberListID": 123,
    "TagIDs": "789,790"
  }'
```

```json [Success Response]
{
  "Success": true
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 5,
  "ErrorText": ["Tag ids are missing"]
}
```

```txt [Error Codes]
0: Success
2: Missing SubscriberListID parameter
4: Invalid SubscriberListID (list not found or not owned by you)
5: Tag ids are missing (TagIDs absent, empty, or has no valid positive integer ID)
```

:::

## Trigger Journey for Subscriber

<Badge type="info" text="POST" /> `/api/v1/subscriber.journey.trigger`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.journey.trigger` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| JourneyID | Integer/Array | Yes | ID of the journey to trigger, or an array of journey IDs |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| SubscriberID | Integer | Yes   | ID of the subscriber                  |
| BypassJourneyStatusCheck | Boolean | No | If `true`, triggers the journey even if it is disabled. Default: `false` |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/subscriber.journey.trigger \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.journey.trigger",
    "SessionID": "your-session-id",
    "JourneyID": 789,
    "ListID": 123,
    "SubscriberID": 456
  }'
```

```json [Success Response]
{
  "Success": true,
  "JourneyIDs": [789],
  "ListID": 123,
  "SubscriberID": 456
}
```

```json [Partial Success Response]
{
  "Success": true,
  "JourneyIDs": [789],
  "ListID": 123,
  "SubscriberID": 456,
  "SkippedJourneys": [
    {
      "JourneyID": 790,
      "Reason": "Journey is disabled"
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "Errors": [
    {
      "Code": 7,
      "Message": "Journey not found"
    }
  ],
  "SkippedJourneys": [
    {
      "JourneyID": 789,
      "Reason": "Journey not found"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyID parameter
2: Missing ListID parameter
3: Missing SubscriberID parameter
4: Invalid JourneyID parameter
5: Invalid ListID parameter
6: Invalid SubscriberID parameter
7: Journey not found (all journeys skipped)
8: List not found
9: Subscriber not found
```

:::

## Remove Subscriber from Journey

<Badge type="info" text="POST" /> `/api/v1/subscriber.journey.remove`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.journey.remove` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| JourneyID | Integer/Array | Yes | ID of the journey, or an array of journey IDs |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| SubscriberID | Integer | Yes   | ID of the subscriber                  |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/subscriber.journey.remove \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.journey.remove",
    "SessionID": "your-session-id",
    "JourneyID": 789,
    "ListID": 123,
    "SubscriberID": 456
  }'
```

```json [Success Response]
{
  "Success": true,
  "JourneyIDs": [789],
  "ListID": 123,
  "SubscriberID": 456
}
```

```json [Partial Success Response]
{
  "Success": true,
  "JourneyIDs": [789],
  "ListID": 123,
  "SubscriberID": 456,
  "SkippedJourneys": [
    {
      "JourneyID": 790,
      "Reason": "Journey not found"
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "Errors": [
    {
      "Code": 7,
      "Message": "Journey not found"
    }
  ],
  "SkippedJourneys": [
    {
      "JourneyID": 789,
      "Reason": "Journey not found"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyID parameter
2: Missing ListID parameter
3: Missing SubscriberID parameter
4: Invalid JourneyID parameter
5: Invalid ListID parameter
6: Invalid SubscriberID parameter
7: Journey not found (all journeys skipped)
8: List not found
9: Subscriber not found
```

:::

## Enroll or Unenroll Matching Subscribers in Bulk <Badge type="tip" text="New in v6.0.1" />

<Badge type="info" text="POST" /> `/api/v1/subscribers.journey.bulk`

Enrolls every subscriber of a list that matches a selection into one journey, or removes them from it. The request validates the input, counts the matching subscribers and queues a background job, then returns. It does not wait for the enrollment.

The background job works out the matching subscribers again when it runs, in batches. Subscribers who start or stop matching between the request and the job are included or left out accordingly, so the processed number can differ from `MatchingSubscribers`.

::: tip API Usage Notes
- Authentication required: User API Key or user session
- Required permissions: `Campaign.Create`
- Rate limit: 20 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `subscribers.journey.bulk` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| ListID | Integer | Yes | ID of the subscriber list. Must belong to the authenticated user |
| JourneyID | Integer | Yes | ID of the journey. Must belong to the authenticated user |
| Mode | String | Yes | `enroll` to start the journey for each matching subscriber, `unenroll` to remove each matching subscriber from the journey. Case-insensitive, and surrounding whitespace is ignored. The response's `Mode` is the lowercase value |
| RulesJSON | String | No | Segment rules that select the subscribers, in the same format `subscribers.search` accepts. Cannot be combined with `SegmentID` or `SearchQuery` |
| Operator | String | No | `and` or `or`, how the top-level rules in `RulesJSON` combine. Default: `and` |
| SegmentID | Integer | No | Select the members of this segment. The segment must belong to the authenticated user |
| SearchQuery | String | No | Select subscribers whose email address contains this text (255 characters at most). Combined with `SegmentID` using AND when both are given |

With none of `RulesJSON`, `SegmentID` or `SearchQuery`, every subscriber of the list is selected.

**Behaviour:**

- `enroll` requires the journey to be enabled. Each subscriber goes through the same checks as `subscriber.journey.trigger`: the journey's run criteria and re-entry rules apply, and a subscriber already active in the journey is skipped.
- `unenroll` works on enabled and disabled journeys. It removes the subscriber's journey entry the same way `subscriber.journey.remove` does. Subscribers who are not in the journey are left unchanged.
- When nothing matches, no job is queued and `Queued` is `false`.
- A `RulesJSON` value that contains no usable rule (for example `[]` or `[[{}]]`) is rejected rather than treated as "whole list". Send no `RulesJSON` to select the whole list.
- `MatchingSubscribers` is counted with the same rules, operator and list as `subscribers.search`, so for the same selection it equals that endpoint's `TotalSubscribers`.

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/subscribers.journey.bulk \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscribers.journey.bulk",
    "SessionID": "your-session-id",
    "ListID": 123,
    "JourneyID": 789,
    "Mode": "enroll",
    "RulesJSON": "[{\"type\":\"fields\",\"field_id\":\"EmailAddress\",\"operator\":\"contains\",\"value\":\"@example.com\"}]",
    "Operator": "and"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Mode": "enroll",
  "ListID": 123,
  "JourneyID": 789,
  "MatchingSubscribers": 4812,
  "Queued": true
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 14,
  "ErrorText": "Journey is disabled"
}
```

```txt [Error Codes]
0: Success
1: Missing ListID parameter
2: Missing JourneyID parameter
3: Missing Mode parameter
4: Invalid ListID parameter
5: Invalid JourneyID parameter
6: Invalid Mode parameter
7: Invalid Operator parameter
8: Invalid RulesJSON syntax
9: RulesJSON cannot be combined with SegmentID or SearchQuery
10: Invalid SegmentID parameter
11: Invalid SearchQuery parameter (not a string, or longer than 255 characters)
12: List not found
13: Journey not found
14: Journey is disabled (enroll only)
15: Segment not found
16: Problem with the segment engine
17: Could not queue the bulk journey job
```

:::

Validation errors (1 to 11) return HTTP 422 and also list every failed check in an `Errors` array of `{Code, Message}` objects. Codes 12, 13 and 15 return HTTP 404, code 14 returns HTTP 422, and codes 16 and 17 return HTTP 500.

## Exit Subscriber from Journey

<Badge type="info" text="POST" /> `/api/v1/subscriber.journey.exit`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.journey.exit` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| JourneyID | Integer| Yes      | ID of the journey                     |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| SubscriberID | Integer | Yes   | ID of the subscriber                  |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/subscriber.journey.exit \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.journey.exit",
    "SessionID": "your-session-id",
    "JourneyID": 789,
    "ListID": 123,
    "SubscriberID": 456
  }'
```

```json [Success Response]
{
  "JourneyID": 789,
  "ListID": 123,
  "SubscriberID": 456
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 7,
      "Message": "Journey not found"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyID parameter
2: Missing ListID parameter
3: Missing SubscriberID parameter
4: Invalid JourneyID parameter
5: Invalid ListID parameter
6: Invalid SubscriberID parameter
7: Journey not found
8: List not found
9: Subscriber not found
```

:::

## List Subscriber Journeys

<Badge type="info" text="POST" /> `/api/v1/subscriber.journey.list`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `subscriber.journey.list` |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| ListID    | Integer| Yes      | ID of the subscriber list             |
| SubscriberID | Integer | Yes   | ID of the subscriber                  |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/subscriber.journey.list \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "subscriber.journey.list",
    "SessionID": "your-session-id",
    "ListID": 123,
    "SubscriberID": 456
  }'
```

```json [Success Response]
{
  "ListID": 123,
  "SubscriberID": 456,
  "Journeys": [
    {
      "JourneyID": 789,
      "JourneyName": "Welcome Series",
      "Status": "Enabled",
      "JoinedAt": "2025-01-01 12:00:00"
    }
  ]
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 8,
      "Message": "List not found"
    }
  ]
}
```

```txt [Error Codes]
0: Success
2: Missing ListID parameter
3: Missing SubscriberID parameter
5: Invalid ListID parameter
6: Invalid SubscriberID parameter
8: List not found
9: Subscriber not found
```

:::
