---
layout: doc
---

# Email API Documentation

Email management endpoints for creating, updating, previewing, and managing email content, templates, and attachments.

## Create an Email

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `email.create`           |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.create",
    "SessionID": "your-session-id"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "EmailID": 12345
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [1, 2, 3]
}
```

```txt [Error Codes]
0: Success
```

:::

## Get Email Details

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `email.get`              |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| EmailID   | Integer | Yes      | Email ID to retrieve                  |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.get",
    "SessionID": "your-session-id",
    "EmailID": 12345
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "EmailInformation": {
    "EmailID": 12345,
    "EmailName": "Newsletter",
    "Subject": "Monthly Update",
    "HTMLContent": "<html>...</html>",
    "PlainContent": "...",
    "FromName": "Company Name",
    "FromEmail": "info@company.com"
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
1: Missing required parameter EmailID
2: Email not found or access denied
```

:::

## Get Emails (List or Bulk by IDs)

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

This endpoint operates in two modes:

- **Legacy list mode** (no `EmailIDs` parameter): returns every email the
  calling user owns. Per-row shape is the raw database row: `Options` is a
  JSON string, no `Attachments` key. Default order: `EmailName ASC`.
- **Bulk-by-IDs mode** (with `EmailIDs` parameter): returns only the
  requested rows that the calling user owns. Per-row shape mirrors
  `email.get`: `Options` is JSON-decoded into an object, and `Attachments`
  is attached when the full shape is requested OR when `Attachments` is
  explicitly listed in `Fields`. Soft-deleted rows are excluded. Response
  order is **not guaranteed**. Re-key by `EmailID` if order matters.
  Non-owned and non-existent IDs are silently dropped (compare input length
  vs. response length to detect drops).

The optional `Fields` parameter is honored in both modes, additive
projection that restricts which keys appear on each returned row.

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `emails.get`             |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |
| EmailIDs  | String | No       | Comma-separated list of email IDs (e.g. `9101,9102,9103`). When omitted, returns all emails owned by the user (legacy mode). When set, switches to bulk-by-IDs mode: blank/non-numeric entries are silently dropped, hard-capped at **100 valid IDs** per call. |
| Fields    | String | No       | Comma-separated allow-list of fields to project per row. Possible values: `EmailID`, `RelUserID`, `EmailName`, `FromName`, `FromEmail`, `ReplyToName`, `ReplyToEmail`, `ContentType`, `Mode`, `FetchURL`, `FetchPlainURL`, `Subject`, `PlainContent`, `HTMLContent`, `ExtraContent1`, `ExtraContent2`, `ImageEmbedding`, `RelTemplateID`, `PreHeaderText`, `Options`, `IsEmailTemplate`, `CreatedAt`, `UpdatedAt`, `DeletedAt`, `Attachments`. Unknown field names are silently dropped. `EmailID` is always re-added so callers can re-key. |

::: code-group

```bash [Example Request: Legacy List Mode]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emails.get",
    "SessionID": "your-session-id"
  }'
```

```bash [Example Request: Bulk by IDs]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "emails.get",
    "SessionID": "your-session-id",
    "EmailIDs": "9101,9102,9103",
    "Fields": "EmailID,Subject,Mode,ContentType,UpdatedAt"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "TotalEmailCount": 2,
  "Emails": [
    {
      "EmailID": 9101,
      "Subject": "Welcome aboard",
      "Mode": "Editor",
      "ContentType": "Both",
      "UpdatedAt": "2026-05-02 18:11:07"
    },
    {
      "EmailID": 9102,
      "Subject": "Day-3 tips",
      "Mode": "Stripo",
      "ContentType": "Both",
      "UpdatedAt": "2026-05-03 09:12:14"
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [3],
  "ErrorText": ["Too many ids; max 100"]
}
```

```txt [Error Codes]
0: Success
1: EmailIDs was provided but contained no valid (numeric, non-blank) entries
3: EmailIDs contained more than 100 valid entries (cap exceeded)
```

:::

## Update an Email

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter              | Type    | Required | Description                                                   |
|------------------------|---------|----------|---------------------------------------------------------------|
| Command                | String  | Yes      | API command: `email.update`                                   |
| SessionID              | String  | No       | Session ID obtained from login                                |
| APIKey                 | String  | No       | API key for authentication                                    |
| EmailID                | Integer | Yes      | Email ID to update                                            |
| ValidateScope          | String  | Yes      | Validation scope: `OptIn`, `Campaign`, or `AutoResponder`     |
| EmailName              | String  | No       | Email name                                                    |
| Subject                | String  | No       | Email subject                                                 |
| PreHeaderText          | String  | No       | Email preheader text                                          |
| FromName               | String  | No       | Sender name                                                   |
| FromEmail              | String  | No       | Sender email address. With `ValidateScope=Campaign` it must be a full address, a value carrying a merge tag such as `%MFROMDomain%`, or, when the user group has `SenderDomainManagement=Enabled`, a local part with a sender domain (the `SenderDomain` parameter or the one already stored on the email). Any other value without `@` is refused with error `21`. |
| ReplyToName            | String  | No       | Reply-to name                                                 |
| ReplyToEmail           | String  | No       | Reply-to email address                                        |
| HTMLContent            | String  | No       | HTML email content                                            |
| PlainContent           | String  | No       | Plain text email content                                      |
| Mode                   | String  | No       | Editor mode: `Unlayer`, `Stripo`, `Editor`, `Empty`, `Template`, `Import` |
| FetchURL               | String  | No       | URL to fetch HTML content from (for Import mode)              |
| FetchPlainURL          | String  | No       | URL to fetch plain content from (for Import mode)             |
| ImageEmbedding         | String  | No       | Image embedding setting                                       |
| SenderDomain           | String  | No       | Sender domain. Only enforced when `ValidateScope=Campaign` and the user's group has `SenderDomainManagement=Enabled`; ignored for `OptIn` and `AutoResponder` scopes (transactional traffic). |
| OpenTracking           | Boolean | No       | Enable open tracking. On: `true`, `1`, `"true"`, `"1"`, `"yes"`, `"on"`, `"enabled"`. Off: `false`, `0`, `"false"`, `"0"`, `"no"`, `"off"`, `"disabled"`, `""`. Case-insensitive. Any other value keeps its earlier result and is logged, and with `StrictFlags=true` it is refused. Changed in v6.0.6. Omit the parameter or send `null` to keep the default (true). |
| LinkTracking           | Boolean | No       | Enable link tracking. Accepts the same values as OpenTracking. Omit the parameter or send `null` to keep the default (true). |
| StrictFlags <Badge type="tip" text="New in v6.0.6" /> | Boolean | No | `true` refuses an OpenTracking or LinkTracking value that is not in the accepted lists with error `24`, and the email is not changed. Default `false`: such a value is stored as off, as before. |
| UTMTracking            | Boolean | No       | Enable UTM tracking                                           |
| UTMSource              | String  | Conditional | UTM source (required if UTMTracking is true)               |
| UTMMedium              | String  | Conditional | UTM medium (required if UTMTracking is true)               |
| UTMCampaign            | String  | Conditional | UTM campaign (required if UTMTracking is true)             |
| UTMTerm                | String  | No       | UTM term parameter                                            |
| UTMContent             | String  | No       | UTM content parameter                                         |
| UTMMergeTags           | Boolean | No       | Use merge tags in UTM parameters                              |
| RelTemplateID          | Integer | Conditional | Template ID (required if Mode is `Template`)               |
| IsEmailTemplate        | Integer | No       | Mark as email template (0 or 1)                               |
| ExtraContent1          | String  | No       | Extra content field 1 (for Stripo/Unlayer)                    |
| ExtraContent2          | String  | No       | Extra content field 2 (for Stripo/Unlayer)                    |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.update",
    "SessionID": "your-session-id",
    "EmailID": 12345,
    "ValidateScope": "Campaign",
    "EmailName": "Updated Newsletter",
    "Subject": "New Monthly Update",
    "HTMLContent": "<html><body>Updated content</body></html>",
    "PlainContent": "Updated content",
    "FromName": "Company Name",
    "FromEmail": "info@company.com",
    "OpenTracking": true,
    "LinkTracking": true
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
  "ErrorCode": [1, 3, 4, 8, 9, 10, 11, 12, 17, 18, 19, 20, 21]
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter EmailID
3: Email not found or access denied
4: Invalid Mode parameter
8: Email content cannot be empty
9: Missing required parameter ValidateScope
10: Invalid ValidateScope parameter (must be OptIn, Campaign, or AutoResponder)
11: Missing unsubscribe link in HTML content (only when the user group has Force Unsubscription Link enabled and ValidateScope is Campaign or AutoResponder; %Link:Unsubscribe% or {{ Link:Unsubscribe }} in the content or in the user group HTML header or footer, including inside an unsubscribe fallback block, satisfies it)
12: Missing unsubscribe link in plain content (same rule, for the plain content and the user group plain header or footer)
17: Invalid sender domain (only raised when ValidateScope=Campaign; OptIn and AutoResponder scopes bypass this check)
18: Missing UTMSource parameter (required when UTMTracking is enabled)
19: Missing UTMMedium parameter (required when UTMTracking is enabled)
20: Missing UTMCampaign parameter (required when UTMTracking is enabled)
21: FromEmail cannot be sent: it has no domain and no sender domain is set (only raised when ValidateScope=Campaign; OptIn and AutoResponder scopes bypass this check). The email is not changed.
22: The email cannot be changed while a campaign that uses it is sending (only raised when the user group's ScreeningContentMode is hold). ErrorText names the campaigns. Pause the campaign or wait until it is sent. The email is not changed. Added in v6.0.2
23: FromEmail is on the administrator's forbidden From addresses list (Settings, Preferences). Raised for every ValidateScope. The email is not changed. Added in v6.0.2
24: OpenTracking or LinkTracking has an unrecognised value (only with StrictFlags=true). ErrorText names the field. The email is not changed. Added in v6.0.6
25: FromEmail is at a sender domain (or a subdomain of one) that another account holds as an Enabled sender domain, and your account does not hold that domain with a passing DNS check. Raised for every ValidateScope. Sending back the From address the email already stores is not refused. The email is not changed. Added in v6.0.11
```

:::

::: warning FromEmail without a domain
With `ValidateScope=Campaign`, `email.update` refuses a FromEmail that has no `@` and no merge tag unless a sender domain applies: the `SenderDomain` parameter, or the sender domain already stored on the email, and only when the user group has `SenderDomainManagement=Enabled`. The response is `{"Success": false, "ErrorCode": 21, "ErrorText": "..."}` and the email is left unchanged. The check is skipped when the user group's marketing delivery server enforces a From address. Before v6.0.1 the value was stored and every recipient of the campaign failed at send time.
:::

::: warning Forbidden From addresses
`email.update` refuses a `FromEmail` that matches a line of the administrator's forbidden From addresses list (Settings, Preferences) with `{"Success": false, "ErrorCode": 23, "ErrorText": "FromEmail is not allowed: the administrator has forbidden this From address."}`, for every `ValidateScope`, and leaves the email unchanged. Matching ignores case. A line without `&#42;` must equal the whole address, and each `&#42;` in a line matches any text, anywhere in the address. The check is skipped when the list is empty, when `FromEmail` is absent or empty, and when `FromEmail` is the address already stored on the email, so a content-only update of an email saved before its address was listed still succeeds. The address checked is the one the email will be sent with: without whitespace, line breaks or comments outside a quoted local part, with a quoted local part unquoted and its quoted-pairs decoded, and each spinner (<code v-pre>[[a|b]]</code>) alternative. With `ValidateScope=OptIn` it is the address the confirmation is built with: under sender domain management, the local part under the MFROM domain of the selected `SenderDomain`, otherwise `FromEmail` as written. With `Campaign` and `AutoResponder` it is the local part under the sender domain the send path resolves for the email (or `FromEmail` as written when none resolves), and a request that only changes `SenderDomain` is checked with the stored `FromEmail`. The check is skipped when the user group's delivery server enforces its own From address. Added in v6.0.2.
:::

::: warning From addresses at another account's sender domain
`email.update` refuses a `FromEmail` whose domain, or a parent domain of it, is held as an Enabled sender domain by another account with `{"Success": false, "ErrorCode": 25, "ErrorText": "FromEmail is not allowed: its domain is a sender domain of another account."}`, for every `ValidateScope`, and leaves the email unchanged. Your account may still use the domain when it holds the domain itself as an Enabled sender domain whose last DNS check passed every record. When several accounts hold the domain and none has a passing DNS check, every account is refused. The default sender domain the administrator set on your user group is never refused, but a subdomain of it is checked like any other domain. The address checked is the same as for forbidden From addresses above, the From address already stored on the email is not refused, and the check is skipped when the user group's delivery server enforces its own From address. The same rule applies at send time: a campaign with such a From address is paused with `CampaignStatusReason` `019`, an auto responder or opt-in confirmation email is not sent, a preview or test email (`email.emailpreview`, `autoresponder.sendtest`) fails with a delivery error, and a forward to a friend is not sent. Added in v6.0.11.
:::

::: warning Untrusted Accounts
For an account with `ReputationLevel` `Untrusted`, changing an email that a campaign uses (as its email, an A/B variation or a split test email) moves that campaign to `Pending Approval` when it is scheduled, sending, `Paused` or already `Pending Approval`. The campaign then waits for an administrator to approve the new content with `campaign.approve`. The response is still `Success: true`. For every account, an email changed after an approval is screened again when the campaign starts sending, and content screening in hold mode can move the campaign to `Pending Approval` at that point. When the user group's content screening is in hold mode, the email of a sending campaign cannot be changed (`ErrorCode` 22), and a change removes the approval of the `Ready` and `Paused` campaigns that use the email. Changed in v6.0.2.
:::

## Delete an Email

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `email.delete`           |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| EmailID   | Integer | Yes      | Email ID to delete                    |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.delete",
    "SessionID": "your-session-id",
    "EmailID": 12345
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
1: Missing required parameter EmailID
```

:::

## Duplicate an Email

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `email.duplicate`        |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| EmailID   | Integer | Yes      | Email ID to duplicate                 |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.duplicate",
    "SessionID": "your-session-id",
    "EmailID": 12345
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "EmailID": 12346,
  "EmailName": "Copy of Newsletter"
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
1: Missing required parameter EmailID
2: Email not found or access denied
```

:::

## Send Email Preview

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter                  | Type    | Required     | Description                                                    |
|----------------------------|---------|--------------|----------------------------------------------------------------|
| Command                    | String  | Yes          | API command: `email.emailpreview`                              |
| SessionID                  | String  | No           | Session ID obtained from login                                 |
| APIKey                     | String  | No           | API key for authentication                                     |
| EmailID                    | Integer | Conditional  | Email ID to preview (or provide HTMLContent/PlainContent)      |
| EmailAddress               | String  | Conditional  | Recipient email address (required if SubscriberID not provided)|
| SubscriberID               | Integer | No           | Subscriber ID to use for personalization                       |
| ListID                     | Integer | No           | List ID for subscriber lookup                                  |
| CampaignID                 | Integer | No           | Campaign ID for context                                        |
| HTMLContent                | String  | Conditional  | HTML content (if EmailID not provided)                         |
| PlainTextContent           | String  | Conditional  | Plain text content (if EmailID not provided)                   |
| FromName                   | String  | No           | Override sender name                                           |
| FromEmailAddress           | String  | No           | Override sender email                                          |
| Subject                    | String  | No           | Override email subject                                         |
| PreHeaderText              | String  | No           | Override preheader text                                        |
| ReplyToName                | String  | No           | Override reply-to name                                         |
| ReplyToEmail               | String  | No           | Override reply-to email                                        |
| SenderDomain               | String  | No           | Override sender domain                                         |
| AddUserGroupHeaderFooter   | Boolean | No           | Add user group header/footer (default: true)                   |
| EmailType                  | String  | No           | Email type: `optinconfirmation` or regular (default)           |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.emailpreview",
    "SessionID": "your-session-id",
    "EmailID": 12345,
    "EmailAddress": "test@example.com",
    "ListID": 100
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
  "ErrorCode": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter EmailID
2: Missing required parameter EmailAddress
3: Email not found
4: Invalid email address format
5: Subscriber not found
6: List not found
7: Campaign not found
8: Email delivery failed or sender domain not found
9: Missing required parameter HTMLContent or PlainTextContent
10: Missing required parameter PlainTextContent
20: Preview/test-send rate limit exceeded for this account (see EMAIL_PREVIEW_RATE_LIMIT). Response includes a RetryAfter (seconds) field
21: Recipient address is on the suppression list (globally opted out) and cannot receive preview emails
```

:::

## Test Email Delivery Settings

<Badge type="info" text="POST" /> `/api/v1/email.delivery.test`

::: tip API Usage Notes
- Authentication required: Admin API Key
- Not available in demo mode
- v1 REST alias: `POST /api/v1/email.delivery.test`. Legacy access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `email.delivery.test`    |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.delivery.test",
    "SessionID": "admin-session-id"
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
  "ErrorCode": "NOT AVAILABLE IN DEMO MODE."
}
```

```txt [Error Codes]
1: Email delivery test failed
```

:::

## Test Email Against Spam Filters

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Required permissions: `Email.SpamTest`
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                           |
|-----------|---------|----------|---------------------------------------|
| Command   | String  | Yes      | API command: `email.spamtest`         |
| SessionID | String  | No       | Session ID obtained from login        |
| APIKey    | String  | No       | API key for authentication            |
| EmailID   | Integer | Yes      | Email ID to test                      |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.spamtest",
    "SessionID": "your-session-id",
    "EmailID": 12345
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "TestResults": {
    "score": 2.5,
    "tests": [
      {
        "name": "BAYES_00",
        "score": -1.9,
        "description": "Bayes spam probability is 0 to 1%"
      }
    ]
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [1, 2, 3]
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter EmailID
2: Email not found
3: Spam test service error
```

:::

## Render Email in Browser

<Badge type="info" text="GET" /> `/api/v1/email.render`

::: tip API Usage Notes
- Authentication required: User API Key
- Rate limit: 10000 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter             | Type    | Required | Description                                          |
|-----------------------|---------|----------|------------------------------------------------------|
| Command               | String  | Yes      | API command: `email.render`                          |
| SessionID             | String  | No       | Session ID obtained from login                       |
| APIKey                | String  | No       | API key for authentication                           |
| UserID                | Integer | Yes      | User ID                                              |
| ListID                | Integer | Yes      | List ID                                              |
| SubscriberID          | Integer | Yes      | Subscriber ID                                        |
| CampaignID            | Integer | Yes      | Campaign ID                                          |
| AutoResponderID       | Integer | Yes      | AutoResponder ID                                     |
| EmailID               | Integer | Yes      | Email ID                                             |
| QueueRowID            | Integer | Yes      | Email Gateway queue row ID                           |
| IsPreview             | Boolean | Yes      | Preview mode flag (1 or 0)                           |
| DisablePersonalization| Boolean | Yes      | Disable personalization (1 or 0)                     |

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/email.render?UserID=100&ListID=50&SubscriberID=1000&CampaignID=200&EmailID=300&IsPreview=0&DisablePersonalization=0" \
  -H "Content-Type: application/json"
```

```json [Success Response]
{
  "Subject": "Monthly Newsletter",
  "EmailContent": "<html><body>Personalized content...</body></html>"
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 1,
      "Message": "Missing UserID parameter"
    }
  ]
}
```

```txt [Error Codes]
1: Missing UserID parameter
2: Missing ListID parameter
3: Missing SubscriberID parameter
4: Missing CampaignID parameter
5: Missing AutoResponderID parameter
6: Missing EmailID parameter
7: Missing QueueRowID parameter
8: Missing IsPreview parameter
9: Missing DisablePersonalization parameter
10: Invalid UserID parameter
11: Invalid ListID parameter
12: Invalid SubscriberID parameter
13: Invalid CampaignID parameter
14: Invalid AutoResponderID parameter
15: Invalid EmailID parameter
16: Invalid QueueRowID parameter
```

:::

## Render Email for SMTP Delivery

<Badge type="info" text="POST" /> `/api/v1/email.smtp.render`

::: tip API Usage Notes
- Authentication required: User API Key or Admin API Key
- Rate limit: 10000 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter       | Type    | Required | Description                                                        |
|-----------------|---------|----------|--------------------------------------------------------------------|
| Command         | String  | Yes      | API command: `email.smtp.render`                                   |
| SessionID       | String  | No       | Session ID obtained from login                                     |
| APIKey          | String  | No       | API key for authentication                                         |
| UserID          | Integer | No       | User ID (auto-inferred from session or AdminAPIKey required)       |
| CampaignID      | Integer | No       | Campaign ID (auto-infers EmailID and ListID)                       |
| AutoResponderID | Integer | No       | AutoResponder ID (auto-infers EmailID and ListID)                  |
| EmailID         | Integer | No       | Email ID (auto-inferred from Campaign/AutoResponder)               |
| ListID          | Integer | No       | List ID (auto-inferred from Campaign)                              |
| SubscriberID    | Integer | No       | Subscriber ID (random subscriber selected if not provided)         |
| IsPreview       | Boolean | No       | Preview mode flag (accepts: 1/true/on/yes or 0/false/off/no)      |

::: info Sub-admin user group scope (v6.0.4, #3512)
With admin authentication by a sub-admin limited to some user groups, a `UserID` outside those groups is answered like a user that does not exist (error code `1`, invalid UserID).
:::

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/email.smtp.render \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.smtp.render",
    "SessionID": "your-session-id",
    "CampaignID": 200
  }'
```

```json [Success Response]
{
  "Subject": "Monthly Newsletter",
  "PreHeader": "Check out our latest updates",
  "HTMLBody": "<html><body>...</body></html>",
  "PlainBody": "Plain text version...",
  "SMTPHeaders": "From: sender@example.com\r\nTo: recipient@example.com\r\n...",
  "SMTPBody": "MIME encoded body with boundaries...",
  "EmailSizeBytes": 45678,
  "EmailSizeKB": 44.61,
  "EmailSizeMB": 0.04,
  "AttachmentCount": 2,
  "ContentType": "MultiPart",
  "HasHTMLContent": true,
  "HasPlainContent": true,
  "ImageEmbeddingEnabled": true,
  "FromEmail": "sender@example.com",
  "FromName": "Company Name",
  "ReplyToEmail": "reply@example.com",
  "ReplyToName": "Support Team",
  "MFROMDomain": "return.example.com",
  "TrackingDomain": "track.example.com"
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 1,
      "Message": "Missing or invalid UserID parameter"
    }
  ]
}
```

```txt [Error Codes]
1: Missing or invalid UserID parameter
2: Invalid CampaignID parameter
3: Invalid AutoResponderID parameter
4: Missing or invalid EmailID parameter
5: Missing or invalid ListID parameter
6: Missing or invalid SubscriberID parameter
```

:::

## Get Personalization Tags

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
:::

**Request Body Parameters:**

| Parameter | Type   | Required     | Description                                                       |
|-----------|--------|--------------|-------------------------------------------------------------------|
| Command   | String | Yes          | API command: `email.personalizationtags`                          |
| SessionID | String | No           | Session ID obtained from login                                    |
| APIKey    | String | No           | API key for authentication                                        |
| Scope     | Array  | Yes          | Tag scopes: `Subscriber`, `CampaignLinks`, `OptLinks`, `ListLinks`, `AllLinks`, `User` |
| ListID    | Integer| Conditional  | List ID (required if Scope contains `Subscriber`)                 |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.personalizationtags",
    "SessionID": "your-session-id",
    "Scope": ["Subscriber", "CampaignLinks", "User"],
    "ListID": 100
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "PersonalizationTags": [
    {
      "Tag": "%EmailAddress%",
      "Description": "Subscriber email address",
      "Category": "Subscriber"
    },
    {
      "Tag": "%Link:Unsubscribe%",
      "Description": "Unsubscribe link",
      "Category": "Links"
    }
  ]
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
1: Missing required parameter Scope
2: Missing required parameter ListID (when Subscriber scope is included)
```

:::

## Get Stripo Editor Settings

<Badge type="info" text="GET" /> `/api/v1/stripo.editor.get`

::: tip API Usage Notes
- Authentication required: User API Key or user session
- Legacy endpoint access via `/api.php` is also supported
- Returns no Stripo credential. The Plugin ID and Secret Key stay in Octeth's settings (the staff **Settings > Integrations** screen).
:::

Tells a client whether the Stripo drag-and-drop builder is available on this installation, and which Stripo `emailId` its editor must send for the authenticated user. The `emailId` scopes the user's uploaded images on Stripo's CDN and is the same value the legacy builder sends, so both interfaces show the same image library. When `STRIPO_BASE_USERID` is set to a user ID, every user receives that user's `emailId` and shares one library.

**Request Body Parameters:**

| Parameter | Type   | Required | Description                                  |
|-----------|--------|----------|----------------------------------------------|
| Command   | String | Yes      | API command: `stripo.editor.get`             |
| SessionID | String | No       | Session ID obtained from login               |
| APIKey    | String | No       | API key for authentication                   |

**Response Fields:**

| Field      | Type    | Description                                                                 |
|------------|---------|-----------------------------------------------------------------------------|
| Configured | Boolean | `true` when both the Stripo Plugin ID and Secret Key are saved in Octeth    |
| EmailId    | String  | Stripo `emailId` for the authenticated user (32 hexadecimal characters)     |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "stripo.editor.get",
    "SessionID": "your-session-id"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Configured": true,
  "EmailId": "65c18e4d9b80ea5e950e8fb3d8675c39"
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 99998,
  "ErrorText": "Authentication failure or session expired"
}
```

```txt [Error Codes]
0: Success
99998: Authentication failure or session expired
```

:::

## Get Stripo Editor Token

<Badge type="info" text="POST" /> `/api/v1/stripo.auth`

::: tip API Usage Notes
- Authentication required: user session (`SessionID`) only. <Badge type="warning" text="Changed in v6.0.11" /> A user API key, including a team member or agent key, is refused with error code 5, and so is a `SessionID` that `user.login` returned for an API key
- On an install with `USER_UPDATE_REQUIRE_CURRENT_PASSWORD=false`, a user API key can change the account password and then open a session with `user.login`, so it can reach this command that way. See the configuration page.
- Legacy endpoint access via `/api.php` is also supported
- Rate limit: 10 tokens per user per 60 seconds, shared with the legacy builder (error code 6). <Badge type="warning" text="Changed in v6.0.11" /> The limit holds under concurrent requests, and while the rate limiter (Redis) is unavailable every request is refused with error code 6 instead of being allowed
- Octeth performs the Stripo plugin handshake with the credentials saved in the staff **Settings > Integrations** screen and returns only the editor token. The Secret Key is never returned.
- The token carries the Stripo role set by `STRIPO_EDITOR_ROLE` (`USER` by default) and the user's Stripo identifier, the same value `stripo.editor.get` returns as `EmailId`.
- Every request, granted or refused, is written to the account's audit log as `stripo.auth`.
:::

Returns a short-lived token for the Stripo embedded editor, for use in the editor's `getAuthToken` callback. This is the API form of the legacy user area's Stripo auth action.

**Request Body Parameters:**

| Parameter | Type   | Required | Description                        |
|-----------|--------|----------|------------------------------------|
| Command   | String | Yes      | API command: `stripo.auth`         |
| SessionID | String | No       | Session ID obtained from login     |

**Response Fields:**

| Field | Type   | Description                         |
|-------|--------|-------------------------------------|
| Token | String | Stripo editor token issued by Stripo |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "stripo.auth",
    "SessionID": "your-session-id"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Token": "eyJhbGciOiJIUzI1NiJ9..."
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1,
  "ErrorText": "Stripo is not configured. An administrator can add the Stripo credentials in Admin > Settings > Integrations."
}
```

```txt [Error Codes]
0: Success
1: Stripo is not configured (Plugin ID or Secret Key not saved)
4: Stripo did not return an editor token (rejected credentials or Stripo unreachable)
5: Called with an API key; editor tokens are issued to a signed-in session only
6: Too many editor token requests from this user, or the rate limiter is unavailable; retry after the number of seconds in ErrorText
99998: Authentication failure or session expired
```

:::

## List Stripo Library Templates <Badge type="tip" text="New in v6.0.11" />

<Badge type="info" text="GET" /> `/api/v1/stripo.templates.get`

::: tip API Usage Notes
- Authentication required: User API Key or user session
- Rate limit: 30 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
- Octeth reads the library with the user's own Stripo project API key, saved per user in the staff **Settings > Integrations** screen. The key is never returned.
:::

Lists the templates and folders in the authenticated user's own Stripo account, for a "start from a template" picker. The library is available when the Stripo drag-and-drop builder is configured (see `stripo.editor.get`) and the user has a Stripo project API key. Load one template's design with `stripo.template.get`.

**Request Body Parameters:**

| Parameter | Type   | Required | Description                                  |
|-----------|--------|----------|----------------------------------------------|
| Command   | String | Yes      | API command: `stripo.templates.get`          |
| SessionID | String | No       | Session ID obtained from login                |
| APIKey    | String | No       | API key for authentication                   |

**Response Fields:**

| Field     | Type  | Description |
|-----------|-------|-------------|
| Templates | Array | One object per template: `TemplateID` (string of digits), `Name`, `FolderID` (empty for a template at the root of the library) and `PreviewImage` (an `https` image address, or empty) |
| Folders   | Array | One object per folder, parents before their children: `FolderID`, `Name`, `ParentFolderID` (empty for a top-level folder) and `Path` (folder names from the top, joined with ` / `) |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "stripo.templates.get",
    "SessionID": "your-session-id"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Templates": [
    {
      "TemplateID": "1874231",
      "Name": "Spring sale",
      "FolderID": "50121",
      "PreviewImage": "https://example.stripocdn.email/preview/1874231.png"
    },
    {
      "TemplateID": "1874310",
      "Name": "Welcome",
      "FolderID": "",
      "PreviewImage": ""
    }
  ],
  "Folders": [
    {
      "FolderID": "50120",
      "Name": "Promotions",
      "ParentFolderID": "",
      "Path": "Promotions"
    },
    {
      "FolderID": "50121",
      "Name": "Seasonal",
      "ParentFolderID": "50120",
      "Path": "Promotions / Seasonal"
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 1,
  "ErrorText": "The Stripo template library is not available for this account."
}
```

```txt [Error Codes]
0: Success
1: The Stripo library is not available to this user (the drag-and-drop builder is not configured, or the user has no Stripo project API key)
4: Stripo did not answer or refused the request
99998: Authentication failure or session expired
```

:::

## Get Stripo Library Template <Badge type="tip" text="New in v6.0.11" />

<Badge type="info" text="GET" /> `/api/v1/stripo.template.get`

::: tip API Usage Notes
- Authentication required: User API Key or user session
- Rate limit: 60 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
- Nothing is stored. Load the design into the drag-and-drop editor and save it with `email.update` (`Mode` `Stripo`, the HTML as `ExtraContent1` and the CSS as `ExtraContent2`).
:::

Returns one template from the authenticated user's own Stripo account as the HTML and CSS the Stripo drag-and-drop editor opens. The same availability rules as `stripo.templates.get` apply.

**Request Body Parameters:**

| Parameter  | Type   | Required | Description                                              |
|------------|--------|----------|----------------------------------------------------------|
| Command    | String | Yes      | API command: `stripo.template.get`                       |
| SessionID  | String | No       | Session ID obtained from login                           |
| APIKey     | String | No       | API key for authentication                               |
| TemplateID | String | Yes      | Stripo template ID from `stripo.templates.get` (digits)  |

**Response Fields:**

| Field      | Type   | Description                               |
|------------|--------|-------------------------------------------|
| TemplateID | String | The requested template ID                 |
| HTML       | String | The template's HTML as Stripo stores it   |
| CSS        | String | The template's CSS (may be empty)         |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "stripo.template.get",
    "SessionID": "your-session-id",
    "TemplateID": "1874231"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "TemplateID": "1874231",
  "HTML": "<!DOCTYPE html><html>...</html>",
  "CSS": ".es-wrapper{width:100%}"
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 5,
  "ErrorText": "TemplateID is missing or invalid"
}
```

```txt [Error Codes]
0: Success
1: The Stripo library is not available to this user (the drag-and-drop builder is not configured, or the user has no Stripo project API key)
4: Stripo did not answer, refused the request, or has no such template in this account
5: TemplateID is missing or is not a Stripo template ID
99998: Authentication failure or session expired
```

:::

## Create Email Template

<Badge type="info" text="POST" /> `/api/v1/email.template.create`

::: tip API Usage Notes
- Authentication required: User API Key or Admin API Key
- Required permissions: `EmailTemplates.Manage`
- v1 REST alias: `POST /api/v1/email.template.create`. Legacy access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter              | Type    | Required | Description                                    |
|------------------------|---------|----------|------------------------------------------------|
| Command                | String  | Yes      | API command: `email.template.create`           |
| SessionID              | String  | No       | Session ID obtained from login                 |
| APIKey                 | String  | No       | API key for authentication                     |
| TemplateName           | String  | Yes      | Template name                                  |
| TemplateDescription    | String  | No       | Template description                           |
| TemplateSubject        | String  | No       | Default subject line                           |
| TemplateHTMLContent    | String  | Conditional | HTML template content (at least one required)|
| TemplatePlainContent   | String  | Conditional | Plain text template content (at least one required)|
| TemplateThumbnailPath  | String  | No       | Bare file name returned by `email.template.thumbnail.upload`. Any value containing a path separator or `..` is ignored |
| RelOwnerUserID         | Integer | No       | Owner user ID (admin only)                     |
| IsCreatedByAdmin       | Boolean | No       | Admin auth only. When passed, stored as given. When omitted the historical derivation applies: `1` if no `RelOwnerUserID` was named, else `0`. Before v5.9.6 the parameter was ignored |
| AccessType             | String  | No       | Access type setting                            |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.template.create",
    "SessionID": "your-session-id",
    "TemplateName": "Newsletter Template",
    "TemplateDescription": "Monthly newsletter design",
    "TemplateSubject": "Newsletter",
    "TemplateHTMLContent": "<html><body>Template content</body></html>"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "TemplateID": 500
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
1: Missing required parameter TemplateName
2: At least one of TemplateHTMLContent or TemplatePlainContent must be provided
```

:::

## Get Email Template

<Badge type="info" text="GET" /> `/api/v1/email.template.get`

::: tip API Usage Notes
- Authentication required: User API Key or Admin API Key
- Required permissions: `EmailTemplates.Manage`
- v1 REST alias: `GET /api/v1/email.template.get`. Legacy access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter  | Type    | Required | Description                           |
|------------|---------|----------|---------------------------------------|
| Command    | String  | Yes      | API command: `email.template.get`     |
| SessionID  | String  | No       | Session ID obtained from login        |
| APIKey     | String  | No       | API key for authentication            |
| TemplateID | Integer | Yes      | Template ID to retrieve               |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.template.get",
    "SessionID": "your-session-id",
    "TemplateID": 500
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "Template": {
    "TemplateID": 500,
    "TemplateName": "Newsletter Template",
    "TemplateDescription": "Monthly newsletter design",
    "TemplateSubject": "Newsletter",
    "TemplateHTMLContent": "<html><body>Template content</body></html>",
    "TemplatePlainContent": "Template content",
    "RelOwnerUserID": 100
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [1, 2, 3]
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter TemplateID
2: Template not found
3: Access denied to template
```

:::

## Get Email Templates List

<Badge type="info" text="GET" /> `/api/v1/email.templates.get`

::: tip API Usage Notes
- Authentication required: User API Key or Admin API Key
- Required permissions: `EmailTemplates.Manage`
- v1 REST alias: `GET /api/v1/email.templates.get`. Legacy access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| Command   | String | Yes      | API command: `email.templates.get`    |
| SessionID | String | No       | Session ID obtained from login        |
| APIKey    | String | No       | API key for authentication            |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.templates.get",
    "SessionID": "your-session-id"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "TotalTemplateCount": 5,
  "Templates": [
    {
      "TemplateID": 500,
      "TemplateName": "Newsletter Template",
      "TemplateSubject": "Newsletter",
      "TemplateHTMLContent": "<html>...</html>",
      "TemplatePlainContent": "..."
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": []
}
```

```txt [Error Codes]
0: Success
```

:::

## Update Email Template

<Badge type="info" text="POST" /> `/api/v1/email.template.update`

::: tip API Usage Notes
- Authentication required: User API Key or Admin API Key
- Required permissions: `EmailTemplates.Manage`
- v1 REST alias: `POST /api/v1/email.template.update`. Legacy access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter              | Type    | Required | Description                           |
|------------------------|---------|----------|---------------------------------------|
| Command                | String  | Yes      | API command: `email.template.update`  |
| SessionID              | String  | No       | Session ID obtained from login        |
| APIKey                 | String  | No       | API key for authentication            |
| TemplateID             | Integer | Yes      | Template ID to update                 |
| TemplateName           | String  | No       | Template name                         |
| TemplateDescription    | String  | No       | Template description                  |
| TemplateSubject        | String  | No       | Default subject line                  |
| TemplateHTMLContent    | String  | No       | HTML template content                 |
| TemplatePlainContent   | String  | No       | Plain text template content           |
| TemplateThumbnailPath  | String  | No       | Bare file name returned by `email.template.thumbnail.upload`. The temp file is deleted after it is read |
| RelOwnerUserID         | Integer | No       | Owner user ID (admin only)            |
| AccessType             | String  | No       | Access type setting (admin only)      |
| ClearFields            | String  | No       | Comma-separated list of fields to empty: `TemplateDescription`, `TemplateSubject`, `TemplateHTMLContent`, `TemplatePlainContent`, `TemplateThumbnail` (also clears `TemplateThumbnailType`). Applied after the value parameters, so a field named in both is cleared. Sending an empty value without `ClearFields` still leaves the field unchanged (historical behaviour) |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.template.update",
    "SessionID": "your-session-id",
    "TemplateID": 500,
    "TemplateName": "Updated Newsletter Template",
    "TemplateHTMLContent": "<html><body>Updated content</body></html>"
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
  "ErrorCode": [1, 2]
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter TemplateID
2: Template not found or access denied
3: Invalid ClearFields entry
4: ClearFields would leave the template with neither an HTML nor a plain content
5: A field was sent as an array or object instead of a single value; ErrorText names it (v6.0.12)
```

:::

## Delete Email Template

<Badge type="info" text="POST" /> `/api/v1/email.template.delete`

::: tip API Usage Notes
- Authentication required: User API Key or Admin API Key
- Required permissions: `EmailTemplates.Manage`
- Not available in demo mode
- v1 REST alias: `POST /api/v1/email.template.delete`. Legacy access via `/api.php` is also supported
:::

**Request Body Parameters:**

| Parameter | Type   | Required | Description                                        |
|-----------|--------|----------|----------------------------------------------------|
| Command   | String | Yes      | API command: `email.template.delete`               |
| SessionID | String | No       | Session ID obtained from login                     |
| APIKey    | String | No       | API key for authentication                         |
| Templates | String | Yes      | Comma-separated template IDs to delete (e.g., "500,501,502") |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.template.delete",
    "SessionID": "your-session-id",
    "Templates": "500,501,502"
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
  "ErrorCode": [1, 2]
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter Templates
2: No templates found or access denied for deletion
```

:::

## Upload an Email Template Thumbnail

<Badge type="info" text="POST" /> `/api/v1/email.template.thumbnail.upload`

::: tip API Usage Notes
- Authentication required: Admin API Key or User API Key
- Required user permission: `EmailTemplates.Manage`; required admin privilege: `Settings`
- v1 REST alias: `POST /api/v1/email.template.thumbnail.upload`. Legacy access via `/api.php` is also supported
- The returned `TemplateThumbnailPath` is consumed by `email.template.create` or `email.template.update` (their existing `TemplateThumbnailPath` parameter). The temp file is deleted when it is consumed. Files that are never consumed stay in `data/tmp/`.
- The image type is detected from the bytes and must be gif, png or jpeg (the same allow-list as the admin form). `ThumbnailType` must agree with the detected type.
- Size cap: `TEMPLATE_THUMBNAIL_MAX_FILESIZE` (default 2 MB, decoded bytes).
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `email.template.thumbnail.upload` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| ThumbnailData | String | Yes | Base64-encoded image bytes. A `data:image/png;base64,` prefix is accepted and stripped |
| ThumbnailType | String | Yes | Declared type: `gif`, `png`, `jpg` or `jpeg` |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.template.thumbnail.upload",
    "AdminAPIKey": "your-admin-api-key",
    "ThumbnailData": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "ThumbnailType": "png"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "TemplateThumbnailPath": "templatethumbnail_3f0c1c8e9d0b4a2f8e7d6c5b4a3f2e1d",
  "ThumbnailType": "image/png",
  "ThumbnailSize": 68,
  "Width": 1,
  "Height": 1
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [6],
  "ErrorText": ["ThumbnailData is not a gif, png or jpeg image, or does not match ThumbnailType"]
}
```

```txt [Error Codes]
0: Success
1: Missing ThumbnailData
2: Missing ThumbnailType
3: Invalid ThumbnailType (gif, png, jpg, jpeg)
4: ThumbnailData is not valid base64
5: Thumbnail exceeds TEMPLATE_THUMBNAIL_MAX_FILESIZE bytes
6: ThumbnailData is not a gif, png or jpeg image, or does not match ThumbnailType
7: Thumbnail could not be written to the temp directory
```

:::

## Search Email Templates (Admin)

<Badge type="info" text="POST" /> `/api/v1/email.templates.search`

::: tip API Usage Notes
- Authentication required: Admin API Key
- Required admin privilege: `Settings`
- v1 REST alias: `POST /api/v1/email.templates.search`. Legacy access via `/api.php` is also supported
- Metadata only: the HTML and plain bodies and the base64 thumbnail are not returned. Fetch a single template with `email.template.get` for those.
- `email.templates.get` is unchanged (five columns, unpaged, bodies included). Third-party admin UIs should list with this command.
- `RelOwnerUserID` follows the ownership convention of the admin screen: `0` = all users, a negative value `-<UserGroupID>` = one user group, a positive `UserID` = one user.
:::

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `email.templates.search` |
| SessionID | String | No | Session ID obtained from login |
| APIKey | String | No | API key for authentication |
| RelOwnerUserID | Integer | No | Exact owner filter (0, negative group id or user id). Omit for all owners |
| IsCreatedByAdmin | Boolean | No | `true` = admin-created templates only, `false` = user-created only |
| SearchKeyword | String | No | Case-insensitive substring match on TemplateName, TemplateDescription and TemplateSubject |
| OrderField | String | No | `TemplateID`, `TemplateName` (default), `RelOwnerUserID`, `IsCreatedByAdmin` |
| OrderType | String | No | `ASC` (default) or `DESC` |
| RecordsFrom | Integer | No | Offset (default 0) |
| RecordsPerRequest | Integer | No | Page size (default 25, max 1000) |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.templates.search",
    "AdminAPIKey": "your-admin-api-key",
    "RelOwnerUserID": 0,
    "SearchKeyword": "newsletter",
    "OrderField": "TemplateName",
    "OrderType": "ASC",
    "RecordsFrom": 0,
    "RecordsPerRequest": 25
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "TotalTemplateCount": 42,
  "RecordsFrom": 0,
  "RecordsPerRequest": 25,
  "OrderField": "TemplateName",
  "OrderType": "ASC",
  "Templates": [
    {
      "TemplateID": "500",
      "TemplateName": "Monthly Newsletter",
      "TemplateDescription": "Two column layout",
      "TemplateSubject": "Newsletter",
      "RelOwnerUserID": "0",
      "IsCreatedByAdmin": "1",
      "Options": {"AccessType": "Public"},
      "TemplateThumbnailType": "image/png",
      "HasThumbnail": true,
      "TemplateMD5ID": "...",
      "AccessType": "Public"
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": [1],
  "ErrorText": ["Invalid RelOwnerUserID"]
}
```

```txt [Error Codes]
0: Success
1: Invalid RelOwnerUserID (must be numeric)
```

:::

## List Email Attachments

<Badge type="info" text="POST" /> `/api/v1/attachments.get`

::: tip API Usage Notes
- Authentication required: User API Key
- v1 REST alias: `POST /api/v1/attachments.get`. Legacy access via `/api.php` is also supported
- Lists the file attachments of one email of the account, sorted by file name, with the install's attachment size limit (`MaxFileSize`, in bytes, `0` when no limit is set)
- Added in v6.0.10
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                     |
|-----------|---------|----------|---------------------------------|
| Command   | String  | Yes      | API command: `attachments.get`  |
| SessionID | String  | No       | Session ID obtained from login  |
| APIKey    | String  | No       | API key for authentication      |
| EmailID   | Integer | Yes      | ID of an email of the account   |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "attachments.get",
    "SessionID": "your-session-id",
    "EmailID": 12345
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Attachments": [
    {
      "AttachmentID": 789,
      "FileName": "price-list.pdf",
      "FileMimeType": "application/pdf",
      "FileSize": 184320
    }
  ],
  "MaxFileSize": 2000000
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2,
  "ErrorText": "The email was not found."
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter EmailID
2: No email with this EmailID in the account
```

:::

## Upload an Attachment

<Badge type="info" text="POST" /> `/api/v1/attachment.upload`

::: tip API Usage Notes
- Authentication required: User API Key
- v1 REST alias: `POST /api/v1/attachment.upload`. Legacy access via `/api.php` is also supported
- Adds one file to an email of the account. Every copy of the email is sent with it, test emails included
- The file is sent base64 encoded in `FileData`. Its decoded size may not exceed `ATTACHMENT_MAX_FILESIZE` (returned as `MaxFileSize`)
- Programs and scripts are refused (for example `.exe`, `.bat`, `.js`, `.sh`, `.php`), judged on the file name's extension
- An attachment is delivered content, so the upload is checked like `email.update`: when the account's user group screens content in hold mode, it is refused while a campaign that uses the email is sending (`ErrorCode 22`), and afterwards the campaigns that send the email are screened again or held for approval
- Not available in demo mode
- Added in v6.0.10
:::

**Request Body Parameters:**

| Parameter | Type    | Required | Description                                                                 |
|-----------|---------|----------|-----------------------------------------------------------------------------|
| Command   | String  | Yes      | API command: `attachment.upload`                                            |
| SessionID | String  | No       | Session ID obtained from login                                              |
| APIKey    | String  | No       | API key for authentication                                                  |
| EmailID   | Integer | Yes      | ID of an email of the account                                               |
| FileName  | String  | Yes      | File name shown to recipients. Only the base name is kept, at most 250 characters |
| FileData  | String  | Yes      | The file, base64 encoded                                                    |
| FileType  | String  | No       | MIME type, for example `application/pdf`. Anything that is not a plain `type/subtype` value is stored as `application/octet-stream` |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "attachment.upload",
    "SessionID": "your-session-id",
    "EmailID": 12345,
    "FileName": "price-list.pdf",
    "FileType": "application/pdf",
    "FileData": "JVBERi0xLjQK..."
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Attachment": {
    "AttachmentID": 790,
    "FileName": "price-list.pdf",
    "FileMimeType": "application/pdf",
    "FileSize": 184320
  },
  "MaxFileSize": 2000000
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 6,
  "ErrorText": "Allowed file size limit exceeded.",
  "MaxFileSize": 2000000
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter EmailID
2: Missing required parameter FileName
3: Missing required parameter FileData
4: No email with this EmailID in the account
5: FileData is not base64 encoded, or is empty
6: The file is larger than MaxFileSize
7: The file type is not allowed (programs and scripts)
8: The file could not be stored
22: The email cannot be changed now (a campaign that uses it is sending)
```

:::

## Get an Attachment

<Badge type="info" text="POST" /> `/api/v1/attachment.get`

::: tip API Usage Notes
- Authentication required: User API Key
- v1 REST alias: `POST /api/v1/attachment.get`. Legacy access via `/api.php` is also supported
- Returns one attachment of the account with its file, base64 encoded in `FileData`
- An attachment of another account answers exactly like an ID that does not exist
- Added in v6.0.10
:::

**Request Body Parameters:**

| Parameter    | Type    | Required | Description                      |
|--------------|---------|----------|----------------------------------|
| Command      | String  | Yes      | API command: `attachment.get`    |
| SessionID    | String  | No       | Session ID obtained from login   |
| APIKey       | String  | No       | API key for authentication       |
| AttachmentID | Integer | Yes      | ID of an attachment of the account |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "attachment.get",
    "SessionID": "your-session-id",
    "AttachmentID": 790
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Attachment": {
    "AttachmentID": 790,
    "EmailID": 12345,
    "FileName": "price-list.pdf",
    "FileMimeType": "application/pdf",
    "FileSize": 184320,
    "FileData": "JVBERi0xLjQK..."
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 2,
  "ErrorText": "The attachment was not found."
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter AttachmentID
2: No attachment with this AttachmentID in the account, or its file is missing
```

:::

## Delete Attachment

<Badge type="info" text="POST" /> `/api.php`

::: tip API Usage Notes
- Authentication required: User API Key
- Legacy endpoint access via `/api.php` only (no v1 REST alias configured)
- Without `EnforceEditGuard` the command answers `Success: true` even when the ID is not an attachment of the account, and deletes nothing in that case
- `EnforceEditGuard=true` (added in v6.0.10) checks the change like `email.update`: an ID that is not an attachment of the account answers `ErrorCode 2`, and when the account's user group screens content in hold mode, removing a file from an email that a sending campaign uses answers `ErrorCode 22`. Afterwards the campaigns that send the email are screened again or held for approval
:::

**Request Body Parameters:**

| Parameter        | Type    | Required | Description                                                    |
|------------------|---------|----------|----------------------------------------------------------------|
| Command          | String  | Yes      | API command: `attachment.delete`                               |
| SessionID        | String  | No       | Session ID obtained from login                                 |
| APIKey           | String  | No       | API key for authentication                                     |
| AttachmentID     | Integer | Yes      | Attachment ID to delete                                        |
| EnforceEditGuard | Boolean | No       | `true` to check the change like `email.update` (default off)   |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "attachment.delete",
    "SessionID": "your-session-id",
    "AttachmentID": 789,
    "EnforceEditGuard": true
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
  "ErrorCode": 22,
  "ErrorText": "This email cannot be changed while a campaign that uses it is sending (CampaignID 42). Pause the campaign or wait until it is sent."
}
```

```txt [Error Codes]
0: Success
1: Missing required parameter AttachmentID
2: EnforceEditGuard only: no attachment with this AttachmentID in the account
3: EnforceEditGuard only: the attachment could not be deleted
22: EnforceEditGuard only: the email cannot be changed now (a campaign that uses it is sending)
```

:::

## Convert HTML to Plain Text

<Badge type="info" text="POST" /> `/api/v1/email.html2text`

::: tip API Usage Notes
- Authentication required: User API Key
- Rate limit: 1000 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Stateless utility endpoint that converts an HTML email body into its plain-text equivalent. Useful when generating the `PlainContent` variant of a campaign email programmatically, for example during automated campaign creation or before sending through `email.render`.

Internally calls the same `Soundasleep\Html2Text` library used by the campaign-create UI's "Generate plain text from HTML" button, the email model's auto-conversion (when `PlainContentAutoConvert` is enabled), and the queue worker. Conversion options are hard-coded to match the UI verbatim (`ignore_errors=true`, `drop_links=false`), so the output is byte-for-byte identical to what users see in the in-app editor.

**Behavior details:**

- Link URLs are preserved inline (e.g. `<a href="https://example.com">Click</a>` becomes `Click [https://example.com]`).
- Merge tags such as `[SUBSCRIBER_FIRSTNAME]` are preserved verbatim: the library only strips HTML markup, and merge tags live in text nodes.
- Malformed HTML is tolerated; the library returns partial output rather than throwing.
- An empty `HTMLContent` value returns an empty `PlainContent`.
- Character encoding is auto-detected via `mb_detect_encoding`; UTF-8 is handled safely.
- The endpoint performs no database access and has no per-user resource ownership. It is purely a stateless transform of the request payload.

**Request Body Parameters:**

| Parameter   | Type   | Required | Description                                                |
|-------------|--------|----------|------------------------------------------------------------|
| Command     | String | Yes      | API command: `email.html2text`                             |
| SessionID   | String | No       | Session ID obtained from login                             |
| APIKey      | String | No       | API key for authentication                                 |
| HTMLContent | String | Yes      | The HTML to convert. Empty string is allowed and returns an empty `PlainContent`. |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/email.html2text \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.html2text",
    "APIKey": "your-api-key",
    "HTMLContent": "<h1>Hello</h1><p>Visit <a href=\"https://example.com\">our site</a> for details.</p>"
  }'
```

```json [Success Response]
{
  "Success": true,
  "PlainContent": "HELLO\n\nVisit our site [https://example.com] for details."
}
```

```json [Error Response]
{
  "Errors": [
    {
      "Code": 1,
      "Message": "Missing HTMLContent parameter"
    }
  ]
}
```

```txt [Error Codes]
1: Missing HTMLContent parameter (returned with HTTP 422)
2: HTML conversion failed (returned with HTTP 500, a defensive catch for the rare case the library throws despite ignore_errors=true)
```

:::

## Import Email Content from a URL <Badge type="tip" text="New in v6.0.11" />

<Badge type="info" text="POST" /> `/api/v1/email.fetchremote`

::: tip API Usage Notes
- Authentication required: User API Key
- Rate limit: 20 requests per 60 seconds
- Legacy endpoint access via `/api.php` is also supported
:::

Fetches a public web page and returns its HTML and its title, so an editor can load the page as an email's HTML content. The new interface's campaign content editor uses it for its "Import from URL" action. Nothing is stored: save the HTML with `email.update`.

**Behavior details:**

- Only `http` and `https` URLs are accepted.
- The URL and every redirect it answers (up to 5) must resolve to public addresses only. Private, loopback, link-local and cloud metadata addresses are refused, and the connection is pinned to the addresses that were checked. A refusal is logged on the server and answered with the same error as an unreachable page (code 6).
- The whole fetch, redirects included, has a 10 second budget.
- Pages larger than 1 MB are refused (code 8).
- `Title` is the text of the page's `<title>` element, with entities decoded and whitespace collapsed, at most 250 characters. It is an empty string when the page has none.
- A page that is not valid UTF-8 is converted to UTF-8, using the charset its `<meta>` tag declares, or Windows-1252.

**Request Body Parameters:**

| Parameter | Type   | Required | Description                                      |
|-----------|--------|----------|--------------------------------------------------|
| Command   | String | Yes      | API command: `email.fetchremote`                 |
| SessionID | String | No       | Session ID obtained from login                   |
| APIKey    | String | No       | API key for authentication                       |
| URL       | String | Yes      | Address of the page to import (`http` or `https`) |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/email.fetchremote \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "email.fetchremote",
    "APIKey": "your-api-key",
    "URL": "https://www.example.com/newsletter/spring.html"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "HTMLContent": "<!DOCTYPE html><html><head><title>Spring sale</title></head><body>...</body></html>",
  "Title": "Spring sale"
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 7,
  "ErrorText": "The page answered with HTTP status 404",
  "HTTPStatus": 404
}
```

```txt [Error Codes]
0: Success
1: URL is missing
4: URL is not a valid http or https URL
6: The page could not be fetched (unreachable host, refused private address, timeout)
7: The page answered with an HTTP error (HTTPStatus carries the status code)
8: The page is larger than 1 MB
9: The page has no content
429: Too many requests (more than 20 in 60 seconds)
```

:::
