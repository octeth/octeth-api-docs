---
layout: doc
title: Octeth Product Roadmap
description: Track Octeth version releases, development status, and upcoming features
---

# Octeth Product Roadmap

This roadmap shows all past and upcoming Octeth releases. Use this page to track version history, plan upgrades, and see what's coming next.

::: tip Current Version
The latest stable release is **v6.0.11** (released December 10th, 2026). [View changelog](/changelog#v6-0-11) to see what's new.
:::

## Understanding Version Numbers

Octeth uses semantic versioning:

- **Major releases** (v5.0.0, v6.0.0) - Significant new features and architectural changes
- **Minor releases** (v5.7.0) - New features and improvements, backward compatible
- **Patch releases** (v5.7.1, v5.7.2) - Bug fixes and minor enhancements

## Release Status Guide

Each version has a status badge indicating its current state:

| Status                                                   | Meaning                                                              |
|----------------------------------------------------------|----------------------------------------------------------------------|
| <Badge type="tip" text="Released" />                     | Stable version available for production use                          |
| <Badge type="warning" text="Collecting User Feedback" /> | Release candidate - testing with select users before general release |
| <Badge type="warning" text="Pre-Release Testing" />      | Development complete - final testing before the scheduled release date |
| <Badge type="warning" text="Under Development" />        | Actively being developed - not yet available                         |

## Version History

[Click here](./changelog) to view detailed release notes for each version.

| Version |                          Status                          | Release Date   | Key Highlights                                       |
|---------|:--------------------------------------------------------:|----------------|------------------------------------------------------|
| v5.0.0  |           <Badge type="tip" text="Released" />           | Jan 3rd, 2022  | Initial v5 release                                   |
| v5.0.1  |           <Badge type="tip" text="Released" />           | May 2nd, 2022  | Email content spinning, CTR retention cohort         |
| v5.0.2  |           <Badge type="tip" text="Released" />           | Aug 17th, 2022 | Multi-role sub-admin accounts, campaign cloning      |
| v5.0.3  |           <Badge type="tip" text="Released" />           | Oct 3rd, 2022  | Improved personalization, delivery metrics           |
| v5.1.0  |           <Badge type="tip" text="Released" />           | Dec 26th, 2022 | Sender domain management, fallback personalization   |
| v5.1.1  |           <Badge type="tip" text="Released" />           | Mar 14th, 2023 | Link proxy add-on, bounce catcher                    |
| v5.5.0  |           <Badge type="tip" text="Released" />           | Apr 22nd, 2024 | Website event tracking, journey metrics              |
| v5.5.1  |           <Badge type="tip" text="Released" />           | Jun 24th, 2024 | Revenue calculation, Drip importer                   |
| v5.5.2  |           <Badge type="tip" text="Released" />           | Jul 30th, 2024 | New journey triggers, HAProxy SSL automation         |
| v5.5.3  |           <Badge type="tip" text="Released" />           | Aug 16th, 2024 | Segment management UI, RulesJSON                     |
| v5.5.4  |           <Badge type="tip" text="Released" />           | Aug 23rd, 2024 | Website event improvements, ClickHouse access        |
| v5.5.5  |           <Badge type="tip" text="Released" />           | Sep 21st, 2024 | One-click sender domain DNS setup                    |
| v5.6.0  |           <Badge type="tip" text="Released" />           | Mar 30th, 2025 | MySQL 8.0 upgrade, A/B testing, Event API            |
| v5.7.0  |           <Badge type="tip" text="Released" />           | Dec 1st, 2025  | Journey builder enhancements, Redis caching          |
| v5.7.1  |           <Badge type="tip" text="Released" />           | Dec 4th, 2025  | Google Postmaster integration, auto-resend campaigns |
| v5.7.2  |           <Badge type="tip" text="Released" />           | Dec 29th, 2025 | Multi-tag journey triggers, critical security fixes  |
| v5.7.3  |           <Badge type="tip" text="Released" />           | Jan 3rd, 2026  | Stuck campaign detector, security hardening          |
| v5.8.0  |           <Badge type="tip" text="Released" />           | Feb 15th, 2026 | Redesigned campaign creation, Caddy TLS, natural language segments |
| v5.8.1  |           <Badge type="tip" text="Released" />           | Mar 8th, 2026  | Email gateway performance, custom headers/footers, Prometheus monitoring |
| v5.8.2  |           <Badge type="tip" text="Released" />           | Mar 21st, 2026 | Campaign UX polish, terminal dashboard, recurring campaign stability |
| v5.8.3  |           <Badge type="tip" text="Released" />           | Apr 5th, 2026  | Journey auto-recovery, log observer, scheduled triggers, delivery retries |
| v5.9.0  |           <Badge type="tip" text="Released" />           | Apr 13th, 2026 | A/B campaign testing, Email Gateway redesign, List Freshness Report, automatic SSL |
| v5.9.1  |           <Badge type="tip" text="Released" />           | Jun 6th, 2026  | List Analytics suite, Email Gateway & Journey reporting, faster stats, suppression & autoresponder APIs |
| v5.9.2  |           <Badge type="tip" text="Released" />           | Jul 8th, 2026  | AI assistant (MCP) integration, campaign reporting APIs, automated-activity detection, faster email search |
| v5.9.3  |           <Badge type="tip" text="Released" />           | Jul 30th, 2026 | Security & account-isolation hardening, account usage APIs, spreadsheet-safe CSV exports, worker resilience |
| v5.9.4  |           <Badge type="tip" text="Released" />           | Aug 14th, 2026 | Subscriber API security hardening, silent-failure fixes across segments, journeys and gateway sends |
| v5.9.5  |           <Badge type="tip" text="Released" />           | Aug 28th, 2026 | Segment rule security closure, Email Gateway recipient domain reporting repaired, upgrade and logging reliability |
| v5.9.6  |           <Badge type="tip" text="Released" />           | Sep 11th, 2026 | New user interface, complete admin API with sub-admin authorization, journey and segment correctness |
| v6.0.0  |           <Badge type="tip" text="Released" />           | Sep 25th, 2026 | API security audit remediation, bulk SMS campaigns via API, enforced API rate limits, real visitor IP addresses |
| v6.0.1  |           <Badge type="tip" text="Released" />           | Oct 10th, 2026 | Bulk SMS campaigns in the new interface, Xeebi SMS gateway, sender domain health report, email gateway sending controls |
| v6.0.2  |           <Badge type="tip" text="Released" />           | Oct 22nd, 2026 | Critical PHP security fix, AI assistant connector, sender screening, staff area in the new interface |
| v6.0.3  |           <Badge type="tip" text="Released" />           | Oct 23rd, 2026 | Corrected v6.0.2 package with the AI assistant connector pages, CSV upload in the import wizard |
| v6.0.4  |           <Badge type="tip" text="Released" />           | Oct 25th, 2026 | Keitaro tracking for SMS campaigns, SMS test sends to verified numbers, API reference and playground, session and API security hardening |
| v6.0.5  |           <Badge type="tip" text="Released" />           | Oct 30th, 2026 | Team members with roles, account audit log, more AI assistant tools, merge tag menus and saved segments in campaigns, SMTP relay encryption |
| v6.0.6  |           <Badge type="tip" text="Released" />           | Nov 9th, 2026  | Email verification, account review for held customers, journey emails that wait out limits, shorter SMS links, subscribe API hardening |
| v6.0.7  |           <Badge type="tip" text="Released" />           | Nov 14th, 2026 | Built-in RSS-to-email, global search, team members without contact data, Google sign-in, campaign report overview, smoother SMS sending |
| v6.0.8  |           <Badge type="tip" text="Released" />           | Nov 27th, 2026 | List sync from external MySQL databases, delivery server failover, signup protection and account review, media library, whole-domain suppression |
| v6.0.9  |           <Badge type="tip" text="Released" />           | Nov 30th, 2026 | Security fixes, signed release packages, certificate checks on outbound requests by default, Gmail opens counted as human opens |
| v6.0.10 |           <Badge type="tip" text="Released" />           | Dec 4th, 2026  | Stored credentials protected, forced password resets and a security log for staff, the old user area moved to the new interface, sign-up form bot protection |
| v6.0.11 |           <Badge type="tip" text="Released" />           | Dec 10th, 2026 | Built-in GreenArrow, KumoMTA, PowerMTA and Amazon SES delivery servers, campaign exclusions and comparison, bulk subscriber actions, signed tracking links |

::: info What's Next?
Octeth ships on a **two-week release cadence**, so expect a new version roughly every fortnight. The next release is due **December 24th, 2026**.
:::

## Release Schedule

Octeth ships a new version every two weeks. Whatever is finished on release day goes into that release, and anything still in progress moves to the next one, so you get fixes and new features on a predictable schedule instead of waiting for a large release.

- **Patch releases** (v6.0.x) - The regular two-week releases, carrying new features, improvements and fixes
- **Minor and major releases** (v6.1.0, v7.0.0) - Used when a release changes the platform significantly, still on the same two-week schedule
