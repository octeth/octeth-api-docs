---
layout: doc
title: Reporting a Security Issue
description: How to report a security vulnerability in Octeth and how we handle it
---

# Reporting a Security Issue

## Reporting a vulnerability

Email security issues to [security@octeth.com](mailto:security@octeth.com). Do not open a public GitHub issue, pull request or discussion for a vulnerability, and do not post details anywhere public before a fix is released.

Include as much of the following as you can:

- The Octeth version (shown in the admin area, or `PRODUCT_VERSION` in `.oempro_env`)
- The affected component: API command, page URL, worker or CLI command
- Steps to reproduce, with the exact requests or a proof of concept
- The impact you observed or expect, for example which data another user or tenant can read or change
- Any logs, screenshots or configuration details that matter to the reproduction

Test only against an installation you own or are authorized to test. Do not access, change or delete other people's data, and do not run tests that degrade service for others.

## What happens next

1. We reply within **2 business days** to confirm we received the report.
2. We reproduce the issue, assess its severity and tell you what we found.
3. We fix it and ship the fix in a release. We keep you informed of progress until then.
4. Once the fix is released, the issue can be disclosed publicly.

## Coordinated disclosure

Please give us a reasonable time to release a fix before you disclose the issue publicly. We will agree a disclosure date with you, normally once a release containing the fix is available to customers. If a report turns out not to be a vulnerability, we will tell you why.

There is no paid bug bounty program.

## Supported versions

Security fixes ship in the next Octeth release, which follows a two-week release cycle. Only the latest release receives security fixes. Installations on older versions get the fix by upgrading to the latest release.

| Version | Security fixes |
|---|---|
| Latest release | Yes |
| Any earlier release | No, upgrade to the latest release |
