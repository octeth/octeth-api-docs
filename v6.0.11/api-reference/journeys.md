---
layout: doc
---

# Journey API Documentation

Journey management endpoints for creating, updating, and managing customer journeys. Journeys allow you to automate subscriber interactions based on triggers and actions.

## Create a Journey

<Badge type="info" text="POST" /> `/api/v1/journey`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `journey.create`         |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| Name      | String | Yes      | Name of the journey. HTML tags are stripped, and the name is stored and returned as typed (no HTML encoding) |
| Trigger   | String | No       | Journey trigger type (default: `Manual`). Possible values: `Manual`, `ListSubscription`, `ListUnsubscription`, `EmailOpen`, `EmailConversion`, `EmailLinkClick`, `Tag`, `UnTag`, `CustomFieldValueChanged`, `RevenueHit`, `JourneyCompleted`, `ScheduledPull`, `WebsiteEvent_pageView`, `WebsiteEvent_identify`, `WebsiteEvent_customEvent`, `WebsiteEvent_conversion`. See [Scheduled Pull Trigger](#scheduled-pull-trigger) for its additional parameters. |
| TriggerParameters | Object | No | Trigger-specific settings. Required for the `ScheduledPull` trigger (interval, subscriber count, time window, frequency cap). See [Scheduled Pull Trigger](#scheduled-pull-trigger). |
| Trigger_ListID | Integer | No  | List ID for list-based triggers      |
| Trigger_EmailID | Integer | No | Email ID for email-based triggers    |
| Trigger_Value | String/Integer | No | Trigger value for specific triggers |
| Trigger_Criteria | Array | No  | Criteria for trigger conditions      |
| Run_Criteria | Array | No      | Run criteria for journey execution    |
| Run_Criteria_Operator | String | No | Operator for run criteria. Possible values: `and`, `or` (default: `and`) |
| Rate_Limit_Per_Hour | Integer | No | Hourly rate limit for journey triggers |
| Rate_Limit_Per_Day | Integer | No | Daily rate limit for journey triggers |
| Notes     | String | No       | Journey notes                         |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/journey \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.create",
    "SessionID": "your-session-id",
    "Name": "Welcome Series",
    "Trigger": "ListSubscription",
    "Trigger_ListID": 123,
    "Notes": "Onboarding journey for new subscribers"
  }'
```

```json [Success Response]
{
  "JourneyID": 456,
  "Journey": {
    "JourneyID": "456",
    "JourneyName": "Welcome Series",
    "Trigger": "ListSubscription",
    "Status": "Disabled",
    "Notes": "Onboarding journey for new subscribers",
    "CreatedAt": "2025-01-15 10:30:00",
    "UpdatedAt": "2025-01-15 10:30:00"
  }
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 1,
      "Message": "Missing Name parameter"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing Name parameter
3: Invalid trigger
4: Missing Trigger_ListID parameter
5: Invalid Trigger_ListID parameter
6: Trigger_ListID matching record not found
7: Missing Trigger_EmailID parameter
8: Invalid Trigger_EmailID parameter
9: Trigger_EmailID matching record not found
10: Invalid Trigger_Value parameter
11: Trigger_Value matching record not found
12: Invalid Trigger_Value parameter (CustomFieldValueChanged)
13: Trigger_Value matching record not found (CustomFieldValueChanged)
14: Invalid Trigger_Value parameter (RevenueHit)
15: Missing Trigger_Value parameter (RevenueHit)
16: Invalid Trigger_Value parameter (JourneyCompleted)
17: Trigger_Value matching record not found (JourneyCompleted)
18: Invalid rate_limit_per_hour parameter
19: Invalid rate_limit_per_day parameter
20: Missing or invalid Trigger_ListID parameter for ScheduledPull trigger
21: Trigger_ListID matching record not found (ScheduledPull)
24: Invalid Timezone in triggerparameters for ScheduledPull trigger
```

:::

### Scheduled Pull Trigger

Unlike event-based triggers (which fire when a subscriber does something), the `ScheduledPull` trigger periodically pulls a batch of random subscribers from a list and enrolls them into the journey on a recurring schedule. It is useful for list warm-up, drip re-engagement, and steady-rate enrollment.

When `Trigger` is set to `ScheduledPull`:

- `Trigger_ListID` is **required** — it is the list subscribers are pulled from (must be a positive list ID owned by the user).
- All scheduling behavior is supplied via the `TriggerParameters` object. Any keys you omit fall back to the defaults below.

**`TriggerParameters` keys:**

| Key                   | Type    | Default     | Description                                                                                              |
|-----------------------|---------|-------------|----------------------------------------------------------------------------------------------------------|
| IntervalValue         | Integer | `60`        | How often the pull runs, combined with `IntervalUnit`.                                                    |
| IntervalUnit          | String  | `minutes`   | Unit for `IntervalValue`. Values: `minutes`, `hours`, `days`. The effective interval is floored at 60 seconds. |
| SubscriberCountMode   | String  | `fixed`     | How many subscribers to pull per run. Values: `fixed`, `random`.                                          |
| SubscriberCountFixed  | Integer | `10`        | Number of subscribers pulled per run when `SubscriberCountMode` is `fixed`.                               |
| SubscriberCountMin    | Integer | `1`         | Lower bound when `SubscriberCountMode` is `random`.                                                       |
| SubscriberCountMax    | Integer | `SubscriberCountMin` | Upper bound when `SubscriberCountMode` is `random`.                                              |
| TimeConstraintEnabled | Boolean | `false`     | When `true`, pulls only run inside the time window defined below. When `false`, pulls run on every due interval. |
| AllowedDays           | Array   | (none)      | Day-of-week abbreviations when pulls may run. Values: `mon`, `tue`, `wed`, `thu`, `fri`, `sat`, `sun`. Only applies when `TimeConstraintEnabled` is `true`; an empty list blocks all pulls. |
| DontSendBefore        | String  | `00:00`     | Earliest time of day a pull may run, `HH:MM`. Only applies when `TimeConstraintEnabled` is `true`.        |
| DontSendAfter         | String  | `23:59`     | Latest time of day a pull may run, `HH:MM`. Only applies when `TimeConstraintEnabled` is `true`.          |
| Timezone              | String  | (empty)     | IANA timezone the time window is evaluated in, for example `America/New_York`. Empty or omitted means the journey owner's account timezone. Only applies when `TimeConstraintEnabled` is `true`. An invalid identifier is rejected with error code 24. Added in v6.0.7. |
| FrequencyCapEnabled   | Boolean | `false`     | When `true`, limits how often the same subscriber can be re-enrolled by this trigger.                     |
| FrequencyCapCount     | Integer | `0`         | Maximum number of enrollments per subscriber within the frequency-cap period.                             |
| FrequencyCapPeriod    | Integer | `0`         | Length of the frequency-cap window, combined with `FrequencyCapUnit`.                                     |
| FrequencyCapUnit      | String  | `days`      | Unit for `FrequencyCapPeriod`. Values: `minutes`, `hours`, `days`.                                        |

The time window (`AllowedDays`, `DontSendBefore`, `DontSendAfter`) is evaluated in `Timezone` when it is set, otherwise in the journey owner's account timezone, otherwise UTC. An overnight window such as `22:00` to `02:00` belongs to the day it starts on, in that timezone. The top-level `Run_Criteria` / `Run_Criteria_Operator` (subscriber filtering) and `Rate_Limit_Per_Hour` / `Rate_Limit_Per_Day` parameters also apply to `ScheduledPull` journeys.

::: tip Key casing
The `TriggerParameters` keys above are **case-insensitive on input** — you may send them in any case (e.g. `intervalValue`, `intervalvalue`, or `IntervalValue`). They are normalized to the canonical PascalCase shown in the table before being stored, and `journey.get` always returns them in PascalCase. Sending the canonical PascalCase keys is recommended.
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/journey \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.create",
    "SessionID": "your-session-id",
    "Name": "List Warm-up",
    "Trigger": "ScheduledPull",
    "Trigger_ListID": 123,
    "TriggerParameters": {
      "IntervalValue": 1,
      "IntervalUnit": "hours",
      "SubscriberCountMode": "random",
      "SubscriberCountMin": 5,
      "SubscriberCountMax": 25,
      "TimeConstraintEnabled": true,
      "AllowedDays": ["mon", "tue", "wed", "thu", "fri"],
      "DontSendBefore": "09:00",
      "DontSendAfter": "17:00",
      "Timezone": "America/New_York",
      "FrequencyCapEnabled": true,
      "FrequencyCapCount": 1,
      "FrequencyCapPeriod": 7,
      "FrequencyCapUnit": "days"
    },
    "Notes": "Pull up to 25 subscribers hourly during business hours"
  }'
```

:::

## Clone a Journey

<Badge type="info" text="POST" /> `/api/v1/journey.clone`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `journey.clone`          |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| JourneyID | Integer | Yes      | ID of the journey to clone            |
| NewJourneyName | String | Yes | Name for the cloned journey          |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/journey.clone \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.clone",
    "SessionID": "your-session-id",
    "JourneyID": 456,
    "NewJourneyName": "Welcome Series Copy"
  }'
```

```json [Success Response]
{
  "Journey": {
    "JourneyID": "789",
    "JourneyName": "Welcome Series Copy",
    "Trigger": "ListSubscription",
    "TriggerParameters": {
      "ListID": 123
    },
    "Status": "Disabled",
    "Notes": "Copy of journey Welcome Series"
  },
  "Actions": []
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 3,
      "Message": "Journey not found"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing NewJourneyName parameter
2: Missing JourneyID parameter
3: Journey not found
4: Journey not cloned successfully
```

:::

**Action order and branches (changed in v6.0.1):** the clone's actions are renumbered in one depth-first sequence (see [Update Journey Actions](#update-journey-actions)), and each branch action points at the clone's own Decision. Before v6.0.1, cloned branch actions kept pointing at the source journey's Decision, so they never ran in the clone. Actions that cannot be reached from a root action (a missing parent or a parent cycle) are not copied, and a warning is logged. `journeys.clone` and `journey.copytouser` number their copies the same way.

**Decision conditions (changed in v6.0.9):** a Decision condition that checks the journey itself ("opened the email sent in step X", "in journey", "completed journey", "not in journey") now points at the clone and the clone's own Send email step. Before v6.0.9 it kept pointing at the source journey, so in the clone it was false for every contact who only went through the clone. A condition that checks another journey is copied unchanged. `journeys.clone` copies the same way. Journeys cloned before v6.0.9 keep the old references: open their Decisions in the Journey Builder and pick the step again.

## Copy Journey to Another User

<Badge type="info" text="POST" /> `/api/v1/journey.copytouser`

::: tip API Usage Notes
- Authentication required: Admin API Key
- This is an admin-only endpoint
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

::: info Resource Handling
When copying a journey to another user:
- **Email templates** referenced in `SendEmail` actions are automatically copied to the target user. Duplicate emails are only copied once.
- **Other user-specific resources** (lists, tags, custom fields, sender domains, SMS gateways, journey references) are reset to `0`. The target user must configure these in the Journey Builder.
- **Decision conditions** that check the source journey itself point at the copy and its own steps. When the target user is not the source user, a condition that checks another journey of the source user is reset to journey `0`, which matches no contact, and `DecisionJourneyRule` is added to `ResourcesReset`. The target user must pick a journey for it in the Journey Builder.
- **Journey trigger** is always reset to `Manual`. The target user must configure the trigger.
- **Journey status** is always set to `Disabled`.
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `journey.copytouser`     |
| AdminAPIKey | String | Yes     | Admin API key for authentication      |
| JourneyID | Integer | Yes      | ID of the source journey to copy      |
| SourceUserID | Integer | Yes   | ID of the user who owns the source journey |
| TargetUserID | Integer | Yes   | ID of the user to copy the journey to |
| NewJourneyName | String | No   | Name for the copied journey. Defaults to "Copy of {original name}" |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/journey.copytouser \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.copytouser",
    "AdminAPIKey": "your-admin-api-key",
    "JourneyID": 456,
    "SourceUserID": 1,
    "TargetUserID": 2,
    "NewJourneyName": "Welcome Series for User 2"
  }'
```

```json [Success Response]
{
  "Success": true,
  "JourneyID": 789,
  "EmailsCopied": [
    {
      "SourceEmailID": 123,
      "NewEmailID": 456
    }
  ],
  "ResourcesReset": [
    "SenderDomainID",
    "TargetListID"
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "Errors": [
    {
      "Code": 9,
      "Message": "Journey not found for source user"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyID parameter
2: Missing SourceUserID parameter
3: Missing TargetUserID parameter
4: Invalid JourneyID (non-numeric)
5: Invalid SourceUserID (non-numeric)
6: Invalid TargetUserID (non-numeric)
7: Source user not found
8: Target user not found
9: Journey not found for source user
10: Failed to create journey
```

:::

## Get a Journey

<Badge type="info" text="GET" /> `/api/v1/journey`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `journey.get`            |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| JourneyID | Integer | Yes      | ID of the journey to retrieve         |
| StartDate | String  | No       | `YYYY-MM-DD` start of the stats window. Defaults to 30 days ago. Windows `JourneyStats.WindowedEmailActions`, `JourneyStats.AggregatedDaysEmailActions` and `JourneyStats.DaysRevenue`. It does **not** affect `JourneyStats.AggregatedEmailActions` or `JourneyStats.TotalRevenue`, which are always all-time. |
| EndDate   | String  | No       | `YYYY-MM-DD` end of the stats window, inclusive. Defaults to today. Same fields as `StartDate`. |
| IncludeActivityCounters | Boolean | No | When truthy (`1`, `true`, `yes`, `on`), the `JourneyStats` block also includes `LastTriggeredAt`, `LastActivityAt`, `TotalEnrolledLifetime`, `TotalEnrolledInRange` and `AggregatedDaysEnrolments`. Defaults to `false` so existing consumers see the same shape they do today. |
| IncludeSendHolds | Boolean | No | When truthy (`1`, `true`, `yes`, `on`), the response also includes `SendHolds`, the account holds this journey's Send email steps are waiting on. Defaults to `false`, and the response is then unchanged (v6.0.6, #3951). |
| EmailID | Integer | No | Scope `JourneyStats.AggregatedEmailActions` to a single `SendEmail` action on this journey (issue #2019). Must reference an action whose `Action='SendEmail'` and that belongs to this journey + caller. Reads the per-action ISP cache. Defaults to unset (journey-wide aggregate, unchanged). |
| ISP | String | No | Scope `JourneyStats.AggregatedEmailActions` to a single ISP domain (issue #2019). Must match `/^[a-zA-Z0-9.-]+$/`. Defaults to unset. Combine with `EmailID` to intersect (one action × one ISP). |

::: code-group

```bash [Example Request]
curl -X GET https://example.com/api/v1/journey \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.get",
    "SessionID": "your-session-id",
    "JourneyID": 456,
    "StartDate": "2025-01-01",
    "EndDate": "2025-01-31"
  }'
```

```json [Success Response]
{
  "JourneyID": "456",
  "JourneyName": "Welcome Series",
  "Trigger": "ListSubscription",
  "TriggerParameters": {
    "ListID": 123
  },
  "Status": "Enabled",
  "Notes": "Onboarding journey",
  "S2SEnabled": "0",
  "Actions": [],
  "JourneyStats": {
    "ActiveSubscribers": 150,
    "TotalSubscribers": 500
  }
}
```

`S2SEnabled` is `"1"` when S2S postback tracking is on for the journey and `"0"` otherwise. `journey.list` returns it on each journey too. It is present once the v6.0.6 database migration has run.

::: info Optional activity counters
When `IncludeSendHolds=1` is passed, the response gains a top-level `SendHolds` array, empty when nothing is waiting. Each row is one hold reason:

| Field | Type | Description |
|-------|------|-------------|
| `Reason` | string | `phone` (the phone number is not verified), `reputation` (the account is pending approval), `domain` (the sender domain is not active) or `account` (the account is disabled). |
| `Description` | string | A sentence fragment naming the hold, for example `the account phone number is not verified yet`. |
| `WaitingEntries` | int | Journey entries whose Send email is waiting for this hold to lift right now. |

```json
"SendHolds": [
  { "Reason": "phone", "Description": "the account phone number is not verified yet", "WaitingEntries": 1200 }
]
```

An entry is counted when its latest Send email attempt was refused for an account hold and its retry is still scheduled. The email goes out once the hold lifts. See `JOURNEY_ACTION_HOLD_SNOOZE_SECONDS` and `JOURNEY_ACTION_HOLD_MAX_WAIT_SECONDS` on the configuration page.

When `IncludeActivityCounters=1` is passed, the `JourneyStats` block also includes:

| Field | Type | Description |
|-------|------|-------------|
| `LastTriggeredAt` | string or null | Most recent enrollment (`MAX(oempro_journeys_entries.CreatedAt)`), `Y-m-d H:i:s` format. `null` when the journey has never been triggered. |
| `LastActivityAt` | string or null | Most recent log row of any kind (`MAX(oempro_journeys_logs.CreatedAt)`), same format. `null` when no activity has been recorded. |
| `TotalEnrolledLifetime` | int | `COUNT(DISTINCT RelSubscriberID)` of subscribers who have ever been enrolled, over all time. Ignores `StartDate` / `EndDate`. Distinct from `TotalSubscribers`, which counts every enrollment row, so a subscriber re-enrolled twice contributes 2 to `TotalSubscribers` but 1 to `TotalEnrolledLifetime`. |
| `TotalEnrolledInRange` | int | Number of enrolment **events** inside the requested window (default: the last 30 days). The sum of `AggregatedDaysEnrolments`. |
| `AggregatedDaysEnrolments` | object | The same enrolment-event count broken down per calendar day, keyed `YYYY-MM-DD`, newest day first, zero-filled across the whole inclusive range. Uses the same window and the same key set as `AggregatedDaysEmailActions`, so the two can be plotted on one x-axis without special-casing gaps. |

These counters require two extra index-driven queries (one on `journeys_entries`, one on `journeys_logs`) and are off by default to keep the existing latency profile.

```json
"AggregatedDaysEnrolments": {
  "2026-09-01": { "EnrolmentCount": 4 },
  "2026-08-31": { "EnrolmentCount": 0 },
  "2026-08-30": { "EnrolmentCount": 11 }
}
```
:::

::: warning `TotalEnrolledInRange` and `TotalEnrolledLifetime` are different measures and do not reconcile
`TotalEnrolledLifetime` counts **distinct subscribers** (`COUNT(DISTINCT RelSubscriberID)`). A subscriber enrolled three times contributes 1.

`TotalEnrolledInRange` and `AggregatedDaysEnrolments` count **enrolment events**. Every entry into the journey adds 1, including a re-enrolment of a subscriber who completed the journey earlier, and a restart triggered from the subscriber edit page.

On any journey with re-enrolment the event count over all time therefore exceeds the distinct lifetime count. Widening the window until it covers the journey's whole history will **not** make `TotalEnrolledInRange` converge on `TotalEnrolledLifetime`. Do not compute one from the other, and do not present them as a part and a whole.
:::

::: warning Enrolment history starts at deployment, with no backfill
Enrolment counts are recorded from the moment v5.9.6 is deployed and its database migration has run. A window that reaches back before the upgrade returns zeros for those days, and `TotalEnrolledInRange` for such a window undercounts.

This is deliberate. The only existing record of an enrolment date is `journeys_entries.CreatedAt`, and restarting a subscriber's journey rewrites that column in place, so seeding history from it would import numbers that change retroactively. `TotalEnrolledLifetime` is unaffected and remains complete for all history.
:::

::: info Per-action revenue fields (issue #2010)
Each `SendEmail` entry in the `Actions` array also exposes two top-level revenue fields, sourced from the same daily cache that powers the existing `Stats.TotalRevenue` and `DailyStats[].TotalRevenue`:

| Field | Type | Description |
|-------|------|-------------|
| `Revenue` | float | Total revenue attributed to this action over the response window, in currency units (dollars). Same scale as `JourneyStats.TotalRevenue`. |
| `DaysRevenue` | array | Daily revenue series: `[{ "Date": "YYYY-MM-DD", "Amount": 0.0 }, ...]` sorted ascending by `Date`. Zero-amount days are included so consumers can chart a continuous x-axis without gap-fill logic. |

Non-`SendEmail` actions (`Wait`, `Decision`, `AddTag`, etc.) do not have these fields — consistent with how `Stats` and `DailyStats` already behave for non-revenue-generating actions. No extra queries are required to produce the fields; they reuse data the response already computes.
:::

::: info Which fields the stats window applies to
- **`AggregatedEmailActions`** is the journey's **all-time** engagement total. It ignores `StartDate` / `EndDate` (`journey.list`: `StatsStartDate` / `StatsEndDate`) entirely, and is identical between `journey.list` and `journey.get` for the same journey.
- **`WindowedEmailActions`** is the same counter set restricted to the requested window (default: the last 30 days). Same keys, same types.
- **`TotalRevenue`** is all-time. **`DaysRevenue`** is the revenue attributed within the requested window. `journey.list` has always returned `DaysRevenue`; it is now returned by `journey.get` as well, with the same meaning.
- **`AggregatedDaysEmailActions`** is the per-day series over the requested window.
:::

::: info Filtered `AggregatedEmailActions` (issue #2019)
When `EmailID` or `ISP` is passed, `JourneyStats.AggregatedEmailActions` is computed from the per-ISP cache instead of the journey-wide cache. The same 11 keys are returned in both modes for shape stability:

| Field | Behavior under filter |
|-------|-----------------------|
| `SendCount`, `DeliveryCount`, `OpenCount`, `ClickCount`, `BounceCount`, `UnsubscribeCount`, `SpamComplaintCount` | Summed across rows matching the filter slice. |
| `TotalRevenue` | Summed and converted from cents to currency units (matches the unfiltered shape). |
| `ConversionCount`, `BrowserViewCount`, `ForwardCount` | Always returned as `0` under filter (the per-ISP cache does not track these three counters today). |

**Time window:** the filter follows the same period rules as the unfiltered path, which the parameter table above states in full. When `EmailID` or `ISP` is supplied, `AggregatedEmailActions` is the all-time total for that action or ISP slice and `WindowedEmailActions` is the same slice over the requested window, so the filtered and unfiltered figures always cover the same periods as each other. When neither `EmailID` nor `ISP` is set, the response is byte-identical to today's contract.
:::

```json [Error Response]
{
  "Errors": [
    {
      "Code": 3,
      "Message": "Journey not found"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyID parameter
2: Invalid JourneyID parameter
3: Journey not found
4: Invalid StartDate format
5: Invalid EndDate format
6: StartDate must be before EndDate
7: Invalid EmailID parameter (not a positive integer, or not a SendEmail action on this journey)
8: Invalid ISP parameter (must match /^[a-zA-Z0-9.-]+$/)
```

:::

::: warning Strict date validation
`StartDate` and `EndDate` must be strictly zero-padded `YYYY-MM-DD`. The value is parsed and round-tripped back to `Y-m-d` and must match the input character-for-character — anything else is **rejected with HTTP 422** and error code `4` (`StartDate`) and/or `5` (`EndDate`). Errors accumulate, so a request with two bad dates returns both codes in one response.

| Value | Result | Why |
|-------|--------|-----|
| `2026-01-05` | Accepted | Valid, zero-padded calendar date |
| `2026-02-31` | Rejected | Day overflows into March — previously rolled over silently |
| `2026-13-01` | Rejected | Month out of range |
| `0000-00-00` | Rejected | MySQL-style zero date, not a real calendar date |
| `2026-1-5` | Rejected | Month and day are not zero-padded |
| `2026-01-05 ` | Rejected | Trailing whitespace — `/api.php` does not trim inputs |
| ` 2026-01-05` | Rejected | Leading whitespace — same reason |
| `20260105` | Rejected | Missing `-` separators |

Omitted bounds are still defaulted (`StartDate` → 30 days ago, `EndDate` → today) and are **then** range-checked, so passing a future `StartDate` with no `EndDate` now returns code `6` instead of an empty result set. The comparison is date-granular, so a same-day `StartDate`/`EndDate` never trips it.

If you build date strings by concatenation (e.g. `$y.'-'.$m.'-'.$d` without padding) or pass MySQL zero dates straight through, audit those call sites before upgrading.
:::

## List Journeys

<Badge type="info" text="GET" /> `/api/v1/journeys`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `journey.list`           |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| StatsStartDate | String | No  | `YYYY-MM-DD` start of the stats window. Defaults to 30 days ago. Windows `JourneyStats.WindowedEmailActions`, `JourneyStats.AggregatedDaysEmailActions` and `JourneyStats.DaysRevenue`. It does **not** affect `JourneyStats.AggregatedEmailActions` or `JourneyStats.TotalRevenue`, which are always all-time. |
| StatsEndDate | String | No    | `YYYY-MM-DD` end of the stats window, inclusive. Defaults to today. Same fields as `StatsStartDate`. |
| SkipStats | Boolean | No      | When truthy (`1`, `true`, `yes`), the per-row `JourneyStats` block is omitted entirely. Default: `false` (full stats are returned). Empty string is treated as absent. |
| IncludeActivityCounters | Boolean | No | When truthy, each row's `JourneyStats` block gains `LastTriggeredAt`, `LastActivityAt`, `TotalEnrolledLifetime` and `TotalEnrolledInRange` (see the `journey.get` reference for definitions). The per-day `AggregatedDaysEnrolments` breakdown is not returned here; call `journey.get` for it. Batched in two queries total regardless of journey count. When combined with `SkipStats=1`, the entire `JourneyStats` block stays suppressed, and counters are not produced standalone. Default: `false`. |

::: tip About `SkipStats`
This flag is intended for callers that only need the flat list of journeys (e.g. dropdown pickers in segment rule-builders) and don't display stats. When set, the endpoint skips four `JourneyStats` queries per journey plus the per-row stats join, so it's substantially cheaper for users with many journeys.

When `SkipStats=1`, consumers must check `array_key_exists('JourneyStats', $row)` rather than reading `$row['JourneyStats']` — the key is **omitted**, not set to `null` or `[]`.

Date validation (`StatsStartDate`, `StatsEndDate`) still runs even with `SkipStats=1`, so malformed dates are rejected the same way they would be without the flag.
:::

::: code-group

```bash [Example Request]
curl -X GET https://example.com/api/v1/journeys \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.list",
    "SessionID": "your-session-id",
    "StatsStartDate": "2025-01-01",
    "StatsEndDate": "2025-01-31"
  }'
```

```bash [Example (SkipStats)]
curl -X GET https://example.com/api/v1/journeys \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.list",
    "SessionID": "your-session-id",
    "SkipStats": 1
  }'
```

```json [Success Response]
{
  "Journeys": [
    {
      "JourneyID": "456",
      "JourneyName": "Welcome Series",
      "Trigger": "ListSubscription",
      "TriggerParameters": {
        "ListID": 123
      },
      "Status": "Enabled",
      "JourneyStats": {
        "ActiveSubscribers": 150,
        "TotalSubscribers": 500,
        "AggregatedEmailActions": {},
        "WindowedEmailActions": {},
        "AggregatedDaysEmailActions": [],
        "TotalRevenue": 0,
        "DaysRevenue": []
      }
    }
  ]
}
```

```json [SkipStats=1 Response]
{
  "Journeys": [
    {
      "JourneyID": "456",
      "JourneyName": "Welcome Series",
      "Trigger": "ListSubscription",
      "TriggerParameters": {
        "ListID": 123
      },
      "Status": "Enabled"
    }
  ]
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 4,
      "Message": "Invalid StatsStartDate format"
    }
  ]
}
```

```txt [Error Codes]
0: Success
4: Invalid StatsStartDate format
5: Invalid StatsEndDate format
6: StatsStartDate must be before StatsEndDate
```

:::

::: warning Strict date validation
`StatsStartDate` and `StatsEndDate` must be strictly zero-padded `YYYY-MM-DD`. The value is parsed and round-tripped back to `Y-m-d` and must match the input character-for-character — anything else is **rejected with HTTP 422** and error code `4` (`StatsStartDate`) and/or `5` (`StatsEndDate`). Errors accumulate, so a request with two bad dates returns both codes in one response.

| Value | Result | Why |
|-------|--------|-----|
| `2026-01-05` | Accepted | Valid, zero-padded calendar date |
| `2026-02-31` | Rejected | Day overflows into March — previously rolled over silently |
| `2026-13-01` | Rejected | Month out of range |
| `0000-00-00` | Rejected | MySQL-style zero date, not a real calendar date |
| `2026-1-5` | Rejected | Month and day are not zero-padded |
| `2026-01-05 ` | Rejected | Trailing whitespace — `/api.php` does not trim inputs |
| ` 2026-01-05` | Rejected | Leading whitespace — same reason |
| `20260105` | Rejected | Missing `-` separators |

Omitted bounds are still defaulted (`StatsStartDate` → 30 days ago, `StatsEndDate` → today) and are **then** range-checked, so passing a future `StatsStartDate` with no `StatsEndDate` now returns code `6` instead of an empty result set. The comparison is date-granular, so a same-day `StatsStartDate`/`StatsEndDate` never trips it.

If you build date strings by concatenation (e.g. `$y.'-'.$m.'-'.$d` without padding) or pass MySQL zero dates straight through, audit those call sites before upgrading. Note that this validation runs even when `SkipStats=1`.
:::

## List SendEmail Actions Across Journeys

<Badge type="info" text="GET" /> `/api/v1/journey.sendemailactions`

Returns a flat list of every `SendEmail` journey action belonging to the authenticated user, optionally narrowed to a single journey. Designed for segment rule-builder pickers (rule type `journey-email-action`) that need every choosable email-send action in a single round trip — replacing the legacy N+1 of `Journey.List` plus per-journey `Journey.Get`.

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command   | String  | Yes | API command: `journey.sendemailactions` |
| SessionID | String  | No  | Session ID obtained from login |
| APIKey    | String  | No  | API key for authentication |
| JourneyID | Integer | No  | Narrow the result to a single journey. When omitted (or empty string), all of the user's journeys are scanned. A `JourneyID` belonging to a different user silently returns `Actions: []` (not an error). |
| IncludeDisabled    | Boolean | No | When truthy (`1`, `true`, `yes`), actions belonging to journeys with `Status='Disabled'` are included. Default: `false`. Empty string is treated as absent. |
| IncludeUnpublished | Boolean | No | When truthy, actions whose own `Published` flag is `false` are included. Default: `false`. Empty string is treated as absent. |

::: tip Filter Defaults
By default the endpoint returns only actions that are **(a)** of type `SendEmail`, **(b)** belonging to a journey whose `Status` is `Enabled`, and **(c)** themselves `Published='true'` — matching what the legacy segment rule-builder picker shows today. The two `Include*` flags are escape hatches for admin or debugging tooling.

Boolean coercion uses `filter_var(FILTER_VALIDATE_BOOLEAN)`, so `1` / `true` / `yes` / `on` opt in. Anything outside that allow-list (including `2`, `foo`, empty string) falls back to the conservative default.
:::

::: code-group

```bash [Example Request]
curl -X GET https://example.com/api/v1/journey.sendemailactions \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.sendemailactions",
    "SessionID": "your-session-id"
  }'
```

```bash [Single Journey]
curl -X GET https://example.com/api/v1/journey.sendemailactions \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.sendemailactions",
    "SessionID": "your-session-id",
    "JourneyID": 18
  }'
```

```bash [Include Disabled & Unpublished]
curl -X GET https://example.com/api/v1/journey.sendemailactions \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.sendemailactions",
    "SessionID": "your-session-id",
    "IncludeDisabled": 1,
    "IncludeUnpublished": 1
  }'
```

```json [Success Response]
{
  "Success": true,
  "Actions": [
    {
      "ActionID": 412,
      "JourneyID": 18,
      "JourneyName": "Welcome Series",
      "EmailName": "Day 1 — Welcome",
      "Subject": "Welcome to Acme",
      "OrderNo": 1,
      "Published": true
    },
    {
      "ActionID": 415,
      "JourneyID": 18,
      "JourneyName": "Welcome Series",
      "EmailName": "Day 3 — Tips",
      "Subject": "Three quick tips to get started",
      "OrderNo": 2,
      "Published": true
    }
  ]
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 1,
      "Message": "Invalid JourneyID parameter"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Invalid JourneyID parameter
```

:::

**Per-row fields:**

| Field | Type | Description |
|-------|------|-------------|
| ActionID    | Integer | Primary key from `oempro_journeys_actions`. This is the value the segment rule-builder writes into `rule.value` for the `journey-email-action` rule type. |
| JourneyID   | Integer | Owning journey. |
| JourneyName | String  | Owning journey's name (HTML-decoded). |
| EmailName   | String  | The referenced email's name. Empty string when the email row is missing (orphan action). |
| Subject     | String  | The referenced email's subject line. Empty string when the email row is missing. |
| OrderNo     | Integer | Action ordering within the journey. Journeys saved or cloned since v6.0.1 use one depth-first sequence across the whole journey. Older journeys may restart at 1 inside each Decision branch until they are saved again. Not unique across journeys. |
| Published   | Boolean | Whether the action itself is published on the journey canvas. |

::: warning EmailName / Subject orphans
The endpoint joins to `oempro_emails` via the `EmailID` stored in the action's `ActionParameters`. If the referenced email row no longer exists (manually deleted, mid-rebuild, etc.) the action is still returned with `EmailName: ""` and `Subject: ""` — the picker should display a fallback label rather than dropping the row.
:::

## Find What References Journey Steps or Emails

<Badge type="info" text="GET" /> `/api/v1/journey.references`

Returns what in the authenticated user's journeys still points at the given Send email steps or emails, so a client can warn before deleting them. Read-only.

- A Decision's "Journey email" condition in action mode (opened, clicked, unsubscribed, complained, bounced and their negations) names a Send email step by its `ActionID`. When that step is deleted the condition matches nobody and every contact takes the No path. `ActionIDs` returns those Decisions.
- A Send email step stores the `EmailID` of the email it sends. `EmailIDs` returns those steps.
- A segment's "Journey email" condition names a step the same way. Once the step is deleted, the segment keeps only the contacts that step emailed before and gains no new ones. With `IncludeSegments`, `ActionIDs` also returns those segments in `SegmentReferences`. Segments are not affected by `ExcludeJourneyID`.

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command   | String | Yes | API command: `journey.references` |
| SessionID | String | No  | Session ID obtained from login |
| APIKey    | String | No  | API key for authentication |
| ActionIDs | String | No* | Comma separated Send email step ids, at most 100. Returns the Decisions whose conditions name one of them. |
| EmailIDs  | String | No* | Comma separated email ids, at most 100. Returns the Send email steps that send one of them. |
| ExcludeJourneyID | Integer | No | Leave out the Decisions of this journey, for a client that checks the journey it is editing from its own unsaved state. |
| IncludeSegments | Boolean | No | `true` also returns `SegmentReferences`: the caller's segments whose conditions name one of `ActionIDs`. Defaults to `false`, which leaves the response unchanged. |

\* At least one of `ActionIDs` and `EmailIDs` is required.

::: code-group

```bash [Example Request]
curl -X GET https://example.com/api/v1/journey.references \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.references",
    "SessionID": "your-session-id",
    "ActionIDs": "412,415",
    "ExcludeJourneyID": 18
  }'
```

```bash [Emails]
curl -X GET https://example.com/api/v1/journey.references \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.references",
    "SessionID": "your-session-id",
    "EmailIDs": "95"
  }'
```

```bash [With Segments]
curl -X GET https://example.com/api/v1/journey.references \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.references",
    "SessionID": "your-session-id",
    "ActionIDs": "412",
    "IncludeSegments": true
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "DecisionReferences": [
    {
      "JourneyID": 21,
      "JourneyName": "Win-back",
      "ActionID": 503,
      "ReferencedActionID": 412
    }
  ],
  "EmailUsages": []
}
```

```json [Success Response With Segments]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "DecisionReferences": [],
  "EmailUsages": [],
  "SegmentReferences": [
    {
      "SegmentID": 37,
      "SegmentName": "Opened the welcome email",
      "ListID": 4,
      "ReferencedActionID": 412
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 3,
  "ErrorText": "ActionIDs or EmailIDs is required",
  "Errors": [
    {
      "Code": 3,
      "Message": "ActionIDs or EmailIDs is required"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Invalid ActionIDs parameter
2: Invalid EmailIDs parameter
3: ActionIDs or EmailIDs is required
4: Too many ids (at most 100 of each)
5: Invalid ExcludeJourneyID parameter
6: The journey references could not be read (HTTP 500)
7: Invalid IncludeSegments parameter
```

:::

Errors 1 to 5 and 7 return HTTP 422.

**DecisionReferences fields:**

| Field | Type | Description |
|-------|------|-------------|
| JourneyID   | Integer | The journey that holds the Decision. |
| JourneyName | String  | That journey's name. |
| ActionID    | Integer | The Decision step. |
| ReferencedActionID | Integer | The Send email step its condition names. A Decision that names several of the given steps is listed once per step. |

**EmailUsages fields:**

| Field | Type | Description |
|-------|------|-------------|
| JourneyID   | Integer | The journey that holds the Send email step. |
| JourneyName | String  | That journey's name. |
| ActionID    | Integer | The Send email step. |
| EmailID     | Integer | The email it sends. |

Disabled journeys and unpublished steps are included: a disabled journey can be enabled again.

## Update a Journey

<Badge type="info" text="PATCH" /> `/api/v1/journey`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `journey.update`         |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| JourneyID | Integer | Yes      | ID of the journey to update           |
| Name      | String  | No       | Updated journey name. HTML tags are stripped, and the name is stored and returned as typed (no HTML encoding) |
| Notes     | String  | No       | Updated journey notes                 |
| Trigger   | String  | No       | Updated trigger type. Possible values: `Manual`, `ListSubscription`, `ListUnsubscription`, `EmailOpen`, `EmailConversion`, `EmailLinkClick`, `Tag`, `UnTag`, `CustomFieldValueChanged`, `RevenueHit`, `JourneyCompleted`, `ScheduledPull`, `WebsiteEvent_pageView`, `WebsiteEvent_identify`, `WebsiteEvent_customEvent`, `WebsiteEvent_conversion`. See [Scheduled Pull Trigger](#scheduled-pull-trigger) for its additional parameters. |
| Trigger_ListID | Integer | No  | Updated list ID for triggers         |
| TriggerParameters | Object | No | Updated trigger-specific settings. For the `ScheduledPull` trigger see [Scheduled Pull Trigger](#scheduled-pull-trigger). |
| Trigger_EmailID | Integer | No | Updated email ID for triggers        |
| Trigger_Value | String/Integer | No | Updated trigger value              |
| Trigger_Criteria | Array | No  | Updated trigger criteria             |
| Run_Criteria | Array | No      | Updated run criteria                  |
| Run_Criteria_Operator | String | No | Updated run criteria operator. Possible values: `and`, `or` (default: `and`) |
| Rate_Limit_Per_Hour | Integer | No | Updated hourly rate limit           |
| Rate_Limit_Per_Day | Integer | No | Updated daily rate limit             |
| S2SEnabled | Boolean | No | Opt-in. Turns S2S postback tracking on or off for the journey's Send Email actions. Accepted values: `true`, `false`, `1`, `0`, `"yes"`, `"no"`. When the parameter is omitted the stored setting is unchanged. Any other value returns error code 23. See [S2S postback for journeys](/v6.0.11/using-octeth/email-deliverability/email-tracking#s2s-postback-for-journeys). |
| RemapDecisionFields | Boolean | No | Opt-in. When `true`, each Decision rule that references a custom field which is not on the journey's trigger list is pointed at the field on the trigger list with the same name and the same field type, when exactly one such field exists. Accepted true values: `true`, `1`, `"true"`, `"1"`, `"yes"`. Default: off, and the response is unchanged. See [Remapping Decision fields](#remapping-decision-fields). |

::: code-group

```bash [Example Request]
curl -X PATCH https://example.com/api/v1/journey \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.update",
    "SessionID": "your-session-id",
    "JourneyID": 456,
    "Name": "Welcome Series V2",
    "Notes": "Updated onboarding journey"
  }'
```

```json [Success Response]
{
  "Journey": {
    "JourneyID": "456",
    "JourneyName": "Welcome Series V2",
    "Trigger": "ListSubscription",
    "TriggerParameters": {
      "ListID": 123
    },
    "Status": "Enabled",
    "Notes": "Updated onboarding journey",
    "UpdatedAt": "2025-01-15 11:00:00"
  }
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 10,
      "Message": "Journey not found"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyID parameter
2: Invalid JourneyID parameter
4: Missing Trigger_ListID parameter
5: Invalid Trigger_ListID parameter
6: Trigger_ListID matching record not found
7: Missing Trigger_EmailID parameter
8: Invalid Trigger_EmailID parameter
9: Trigger_EmailID matching record not found
10: Journey not found
11: Trigger_Value matching record not found
12: Invalid Trigger_Value parameter (CustomFieldValueChanged)
13: Trigger_Value matching record not found (CustomFieldValueChanged)
14: Invalid Trigger_Value parameter (RevenueHit)
15: Missing Trigger_Value parameter (RevenueHit)
16: Invalid Trigger_Value parameter (JourneyCompleted)
17: Trigger_Value matching record not found (JourneyCompleted)
18: Invalid rate_limit_per_hour parameter
19: Invalid rate_limit_per_day parameter
20: Missing or invalid Trigger_ListID parameter for ScheduledPull trigger
21: Trigger_ListID matching record not found (ScheduledPull)
22: A journey cannot be triggered by its own completion (JourneyCompleted)
24: Invalid Timezone in triggerparameters for ScheduledPull trigger
```

:::

**Warnings after a trigger change:** when the request changes the trigger list and one or more Decision actions reference a custom field that does not resolve on the new list, the response gains an additive `Warnings` array. The update has already been applied when warnings are returned; they tell you which Decision rules to fix next (see the codes 10 and 11 of `journey.actions.update`). `Warnings` is omitted entirely when there is nothing to warn about, so responses without it are unchanged. `Reason` is `foreign_list` (the field exists on another list) or `missing` (no such field).

```json
{
  "Journey": { "JourneyID": "456", "Trigger": "ListSubscription", "TriggerParameters": { "ListID": 528 } },
  "Warnings": [
    {
      "Code": 1,
      "Type": "DecisionFieldNotOnTriggerList",
      "ActionID": 3890,
      "Message": "Decision action 3890 references CustomField882 (Lead Source) on list 546. These rules cannot be evaluated on the new trigger list 528 and the Decision will fail until they are updated.",
      "Fields": [
        { "FieldID": 882, "FieldName": "Lead Source", "FieldListID": 546, "Reason": "foreign_list" }
      ]
    }
  ]
}
```

### Remapping Decision fields

Pass `RemapDecisionFields=true` to have `journey.update` repair the Decision rules that the warning above reports. It works together with a trigger change, and also on its own (without `Trigger`) to repair a journey whose trigger list was changed earlier.

A field on the trigger list is a match when it belongs to the same account, is not a global field, and has exactly the same name (case-sensitive) and the same field type as the referenced field. A name that exists on more than one list of a multi-list trigger is ambiguous and is not matched. There is no fuzzy matching.

With the parameter:

- Each `Warnings[].Fields[]` entry that has exactly one match gains `SuggestedFieldID` and `SuggestedFieldName`.
- Every Decision whose referenced fields all have a match is rewritten: its stored `Criteria` now names the matching fields, and it is removed from `Warnings`. Nothing else in the action changes.
- A Decision with at least one field without a single match (missing, different type or ambiguous) is left unchanged and stays in `Warnings`.
- The response carries `RemappedDecisionFields`, the list of what was rewritten (an empty array when nothing was). Each remap is also written to the application log at INFO level with the journey ID, action ID, the old and new field IDs and `Source: api`.
- The rewrite only lands when the Decision has not changed since `journey.update` read it. If a save from the Journey Builder or another API call changed the Decision in between, nothing is written, the Decision stays in `Warnings`, and its entry gains `RemapConflict: true` and a `RemapConflictMessage`. Call `journey.update` with `RemapDecisionFields` again to retry: the remap is evaluated against the Decision as it is stored then.

Without the parameter the response is exactly as before: there are no `SuggestedFieldID`, `SuggestedFieldName`, `RemapConflict`, `RemapConflictMessage` or `RemappedDecisionFields` keys.

Running subscribers are never remapped on the fly: until the stored rule is rewritten, the Decision keeps failing as described above.

```json
{
  "Journey": { "JourneyID": "456", "Trigger": "ListSubscription", "TriggerParameters": { "ListID": 528 } },
  "Warnings": [
    {
      "Code": 1,
      "Type": "DecisionFieldNotOnTriggerList",
      "ActionID": 3891,
      "Message": "Decision action 3891 references CustomField882 (Lead Source) on list 546; CustomField885 (Region) on list 546. These rules cannot be evaluated on the new trigger list 528 and the Decision will fail until they are updated.",
      "Fields": [
        { "FieldID": 882, "FieldName": "Lead Source", "FieldListID": 546, "Reason": "foreign_list", "SuggestedFieldID": 833, "SuggestedFieldName": "Lead Source" },
        { "FieldID": 885, "FieldName": "Region", "FieldListID": 546, "Reason": "foreign_list" }
      ]
    }
  ],
  "RemappedDecisionFields": [
    {
      "ActionID": 3890,
      "Fields": [
        { "FromFieldID": 882, "ToFieldID": 833, "FieldName": "Lead Source" },
        { "FromFieldID": 883, "ToFieldID": 843, "FieldName": "Stage" }
      ]
    }
  ]
}
```

| Key | Description |
|---|---|
| `Warnings[].Fields[].SuggestedFieldID` | Only with `RemapDecisionFields`. The ID of the single matching field on the trigger list. Absent when there is no single match. |
| `Warnings[].Fields[].SuggestedFieldName` | Only with `RemapDecisionFields`. The name of that field. |
| `Warnings[].RemapConflict` | Only with `RemapDecisionFields`, and only on a Decision whose remap was not applied because another save changed it during the call. Always `true` when present. |
| `Warnings[].RemapConflictMessage` | Only with `RemapConflict`. A sentence telling the caller to retry. |
| `RemappedDecisionFields[]` | Only with `RemapDecisionFields`, and always present then. One entry per rewritten Decision: `ActionID` and `Fields[]` with `FromFieldID`, `ToFieldID` and `FieldName`. |

The Journey Builder offers the same remap on its warning banner, see [Configuring Decision Criteria](/v6.0.11/using-octeth/journeys#configuring-decision-criteria). It uses the same match rule and writes the same `Criteria`, and its remaps are logged with `Source: journey_builder` when the journey is saved.

## Delete a Journey

<Badge type="info" text="POST" /> `/api/v1/journey.delete`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `journey.delete`         |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| JourneyID | Integer | Yes      | ID of the journey to delete           |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/journey.delete \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.delete",
    "SessionID": "your-session-id",
    "JourneyID": 456
  }'
```

```json [Success Response]
{
  "JourneyID": 456
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 3,
      "Message": "Journey not found"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyID parameter
2: Invalid JourneyID parameter
3: Journey not found
```

:::

## Delete Multiple Journeys

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Delete`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `journeys.delete`        |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| Journeys  | String | Yes      | Comma-separated journey IDs to delete |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journeys.delete",
    "SessionID": "your-session-id",
    "Journeys": "456,789,101"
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
  "ErrorCode": [1]
}
```

```txt [Error Codes]
0: Success
1: Missing Journeys parameter
```

:::

## Enable a Journey

<Badge type="info" text="GET" /> `/api/v1/journey.enable`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `journey.enable`         |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| JourneyID | Integer | Yes      | ID of the journey to enable           |

::: code-group

```bash [Example Request]
curl -X GET https://example.com/api/v1/journey.enable \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.enable",
    "SessionID": "your-session-id",
    "JourneyID": 456
  }'
```

```json [Success Response]
{
  "Journey": {
    "JourneyID": "456",
    "JourneyName": "Welcome Series",
    "Trigger": "ListSubscription",
    "Status": "Enabled",
    "UpdatedAt": "2025-01-15 12:00:00"
  }
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 4,
      "Message": "Journey is already enabled"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyID parameter
2: Invalid JourneyID parameter
3: Journey not found
4: Journey is already enabled
```

:::

## Disable a Journey

<Badge type="info" text="GET" /> `/api/v1/journey.disable`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `journey.disable`        |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| JourneyID | Integer | Yes      | ID of the journey to disable          |

::: code-group

```bash [Example Request]
curl -X GET https://example.com/api/v1/journey.disable \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.disable",
    "SessionID": "your-session-id",
    "JourneyID": 456
  }'
```

```json [Success Response]
{
  "Journey": {
    "JourneyID": "456",
    "JourneyName": "Welcome Series",
    "Trigger": "ListSubscription",
    "Status": "Disabled",
    "UpdatedAt": "2025-01-15 13:00:00"
  }
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 4,
      "Message": "Journey is already disabled"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyID parameter
2: Invalid JourneyID parameter
3: Journey not found
4: Journey is already disabled
```

:::

## Update Journey Actions

::: tip Journey Action Types
For detailed documentation of each action type and its parameters, see [Journey Actions](/v5.8.3/api-reference/journey-actions).
:::

<Badge type="info" text="PATCH" /> `/api/v1/journey.actions`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `journey.actions.update` |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| JourneyID | Integer | Yes      | ID of the journey                     |
| Actions   | Array   | Yes      | Array of action objects to update     |

::: code-group

```bash [Example Request]
curl -X PATCH https://example.com/api/v1/journey.actions \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.actions.update",
    "SessionID": "your-session-id",
    "JourneyID": 456,
    "Actions": [
      {
        "action": "SendEmail",
        "emailid": 123,
        "from": {
          "name": "Support",
          "email": "support@example.com"
        }
      }
    ]
  }'
```

```json [Success Response]
{
  "JourneyID": "456",
  "JourneyName": "Welcome Series",
  "Actions": [
    {
      "ActionID": "789",
      "Action": "SendEmail",
      "ActionParameters": {
        "EmailID": 123,
        "From": {
          "Name": "Support",
          "Email": "support@example.com"
        }
      }
    }
  ]
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 5,
      "Message": "Journey not found"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyID parameter
2: Missing Actions parameter
3: Invalid JourneyID parameter
4: Invalid JourneyID parameter (Actions must be array)
5: Journey not found
6: Invalid action type or Journey not found
7: From email is required (SendEmail)
8: From email username is invalid (SendEmail)
9: Enter a complete From email address (SendEmail)
10: Decision criteria references a custom field that belongs to another list (not the trigger list, not global)
11: Decision criteria references a custom field that does not exist on this account
12: Email not found, or EmailID is not a digits-only id (v6.0.0)
13: Sender domain not found, or SenderDomainID is not a digits-only id (v6.0.0)
14: Subscriber list not found, or TargetListID is not a digits-only id (v6.0.0)
15: Subscriber tag not found, or TargetTagID is not a digits-only id (v6.0.0)
16: Target journey not found, or TargetJourneyID is not a digits-only id (v6.0.0)
17: Custom field not found, or TargetCustomFieldID is not a digits-only id (v6.0.0)
18: Invalid WebhookURL parameter: the URL must be a publicly reachable http or https address (v6.0.0)
19: A SendEmail action's From.Email is on the administrator's forbidden From addresses list. Checked before anything is deleted or written, Decision branches included. An address the journey already stores is not refused (v6.0.2)
20: A Webhook action's WebhookSecurity Method, SecretKey or HeaderName is not a string. Decision branches included (v6.0.10)
```

:::

::: danger Behavior change (v6.0.0): object references are validated
Journey action payloads used to accept an id belonging to another account and store it, and the stored id was then dereferenced with no owner filter. Every object reference is now validated against the caller before anything is written, so a refused call leaves the journey's stored actions untouched.

Codes 12 to 17 above cover `EmailID`, `SenderDomainID`, `TargetListID`, `TargetTagID`, `TargetJourneyID` and `TargetCustomFieldID`. Each is also returned when the value is present but is not a digits-only id: `1.9`, `-1`, `foo` and similar are refused rather than cast. Two of those used to slip through in opposite directions, `foo` casting to `0` and being read as "not selected", and `1.9` being checked as object 1 and then rounded to 2 by MySQL on the way into the column.

Still accepted unchanged: `0` and an empty string mean "not selected"; a system-global custom field; a single id or a list of ids for `TargetJourneyID`; and ids inside a Decision node's branches, which are validated too.

The Journey Builder's own save path shares this implementation, so a canvas save carrying a foreign reference is refused with a page error naming the action, and nothing is written.

**Response change without a new code:** the response no longer contains the resolved object for an id that is not the caller's. Before, the write response itself carried the other account's email subject and body. Such an id now comes back as `false` in the hydrated `ActionParameters`, the same value an id that no longer exists has always produced.
:::

**Decision field validation (codes 10 and 11):** custom fields are per-list columns, so a Decision rule can only be evaluated against fields of the journey's trigger list or global custom fields (`IsGlobal = Yes`). A rule naming a field of another list, or a field that no longer exists, is refused with one `Errors[]` entry per problem before any stored action is changed, so a rejected call leaves the journey exactly as it was. When the trigger has no list (`Manual`, email triggers) only existence is checked. Before v5.9.6 such a rule was stored and failed at run time, routing every subscriber down the No branch.

**Action refusals return an `Errors` body (changed in v6.0.1):** codes `7`, `8` and `9` (a SendEmail action's From address) and code `6` for an invalid action type are returned with HTTP `422` and an `Errors` array holding the code and its message, the same envelope as the other errors. Before v6.0.1 these refusals were answered with HTTP `422` and an empty (`null`) body.

**`OrderNo` numbering (changed in v6.0.1):** saving numbers every action of the journey in one depth-first sequence: a Decision, then its Yes branch, then its No branch, then the actions after the Decision. A child's `OrderNo` is always higher than its parent's. Before v6.0.1, numbering restarted at 1 inside every Decision branch. The `OrderNo` values of branch actions returned by this command and by `journey.get` change accordingly. The response shape and the order of siblings are unchanged. Journeys saved before v6.0.1 keep their per-branch numbers until they are saved again.

**YesNo branches (changed in v6.0.11):** a YesNo action's branches are stored, numbered and validated like a Decision's. Before v6.0.11 a save deleted every action under a YesNo step. See [YesNo](./journey-actions#yesno).

## Update Actions Published Status

<Badge type="info" text="PATCH" /> `/api/v1/journey.actions.published`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `journey.actions.published` |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| JourneyID | Integer | Yes      | ID of the journey                     |
| Actions   | Array   | Yes      | Array of action objects with published status |

::: code-group

```bash [Example Request]
curl -X PATCH https://example.com/api/v1/journey.actions.published \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.actions.published",
    "SessionID": "your-session-id",
    "JourneyID": 456,
    "Actions": [
      {
        "actionid": 789,
        "published": "true"
      }
    ]
  }'
```

```json [Success Response]
{
  "JourneyID": "456",
  "JourneyName": "Welcome Series",
  "Actions": [
    {
      "ActionID": "789",
      "Published": "true"
    }
  ]
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 6,
      "Message": "Action not found"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyID parameter
2: Missing Actions parameter
3: Invalid JourneyID parameter
4: Invalid JourneyID parameter (Actions must be array)
5: Journey not found
6: Action not found
7: Journey not found after update
```

:::

## Get Action Subscribers

<Badge type="info" text="GET" /> `/api/v1/journey.action.subscribers`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `journey.action.subscribers` |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| JourneyID | Integer | Yes      | ID of the journey                     |
| ActionID  | Integer | Yes      | ID of the action                      |
| FilterJSON | String | No       | JSON array of filter items. Each item should be one of: `opened`, `clicked`, `converted`, `browser_viewed`, `forwarded`, `unsubscribed`, `bounced`, `spam_complaint` |
| Filter    | Array   | No       | The filter items as an array instead of `FilterJSON`, with the same allowed values. Ignored when `FilterJSON` is sent (validated since v6.0.5) |
| Operator  | String  | No       | Filter operator. Possible values: `AND`, `OR` (any case). Validated whenever it is sent, with `FilterJSON` or `Filter` (changed in v6.0.5) |
| RecordsPerRequest | Integer | No | Number of records per page (default: 25) |
| RecordsFrom | Integer | No     | Starting record offset (default: 0)   |
| OrderField | String | No      | Field to order by (default: EmailAddress). One of `SubscriberID`, `EmailAddress`, `EmailDomain`, `BounceType`, `SubscriptionStatus`, `SubscriptionDate`, `SubscriptionIP`, `UnsubscriptionDate`, `UnsubscriptionIP`, `OptInDate`, `SubscriptionSource`, `SubscriptionSourceRef` or `CustomField<ID>`, in any case (allow-listed since v6.0.5) |
| OrderType | String  | No       | Order direction. Possible values: `ASC`, `DESC` in any case (default: `ASC`, allow-listed since v6.0.5) |
| Browse | Boolean | No | `true` (or `1`) lists the subscribers who reached the step, for every step type, with a search. See [Browse mode](#browse-mode) below. Default `false`, which keeps the response described above (since v6.0.11) |
| SearchTerm | String | No | Browse mode only: only email addresses containing this text, at most 255 characters. Ignored without `Browse` (since v6.0.11) |

::: warning `RecordsPerRequest: 0` is not supported here
`0` is **not** interpreted as "all records" on this command, unlike the admin campaign endpoints. Always pass a positive page size and paginate with `RecordsFrom`.

A JSON integer `0` falls back to the default of 25. A form-encoded `0` or the JSON string `"0"` drops the `LIMIT` from the query, so the response contains every subscriber joined to that action — slow and potentially very large on a busy journey.
:::

::: code-group

```bash [Example Request]
curl -X GET https://example.com/api/v1/journey.action.subscribers \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.action.subscribers",
    "SessionID": "your-session-id",
    "JourneyID": 456,
    "ActionID": 789,
    "RecordsPerRequest": 25,
    "RecordsFrom": 0,
    "OrderField": "EmailAddress",
    "OrderType": "ASC"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Subscribers": [
    {
      "SubscriberID": "101",
      "EmailAddress": "user@example.com",
      "Suppressed": false
    }
  ],
  "TotalSubscribers": 150
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [
    {
      "Code": 5,
      "Message": "Journey not found"
    }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyID parameter
2: Missing ActionID parameter
3: Invalid JourneyID parameter
4: Invalid ActionID parameter
5: Invalid FilterJSON parameter (invalid JSON), or Invalid Filter parameter (Filter is not an array)
6: Invalid FilterJSON value, or Invalid Filter value (unrecognized filter item)
7: Invalid Operator value
8: Invalid OrderField value (since v6.0.5)
9: Invalid OrderType value (since v6.0.5)
10: Invalid Browse parameter (since v6.0.11)
11: Invalid SearchTerm parameter (since v6.0.11)
12: Invalid RecordsPerRequest parameter, browse mode only (since v6.0.11)
13: Invalid RecordsFrom parameter, browse mode only (since v6.0.11)
14: FilterJSON, Filter and Operator do not apply when Browse is set (since v6.0.11)
```

::: info
After validation, the following business logic errors may also be returned:
- `5`: Journey not found (HTTP 404)
- `6`: Action not found (HTTP 404)
:::

:::

Each subscriber's `Suppressed` flag is computed for the addresses on the returned page. It is `true` when a send to the journey's list would drop the address. See [Get a Subscriber](./subscribers.md#get-a-subscriber) for the full definition (changed in v6.0.1). If that lookup fails, the rows are still returned with `Suppressed` set to `false` and the failure is written to the application log.

### Browse mode

Without `Browse`, this command lists the recipients of a Send email step only: for any other step type it returns an empty list. Send `Browse: true` to list the subscribers who reached any step (added in v6.0.11). A Send email step lists the subscribers it was sent to, with their latest `Opened`, `Clicked` and `Unsubscribed` flags. Any other step (Wait, Decision, tag and list steps, webhooks and the rest) lists the subscribers who passed it. Each row carries `CompletionDate`, the latest time the subscriber passed the step, and the same `Suppressed` flag as above. The response adds `ActionType`, the step's type.

In browse mode the parameters change as follows:

- `SearchTerm` narrows the list to email addresses containing the text.
- `OrderField` is `CompletionDate` (default) or `EmailAddress`. `OrderType` defaults to `DESC`.
- `RecordsPerRequest` must be 1 to 100 (default 25) and `RecordsFrom` 0 or more (default 0).
- `FilterJSON`, `Filter` and `Operator` describe email events and are refused with error 14.

::: code-group

```bash [Example Request]
curl -X GET https://example.com/api/v1/journey.action.subscribers \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "journey.action.subscribers",
    "SessionID": "your-session-id",
    "JourneyID": 456,
    "ActionID": 790,
    "Browse": true,
    "SearchTerm": "example.com",
    "RecordsPerRequest": 25,
    "RecordsFrom": 0
  }'
```

```json [Success Response, Send email step]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "ActionType": "SendEmail",
  "Subscribers": [
    {
      "SubscriberID": 101,
      "EmailAddress": "user@example.com",
      "CompletionDate": "2026-12-01 10:14:02",
      "Opened": true,
      "Clicked": false,
      "Unsubscribed": false,
      "Suppressed": false
    }
  ],
  "TotalSubscribers": 1
}
```

```json [Success Response, other steps]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "ActionType": "Wait",
  "Subscribers": [
    {
      "SubscriberID": 102,
      "EmailAddress": "other@example.com",
      "CompletionDate": "2026-12-01 09:02:44",
      "Suppressed": false
    }
  ],
  "TotalSubscribers": 1
}
```

:::

In browse mode `SubscriberID` is an integer and the flags are booleans. The default mode's rows are unchanged.

## Get Per-ISP Engagement Stats for a Journey

<Badge type="info" text="GET" /> `/api/v1/journey.stats.byisp`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Returns the per-ISP engagement rollup for a single journey within an optional date range. Mirrors the data the web UI's "By ISP" tab renders on the journey overview page. Reads the daily-cached ISP-level stats populated by the journey delivery pipeline.

**Request Body Parameters:**

| Parameter | Type    | Required | Description                                                                                  |
|-----------|---------|----------|----------------------------------------------------------------------------------------------|
| Command   | String  | Yes      | API command: `journey.stats.byisp`                                                           |
| SessionID | String  | No       | Session ID obtained from login                                                               |
| APIKey    | String  | No       | API key for authentication                                                                   |
| JourneyID | Integer | Yes      | Journey ID to fetch ISP-level stats for. Must be a positive integer and owned by the caller. |
| StartDate | String  | No       | Range start in `YYYY-MM-DD` format. Defaults to 30 days ago.                                 |
| EndDate   | String  | No       | Range end in `YYYY-MM-DD` format. Defaults to today.                                         |
| EmailID   | Integer | No       | Scope the rollup to a single `SendEmail` action on this journey (issue #2019). Must reference an action whose `Action='SendEmail'` and that belongs to this journey + caller. When set, reads `oempro_journeys_actions_daily_cached_data_by_isp` instead of the journey-level cache. Defaults to unset. |

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/journey.stats.byisp?JourneyID=123&StartDate=2026-04-17&EndDate=2026-05-17" \
  -H "APIKey: your-api-key"
```

```json [Success Response]
{
  "Success": true,
  "ByISP": [
    {
      "Domain": "gmail.com",
      "Sent": 1000,
      "Delivered": 950,
      "Opened": 400,
      "Clicked": 80,
      "Bounced": 25,
      "Unsubscribed": 5,
      "Complained": 1
    },
    {
      "Domain": "yahoo.com",
      "Sent": 500,
      "Delivered": 480,
      "Opened": 180,
      "Clicked": 30,
      "Bounced": 12,
      "Unsubscribed": 2,
      "Complained": 0
    }
  ]
}
```

```json [Error Response]
{
  "Errors": [
    { "Code": 3, "Message": "Journey not found" }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyID parameter
2: Invalid JourneyID parameter (must be a positive integer)
3: Journey not found (HTTP 404)
4: Invalid StartDate format
5: Invalid EndDate format
6: StartDate must be before EndDate
7: Invalid EmailID parameter (not a positive integer, or not a SendEmail action on this journey)
```

:::

## Get Per-Action Engagement Stats for a Journey

<Badge type="info" text="GET" /> `/api/v1/journey.stats.byaction`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Returns per-`SendEmail`-action engagement stats for a journey, optionally scoped by date range, single email (`EmailID`), and/or ISP domain. Closes the scoping triangle alongside `journey.stats.byisp` (issue #2007) and the `journey.get` filters (issue #2019) — the web UI's per-step overview cards render the same data filtered, this endpoint exposes it to API consumers.

Each row contains a lifetime-style `Stats` block for the requested window plus a `DailyStats` time series zero-filled across every date in the window, so consumers can chart a continuous x-axis without gap-fill logic. **Both bounds of the requested range are always present**, so a request where the start and end date are equal returns exactly one day, and the number of keys depends only on the range, never on how much data exists inside it.

**Request Body Parameters:**

| Parameter | Type    | Required | Description                                                                                                                                |
|-----------|---------|----------|--------------------------------------------------------------------------------------------------------------------------------------------|
| Command   | String  | Yes      | API command: `journey.stats.byaction`                                                                                                      |
| SessionID | String  | No       | Session ID obtained from login                                                                                                             |
| APIKey    | String  | No       | API key for authentication                                                                                                                 |
| JourneyID | Integer | Yes      | Journey ID. Must be a positive integer and owned by the caller.                                                                            |
| StartDate | String  | No       | Range start in `YYYY-MM-DD` format. Defaults to 30 days ago.                                                                               |
| EndDate   | String  | No       | Range end in `YYYY-MM-DD` format. Defaults to today.                                                                                       |
| EmailID   | Integer | No       | Restrict the response to a single `SendEmail` action's `ActionID`. Must reference an action with `Action='SendEmail'` on this journey.    |
| ISP       | String  | No       | Scope all returned rows to one ISP domain. Must match `/^[a-zA-Z0-9.-]+$/`. When set, reads the per-action × per-ISP cache.                |

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/journey.stats.byaction?JourneyID=123&StartDate=2026-04-17&EndDate=2026-05-17&ISP=gmail.com" \
  -H "APIKey: your-api-key"
```

```json [Success Response]
{
  "Success": true,
  "Actions": [
    {
      "ActionID": 501,
      "Action": "SendEmail",
      "EmailID": 95,
      "EmailName": "Welcome Email",
      "OrderNo": 1,
      "Stats": {
        "SendCount": 1000,
        "DeliveryCount": 950,
        "OpenCount": 400,
        "ClickCount": 80,
        "BounceCount": 25,
        "UnsubscribeCount": 5,
        "SpamComplaintCount": 1,
        "TotalRevenue": 123.45
      },
      "DailyStats": [
        { "Date": "2026-04-17", "SendCount": 0, "OpenCount": 0, "ClickCount": 0, "TotalRevenue": 0.0 },
        { "Date": "2026-04-18", "SendCount": 100, "OpenCount": 40, "ClickCount": 8, "TotalRevenue": 12.34 }
      ]
    }
  ]
}
```

```json [Error Response]
{
  "Errors": [
    { "Code": 3, "Message": "Journey not found" }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyID parameter
2: Invalid JourneyID parameter (must be a positive integer)
3: Journey not found (HTTP 404)
4: Invalid StartDate format
5: Invalid EndDate format
6: StartDate must be before EndDate
7: Invalid EmailID parameter (not a positive integer, or not a SendEmail action on this journey)
8: Invalid ISP parameter (must match /^[a-zA-Z0-9.-]+$/)
```

:::

::: info Field semantics
- **`Stats`** is a lifetime aggregate for the requested window (same window applied across all returned actions).
- **`DailyStats`** is a per-day series. Days with no activity are zero-filled so consumers can chart a continuous x-axis, and **both bounds of the requested range are always present**, so the number of keys depends only on the range and never on how much data exists inside it. `TotalRevenue` on both `Stats` and `DailyStats` is in currency units (cents/100), matching `journey.get`'s `AggregatedEmailActions.TotalRevenue` shape.
- **`EmailID`** in each row is the underlying `oempro_emails.EmailID` extracted from the action's `ActionParameters.EmailID`. Note that the input parameter also called `EmailID` refers to the journey **action's** `ActionID` (consistent with `journey.get` from issue #2019), not the underlying email's ID.
- **`Action`** is always `"SendEmail"` — non-SendEmail actions (Wait, Decision, AddTag, etc.) are excluded since they don't produce engagement data.
- When `EmailID` is omitted, every `SendEmail` action on the journey is returned, ordered by `OrderNo` ascending.
- An empty journey (no `SendEmail` actions) returns `Actions: []` with `Success: true`.
:::

## Get Account-Level Journey Benchmark

<Badge type="info" text="GET" /> `/api/v1/account.journey.benchmark`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Returns Sent-weighted engagement averages aggregated across every journey owned by the calling user within an optional date range. Parallels `emailgateway.accountstats` but for the journey module. Useful for showing a "your average vs this journey" benchmark in dashboards.

All rates are **weighted by `SendCount`** (a 9 000-send journey contributes proportionally more than a 100-send journey) — a naive arithmetic mean would over-weight low-volume journeys.

**Request Body Parameters:**

| Parameter | Type    | Required | Description                                                                |
|-----------|---------|----------|----------------------------------------------------------------------------|
| Command   | String  | Yes      | API command: `account.journey.benchmark`                                   |
| SessionID | String  | No       | Session ID obtained from login                                             |
| APIKey    | String  | No       | API key for authentication                                                 |
| StartDate | String  | No       | Range start in `YYYY-MM-DD` format. Defaults to 30 days ago.               |
| EndDate   | String  | No       | Range end in `YYYY-MM-DD` format. Defaults to today.                       |

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/account.journey.benchmark?StartDate=2026-04-17&EndDate=2026-05-17" \
  -H "APIKey: your-api-key"
```

```json [Success Response]
{
  "Success": true,
  "StartDate": "2026-04-17",
  "EndDate": "2026-05-17",
  "Benchmark": {
    "OpenRate": 0.5055,
    "ClickRate": 0.0825,
    "ClickToOpenRate": 0.1632,
    "BounceRate": 0.0125,
    "UnsubscribeRate": 0.0021,
    "ComplaintRate": 0.0001,
    "RevenuePerSubscriber": 0.42,
    "JourneyCount": 7,
    "TotalSent": 18420
  }
}
```

```json [Error Response]
{
  "Errors": [
    { "Code": 3, "Message": "StartDate must not be after EndDate" }
  ]
}
```

```txt [Error Codes]
0: Success
1: Invalid StartDate format
2: Invalid EndDate format
3: StartDate must not be after EndDate
```

:::

::: info
Rates are returned as decimal proportions, not percentages. For example, `OpenRate: 0.5055` means 50.55%. Multiply by 100 for display. `JourneyCount` reflects journeys that had at least one send in the window — journeys with zero sends do not contribute. `RevenuePerSubscriber` is denominated in the same currency the journey was stored in (cents on the wire are converted to currency units server-side).
:::

::: warning Strict date validation (differs from `emailgateway.accountstats`)
This endpoint **rejects** invalid date inputs (`StartDate=2026-02-30`, wrong separator, etc.) with error codes 1/2. The sibling `emailgateway.accountstats` endpoint silently coerces invalid dates back to its defaults instead of erroring. If you target both endpoints, validate input client-side before calling to keep behavior consistent.
:::

## Bulk Enable Journeys

<Badge type="info" text="POST" /> `/api/v1/journeys.enable`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Flips status to `Enabled` for each owned journey currently in `Disabled` state. Per-ID processing — skipped IDs (cross-tenant, not found, already-Enabled status conflict) land in `FailedJourneyIDs` rather than failing the whole call.

**Request Body Parameters:**

| Parameter  | Type   | Required | Description                                                                |
|------------|--------|----------|----------------------------------------------------------------------------|
| Command    | String | Yes      | API command: `journeys.enable`                                             |
| SessionID  | String | No       | Session ID obtained from login                                             |
| APIKey     | String | No       | API key for authentication                                                 |
| JourneyIDs | String | Yes      | Comma-separated list of positive integer JourneyIDs (e.g. `12,34,56`)      |

::: code-group

```bash [Example Request]
curl -X POST "https://example.com/api/v1/journeys.enable" \
  -H "APIKey: your-api-key" \
  -d "JourneyIDs=12,34,56"
```

```json [Success Response]
{
  "Success": true,
  "ProcessedJourneyIDs": [12, 34],
  "FailedJourneyIDs": [56]
}
```

```json [Error Response]
{
  "Errors": [
    { "Code": 1, "Message": "Missing JourneyIDs parameter" }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyIDs parameter
2: Invalid JourneyIDs parameter (no positive integers after parsing)
```

:::

## Bulk Disable Journeys

<Badge type="info" text="POST" /> `/api/v1/journeys.disable`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Mirror of `journeys.enable` but flips status from `Enabled` to `Disabled`. Skipped IDs (cross-tenant, not found, already-Disabled status conflict) land in `FailedJourneyIDs`.

**Request Body Parameters:**

| Parameter  | Type   | Required | Description                                                                |
|------------|--------|----------|----------------------------------------------------------------------------|
| Command    | String | Yes      | API command: `journeys.disable`                                            |
| SessionID  | String | No       | Session ID obtained from login                                             |
| APIKey     | String | No       | API key for authentication                                                 |
| JourneyIDs | String | Yes      | Comma-separated list of positive integer JourneyIDs                        |

Response shape and error codes are identical to `journeys.enable`.

## Bulk Clone Journeys

<Badge type="info" text="POST" /> `/api/v1/journeys.clone`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Creates a `Disabled` copy of each owned source journey, including all actions (parent-child relationships preserved). Email templates and resource IDs are **not** copied — the clones reference the same underlying resources as the originals. (Use `journey.copytouser` for cross-tenant cloning with full resource duplication.)

**Request Body Parameters:**

| Parameter  | Type   | Required | Description                                                                |
|------------|--------|----------|----------------------------------------------------------------------------|
| Command    | String | Yes      | API command: `journeys.clone`                                              |
| SessionID  | String | No       | Session ID obtained from login                                             |
| APIKey     | String | No       | API key for authentication                                                 |
| JourneyIDs | String | Yes      | Comma-separated list of positive integer JourneyIDs to clone               |
| NameSuffix | String | No       | Suffix appended to source name with a leading space. Defaults to `(copy)` — output name: `"Original Name (copy)"`. |

::: code-group

```bash [Example Request]
curl -X POST "https://example.com/api/v1/journeys.clone" \
  -H "APIKey: your-api-key" \
  -d "JourneyIDs=12,34&NameSuffix=- backup"
```

```json [Success Response]
{
  "Success": true,
  "ProcessedJourneyIDs": [12, 34],
  "FailedJourneyIDs": [],
  "ClonedJourneys": [
    { "SourceJourneyID": 12, "NewJourneyID": 1234 },
    { "SourceJourneyID": 34, "NewJourneyID": 1235 }
  ]
}
```

```json [Error Response]
{
  "Errors": [
    { "Code": 1, "Message": "Missing JourneyIDs parameter" }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing JourneyIDs parameter
2: Invalid JourneyIDs parameter (no positive integers after parsing)
```

:::

::: info Partial-success contract
All three endpoints (`journeys.enable`, `journeys.disable`, `journeys.clone`) return `Success: true` whenever the call itself completed — per-ID outcomes are split into `ProcessedJourneyIDs` and `FailedJourneyIDs`. Validation errors (missing or unusable `JourneyIDs`) are the only conditions that fail the whole call with HTTP 422.
:::

## Submit a Journey CSV Export

<Badge type="info" text="POST" /> `/api/v1/journey.export`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Enqueues an async CSV export of the caller's journeys with rolled-up stats for a given date range and status filter. Mirrors the pattern used by `subscribers.export` — the worker processes the job in the background; callers should poll `journey.export.get` (or use the `download=1` flag once the job has completed).

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `journey.export.submit` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| StatsStartDate | String | No | `YYYY-MM-DD` start of the stats window. Defaults to 30 days ago. Windows the same fields as on `journey.list`. |
| StatsEndDate | String | No | `YYYY-MM-DD` end of the stats window, inclusive. Defaults to today. |
| Status | String | No | Filter by journey status. Possible values: `Enabled`, `Disabled`, `all`. Defaults to `all`. |
| IncludeActions | Boolean | No | When truthy, the CSV includes one row per `SendEmail` action under each journey (mirrors the web UI's expanded view). Defaults to `false`. |

::: code-group

```bash [Example Request]
curl -X POST "https://example.com/api/v1/journey.export" \
  -H "APIKey: your-api-key" \
  -d "StatsStartDate=2026-04-17&StatsEndDate=2026-05-17&Status=Enabled&IncludeActions=1"
```

```json [Success Response]
{
  "Success": true,
  "ExportID": 1234
}
```

```json [Error Response]
{
  "Errors": [
    { "Code": 3, "Message": "StatsStartDate must not be after StatsEndDate" }
  ]
}
```

```txt [Error Codes]
0: Success
1: Invalid StatsStartDate format
2: Invalid StatsEndDate format
3: StatsStartDate must not be after StatsEndDate
4: Invalid Status value (expected: Enabled, Disabled, or all)
```

:::

## Poll / Download a Journey CSV Export

<Badge type="info" text="GET" /> `/api/v1/journey.export`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Campaign.Create`
- Rate limit: 100 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Returns the JSON status of an export job, or streams the CSV file when `download=1` and the job is `Completed`. Cross-tenant or cross-module `ExportID`s are rejected — this endpoint only serves jobs with `Module='JourneyExport'`.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `journey.export.get` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| ExportID | Integer | Yes | The export job ID returned by `journey.export.submit` (positive integer) |
| download | Boolean | No | When truthy and `Status=Completed`, streams the file with `Content-Type: text/csv` and a `Content-Disposition: attachment` header. Otherwise returns the JSON envelope. |

::: code-group

```bash [Example Request — JSON status]
curl -X GET "https://example.com/api/v1/journey.export?ExportID=1234" \
  -H "APIKey: your-api-key"
```

```bash [Example Request — Download]
curl -X GET "https://example.com/api/v1/journey.export?ExportID=1234&download=1" \
  -H "APIKey: your-api-key" \
  -o journey-export.csv
```

```json [Success Response (JSON mode)]
{
  "Success": true,
  "ExportJob": {
    "ExportID": 1234,
    "Module": "JourneyExport",
    "Status": "Completed",
    "ExportOptions": {
      "Command": "ExportJourneys",
      "StatsStartDate": "2026-04-17",
      "StatsEndDate": "2026-05-17",
      "Status": "Enabled",
      "IncludeActions": true
    },
    "SubmittedAt": "2026-05-18 12:00:00",
    "StartedAt": "2026-05-18 12:00:05",
    "UpdatedAt": "2026-05-18 12:00:30",
    "FinishedAt": "2026-05-18 12:00:30",
    "ExpiresAt": "2026-05-25 12:00:00",
    "DownloadSize": 4096
  }
}
```

```json [Error Response]
{
  "Errors": [
    { "Code": 5, "Message": "Export job is not completed yet" }
  ]
}
```

```txt [Error Codes]
0: Success
1: Missing ExportID parameter
2: Invalid ExportID parameter
3: Export job not found (HTTP 404)
4: Wrong module (job exists but is not a JourneyExport, HTTP 404)
5: Download requested but Status is not Completed (HTTP 409)
```

:::

::: info Async lifecycle
`Status` flows through `Pending` → `Processing` → `Completed` (or `Failed`). The background export worker picks up `Pending` jobs in submission order. `ExpiresAt` is currently advisory — the export file isn't auto-cleaned up today, so the field is provided for forward-compat with future retention policy.
:::
