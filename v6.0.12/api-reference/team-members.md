---
layout: doc
---

# Team Member API Documentation

Team members are people who sign in with their own email address, password and two-factor authentication and act inside an account they were invited to. One person can belong to several accounts and switch between them without signing in again.

A team member sign-in has two steps:

1. `member.login` checks the person's credentials and returns a **person session**: a `SessionID` that can call only the `member.*` commands on this page, for 30 minutes. It cannot act on any account.
2. `member.switch` picks one of the person's memberships and returns a **member session**: a new `SessionID` that acts as that account through the API, within what the member's role allows (see [Roles](#roles)). The `SessionID` sent to `member.switch` stops working.

A member session is checked on every request. It ends at once, with error `99998` and a `MemberSessionEnded` reason, when the membership is removed, suspended or changed, the person is disabled or changes password, the account is disabled or changes its credentials, team members are turned off for the account's user group, the account or its user group starts requiring two-factor authentication from members who have none (see [Team Settings](#team-settings)), or staff force a password reset on the person.

Team members are available for an account only when its user group allows them (`LimitTeamMembers` above 0). The account's own sign-in with `user.login` is not affected and keeps working as before. Team members cannot sign in to the legacy user area.

## Roles

<Badge type="tip" text="New in v6.0.5" />

Every membership has a role. A member session can run a command only when **both** of these allow it:

1. The account's user group, exactly as for the account's own session (a command the group does not permit answers error `99999`).
2. The member's role, checked on every request, whichever way the command arrives: `/api.php`, the `/api/v1/` routes, plugin commands, the new user interface and MCP connections opened with the member's session.

The account's own sign-in (`user.login`), user API keys and AI agent keys the owner or an integration created, and administrator calls are not affected by roles.

A command the role does not allow is refused with HTTP status `403` and error `100021`, before anything runs:

```json
{
  "Success": false,
  "ErrorCode": 100021,
  "ErrorText": "Your team role (Viewer) does not allow this command.",
  "MemberRole": "Viewer",
  "RequiredMemberPermission": "Content.Edit"
}
```

`RequiredMemberPermission` names the role permission that is missing, `Owner` for a command only the account owner can run (such as `user.update`), and `Unclassified` for a command that is not available to team members. The session stays signed in.

### Role presets

| Role | What it can do | Role permissions |
|---|---|---|
| Admin | Everything except billing, including team, API keys, sender domains, webhooks and account settings | `Account.Read`, `Audience.Read`, `Content.Edit`, `Content.Delete`, `Campaigns.Send`, `Automation.Manage`, `Audience.Manage`, `Data.Export`, `Plugins.Manage`, `Team.Manage`, `Account.Settings`, `ApiKeys.Manage`, `SenderDomains.Manage`, `Webhooks.Manage`, `AuditLog.View` |
| Manager | Create, edit, import, export, delete and send for lists, subscribers, campaigns, journeys, autoresponders, templates, segments and SMS. No team, keys, sender domains, webhooks, account settings or billing | `Account.Read`, `Audience.Read`, `Content.Edit`, `Content.Delete`, `Campaigns.Send`, `Automation.Manage`, `Audience.Manage`, `Data.Export`, `Plugins.Manage` |
| Author | Create and edit content: campaign drafts, emails, templates, segments, SMS drafts, media. Cannot send, schedule, import, export or delete | `Account.Read`, `Audience.Read`, `Content.Edit` |
| Viewer | Read-only, reports included | `Account.Read`, `Audience.Read` |

An invitation can grant Admin, Manager, Author or Viewer. The account owner is always the account's own sign-in. The account owner manages members and invitations at every role. An Admin member manages Manager, Author and Viewer members and invitations only: it cannot invite or promote anyone to Admin, and cannot change, suspend, remove, resend or revoke anything at Admin, itself included.

### Audience data access

<Badge type="tip" text="New in v6.0.7" />

Every membership and invitation also has an audience data access switch, `AudienceAccess` (`Yes` or `No`). It applies on top of any role. With `Yes` (the default, and what every membership created before v6.0.7 has) the role decides alone. With `No` the member keeps every other permission of the role but loses `Audience.Read`, `Audience.Manage` and `Data.Export`:

- Refused: subscriber records and profiles, subscriber search, activity and timelines, per-recipient campaign, autoresponder, journey and SMS lists and events, SMS replies, email gateway event browsing, suppression lists, test emails personalized with a real subscriber (`email.emailpreview` with a `SubscriberID`, `autoresponder.sendtest`), per-subscriber email verification results (`list.verification.results`), `email.smtp.render` (it renders a real subscriber), every import and every export.
- Still available: list and segment names, counts and rules, custom field definitions, and aggregate campaign, journey, SMS and list reports, so the member can pick targets and read results.
- Partly available: `campaign.get` with `RetrieveStatistics` answers the statistics without `SubscribersOpened` and `SubscribersClicked`, `email.emailpreview` without a `SubscriberID` personalizes the test email with placeholder values instead of a random subscriber, `search.global` answers without its `Subscribers` group, `campaign.linkclicks.get` answers its per-link ranking with each `LinkURL` cut to scheme and host (a personalized link carries subscriber values after the host) but refuses `GroupBy=Subscribers`, `email.render` refuses a `SubscriberID`, `campaign.recipients.get` answers `OnlyTotal=true` (the count) but refuses the recipient list, and `emailgateway.aggrevents` answers every aggregation except by recipient `ip`, clicked `url` or delivery `reason` (a diagnostic can quote the recipient).
- `subscriber.journey.trigger` and `subscribers.journey.bulk` name subscribers, so they need `Audience.Read` as well as `Campaigns.Send`.
- Commands that would send subscriber data to a place the member chooses also need `Audience.Read`: `user.webhook.create` and `user.webhook.update` (Subscription and Unsubscription webhooks), `emailgateway.addwebhook`, `emailgateway.addapi` and `emailgateway.replaceapi` (a sender API key reads recipient events), `journey.actions.update` with a Webhook action or an email with CC or BCC recipients anywhere in the journey, and `journey.actions.published`, `journey.enable` and `journeys.enable` for a journey that already holds one. An email gateway sender API key a member created stops reading events (`emailgateway.getevents.public`) and adding webhooks (`emailgateway.addwebhook.public`) while that member has no audience data access, with error `14` and HTTP `403`, cannot add CC or BCC recipients to a `TargetListID` send (`emailgateway.sendemail` error `46`), and cannot personalize a send with a stored subscriber through `ListID` and `SubscriberID` (error `47`); other sending with it is not affected. The same holds for the member's own session and keys.

A refused command answers error `100021` as for a role, with `RequiredMemberPermission` set to `Audience.Read`, `Audience.Manage` or `Data.Export`:

```json
{
  "Success": false,
  "ErrorCode": 100021,
  "ErrorText": "Your team access does not include audience data (subscriber records, imports and exports).",
  "MemberRole": "Manager",
  "RequiredMemberPermission": "Audience.Read"
}
```

An API key or agent key a member created follows the member's current switch, like the role. Changing the switch ends the member's open sessions, as a role change does.

A member whose own `AudienceAccess` is `No` (for example an Admin the owner restricted) cannot hand out access it does not hold: it can invite only with `No`, and it can suspend a member who has access or turn that access off, but any other change to such a member is refused with error `5`.

Some limits remain, because they come with the right to target, edit and send: segment counts stay visible, so a restricted member can narrow a segment to one address and learn from its count whether that address is on the list; a member who can edit and send can put personalization tags in content that leaves Octeth, such as a link (including its hostname) or a `%RemoteContent=…%` URL, and so receive subscriber values when the campaign sends; and the link-click report keeps each link's scheme and host, which shows a personalized hostname. Turn audience data access off for people you trust with sending, not as a hard barrier.

### Role permissions

| Permission | Covers |
|---|---|
| `Account.Read` | Every read of lists, campaigns, journeys, autoresponders, segments, emails, templates, media, SMS, sender domains and aggregate reports |
| `Audience.Read` | Subscriber-level reads: subscriber records, search, activity, tags, per-recipient campaign, autoresponder, journey and SMS lists and events, SMS replies, email gateway events and suppression lists. Every role holds it; audience data access `No` removes it (v6.0.7) |
| `Content.Edit` | Creating and editing campaign drafts, emails, templates, segments, SMS campaign drafts and templates, media uploads, campaign tags, test emails |
| `Content.Delete` | Deleting campaigns, emails, templates, segments, SMS campaigns and templates, media and tags |
| `Campaigns.Send` | Sending, scheduling, pausing, resuming and cancelling campaigns and SMS campaigns, turning journeys on, putting subscribers into journeys, SMS test numbers and test sends. Also needed to edit a campaign so that it is scheduled, to edit a scheduled or sending campaign, and to edit an email, template or segment that a scheduled or sending campaign, an autoresponder or a journey uses |
| `Automation.Manage` | Creating, editing, turning off and deleting journeys and autoresponders |
| `Audience.Manage` | Lists, custom fields, list integrations, subscribers (create, update, unsubscribe, delete, import, tags), suppression lists |
| `Data.Export` | Subscriber, campaign, journey, SMS and email gateway event exports |
| `Plugins.Manage` | Plugin commands that do not declare a role permission of their own |
| `Team.Manage` | Inviting, changing and removing team members, and requiring two-factor authentication from them (only the account owner can stop requiring it) |
| `Account.Settings` | Account settings, integrations, scheduled reports, and `user.logout` with `TargetSessionHashes` (signing out other sessions of the account) |
| `ApiKeys.Manage` | User API keys and AI agent keys, email gateway sender API keys and SMTP credentials |
| `SenderDomains.Manage` | Adding, changing, verifying and deleting sender domains, DNS provider setup |
| `Webhooks.Manage` | Account webhooks and email gateway webhooks |
| `AuditLog.View` | The account audit log |
| `Billing.Manage` | Billing. No role that can be granted holds it |

Every member can call `user.current` and end their own session with `user.logout`. For a member session `user.current` leaves out the account's two-factor enrolment values (`MFA_SecretKey`, `MFA_QRCode`), which belong to the account owner. Only the account owner can call `user.update`.

An API key or agent key created from a member session (including the agent key an MCP connection creates) records the member who created it and acts for that member: every call it makes is held to the creating member's current role, exactly like the member's own session, so it can never run owner-only commands such as `user.update` (error `100021`, `RequiredMemberPermission` `Owner`), and a role change applies to the key at once. Once the member no longer has an Active membership in the account (removed or suspended, sign-in disabled, or team members turned off for the account), every call with the key is refused with error `100021` and `RequiredMemberPermission` `ActiveMembership`. Such a key cannot be exchanged for a session with `User.Login`, and `user.current` leaves out `MFA_SecretKey` and `MFA_QRCode` for it as for a member session. Since v6.0.10, `user.apikey.list` masks every key value (`********` and its last four characters) for every caller: a key is shown in full only by `user.apikey.create`.

A member with `ApiKeys.Manage` sees the value of an email gateway sender API key (`emailgateway.getapis`) or SMTP password (`emailgateway.getsmtps`) only for the credentials that member created, replaced or reset. Every other value is masked as `********` followed by its last four characters, the mask `user.apikey.list` uses. A gateway credential a member created stops sending while that member is suspended or removed, the person is disabled, or team members are turned off for the account, exactly like the member's user API keys.

### Commands by role permission

A command marked (read) changes nothing. Commands authorized only for administrators are not listed: a member session never runs them.

Some commands need `Audience.Read` only for part of what they do (v6.0.7): `campaign.recipients.get` without `OnlyTotal=true`, `emailgateway.aggrevents` with `AggregatedField` `ip`, `url` or `reason`, `email.emailpreview` with a `SubscriberID`, `campaign.linkclicks.get` with `GroupBy=Subscribers`, `email.render` with a `SubscriberID`, `journey.actions.update` with a Webhook action or CC/BCC recipients on an email, and `journey.actions.published`, `journey.enable` or `journeys.enable` for a journey that holds one. `autoresponder.sendtest`, `subscriber.journey.trigger`, `subscribers.journey.bulk`, `user.webhook.create`, `user.webhook.update`, `emailgateway.addwebhook`, `emailgateway.addapi` and `emailgateway.replaceapi` need `Audience.Read` next to the permission in their row. `search.global` leaves out its `Subscribers` group for a member without `Audience.Read`.

| Needs | Commands |
|---|---|
| Account.Read | `user.snapshot` (read), `user.stats` (read), `user.agentpolicy.get` (read), `user.emailcontent.get` (read), `user.integrations.browse` (read), `automated_reports.get` (read), `automated_reports.list` (read), `user.senderdomain.list` (read), `user.senderdomain.get` (read), `user.senderdomain.dns` (read), `user.senderdomain.dnshost` (read), `dns.provider` (read), `emailgateway.getdomains` (read), `emailgateway.getdomain` (read), `emailgateway.domainstats` (read), `emailgateway.recipientdomainstats` (read), `emailgateway.listrecipientdomains` (read), `emailgateway.accountstats` (read), `emailgateway.dailyseries` (read), `suppression.stats` (read), `smssuppression.stats` (read), `lists.get` (read), `lists.overview` (read), `lists.stats` (read), `list.get` (read), `list.assets` (read), `list.getactivityseries` (read), `list.getsubscriberstatusbreakdown` (read), `list.getbouncetrend` (read), `list.getengagementtiers` (read), `list.getsendtimeheatmap` (read), `list.gettenuredistribution` (read), `list.getespbreakdown` (read), `list.getsourcebreakdown` (read), `list.getctrretentionmatrix` (read), `list.sms.settings.get` (read), `customfields.get` (read), `listintegration.geturls` (read), `listintegration.generatesubscriptionformhtmlcode` (read), `listintegration.generateunsubscriptionformhtmlcode` (read), `website_events.properties` (read), `segments.get` (read), `segments.rulevocabulary.get` (read), `emails.get` (read), `email.get` (read), `email.personalizationtags` (read), `personalization.gettags` (read), `email.render` (read), `email.html2text` (read), `email.templates.get` (read), `email.template.get` (read), `useremailtemplates.get` (read), `useremailtemplate.get` (read), `useremailtemplate.preview` (read), `media.browse` (read), `media.retrieve` (read), `campaigns.get` (read), `campaigns.counts` (read), `campaign.get` (read), `campaign.linkclicks.get` (read), `campaign.abtest.get` (read), `campaigns.archive.geturl` (read), `search.filters.get` (read), `tags.get` (read), `autoresponders.get` (read), `autoresponders.acrosslists.get` (read), `autoresponder.get` (read), `autoresponder.stats.window.get` (read), `journey.list` (read), `journey.get` (read), `journey.sendemailactions` (read), `journey.stats.byisp` (read), `journey.stats.byaction` (read), `account.journey.benchmark` (read), `smscampaign.get` (read), `smscampaign.browse` (read), `smscampaign.summary.get` (read), `smscampaign.stats` (read), `smscampaign.stats.timeseries` (read), `smscampaign.stats.breakdown` (read), `smscampaign.linkclicks.get` (read), `smscampaign.audience.count` (read), `smscampaign.estimate` (read), `smscampaign.estimate.get` (read), `sms.stats.account` (read), `sms.replies.summary.get` (read), `sms.gateways.get` (read), `sms.mergetags.get` (read), `sms.testnumbers.get` (read), `smstemplate.get` (read), `smstemplate.browse` (read), `search.global` (read), `emailgateway.aggrevents` (read), `subscriber.tags.get` (read) |
| Audience.Read | `emailgateway.getevents` (read), `suppression.browse` (read), `suppression.check` (read), `smssuppression.browse` (read), `smssuppression.patterns.browse` (read), `subscribers.get` (read), `subscribers.search` (read), `subscriber.get` (read), `subscriber.get.activity` (read), `subscriber.activity.timeline` (read), `subscriber.events` (read), `subscriber.exists` (read), `subscriber.sms.events.get` (read), `subscribers.import.get` (read), `campaign.recipients.get` (read), `campaign.recipients.activity.get` (read), `autoresponder.activity.get` (read), `journey.action.subscribers` (read), `subscriber.journey.list` (read), `smscampaign.recipients.browse` (read), `smscampaign.events.browse` (read), `smscampaign.replies.browse` (read), `sms.replies.browse` (read), `user.subscriber.search` (read), `email.smtp.render` (read), `list.verification.results` (read) |
| Content.Edit | `segment.create`, `segment.update`, `segments.copy`, `email.spamtest` (read), `stripo.editor.get` (read), `stripo.auth` (read), `stripo.templates.get` (read), `stripo.template.get` (read), `email.create`, `email.duplicate`, `email.update`, `attachment.delete`, `email.template.create`, `email.template.update`, `email.template.thumbnail.upload`, `useremailtemplate.create`, `useremailtemplate.update`, `useremailtemplate.copy`, `media.upload`, `media.foldercreate`, `campaign.create`, `campaign.copy`, `campaign.update`, `splittest.create`, `search.filters.create`, `search.filters.update`, `search.filters.delete`, `tag.create`, `tag.update`, `tag.assigntocampaigns`, `tag.unassignfromcampaigns`, `smscampaign.test.preview` (read), `smscampaign.create`, `smscampaign.update`, `smscampaign.rename`, `smscampaign.copy`, `smstemplate.create`, `smstemplate.update` |
| Content.Delete | `segments.delete`, `email.delete`, `email.template.delete`, `useremailtemplate.delete`, `media.delete`, `media.folderdelete`, `tags.delete`, `campaigns.delete`, `smscampaign.delete`, `smstemplate.delete` |
| Campaigns.Send | `email.emailpreview`, `campaign.pause`, `campaign.resume`, `campaign.cancel`, `journey.enable`, `journeys.enable`, `subscriber.journey.trigger`, `subscribers.journey.bulk`, `smscampaign.send`, `smscampaign.schedule`, `smscampaign.pause`, `smscampaign.resume`, `smscampaign.cancel`, `smscampaign.test`, `sms.send`, `sms.testnumber.add`, `sms.testnumber.verify`, `sms.testnumber.delete` |
| Automation.Manage | `autoresponder.create`, `autoresponder.update`, `autoresponder.duplicate`, `autoresponder.sendtest`, `autoresponders.copy`, `autoresponders.delete`, `journey.create`, `journey.clone`, `journey.update`, `journey.actions.update`, `journey.actions.published`, `journey.delete`, `journey.disable`, `journeys.delete`, `journeys.disable`, `journeys.clone`, `subscriber.journey.remove`, `subscriber.journey.exit` |
| Audience.Manage | `suppression.delete`, `suppression.import`, `smssuppression.add`, `smssuppression.delete`, `smssuppression.patterns.add`, `smssuppression.patterns.delete`, `list.create`, `list.clone`, `list.update`, `list.archive`, `list.unarchive`, `lists.delete`, `list.sms.settings.update`, `customfield.create`, `customfield.update`, `customfields.copy`, `customfields.delete`, `listintegration.addurl`, `listintegration.deleteurls`, `listintegration.testurl`, `subscriber.create`, `subscriber.update`, `subscriber.unsubscribe`, `subscribers.delete`, `subscribers.delete.all`, `subscribers.import`, `subscribers.import.post`, `subscribers.import.prepare`, `subscriber.tags.create`, `subscriber.tags.update`, `subscriber.tags.delete`, `subscriber.tag`, `subscriber.untag`, `event.track` |
| Data.Export | `emailgateway.exportevents`, `subscribers.export.post`, `subscribers.export.get` (read), `campaigns.export.post`, `campaigns.export.get` (read), `campaign.activity.export.post`, `campaign.activity.export.get` (read), `journey.export.submit`, `journey.export.get` (read), `smscampaign.events.export.post`, `smscampaign.events.export.get` (read) |
| Team.Manage | `team.member.list` (read), `team.invitation.list` (read), `team.settings.get` (read), `team.member.invite`, `team.member.update`, `team.member.remove`, `team.invitation.resend`, `team.invitation.revoke`, `team.settings.update` |
| Account.Settings | `user.emailcontent.update`, `user.integrations.keitaro.get` (read), `user.integrations.keitaro.update`, `user.integrations.keitaro.test`, `user.integrations.keitaro.disconnect`, `user.integrations.keitaro.token.regenerate`, `automated_reports.create`, `automated_reports.update`, `automated_reports.delete`, `automated_reports.toggle` |
| ApiKeys.Manage | `user.apikey.list` (read), `user.apikey.create`, `user.apikey.update`, `user.apikey.delete`, `emailgateway.getapis` (read), `emailgateway.getsmtps` (read), `emailgateway.addapi`, `emailgateway.deleteapi`, `emailgateway.replaceapi`, `emailgateway.addsmtp`, `emailgateway.deletesmtp`, `emailgateway.resetsmtppassword` |
| SenderDomains.Manage | `user.senderdomain.create`, `user.senderdomain.update`, `user.senderdomain.delete`, `user.senderdomain.verify`, `user.senderdomain.sendtest`, `dns.authorize`, `dns.set`, `emailgateway.adddomain`, `emailgateway.updatedomain`, `emailgateway.verifydomain`, `emailgateway.deletedomain`, `emailgateway.cleardomainqueue` |
| Webhooks.Manage | `user.webhook.list` (read), `user.webhook.get` (read), `user.webhook.stats` (read), `user.webhook.create`, `user.webhook.update`, `user.webhook.delete`, `user.webhook.regeneratekey`, `emailgateway.getwebhooks` (read), `emailgateway.addwebhook`, `emailgateway.deletewebhook`, `emailgateway.regeneratesigningkey`, `emailgateway.testwebhook` |
| AuditLog.View | `team.auditlog.list` (read) |
| (session) | `user.current`, `user.logout` |
| (owner) | `user.update` |
| (public) | `user.login`, `admin.login`, `admin.passwordremind`, `admin.passwordreset`, `member.login`, `member.memberships`, `member.switch`, `member.logout`, `member.passwordremind`, `member.passwordreset`, `member.2fa.enrol`, `member.2fa.verify`, `member.2fa.disable`, `team.invitation.get`, `team.invitation.accept`, `system.health.check`, `inbound.relay.domain.check`, `process_pmta_log_file`, `internal.bounce.register`, `internal.s2spostback.register`, `emailgateway.sendemail`, `emailgateway.getevents.public`, `emailgateway.addwebhook.public`, `emailgateway.getwebhooks.public`, `emailgateway.deletewebhook.public`, `subscriber.subscribe`, `subscriber.optin`, `subscriber.login`, `subscriber.getlists` |

## Member Sign In

<Badge type="info" text="POST" /> `/api/v1/member.login`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- No authentication required
- v1 REST alias: `POST /api/v1/member.login`. Legacy access via `/api.php` is also supported
- Repeated failures for one email address or one client address are refused with error `429` for a while, as for `user.login`
:::

Signs a team member in and opens a person session. The response lists the accounts the person can switch to.

::: warning Behavior change (v6.0.10, #4433)
A correct password for a person whose password reset staff forced (`admin.user.member.passwordreset.force`) is refused with error `8` and `ErrorText` "Password reset required", and no session is opened. A wrong password still answers error `3`. Open person and member sessions of that person end on their next request (`MemberSessionEnded` `password_reset_required`). `member.passwordremind` and `member.passwordreset` keep working, and the new password clears the requirement.
:::

When the person has two-factor authentication on, send the six-digit code from the authenticator as `TFACode`. A first request without it answers error `6`, which tells the client to ask for the code. `TFARecoveryCode` replaces the code with the recovery key from enrolment: it signs the person in and turns their two-factor authentication off, so they have to enrol again.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `member.login` |
| EmailAddress | String | Yes | The person's email address. Matched without regard to case |
| Password | String | Yes | The person's password |
| TFACode | String | Conditional | Six-digit code, required when the person has two-factor authentication on |
| TFARecoveryCode | String | No | Recovery key, instead of `TFACode` |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "member.login",
    "EmailAddress": "alex@agency.example",
    "Password": "their-password",
    "TFACode": "123456"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "SessionID": "a1b2c3d4e5f6g7h8i9j0k1l2m3",
  "PersonSessionExpiresAt": "2026-10-26 15:30:00",
  "Person": {
    "PersonID": "12",
    "EmailAddress": "alex@agency.example",
    "2FA_Enabled": "Yes",
    "Status": "Active",
    "CreatedAt": "2026-10-20 09:12:44",
    "LastLoginAt": "2026-10-26 15:00:00"
  },
  "Memberships": [
    {
      "MembershipID": 31,
      "AccountID": 1042,
      "AccountName": "Acme Coffee",
      "Role": "Admin",
      "AudienceAccess": "Yes",
      "TwoFactorRequired": false,
      "CanSwitch": true
    },
    {
      "MembershipID": 35,
      "AccountID": 2210,
      "AccountName": "Northwind Books",
      "Role": "Viewer",
      "AudienceAccess": "Yes",
      "TwoFactorRequired": true,
      "CanSwitch": true
    }
  ]
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 3,
  "ErrorText": "Invalid login information"
}
```

```txt [Error Codes]
0: Success
1: EmailAddress is missing
2: Password is missing
3: Invalid login information (the same answer for an unknown address, a wrong password and a disabled person)
6: Two-factor authentication code is required, or the code or recovery key is wrong
7: Team members are not available on this installation
8: Staff forced a password reset on this person (v6.0.10). ErrorText is "Password reset required". Answered only to a correct password. Choose a new password with member.passwordremind and member.passwordreset
429: Too many failed attempts. Try again later (RetryAfterSeconds says when)
```

:::

`PersonSessionExpiresAt` is in UTC. `Memberships` lists only active memberships in accounts that allow team members. `TwoFactorRequired` is `true` when the account or its user group requires two-factor authentication from members (see [Team Settings](#team-settings)), and `CanSwitch` is then `false` until the person has it. Dates in `Person` are UTC.

## List Member Accounts

<Badge type="info" text="GET" /> `/api/v1/member.memberships`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: A person session from `member.login` or a member session from `member.switch`
- v1 REST alias: `GET /api/v1/member.memberships`. Legacy access via `/api.php` is also supported
:::

Returns the signed-in person and the accounts they can switch to, for an account switcher.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `member.memberships` |
| SessionID | String | Yes | Person or member session |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "member.memberships",
    "SessionID": "session-id-from-member-login"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Person": {
    "PersonID": "12",
    "EmailAddress": "alex@agency.example",
    "2FA_Enabled": "Yes",
    "Status": "Active",
    "CreatedAt": "2026-10-20 09:12:44",
    "LastLoginAt": "2026-10-26 15:00:00"
  },
  "Memberships": [
    {
      "MembershipID": 31,
      "AccountID": 1042,
      "AccountName": "Acme Coffee",
      "Role": "Admin",
      "AudienceAccess": "Yes",
      "TwoFactorRequired": false,
      "CanSwitch": true
    }
  ],
  "CurrentMembershipID": 31
}
```

```txt [Error Codes]
0: Success
7: Team members are not available on this installation
99998: No person or member session (sign in with member.login)
```

:::

`CurrentMembershipID` is the membership the session acts in, or `0` for a person session.

## Switch to an Account

<Badge type="info" text="POST" /> `/api/v1/member.switch`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: A person session from `member.login`, or a member session to move to another account
- v1 REST alias: `POST /api/v1/member.switch`. Legacy access via `/api.php` is also supported
:::

Opens a member session for one of the person's memberships. The response carries a **new** `SessionID`; use it for every following call. The `SessionID` sent with the request stops working.

`Membership.AudienceAccess` (v6.0.7) is `No` when the membership has audience data access turned off (see [Audience data access](#audience-data-access)).

When the account's user group requires two-factor authentication from members and the person has none, the call answers error `100020`. Enrol with `member.2fa.enrol` and `member.2fa.verify` using the same session, then call `member.switch` again.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `member.switch` |
| SessionID | String | Yes | Person or member session |
| MembershipID | Integer | Yes | One of the `MembershipID`s from `member.login` or `member.memberships` |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "member.switch",
    "SessionID": "session-id-from-member-login",
    "MembershipID": 31
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "SessionID": "n4o5p6q7r8s9t0u1v2w3x4y5z6",
  "Membership": {
    "MembershipID": 31,
    "AccountID": 1042,
    "AccountName": "Acme Coffee",
    "Role": "Admin",
    "AudienceAccess": "Yes"
  },
  "Person": {
    "PersonID": "12",
    "EmailAddress": "alex@agency.example",
    "2FA_Enabled": "Yes",
    "Status": "Active",
    "CreatedAt": "2026-10-20 09:12:44",
    "LastLoginAt": "2026-10-26 15:00:00"
  }
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 100020,
  "ErrorText": "This account requires two-factor authentication. Enrol with member.2fa.enrol and member.2fa.verify, then switch again"
}
```

```txt [Error Codes]
0: Success
1: MembershipID is missing
2: No active membership with this MembershipID for the signed-in person
3: This account is not available to team members (disabled, or team members are turned off for its user group)
7: Team members are not available on this installation
99998: No person or member session (sign in with member.login)
100020: The account requires two-factor authentication and the person has none
```

:::

A member session ends with error `99998` on the first request after a change takes away its access. The response then carries `MemberSessionEnded` with one of these reasons, and `ErrorText` with a sentence to show:

| MemberSessionEnded | Cause |
|--------------------|-------|
| `membership_removed` | The membership was deleted |
| `membership_suspended` | The membership was suspended |
| `membership_changed` | The membership's role changed, or its sessions were ended |
| `person_disabled` | The person was disabled |
| `person_credentials_changed` | The person's password changed |
| `account_disabled` | The account is disabled or its trial expired |
| `account_credentials_changed` | The account's own username or password changed |
| `team_members_disabled` | Team members are turned off for the account's user group |
| `two_factor_required` | The user group requires two-factor authentication and the person has none |
| `password_reset_required` | Staff forced a password reset on the person (v6.0.10) |
| `invalid_session` | The session data is not valid |

```json
{
  "Success": false,
  "ErrorCode": 99998,
  "ErrorText": "Your access to this account is suspended",
  "MemberSessionEnded": "membership_suspended"
}
```

The person session, if it has not expired, stays usable after such an end, so the person can switch to another account.

## Member Sign Out

<Badge type="info" text="POST" /> `/api/v1/member.logout`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: A person session or a member session
- v1 REST alias: `POST /api/v1/member.logout`. Legacy access via `/api.php` is also supported
:::

Ends the calling session entirely: the account access and the person sign-in. The `SessionID` stops working at once.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `member.logout` |
| SessionID | String | Yes | Person or member session |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "member.logout",
    "SessionID": "session-id-from-member-switch"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": ""
}
```

```txt [Error Codes]
0: Success
99998: No person or member session
```

:::

## Send Member Password Reminder

<Badge type="info" text="POST" /> `/api/v1/member.passwordremind`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- No authentication required
- v1 REST alias: `POST /api/v1/member.passwordremind`. Legacy access via `/api.php` is also supported
- Every request counts toward a limit per email address and client address (error `429`)
:::

Emails the team member a link to choose a new password. The link is valid for one hour and works once. A team member's password belongs to the person, not to any account, so this never changes an account's password.

The answer is the same whether or not the address belongs to a team member, and nothing is sent for an unknown address.

With `ReturnParams` and the master `AdminAPIKey`, no email is sent and the token is returned as `PasswordResetToken`, so an interface can send its own link. It is empty for an unknown address.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `member.passwordremind` |
| EmailAddress | String | Yes | The person's email address |
| ReturnParams | Boolean | No | Return the token instead of emailing it. Honoured only with the master `AdminAPIKey` |
| AdminAPIKey | String | No | The master admin API key, with `ReturnParams` |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "member.passwordremind",
    "EmailAddress": "alex@agency.example"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": ""
}
```

```txt [Error Codes]
0: Success
1: EmailAddress is missing
2: EmailAddress is not valid
7: Team members are not available on this installation
429: Too many requests. Try again later
```

:::

## Reset Member Password

<Badge type="info" text="POST" /> `/api/v1/member.passwordreset`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- No authentication required. The reset token is the credential
- v1 REST alias: `POST /api/v1/member.passwordreset`. Legacy access via `/api.php` is also supported
:::

Sets a new password with the token from `member.passwordremind`. Every open session of the person ends on its next request, and the token stops working.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `member.passwordreset` |
| ResetToken | String | Yes | The token from the reset link |
| NewPassword | String | Yes | At least 8 characters and at most 72 bytes |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "member.passwordreset",
    "ResetToken": "MTItMTc2MTQ5MzQwMC1hYmNk...",
    "NewPassword": "a-new-long-password"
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
  "ErrorCode": [2],
  "ErrorText": "The reset link is invalid or has expired"
}
```

```txt [Error Codes]
0: Success
1: ResetToken or NewPassword is missing
2: The token is invalid, expired or already used
3: NewPassword is shorter than 8 characters or longer than 72 bytes
4: NewPassword is the current password
5: The password could not be changed
7: Team members are not available on this installation
```

:::

## Enrol Member Two-Factor Authentication

<Badge type="info" text="POST" /> `/api/v1/member.2fa.enrol`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: A person session or a member session
- v1 REST alias: `POST /api/v1/member.2fa.enrol`. Legacy access via `/api.php` is also supported
:::

Issues the secret for an authenticator app, and a recovery key. Nothing is turned on yet: call `member.2fa.verify` with a code from the authenticator to turn two-factor authentication on. Calling it again before verifying returns the same secret, unless `Regenerate` is set. Once two-factor authentication is on, the secret is never returned again.

Works from a person session, so a member can enrol before switching into an account that requires it.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `member.2fa.enrol` |
| SessionID | String | Yes | Person or member session |
| Regenerate | Boolean | No | Issue a new secret instead of the pending one |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "member.2fa.enrol",
    "SessionID": "session-id-from-member-login"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "SecretKey": "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",
  "RecoveryKey": "1a2b-3c4d-5e6f-7a8b-9c0d-1e2f-3a4b-5c6d",
  "Issuer": "Octeth",
  "OTPAuthURL": "otpauth://totp/Octeth%3Aalex%40agency.example?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=Octeth",
  "QRCodeURL": "https://example.com/system/qr?data=otpauth://totp/..."
}
```

```txt [Error Codes]
0: Success
2: Two-factor authentication is already on
3: Two-factor authentication could not be set up
7: Team members are not available on this installation
99998: No person or member session
```

:::

Store the recovery key somewhere safe: `member.login` accepts it as `TFARecoveryCode` when the authenticator is lost.

## Verify Member Two-Factor Authentication

<Badge type="info" text="POST" /> `/api/v1/member.2fa.verify`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: A person session or a member session
- v1 REST alias: `POST /api/v1/member.2fa.verify`. Legacy access via `/api.php` is also supported
:::

Turns two-factor authentication on once a code from the enrolled authenticator checks out. From then on `member.login` asks for a code. Each code is accepted once.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `member.2fa.verify` |
| SessionID | String | Yes | Person or member session |
| Code | String | Yes | Six-digit code from the authenticator |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "member.2fa.verify",
    "SessionID": "session-id-from-member-login",
    "Code": "123456"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "2FA_Enabled": "Yes"
}
```

```txt [Error Codes]
0: Success
1: Code is missing
2: Two-factor authentication is already on
3: No authenticator is enrolled (call member.2fa.enrol first)
4: The code could not be verified
7: Team members are not available on this installation
99998: No person or member session
```

:::

## Disable Member Two-Factor Authentication

<Badge type="info" text="POST" /> `/api/v1/member.2fa.disable`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: A person session or a member session
- v1 REST alias: `POST /api/v1/member.2fa.disable`. Legacy access via `/api.php` is also supported
- Wrong passwords count toward the same limit as `member.login` (error `429`)
:::

Turns the person's two-factor authentication off after confirming their password, and clears the secret and recovery key. A member session in an account that requires two-factor authentication ends on its next request.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `member.2fa.disable` |
| SessionID | String | Yes | Person or member session |
| CurrentPassword | String | Yes | The person's password |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "Command": "member.2fa.disable",
    "SessionID": "session-id-from-member-login",
    "CurrentPassword": "their-password"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "2FA_Enabled": "No"
}
```

```txt [Error Codes]
0: Success
1: CurrentPassword is missing
3: CurrentPassword is incorrect
7: Team members are not available on this installation
99998: No person or member session
429: Too many failed attempts. Try again later
```

:::

## Team Seats and Invitations

<Badge type="tip" text="New in v6.0.5" />

The account owner (the account's own session or a user API key the owner created) and members whose role holds `Team.Manage` (Admin) manage the team with the commands below. AI agent keys cannot call them.

**Seats.** The account's user group sets how many team members it can have (`LimitTeamMembers`). Every member counts, **suspended members included**, plus every pending invitation. An expired or revoked invitation frees its seat. When `LimitTeamMembers` is `0`, no invitation can be sent. Lowering the limit removes nobody, but an invitation accepted after the limit was reached is refused.

**Invitations.** An invitation is emailed to the address with a link to the new user interface, `https://<your app URL>/user/team/invitation?token=...` (the `user` part follows `UI_CUSTOMER_PREFIX`). The link works once and expires after 7 days. An account can send at most 50 invitations (including resends) in any 24 hours. Only one invitation per address can be pending: send it again with `team.invitation.resend`.

**Accepting.** The invited person opens the link. A person who is new to team members chooses a password. A person who already signs in as a team member, for another account, accepts with their existing password, or while signed in. The email address of the person and of the invitation must be the same (case does not matter). When the account requires two-factor authentication from members, the person is asked to set it up on their first switch into the account.

Seats per account come from the user group (`LimitTeamMembers` on `usergroup.create`, `usergroup.update` and `usergroup.patch`), and a group can require two-factor authentication from every member (`RequireMemberTwoFactor`). The account owner can require it for the account alone with `team.settings.update` (see [Team Settings](#team-settings)). Staff can list, suspend and remove the members of any customer account with the admin commands in [Team Members (Staff)](/v6.0.12/api-reference/admin#team-members-staff).

## List Team Members

<Badge type="info" text="GET" /> `/api/v1/team.member.list`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: User API Key, or a session of the account owner or of a member whose role holds `Team.Manage`
- v1 REST alias: `GET /api/v1/team.member.list`. Legacy access via `/api.php` is also supported
:::

Lists the account's team members and its seat usage.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `team.member.list` |

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/team.member.list" \
  -H "Content-Type: application/json" \
  -d '{"SessionID": "your-session-id"}'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Members": [
    {
      "MembershipID": 31,
      "PersonID": 12,
      "EmailAddress": "alex@agency.example",
      "Role": "Admin",
      "AudienceAccess": "Yes",
      "Status": "Active",
      "PersonStatus": "Active",
      "TwoFactorEnabled": true,
      "InvitedByPersonID": null,
      "CreatedAt": "2026-10-20 09:12:44",
      "UpdatedAt": "2026-10-20 09:12:44",
      "LastLoginAt": "2026-10-26 15:00:00",
      "PasswordResetRequired": false
    }
  ],
  "Seats": {
    "Used": 3,
    "Limit": 5
  }
}
```

```txt [Error Codes]
0: Success
7: Team members are not available on this installation
100021: The member's role does not allow this command
```

:::

`InvitedByPersonID` is `null` when the account owner invited. `Seats.Used` counts members of every status and pending invitations.

## Invite a Team Member

<Badge type="info" text="POST" /> `/api/v1/team.member.invite`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: User API Key, or a session of the account owner or of a member whose role holds `Team.Manage`
- v1 REST alias: `POST /api/v1/team.member.invite`. Legacy access via `/api.php` is also supported
- At most 50 invitations per account in any 24 hours
:::

Invites a person by email with a role and emails them the invitation link. The link is only in the email: no response carries it.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `team.member.invite` |
| EmailAddress | String | Yes | The address to invite |
| Role | String | Yes | `Admin`, `Manager`, `Author` or `Viewer`. An Admin member can grant `Manager`, `Author` or `Viewer` only |
| AudienceAccess | String | No | `Yes` or `No` (v6.0.7). `No` invites without [audience data access](#audience-data-access). Omitted: `Yes` when the account owner invites, the caller's own access when a member invites. A member without audience data access can send only `No` |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/team.member.invite \
  -H "Content-Type: application/json" \
  -d '{
    "SessionID": "your-session-id",
    "EmailAddress": "sam@agency.example",
    "Role": "Author"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Invitation": {
    "InvitationID": 88,
    "EmailAddress": "sam@agency.example",
    "Role": "Author",
    "AudienceAccess": "Yes",
    "State": "pending",
    "InvitedByPersonID": null,
    "CreatedAt": "2026-10-26 15:00:00",
    "ExpiresAt": "2026-11-02 15:00:00",
    "AcceptedAt": null,
    "RevokedAt": null
  },
  "EmailSent": true
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 9,
  "ErrorText": "All 5 team member seats of this account are taken (members, suspended members and pending invitations count)"
}
```

```txt [Error Codes]
0: Success
1: EmailAddress is missing
2: Role is missing
3: EmailAddress is not valid
4: Role is not Admin, Manager, Author or Viewer
5: Your role cannot invite at this role, or you cannot grant audience data access because you do not hold it
6: This address already has a pending invitation (use team.invitation.resend)
7: Team members are not available on this installation
8: This address is already a member of the account
9: Every team member seat of the account is taken
10: The account sent 50 invitations in the last 24 hours
11: Team members are not available for this account (its user group allows none)
14: Another change to the team is in progress, try again
16: AudienceAccess is not Yes or No
17: AudienceAccess No was sent before the database upgrade that adds it has run
100021: The member's role does not allow this command
```

:::

## Change a Team Member

<Badge type="info" text="POST" /> `/api/v1/team.member.update`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: User API Key, or a session of the account owner or of a member whose role holds `Team.Manage`
- v1 REST alias: `POST /api/v1/team.member.update`. Legacy access via `/api.php` is also supported
:::

Changes a member's role or [audience data access](#audience-data-access), or suspends or reactivates the member. Any change ends every session the member has open in this account at once (error `99998` with `MemberSessionEnded` `membership_changed` or `membership_suspended`), and applies to the API keys the member created. A suspended member cannot switch into the account and keeps a seat.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `team.member.update` |
| MembershipID | Integer | Yes | The member, from `team.member.list` |
| Role | String | Conditional | `Admin`, `Manager`, `Author` or `Viewer`. Send at least one of Role, Status and AudienceAccess |
| Status | String | Conditional | `Active` or `Suspended` |
| AudienceAccess | String | Conditional | `Yes` or `No` (v6.0.7). Omitted: unchanged. A member without audience data access can only suspend a member who has it or turn it off |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/team.member.update \
  -H "Content-Type: application/json" \
  -d '{
    "SessionID": "your-session-id",
    "MembershipID": 31,
    "Status": "Suspended"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Member": {
    "MembershipID": 31,
    "PersonID": 12,
    "EmailAddress": "alex@agency.example",
    "Role": "Manager",
    "AudienceAccess": "Yes",
    "Status": "Suspended",
    "PersonStatus": "Active",
    "TwoFactorEnabled": true,
    "InvitedByPersonID": null,
    "CreatedAt": "2026-10-20 09:12:44",
    "UpdatedAt": "2026-10-26 15:10:00",
    "LastLoginAt": "2026-10-26 15:00:00"
  }
}
```

```txt [Error Codes]
0: Success
1: MembershipID is missing
2: None of Role, Status and AudienceAccess was sent
3: No member with this MembershipID in this account
4: Role is not Admin, Manager, Author or Viewer
5: Your role cannot manage this member or grant this role, or you cannot leave this member with audience data access because you do not hold it
6: Status is not Active or Suspended
7: Team members are not available on this installation
15: The member was changed by another request after it was read: read it again and retry
16: AudienceAccess is not Yes or No
17: AudienceAccess No was sent before the database upgrade that adds it has run
100021: The member's role does not allow this command
```

:::

## Remove a Team Member

<Badge type="info" text="POST" /> `/api/v1/team.member.remove`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: User API Key, or a session of the account owner or of a member whose role holds `Team.Manage`
- v1 REST alias: `POST /api/v1/team.member.remove`. Legacy access via `/api.php` is also supported
:::

Removes a member from the account and ends their sessions in it at once. The person keeps their sign-in for any other account they belong to, and gets an email that they were removed.

The response lists the user API keys and AI agent keys the member created, without their values. Choose what happens to each: `revoke` deletes the key, `keep` hands it to the account, so it acts as the account owner's key from then on. Only the account owner can choose `keep`, because a kept key can do everything the owner can and the removed person may still have it: an Admin member can revoke keys or leave them refused. A key with no choice is left in place and every call with it keeps being refused (error `100021`, `RequiredMemberPermission` `ActiveMembership`) until you delete it with `user.apikey.delete`. Send `Preview` first to see the keys without removing anything.

The response also lists the email gateway sender API keys and SMTP credentials the member created, replaced or last reset, in `GatewayAPIKeys` and `SMTPCredentials`, without their secrets. The same choices apply: `revoke` deletes the credential, `keep` (account owner only) hands it to the account, so it sends as the account's own from then on, and a credential with no choice stays in place but cannot send (`emailgateway.sendemail` and the public gateway commands answer `Invalid SenderAPIKey`, the SMTP relay answers `535 5.7.8 Authentication credentials invalid`) until you delete it with `emailgateway.deleteapi` or `emailgateway.deletesmtp`. `APIKeyAction` applies to user keys and gateway credentials alike. Gateway credentials have their own ID sequences, so choose per item with `GatewayAPIKeyActions` and `SMTPCredentialActions`, never `APIKeyActions`.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `team.member.remove` |
| MembershipID | Integer | Yes | The member, from `team.member.list` |
| Preview | Boolean | No | `true` lists the member's keys and removes nothing |
| APIKeyAction | String | No | `revoke` or `keep`, for every key the member created |
| APIKeyActions | Object | No | `{"<APIKeyID>": "revoke" or "keep"}`, per key. Overrides `APIKeyAction` for the keys it names |
| GatewayAPIKeyActions | Object | No | `{"<APIKeyID>": "revoke" or "keep"}` for the email gateway sender API keys in `GatewayAPIKeys`. Overrides `APIKeyAction` for the keys it names |
| SMTPCredentialActions | Object | No | `{"<SMTPID>": "revoke" or "keep"}` for the SMTP credentials in `SMTPCredentials`. Overrides `APIKeyAction` for the credentials it names |

`GatewayAPIKeyActions` and `SMTPCredentialActions` may be sent as a JSON object, as form fields such as `GatewayAPIKeyActions[77]=revoke`, or as a JSON-encoded string.

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/team.member.remove \
  -H "Content-Type: application/json" \
  -d '{
    "SessionID": "your-session-id",
    "MembershipID": 31,
    "APIKeyActions": {"501": "revoke", "502": "keep"}
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Removed": true,
  "Member": {
    "MembershipID": 31,
    "PersonID": 12,
    "EmailAddress": "alex@agency.example",
    "Role": "Manager",
    "Status": "Active",
    "PersonStatus": "Active",
    "TwoFactorEnabled": true,
    "InvitedByPersonID": null,
    "CreatedAt": "2026-10-20 09:12:44",
    "UpdatedAt": "2026-10-26 15:10:00",
    "LastLoginAt": "2026-10-26 15:00:00"
  },
  "APIKeys": [
    {"APIKeyID": 501, "Note": "Zapier", "IsAgentKey": false, "CreatedAt": "2026-10-21 10:00:00", "LastUsedAt": "2026-10-26 09:00:00", "Action": "revoked"},
    {"APIKeyID": 502, "Note": "Reporting", "IsAgentKey": false, "CreatedAt": "2026-10-22 10:00:00", "LastUsedAt": null, "Action": "kept"},
    {"APIKeyID": 503, "Note": "Claude", "IsAgentKey": true, "CreatedAt": "2026-10-23 10:00:00", "LastUsedAt": null, "Action": "left_refused"}
  ],
  "GatewayAPIKeys": [
    {"APIKeyID": 77, "DomainID": 3, "SenderDomain": "mail.agency.example", "Description": "Billing", "Status": "Enabled", "CreatedAt": "2026-10-21 10:00:00", "Action": "revoked"}
  ],
  "SMTPCredentials": [
    {"SMTPID": 41, "DomainID": 3, "SenderDomain": "mail.agency.example", "SMTPUsername": "3F2A9C...", "Status": "Enabled", "CreatedAt": "2026-10-21 10:05:00", "Action": "kept"}
  ],
  "Notice": "1 API key(s) the member created were neither revoked nor kept: they stay and are refused every command. Delete them with user.apikey.delete."
}
```

```txt [Error Codes]
0: Success
1: MembershipID is missing
3: No member with this MembershipID in this account
5: Your role cannot manage this member, or an Admin member chose keep for a key or gateway credential
6: APIKeyAction, APIKeyActions, GatewayAPIKeyActions or SMTPCredentialActions is not valid, or names an item the member did not create
7: Team members are not available on this installation
15: The member was changed by another request after it was read (nothing was removed or revoked): read it again and retry
100021: The member's role does not allow this command
```

:::

`Action` is `revoked`, `kept` or `left_refused`, and `pending_choice` in a preview without a choice.

## List Team Invitations

<Badge type="info" text="GET" /> `/api/v1/team.invitation.list`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: User API Key, or a session of the account owner or of a member whose role holds `Team.Manage`
- v1 REST alias: `GET /api/v1/team.invitation.list`. Legacy access via `/api.php` is also supported
:::

Lists the account's invitations, newest first (at most 500), with their state.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `team.invitation.list` |
| PendingOnly | Boolean | No | `true` returns pending invitations only |

::: code-group

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Invitations": [
    {
      "InvitationID": 88,
      "EmailAddress": "sam@agency.example",
      "Role": "Author",
      "AudienceAccess": "Yes",
      "State": "pending",
      "InvitedByPersonID": 12,
      "CreatedAt": "2026-10-26 15:00:00",
      "ExpiresAt": "2026-11-02 15:00:00",
      "AcceptedAt": null,
      "RevokedAt": null
    }
  ],
  "Seats": {
    "Used": 3,
    "Limit": 5
  }
}
```

```txt [Error Codes]
0: Success
7: Team members are not available on this installation
100021: The member's role does not allow this command
```

:::

`State` is `pending`, `accepted`, `revoked` or `expired`.

## Resend a Team Invitation

<Badge type="info" text="POST" /> `/api/v1/team.invitation.resend`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: User API Key, or a session of the account owner or of a member whose role holds `Team.Manage`
- v1 REST alias: `POST /api/v1/team.invitation.resend`. Legacy access via `/api.php` is also supported
- Counts against the 50 invitations per 24 hours
:::

Emails a pending or expired invitation again with a new link and a new 7-day expiry. The old link stops working: the old invitation is revoked and replaced by a new one, so the response carries a new `InvitationID`. The new invitation keeps the role and `AudienceAccess` of the old one, so a member without audience data access cannot resend an invitation that grants it (error `5`).

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `team.invitation.resend` |
| InvitationID | Integer | Yes | The invitation, from `team.invitation.list` |

::: code-group

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Invitation": {
    "InvitationID": 91,
    "EmailAddress": "sam@agency.example",
    "Role": "Author",
    "AudienceAccess": "Yes",
    "State": "pending",
    "InvitedByPersonID": null,
    "CreatedAt": "2026-10-27 08:00:00",
    "ExpiresAt": "2026-11-03 08:00:00",
    "AcceptedAt": null,
    "RevokedAt": null
  },
  "EmailSent": true,
  "ReplacedInvitationID": 88
}
```

```txt [Error Codes]
0: Success
1: InvitationID is missing
3: No invitation with this InvitationID in this account
4: The invitation was accepted or revoked (invite the address again with team.member.invite)
5: Your role cannot manage this invitation
7: Team members are not available on this installation
8: The address has become a member of the account
9: Every team member seat of the account is taken (an expired invitation held no seat)
10: The account sent 50 invitations in the last 24 hours
11: Team members are not available for this account
14: Another change to the team is in progress, try again
100021: The member's role does not allow this command
```

:::

## Revoke a Team Invitation

<Badge type="info" text="POST" /> `/api/v1/team.invitation.revoke`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: User API Key, or a session of the account owner or of a member whose role holds `Team.Manage`
- v1 REST alias: `POST /api/v1/team.invitation.revoke`. Legacy access via `/api.php` is also supported
:::

Withdraws a pending invitation. Its link stops working and its seat is freed.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `team.invitation.revoke` |
| InvitationID | Integer | Yes | The invitation, from `team.invitation.list` |

::: code-group

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Invitation": {
    "InvitationID": 88,
    "EmailAddress": "sam@agency.example",
    "Role": "Author",
    "State": "revoked",
    "InvitedByPersonID": null,
    "CreatedAt": "2026-10-26 15:00:00",
    "ExpiresAt": "2026-11-02 15:00:00",
    "AcceptedAt": null,
    "RevokedAt": "2026-10-26 16:00:00"
  }
}
```

```txt [Error Codes]
0: Success
1: InvitationID is missing
3: No invitation with this InvitationID in this account
4: The invitation is not pending
5: Your role cannot manage this invitation
7: Team members are not available on this installation
100021: The member's role does not allow this command
```

:::

## Get a Team Invitation

<Badge type="info" text="GET" /> `/api/v1/team.invitation.get`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- No authentication required: the token from the invitation link is the credential
- v1 REST alias: `GET /api/v1/team.invitation.get`. Legacy access via `/api.php` is also supported
:::

Shows what an invitation link offers: the account name, the role and the invited address. It never says whether a team member with that address already exists.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `team.invitation.get` |
| Token | String | Yes | The `token` value of the invitation link |

::: code-group

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Invitation": {
    "AccountName": "Acme Coffee",
    "Role": "Author",
    "EmailAddress": "sam@agency.example"
  }
}
```

```txt [Error Codes]
0: Success
1: Token is missing
2: The invitation link is not valid
3: The invitation expired
4: The invitation was withdrawn
5: The invitation was already accepted
6: The account is not available to team members
7: Team members are not available on this installation
```

:::

## Accept a Team Invitation

<Badge type="info" text="POST" /> `/api/v1/team.invitation.accept`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- No authentication required: the token from the invitation link is the credential. A person or member `SessionID` is used when sent
- v1 REST alias: `POST /api/v1/team.invitation.accept`. Legacy access via `/api.php` is also supported
- Repeated wrong passwords for an existing team member are refused with error `429` for a while, as for `member.login`
:::

Accepts an invitation and adds the membership. The person's email address must be the invited address (case does not matter). Three ways to accept:

1. **Signed in.** Send the `SessionID` of a person session (`member.login`) or a member session. A person with a different address is refused with error `10`.
2. **New person.** Without a session, send a `Password` (8 characters to 72 bytes): the team member is created with it.
3. **Existing person.** Without a session, send the person's current `Password`. A person with two-factor authentication on answers error `15`: sign in with `member.login` first and send that `SessionID`. A person whose password reset staff forced answers error `16` to the right password and must choose a new one first (v6.0.10).

Accepting does not sign the person in: sign in with `member.login` (or `member.switch` from an existing session) next. When the account requires two-factor authentication from members (the account's or its user group's setting, see [Team Settings](#team-settings)), `TwoFactorRequired` is `true` and `member.switch` asks the person to enrol first. The inviting member, or the account owner when the owner invited, gets an email that the invitation was accepted.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `team.invitation.accept` |
| Token | String | Yes | The `token` value of the invitation link |
| Password | String | Conditional | Required without a `SessionID`: a new password for a new team member, or the current password of an existing one |
| SessionID | String | No | A person or member session of the invited person |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/team.invitation.accept \
  -H "Content-Type: application/json" \
  -d '{
    "Token": "3f9c...e1",
    "Password": "a-new-password"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "PersonCreated": true,
  "Person": {
    "PersonID": "19",
    "EmailAddress": "sam@agency.example",
    "2FA_Enabled": "No",
    "Status": "Active",
    "CreatedAt": "2026-10-26 15:20:00",
    "LastLoginAt": null
  },
  "Membership": {
    "MembershipID": 40,
    "AccountID": 1042,
    "AccountName": "Acme Coffee",
    "Role": "Author",
    "AudienceAccess": "Yes",
    "TwoFactorRequired": false
  }
}
```

```txt [Error Codes]
0: Success
1: Token is missing
2: The invitation link is not valid
3: The invitation expired, or the password of the existing team member is wrong
4: The invitation was withdrawn
5: The invitation was already accepted
6: The account is not available to team members
7: Team members are not available on this installation
9: Password is missing, or too short or too long for a new team member
10: The signed-in person's address is not the invited address
11: Every team member seat of the account is taken
12: The person is already a member of this account
13: The team member could not be created, try again
14: Another change to the team is in progress, try again
15: The person has two-factor authentication on: sign in with member.login and send its SessionID
16: Staff forced a password reset on the existing person with this address (v6.0.10). ErrorText is "Password reset required". Answered only to a correct password
429: Too many failed attempts
```

:::

## Team Settings

<Badge type="tip" text="New in v6.0.5" />

The account owner can require two-factor authentication from every team member of the account. Members whose role holds `Team.Manage` (Admin) can turn the requirement on, but only the account owner can turn it off, so an Admin cannot weaken the owner's policy. The account's user group can require it too (`RequireMemberTwoFactor` on `usergroup.create`, `usergroup.update` and `usergroup.patch`): when the group requires it, members need two-factor authentication whatever the account setting says.

While the requirement is on, a member without two-factor authentication is refused `member.switch` with error `100020` and is asked to enrol, and an open session of such a member ends on its next request with error `99998` and `MemberSessionEnded` `two_factor_required`. The account owner's own sign-in is not affected.

## Get Team Settings

<Badge type="info" text="GET" /> `/api/v1/team.settings.get`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: User API Key, or a session of the account owner or of a member whose role holds `Team.Manage`
- v1 REST alias: `GET /api/v1/team.settings.get`. Legacy access via `/api.php` is also supported
:::

Returns whether team members of the account must use two-factor authentication, and why.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `team.settings.get` |

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/team.settings.get" \
  -H "Content-Type: application/json" \
  -d '{"SessionID": "your-session-id"}'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "AccountRequiresMemberTwoFactor": true,
  "GroupRequiresMemberTwoFactor": false,
  "MemberTwoFactorRequired": true
}
```

```txt [Error Codes]
0: Success
7: Team members are not available on this installation
8: Team settings are not available until the database migrations of this version have run
100021: The member's role does not allow this command
```

:::

`AccountRequiresMemberTwoFactor` is the account's own setting, `GroupRequiresMemberTwoFactor` is the user group's, and `MemberTwoFactorRequired` is `true` when either one is.

## Change Team Settings

<Badge type="info" text="POST" /> `/api/v1/team.settings.update`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: User API Key, or a session of the account owner or of a member whose role holds `Team.Manage`
- v1 REST alias: `POST /api/v1/team.settings.update`. Legacy access via `/api.php` is also supported
- Only the account owner can send `RequireMemberTwoFactor` `No`
:::

Turns the account's requirement for team member two-factor authentication on or off. Turning it on signs out, on their next request, every member who has no two-factor authentication. The change is recorded in the [account audit log](#account-audit-log).

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `team.settings.update` |
| RequireMemberTwoFactor | String | Yes | `Yes` requires two-factor authentication from every team member of the account. `No` stops requiring it (account owner only). When the user group requires it, `No` leaves the requirement in place |

::: code-group

```bash [Example Request]
curl -X POST https://example.com/api/v1/team.settings.update \
  -H "Content-Type: application/json" \
  -d '{
    "SessionID": "your-session-id",
    "RequireMemberTwoFactor": "Yes"
  }'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "AccountRequiresMemberTwoFactor": true,
  "GroupRequiresMemberTwoFactor": false,
  "MemberTwoFactorRequired": true,
  "Changed": true
}
```

```json [Error Response]
{
  "Success": false,
  "ErrorCode": 3,
  "ErrorText": "Only the account owner can stop requiring two-factor authentication from team members"
}
```

```txt [Error Codes]
0: Success
1: RequireMemberTwoFactor is missing
2: RequireMemberTwoFactor is not Yes or No
3: Only the account owner can turn the requirement off
7: Team members are not available on this installation
8: Team settings are not available until the database migrations of this version have run
99: The team settings could not be saved
100021: The member's role does not allow this command
```

:::

The response carries the same fields as `team.settings.get`, plus `Changed`, which is `false` when the account already had the value sent.

## Account Audit Log

Every account keeps an audit log of sign-ins and changes. A row is written for:

- Every API command that changes something (the commands this page lists without "(read)", plug-in commands that do not declare themselves read-only, and `user.logout`), whether it succeeds or is refused. Reads write nothing. A command is one row, also when it changes many subscribers.
- Sign-in events: the account owner's `User.Login` (success, wrong password, wrong two-factor or recovery code), member sign-in and its failures, account switch, sign-out, a member session ended because the membership changed, password resets and two-factor changes. An event of the person alone, such as `member.login`, is written in every account the person is a member of. A sign-in attempt for an unknown username or email address is not written.

Each row names the actor:

| ActorType | Who | IDs |
|---|---|---|
| `owner` | The account credential (`User.Login`) | none |
| `member` | A team member session, or a member sign-in event | `ActorPersonID` |
| `api_key` | A user API key, or a session opened with one | `ActorAPIKeyID`, and `ActorPersonID` when a member created the key |
| `agent_key` | An AI agent key | `ActorAPIKeyID`, and `ActorPersonID` when a member created the key |
| `staff_impersonation` | A session an administrator opened with `user.switch` | `ActorAdminID` |

A row stores the command, one target (the list, campaign, subscriber, journey, email, segment, membership, invitation or API key the command names by ID, or the ID a create returned), the outcome (`success` or the error code), the client IP address and the user agent. It never stores request parameters, content or secrets. Rows are kept for `AUDIT_LOG_RETENTION_DAYS` days (default 365) and deleted nightly.

## List Audit Log Entries

<Badge type="info" text="GET" /> `/api/v1/team.auditlog.list`

<Badge type="tip" text="New in v6.0.5" />

::: tip API Usage Notes
- Authentication required: User API Key, or a session of the account owner or of a member whose role holds `AuditLog.View`
- v1 REST alias: `GET /api/v1/team.auditlog.list`. Legacy access via `/api.php` is also supported
:::

Returns the account's audit log, newest first, one page at a time.

**Request Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| Command | String | Yes | API command: `team.auditlog.list` |
| ActorType | String | No | `owner`, `member`, `api_key`, `agent_key` or `staff_impersonation` |
| ActorID | Integer | No | With `ActorType`: the PersonID (`member`), APIKeyID (`api_key`, `agent_key`) or AdminID (`staff_impersonation`) |
| FilterCommand | String | No | Only rows of this command, for example `list.create` or `member.login.failed` |
| TargetType | String | No | Only rows with this target type, for example `list`, `campaign` or `membership` |
| TargetID | String | No | With `TargetType`: only rows with this target ID |
| DateFrom | String | No | UTC, `YYYY-MM-DD` or `YYYY-MM-DD HH:MM:SS`. A date alone starts at 00:00:00 |
| DateTo | String | No | UTC, `YYYY-MM-DD` or `YYYY-MM-DD HH:MM:SS`. A date alone ends at 23:59:59 |
| Limit | Integer | No | Rows per page, 1 to 200. Default 50 |
| Cursor | String | No | The `NextCursor` of the previous page |

::: code-group

```bash [Example Request]
curl -X GET "https://example.com/api/v1/team.auditlog.list" \
  -H "Content-Type: application/json" \
  -d '{"SessionID": "your-session-id", "ActorType": "member", "Limit": 50}'
```

```json [Success Response]
{
  "Success": true,
  "ErrorCode": 0,
  "ErrorText": "",
  "Entries": [
    {
      "LogID": 9112,
      "ActorType": "member",
      "ActorPersonID": 41,
      "ActorEmailAddress": "sam@agency.example",
      "ActorAPIKeyID": null,
      "ActorAdminID": null,
      "Command": "list.create",
      "TargetType": "list",
      "TargetID": "318",
      "Outcome": "success",
      "IPAddress": "203.0.113.7",
      "UserAgent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6)",
      "CreatedAt": "2026-10-26 15:04:11"
    },
    {
      "LogID": 9108,
      "ActorType": "member",
      "ActorPersonID": 41,
      "ActorEmailAddress": "sam@agency.example",
      "ActorAPIKeyID": null,
      "ActorAdminID": null,
      "Command": "member.switch",
      "TargetType": "membership",
      "TargetID": "77",
      "Outcome": "success",
      "IPAddress": "203.0.113.7",
      "UserAgent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6)",
      "CreatedAt": "2026-10-26 15:02:40"
    }
  ],
  "NextCursor": "20261026150240-9108",
  "RetentionDays": 365
}
```

```txt [Error Codes]
0: Success
3: ActorType is not valid
4: ActorID is not valid, or is sent without ActorType or with ActorType owner
5: FilterCommand is not a command name
6: TargetType is not valid, or TargetID is not valid or sent without TargetType
7: Team members are not available on this installation
8: DateFrom or DateTo is not a valid UTC date, or DateFrom is after DateTo
9: Limit is not between 1 and 200
10: Cursor is not valid
99: The audit log could not be read
100021: The member's role does not allow this command
```

:::

`NextCursor` is `null` on the last page. `Outcome` is `success`, `dry_run` for an agent key preflight (`AgentDryRun`) that did not run the command, or the command's error code (several codes are joined with commas). `ActorEmailAddress` is the member's email address when the row has a person.
