---
layout: doc
---

# Upgrading Octeth

Octeth provides an automated upgrade command that handles the entire upgrade process for you. It backs up your data, updates application files, merges configuration changes, runs database migrations, and verifies everything is working — all in a single command.

## Before You Begin

### Prerequisites

- Root or sudo access to your Octeth server
- Active Octeth license
- All Docker containers running
- The release zip file uploaded to your server

::: warning Read the Upgrade Notes for your target version first
The [changelog](/changelog) carries an **Upgrade Notes** section for every release. It is the only place that lists settings a release switches on for you, behavior that changes for existing data, and migrations that need scheduling. The upgrade adds any setting your `.oempro_env` does not already have, using the new version's default, so a release can change how your installation behaves without you editing anything.

Upgrade notes for this release are published in the [changelog](/changelog) as the release is cut. Read them before you start: a release can introduce settings whose default changes how your installation behaves.
:::

### Download the New Version

1. Log in to [Octeth Client Area](https://my.octeth.com/)
2. Open the **Downloads** page, pick your license, and click **Download** next to the release (e.g., `oempro-rel-v6.0.12.zip`). Download links expire 3 minutes after you click.
3. Upload it to your server:

```bash
scp oempro-rel-v6.0.12.zip root@your-server:/opt/
```

You can download every release published before your license's **Updates and support** date, shown on the license page in the client area. If that date has passed, renew the license to download newer releases. A Community license gets no updates: it includes only the Community build that was available when it was issued.

### Verify the Download

Release packages are signed from v6.0.9 on. The signature is inside the zip, so there is nothing extra to download, and the upgrade command checks it before it uses anything from the file (see [Package signature](#package-signature)).

If your installation runs a version older than v6.0.9, it cannot check the signature, so compare the checksum by hand before upgrading. Run this on the server and compare the result with the line `SHA-256 of oempro-rel-v6.0.12.zip` in the release's Upgrade Notes in the [changelog](/changelog):

```bash
sha256sum /opt/oempro-rel-v6.0.12.zip
```

If the two differ, do not use the file: download it again.

### Check Your Current Version

Verify what version you're currently running:

```bash
cat /opt/octeth/.oempro_env | grep PRODUCT_VERSION
```

## Running the Upgrade

::: tip Let an AI coding agent upgrade Octeth
Tell Claude Code, Codex or a similar agent on the server: `Follow https://dev.octeth.com/agent/upgrade.md to upgrade the Octeth installation in /opt/octeth.` The agent downloads the latest release your license covers with the license key already in your installation, checks its checksum, runs a dry run, and asks you about active campaigns and new settings before it upgrades. Release packages from v6.0.2 include an `AGENTS.md` that points agents to the same instructions.
:::

The upgrade command takes a path to the release zip file:

```bash
/opt/octeth/cli/octeth.sh upgrade /opt/oempro-rel-v6.0.12.zip
```

The command will display the upgrade plan and ask for confirmation before proceeding:

```text
  Upgrade Summary:
    Version:  v6.0.11 → v6.0.12
    Zip:      oempro-rel-v6.0.12.zip
    Backup:   Yes (env + database)

  ▸ Proceed with upgrade? (y/N):
```

Type `y` and press Enter to start the upgrade.

::: tip
If you have campaigns actively sending, the upgrade offers to pause them before it stops backend services and resumes them afterwards. See [Campaigns that are sending during an upgrade](#campaigns-that-are-sending-during-an-upgrade).
:::

::: tip The summary appears twice — this is expected (new in v5.9.3)
After you confirm, the command refreshes its own `cli/` scripts from the release you are installing and restarts itself once. That is why the version summary is printed a second time. You are only asked to confirm once.

This guarantees that a years-old installation is still upgraded by the newest, fixed upgrade logic rather than by the scripts that shipped with the version you are leaving. The step is skipped automatically when your `cli/` already matches the release.
:::

## Campaigns that are sending during an upgrade

When campaigns are sending, the upgrade offers to pause them before it stops any service:

```
⚠ 2 campaign(s) currently sending.
▸ Pause 2 sending campaign(s) during the upgrade and resume them afterwards? (Y/n):
```

Press Enter (or pass `--yes`) to accept. The upgrade pauses each campaign, waits up to two minutes for its delivery batches to stop, and continues. When the upgrade finishes it resumes exactly the campaigns it paused, and they continue from where they stopped. A campaign you had paused yourself before the upgrade is never resumed by it, and a campaign you change while the upgrade runs is left as you set it.

Answer `n` to keep the previous behaviour: the upgrade warns that stopping the backend interrupts active deliveries and asks "Continue anyway?", and nothing is paused.

The upgrade lists the campaigns it paused in `.octeth-upgrade-paused-campaigns` in the Octeth directory (a copy goes into the upgrade's backup directory). If an upgrade fails and rolls back, the campaigns are resumed once the previous version is running again. If it stops before it can resume them, they stay paused and the upgrade prints the command that resumes them:

```bash
./cli/octeth.sh upgrade:resume-campaigns
```

The command resumes only the listed campaigns that are still paused, and removes the list when it is done.

## What the Upgrade Command Does

Once confirmed, the upgrade runs through these steps automatically:

1. **Refreshes the upgrade runner**: Before touching anything, the command replaces its own `cli/` scripts with the ones from the release you are installing and re-runs itself once. This means the upgrade is always performed by the newest upgrade logic, even if the copy installed on your server is several versions old. Your previous `cli/` is copied to `data/backups/cli.bak.[version].[timestamp]/` first, so the swap is fully reversible. You will see the pre-flight output twice. That is expected, and you are only asked to confirm once. The step is skipped automatically when your `cli/` already matches the release.

2. **Stops backend services**: Pauses all background workers, supervisor processes, and cron jobs so no tasks run during the upgrade.

3. **Creates a backup**: Saves all your environment files (`.oempro_*_env`), Docker Compose configuration, and a full MySQL database dump to `data/backups/upgrade_[timestamp]/`.

4. **Extracts and syncs release files**: Unpacks the zip file and syncs new application files into your installation. Your configuration files, data directory, plugins, and Docker volumes are preserved.

5. **Merges environment files**: Compares your current environment files against the new version's defaults. Any new configuration keys introduced in the new version are added to your files with their default values. Your existing settings are never overwritten.

6. **Updates the Octeth image tag**: Moves every `image: octeth/oempro:<tag>` line in your `docker-compose.yml` (and `docker-compose.mta.yml` if you have one) to the tag the release's own `docker-compose.yml` carries, and pulls that image. The tag only changes in a release that rebuilds the image, so most upgrades leave it as it is and pull nothing. Comments, other images and the rest of your file are not changed.

7. **Rebuilds local images and restarts containers**: Rebuilds the container images that Octeth builds on your server rather than downloading (the new user interface, HAProxy, the link proxy, RabbitMQ, Redis, Mailpit and the inbound SMTP server), so their startup scripts match the release. The build runs while the old containers are still serving. Containers are then brought down and back up with the new images and code. If a rebuild fails, the upgrade continues on the existing images and tells you how to retry (see [Image Rebuild Fails](#image-rebuild-fails)).

8. **Installs dependencies**: Waits for Composer to install PHP dependencies in the app, system and new user interface containers. A timeout in any of them fails the upgrade, which then rolls back.

9. **Runs database migrations**: Applies database schema changes for the legacy (PHP 5.6) and Laravel (PHP 8.1) codebases and for the new user interface's own database, which it creates first when it is missing. A failed migration in any of them fails the upgrade, which then rolls back.

10. **Builds JavaScript assets**: Compiles the Journey Builder and Website Event Tracker from source, and builds the new user interface's stylesheets and scripts when the release package does not carry them. A failed Journey Builder or Event Tracker build only warns. A failed build of the new user interface's assets fails the upgrade, which then rolls back, because every page of the interface would otherwise fail to render.

11. **Starts backend services and runs a health check**: Restarts all background workers and verifies the system is operational.

When finished, you'll see a summary:

```text
  ═══════════════════════════════════════════════════════
    Upgrade Complete!
  ═══════════════════════════════════════════════════════

  Version:     v6.0.11 → v6.0.12
  Backup:      data/backups/upgrade_20260215_143022/
  New env keys:
    + .oempro_env: CADDY_DOMAIN_VERIFY_CODE
    + .oempro_env: CADDY_ACME_EMAIL

  Log: data/logs/upgrade_20260215_143022.log

  Upgrade completed in 4m 32s
```

## Command Options

The upgrade command supports several options:

### Preview with Dry Run

See what the upgrade would do without making any changes:

```bash
/opt/octeth/cli/octeth.sh upgrade /opt/oempro-rel-v6.0.12.zip --dry-run
```

This shows the full upgrade plan including which new environment keys would be added. Use this to review the upgrade before committing.

The plan also shows the image tag step, for example `octeth/oempro: v6.0.1 -> v6.0.2`, or `already on v6.0.2, unchanged`.

### Skip Backup

If you already have a recent backup (for example, from the [Backup Add-On](./backup-addon-setup)), you can skip the built-in backup step:

```bash
/opt/octeth/cli/octeth.sh upgrade /opt/oempro-rel-v6.0.12.zip --skip-backup
```

::: warning
Skipping the backup means the upgrade cannot automatically roll back if something goes wrong. Only use this if you have a verified recent backup.
:::

### Debug Mode

Enable verbose output to see exactly what each step is doing:

```bash
/opt/octeth/cli/octeth.sh upgrade /opt/oempro-rel-v6.0.12.zip --debug
```

This is helpful when troubleshooting a failed upgrade or when sharing details with support.

### Force Mode

Allow a same-version reinstall or downgrade:

```bash
/opt/octeth/cli/octeth.sh upgrade /opt/oempro-rel-v6.0.12.zip --force
```

By default, the command prevents downgrading or reinstalling the same version. Use `--force` to override this check.

::: danger
Downgrading is not recommended and may cause database incompatibilities. Only use `--force` for downgrades if instructed by Octeth support.
:::

### Allow an Unsigned Package

```bash
/opt/octeth/cli/octeth.sh upgrade /opt/oempro-rel-v6.0.12.zip --allow-unsigned
```

Continue with a package whose signature is missing, cannot be checked, or does not verify. From v6.0.10 on, such a package stops the upgrade unless you pass this option (see [Package signature](#package-signature)).

Use it only when the installed release cannot run its signature check (for example `oempro_app` is not answering). First compare the zip's SHA-256 with the line `SHA-256 of oempro-rel-v6.0.12.zip` in the release's Upgrade Notes in the [changelog](/changelog), or with the checksum shown for the release in the client area at [my.octeth.com](https://my.octeth.com/). These are the only valid references:

```bash
sha256sum /opt/oempro-rel-v6.0.12.zip
```

Pass `--allow-unsigned` only when the two match. It applies to that one run: there is no setting that turns the check off for later upgrades. It works together with `--yes`.

### Set the License Key

Pass the license key from my.octeth.com to write it to `LICENSE_KEY` in `.oempro_env` as part of the upgrade:

```bash
/opt/octeth/cli/octeth.sh upgrade /opt/oempro-rel-v6.0.12.zip --license-key-file /root/octeth-license
```

`--license-key-file <path>` reads the whole file, so it can hold the one-line key or the BEGIN/END block. `--license-key <key>` and the `OCTETH_LICENSE_KEY` environment variable work too, but `--license-key` puts the key on the command line. If you give more than one, `--license-key` wins over the file, and the file wins over the environment variable. Reading the key from standard input (`--license-key-file -`) is not supported during an upgrade.

The key is verified with the new release's verifier before anything is stopped. A key that does not verify (damaged, signed by an unknown key, or for another domain) stops the upgrade with the reason and changes nothing. The key is written after the environment files are merged, it is never printed or logged, and a rollback restores the previous key. Without any of these options the key is left unchanged.

When no valid license key is in place and the upgrade runs in a terminal without `--yes`, it asks once, before it stops anything: paste the key, or press Enter to skip. A pasted key is verified the same way, and a key that does not verify is not used. With `--yes`, or when standard input is not a terminal, the upgrade never asks: it prints the license state and continues, and it never stops because of the license.

When you upgrade from v6.0.0 or older, set the key with `OCTETH_LICENSE_KEY`, or paste it when the upgrade asks for it. The older upgrade command rejects the new options before it refreshes itself from the new release. The example below reads the key from `octeth.license`, the file that **Download as file** on the client area's license page saves.

```bash
OCTETH_LICENSE_KEY="$(cat /root/octeth.license)" /opt/octeth/cli/octeth.sh upgrade /opt/oempro-rel-v6.0.12.zip
```

### Combining Options

Options can be combined as needed:

```bash
/opt/octeth/cli/octeth.sh upgrade /opt/oempro-rel-v6.0.12.zip --skip-backup --debug
```

### Exit Codes

Scripts and automation can rely on these exit codes:

| Code | Meaning |
|---|---|
| `0` | The upgrade finished, the dry run finished, or the upgrade was cancelled by answering `n` at a prompt |
| `1` | The upgrade failed (validation, pre-flight checks including the package signature, or a later step) |
| `3` | The upgrade stopped before Phase 2 because it ran without `--yes` and could not ask for confirmation: input ended at a prompt, or it would add settings that change how the installation behaves while input is not a terminal. No service was stopped and no application or env file was written, though the upgrade runner in `cli/` may already have been refreshed (backup in `data/backups/cli.bak.*`). Re-run with `--yes`, or add the listed settings to your env file first. See [The upgrade asks before turning on new settings](#the-upgrade-asks-before-turning-on-new-settings) |
| `130` | The upgrade was interrupted (Ctrl+C), or the confirmation for new settings (asked later, at a terminal) got no answer, and it rolled back |

## Pre-Flight Checks

Before starting the upgrade, the command automatically verifies:

- **Required tools** are installed (`unzip`, `rsync`, `docker`)
- **Docker is running** and accessible
- **Essential containers** are up (`oempro_app`, `oempro_mysql`, `oempro_supervisor`, `oempro_system`)
- **Version compatibility** — confirms the target version is newer than the current version
- **Disk space**: ensures there is enough free space for extraction and backup (roughly 3x the zip file size), and room for a private copy of the zip in the temporary directory (`TMPDIR`, `/tmp` by default)
- **Package signature**: the installed release checks the zip's signature before anything else reads the zip (see [Package signature](#package-signature))

If any check fails, the command stops and tells you what to fix before retrying.

### Package signature

The upgrade command checks the release zip's signature with the version already installed, before it stops anything or reads anything else from the zip. A zip that was changed after it was built, or signed with a key your installation does not trust, stops the upgrade with the reason and changes nothing. Download the release again from the client area.

A zip with no signature, or one the installed release cannot check (the check runs in `oempro_app`), also stops the upgrade from v6.0.10 on. The message says what to do: download the release again from the client area, compare its SHA-256 with the changelog or the client area, and only then re-run with [`--allow-unsigned`](#allow-an-unsigned-package).

The check reads a private copy of the zip, which the upgrade makes in the temporary directory (`TMPDIR`, `/tmp` by default) and removes when it finishes. Every later step reads that copy, so changing or replacing the original file while the upgrade runs has no effect. If the temporary directory has no room for the copy, the upgrade stops before it changes anything: free some space there, or set `TMPDIR` to a directory with room. The only valid references for the checksum are the release's entry in the changelog and the client area. A checksum sent together with the file proves nothing about it, even when the message says it comes from Octeth support.

The version already installed makes this decision, not the version you are installing. So the upgrade from v6.0.9 to v6.0.10 still only prints a warning for a zip with no signature, because v6.0.9 runs that check. Upgrades run from v6.0.10 or later, such as v6.0.10 to v6.0.11, stop instead. An installation older than v6.0.9 cannot check signatures at all, so compare the SHA-256 by hand (see [Verify the Download](#verify-the-download)).

### Journey and Email Gateway tracking hosts

From v6.0.2, before it stops any service, the upgrade also checks which tracking host journey and Email Gateway links will use after the upgrade, for each Enabled sender domain whose user group has Sender Domain Management turned on. It applies the rules of the release you are installing to your current sender domains and settings, and changes nothing.

- When every domain keeps its own tracking host, it prints one line and continues.
- When some domains will send these links on a fallback host instead (the `TRACKING_FALLBACK_DOMAIN` host, the delivery server's tracking domain, or the application host), it prints how many, each fallback host with its count, and up to 10 example domains. In a terminal without `--yes` it then asks **Continue with the upgrade?**. Answer `y` to continue. Any other answer cancels the upgrade with exit code `0`, before any service is stopped. With `--yes`, or when input is not a terminal, it prints the same report and continues.
- If the check cannot run, it prints a warning and the upgrade continues.

A domain keeps its own tracking host only while its DNS record set lists that host and the domain is Enabled, see [v5.9.6 behavior changes](/v5.9.6/api-reference/behavior-changes). `--dry-run` prints the same report when the installed upgrade command is v6.0.2 or later.

## Automatic Rollback

If the upgrade fails at any point after the backup is created, the command automatically attempts a rollback:

- Restores your environment files (`.oempro_*_env`)
- Restores your Docker Compose configuration
- Restores your Laravel `.env` file
- Restarts containers with the original configuration
- Starts backend services

The database backup is saved but not automatically restored during rollback since database changes are applied in a later phase. If the upgrade failed during or after database migrations, you may need to restore the database manually.

::: info
The backup directory location is displayed in the rollback output. Your database dump is available at `data/backups/upgrade_[timestamp]/database.sql`.
:::

## Notes for This Release

### The upgrade checks a private copy of the release zip

The upgrade copies the release zip into a private temporary directory before it checks the signature, and uses only that copy afterwards. Keep free space in the temporary directory (`TMPDIR`, `/tmp` by default) of at least the zip's size. The signature result now reaches the refreshed upgrade command through a file only the user running the upgrade can write. When you upgrade to v6.0.12 from v6.0.9, v6.0.10 or v6.0.11, the refreshed command checks the package a second time, which a correctly downloaded release passes. From an older version nothing can check the signature yet, so compare the SHA-256 by hand as before (octeth/oempro#4488).

### Stripo editor tokens are limited to signed-in users

`stripo.auth` no longer accepts a user API key (team member and agent keys included) or a `SessionID` obtained by exchanging an API key with `user.login`, and answers error code 5. An integration that embeds the Stripo editor with an API key must sign the user in instead. The legacy builder and the new interface are unaffected. Each user can request 10 editor tokens a minute, and every request is written to the account audit log as `stripo.auth`. Editor tokens now carry the Stripo `USER` role and a per-user identifier instead of `ADMIN`: if your Stripo plugin's gallery folders grant upload to Admin only, either grant the User role upload in Stripo or set `STRIPO_EDITOR_ROLE=ADMIN` in `.oempro_env` (see [Stripo.email](/v6.0.12/getting-started/octeth-configuration#stripo-email)). The upgrade adds `STRIPO_EDITOR_ROLE=USER`. Rotate the Stripo Secret Key in Stripo and in **Settings > Integrations** if you suspect tokens were requested by a script (octeth/oempro#4532).

### Accounts in five time zones move to their real zone

Accounts and campaigns set to `(GMT-03:00) Greenland`, `(GMT) Edinburgh`, `(GMT+01:00) Bern`, `(GMT+06:30) Rangoon` or `(GMT+02:00) Kyev` now follow `America/Nuuk`, `Europe/London`, `Europe/Zurich`, `Asia/Yangon` and `Europe/Kyiv`, including daylight saving time. Recurring campaigns for these accounts start again on their next scheduled time, and a send time can move by up to an hour where the old resolution ignored daylight saving time. Journey time windows of Kyev accounts move back one hour in winter.

**Check before upgrading:** a scheduled (one-time) campaign in one of the first four zones never started, and it stays `Ready`. Its send time has passed, so it sends on the first campaign check after the upgrade, however old it is. Find these campaigns first, and pause or delete the ones that should no longer go out:

```sql
SELECT c.CampaignID, c.CampaignName, c.RelOwnerUserID, c.SendDate, c.SendTime, c.SendTimeZone
FROM oempro_campaigns c
JOIN oempro_users u ON u.UserID = c.RelOwnerUserID
WHERE c.CampaignStatus = 'Ready' AND c.ScheduleType = 'Future'
  AND (c.SendTimeZone IN ('(GMT-03:00) Greenland', '(GMT) Edinburgh', '(GMT+01:00) Bern', '(GMT+06:30) Rangoon')
       OR ((c.SendTimeZone = '' OR c.SendTimeZone IS NULL)
           AND u.TimeZone IN ('(GMT-03:00) Greenland', '(GMT) Edinburgh', '(GMT+01:00) Bern', '(GMT+06:30) Rangoon')));
```

### Upgrades from v6.0.10 refuse an unsigned package

Release zips are signed from v6.0.9 on. From v6.0.10, the upgrade command stops when a zip carries no signature or its signature cannot be checked, where v6.0.9 only warned. A correctly downloaded release is not affected. This first applies to upgrades run from v6.0.10, such as v6.0.10 to v6.0.11: the upgrade to v6.0.10 runs on your current version, which only warns (v6.0.9) or cannot check signatures (older), so compare the zip's SHA-256 with the changelog first (see [Verify the Download](#verify-the-download)). If an upgrade stops for this reason, see [Allow an Unsigned Package](#allow-an-unsigned-package).

### The Docker socket is no longer mounted into oempro_system

The `oempro_system` container no longer mounts the host's `/var/run/docker.sock`. Access to that socket is equivalent to root on the server, and nothing Octeth runs needs it. The upgrade removes the mount from the `oempro_system` service in your `docker-compose.yml` and recreates the container without it. It never edits `docker-compose.override.yml`, and it warns when that file, or another service, still mounts the socket.

The manual Artisan command `php artisan oempro:docker-stats` is removed. Run `docker ps` and `docker stats oempro_app` on the host instead. `oempro_system` now sets `CONTAINER_NAME=oempro_system`, so its entries in the process and worker lists keep the same label.

If you added your own tooling that talks to Docker from inside an Octeth container, or added the socket to a service in `docker-compose.override.yml`, move that tooling to the host. Do not add the mount back: code execution in a container that holds the socket gives control of the whole server.

### Only oempro_system can write to the system directory

Every container except `oempro_system` now mounts `system/` read-only. The legacy application, workers, cron, send engine, new interface and HAProxy can read it but not change it, so code running in one of them cannot plant a file that the Laravel backend includes or unserializes. The upgrade adds the read-only mounts, and the `oempro_system_secrets` volume described below, to your `docker-compose.yml`. If it cannot edit the file safely, it restores the original and prints the lines to add by hand.

- `./cli/octeth.sh permissions:fix` now needs both `oempro_app` and `oempro_system` running. It changes `system/storage`, `system/bootstrap/cache` and `system/.env` inside `oempro_system`.
- Emptying a System log from the administrator area's Logs screen is now done by `oempro_system`. If that container is down, the call fails with error code 3, as any failed truncate did before.
- Custom scripts that write into `system/` from `oempro_app` or another container must run in `oempro_system` or on the host.

### Laravel queue jobs are signed

The Laravel backend now signs every job it queues, and its queue workers refuse any job without a valid signature. The key is created on the first start of `oempro_system` in the new `oempro_system_secrets` Docker volume, which no other container mounts.

Jobs queued before the upgrade carry no signature. They are refused, moved to the failed jobs table and logged once each at WARNING ("Refused a queue job without a valid signature"), and `php artisan queue:retry` refuses them too. These are bounce-processing and incoming-webhook jobs, and the backlog is normally empty when the upgrade stops the workers. To be sure nothing is lost, check that the `oempro_system_jobs` table is empty before upgrading.

If the `oempro_system_secrets` volume is deleted (for example with `docker compose down -v`), a new key is created on the next start and any job still queued under the old key is refused the same way. No configuration change is needed. `QUEUE_SIGNING_KEY_PATH` in `system/.env` overrides the key location (default `/var/lib/octeth-system/queue-signing.key`).

### Outbound HTTPS requests fail on an untrusted certificate

v6.0.9 makes `OUTBOUND_TLS_VERIFY=enforce` the default: a webhook, integration or remote fetch to a server whose certificate cannot be verified fails instead of being sent again without verification. Before upgrading, check how many certificate failures your installation logged under `warn` since v6.0.8: the `oempro_outbound_tls_failures_total` metric on `/metrics` and the ERROR entries "TLS certificate verification failed" in `data/logs/errors-*.log`. Fix or replace the endpoints they name.

- No failures: the upgrade changes `OUTBOUND_TLS_VERIFY` from `warn` to `enforce` and lists it with the settings that change how the installation behaves. Without `--yes` it asks you to confirm.
- Any failure, or a record it cannot read: the installation stays on `warn`, and the upgrade prints the count and where to find the hosts. Set `enforce` yourself once the endpoints are fixed.
- Upgrading from v6.0.7 or earlier: the installation goes straight to `enforce`, with no `warn` period. Set `OUTBOUND_TLS_VERIFY=warn` before upgrading if you want one.

Upgrading from v6.0.8, `--dry-run` cannot show which applies, because the v6.0.8 upgrade command predates this rule: read the metric and the log as above. See [Outbound TLS Certificate Verification](./octeth-configuration.md#main-configuration-file-oempro-env).

### Signed license keys

Octeth now reads the signed license key from my.octeth.com and takes its edition, user account limit and subscriber limit from it. The key replaces the short `OCT-...` key in `LICENSE_KEY`, and the short key alone is no longer a license. Every upgrade prints the license state before it starts: valid with its limits, no valid key with the reason and the grace days left, or that the Community limits apply. **Set the license key within 30 days of upgrading to keep your plan's limits.** After 30 days without a valid key, the installation runs with the Community limits (one user account and 10,000 subscribers). Sending never stops, but new users and subscribers above those limits are refused. Copy the key for your domain from my.octeth.com and paste it when the upgrade asks, pass it with `--license-key-file` (see [Set the License Key](#set-the-license-key)), or paste it on the administrator area's Settings > License page. Email gateway webhook signatures do not change. See [Octeth Configuration](./octeth-configuration.md) for the details.

### Remove the files earlier releases retired

An upgrade copies the new release over your installation but does not delete files that a release removed, and from v6.0.0 to v6.0.8 most removed files were not listed for `upgrade:remove-retired-files` either. v6.0.9 lists them, so an installation that was upgraded from an earlier version still carries them until you run the command. Several are still reachable: the old `uc.php` unsubscribe confirmation page, the Google Postmaster OAuth and admin controllers, and the legacy admin SMS settings and payment reports controllers. After the upgrade, preview the list and then remove the files:

```bash
./cli/octeth.sh upgrade:remove-retired-files            # preview, removes nothing
./cli/octeth.sh upgrade:remove-retired-files --apply    # remove them
```

The command removes only the files on its list, never `data/`, `plugins/`, `templates/custom_*` or your configuration, and keeps a copy of every file it removes under `data/backups/`. If you edited a stock legacy template in place rather than copying it to a custom template, that edit is in the backup. A fresh installation has none of these files, so it has nothing to remove.

### The email gateway monitor now watches for missing MTA feedback

The upgrade adds five settings to `.oempro_env`: `EG_QUEUE_FEEDBACK_MONITOR_ENABLED=true`, `EG_QUEUE_FEEDBACK_WINDOW_MINUTES=60`, `EG_QUEUE_FEEDBACK_MIN_SENDS=500`, `EG_QUEUE_FEEDBACK_MIN_DELIVERED_RATIO=0.10` and `EG_QUEUE_FEEDBACK_BOUNCE_SILENCE_HOURS=6`. The values match the built-in defaults, so the upgrade does not ask about them.

With them, the Email Gateway Queue Monitor alerts when gateway sends continue but delivered or bounce events from your MTA stop arriving. The check only arms after Octeth has received such an event, so an install whose MTA never reports back does not start alerting after the upgrade. An install that has received delivered or bounce events in the last 31 days, or any bounce on the bounce webhook, is armed on the first monitor run in which gateway sends reach the send floor. If its feedback is already broken at that point, expect an alert (logged, and sent to `EG_QUEUE_MONITOR_WEBHOOK_URL` when set) on that run. That alert is the intended outcome.

To turn the check off, set `EG_QUEUE_FEEDBACK_MONITOR_ENABLED=false` in `.oempro_env`. It is read on every monitor run, so no restart is needed.

### Laravel storage is no longer world-writable

From v6.0.1, the upgrade, `permissions:fix` and a fresh installation no longer set `system/storage` and `system/bootstrap/cache` to mode `0777`. They now set owner `root`, group `www-data`, mode `2775` on directories and `0664` on files. The web server keeps write access through the `www-data` group, and other local accounts on the server can no longer write files that the application executes.

The upgrade applies this automatically. If the upgrade warned that it could not apply file permissions, or you change these permissions by hand later, run this once:

```bash
/opt/octeth/cli/octeth.sh permissions:fix
```

Then confirm that nothing in the two directories is world-writable. Run this from `/opt/octeth`. It prints nothing when the fix is in place:

```bash
find system/storage system/bootstrap/cache -perm -o+w
```

The `data/` directory changed in v6.0.2, see the next section.

### The data directory is no longer world-writable

From v6.0.2, the upgrade, `permissions:fix` and a fresh installation no longer set `data/` to mode `0777`. They now give it group `www-data`, set `data/` and the directories directly inside it to `2775`, set any other world-writable directory to `2775` and world-writable files to `0664`, and make the `.htaccess` web access guards inside it owned by `root` with mode `0644`, so the web server cannot rewrite them. Files with a stricter mode keep it, and the owner of everything in `data/` other than the guards is left as it was. `data/backups` keeps its modes, except that nothing in it stays world-writable. Log files and reports that Octeth creates are now `0664` instead of `0666`. The containers apply the same rules each time they start.

The web server and the background workers keep write access through the `www-data` group. Other local accounts on the server can no longer read or change logs, imports, exports, attachments or uploaded media.

The upgrade applies this automatically. If the upgrade warned that it could not apply file permissions, or you change these permissions by hand later, run this once:

```bash
/opt/octeth/cli/octeth.sh permissions:fix
```

Then confirm that nothing in `data/` is world-writable. Run this from `/opt/octeth`. It prints nothing when the fix is in place:

```bash
find data ! -type l -perm -o+w
```

If something outside Octeth writes into `data/`, give that process the `www-data` group instead of making the directory world-writable.

### The drag-and-drop builder in the new interface uses the integration settings

The new user interface no longer reads `UI_STRIPO_PLUGIN_ID` and `UI_STRIPO_SECRET_KEY` from `.oempro_env`. It uses the Stripo Plugin ID and Secret Key saved in the staff **Settings > Integrations** screen, the same credentials the legacy interface uses. See [Stripo.email](/v6.0.12/getting-started/octeth-configuration#stripo-email).

**Action required** only if you set `UI_STRIPO_PLUGIN_ID` and `UI_STRIPO_SECRET_KEY` in v6.0.0 and left the Integrations settings empty: enter the same Plugin ID and Secret Key in the staff **Settings > Integrations** screen. Until you do, the new interface shows the drag-and-drop builder as not configured. Custom HTML and Plain text keep working.

The leftover `UI_STRIPO_*` lines in an upgraded `.oempro_env` are ignored and can be deleted. `STRIPO_EMAIL_ID_SALT` is no longer used either.

**Image library.** The new interface now sends Stripo the same `emailId` as the legacy builder, so a user sees the same uploaded images in both interfaces, and `STRIPO_BASE_USERID` applies to both. Images uploaded in the new interface since v6.0.0 were stored under a different `emailId` and no longer appear in that user's image library. Emails and templates that already use them keep rendering, because Stripo stores absolute image URLs in the saved design.

**New API commands.** [`stripo.editor.get` and `stripo.auth`](/v6.0.12/api-reference/emails#get-stripo-editor-settings) (user authentication) were added. Both are additive and return no credential.

### An unparseable `.oempro_env` now stops Octeth

From v6.0.1, Octeth refuses to start when `.oempro_env` exists but cannot be parsed. Web requests show a "Configuration error" page with HTTP `500`, and CLI workers and cron scripts exit at start. The message names the file, line and key, never the value. Before v6.0.1, one malformed line made Octeth discard the whole file and run on built-in defaults (for example `MYSQL_HOST=localhost` and empty password salts) without stopping.

**Action required** only if `.oempro_env` has been edited by hand: before upgrading, check that every line is a comment, blank, or `KEY=VALUE`, and that values containing spaces are wrapped in quotes. After upgrading, you can check the file with:

```bash
/opt/octeth/cli/octeth.sh env:validate .oempro_env
```

The parser check in `env:validate` needs PHP on the host. Without it, the command checks only the `KEY=VALUE` format and says so.

The other five `.oempro_*_env` files do not stop Octeth. An unparseable one is logged and its settings are ignored until the line is fixed, as before. The `OEMPRO_USE_PHPDOTENV` setting has been removed. A leftover line in an upgraded `.oempro_env` is ignored and can be deleted. See [API Behavior Changes in v6.0.1](/v6.0.1/api-reference/behavior-changes#an-unparseable-oempro-env-now-stops-octeth-instead-of-running-on-defaults).

### The upgrade asks before turning on new settings

When the upgrade adds a setting that your `.oempro_env` does not have yet, it writes the value from the shipped example. Six of those settings switch something on: `ADMIN_API_ENFORCE_PRIVILEGES`, `ADMIN_UPDATE_REQUIRE_CURRENT_PASSWORD`, `SYSTEM_HEALTH_CHECK_AUTH_REQUIRED`, `ADMIN_API_ENFORCE_ALLOWED_IP` and `SYSTEM_INTERNAL_SIGNATURE_REQUIRED` (new in v5.9.6), and `USER_UPDATE_REQUIRE_CURRENT_PASSWORD` (new in v6.0.0). Each is added as `true`, while its code default is `false`. An installation upgrading straight from a version older than v5.9.6 gets all six. `UI_ENABLED` used to be on this list. It is removed in v6.0.2, see [The new user interface is always on](#the-new-user-interface-is-always-on).

From v6.0.1, the upgrade lists any of these it adds in a separate warning block, with the value it writes, what changes and how to keep it off. `--dry-run` shows the same block before anything is written.

In an interactive run without `--yes`, the upgrade then stops at the environment merge step, before any container restarts, and asks:

```text
  ▸ Continue with these values? (y/N):
```

- Type `y` to continue with the values shown.
- Any other answer pauses the upgrade. Edit `.oempro_env`, set any of the listed keys to the value you want, then press Enter to continue with the edited file, or press Ctrl+C to stop and roll back.

Without `--yes`, an upgrade whose input is not a terminal (a scheduled job, a CI pipeline, an AI agent, or a run with input piped in) cannot show you this prompt. If the upgrade would add any of these settings, it stops before Phase 2 and exits with code `3`, even when the earlier prompts were answered (including `yes | ./cli/octeth.sh upgrade ...`). The message lists each setting, the value it would be given and the env file it would be added to.

::: warning Unattended upgrades must pass --yes
A run without `--yes` whose input is not a terminal also exits with code `3` when input ends at a prompt asked before any service is stopped: "Proceed with upgrade?" or the active-campaign check. Nobody can answer, so the run is treated as non-interactive rather than cancelled. An explicit `n` (or an empty answer) at "Proceed with upgrade?" or "Continue anyway?" still cancels with exit code `0`. At the campaign pause question an empty answer means yes.

In every exit `3` case, no service is stopped, no application file is synced and no env file or database table is written. If the upgrade had already refreshed its own runner (`cli/`) from the new release, the new-settings message says so and names the backup of the previous `cli/` under `data/backups/cli.bak.<version>.<timestamp>/`. The next run uses the refreshed runner, which is the intended state.

Choose one of the remedies and run the same command again:

- Add `--yes` (alias `--non-interactive`) to accept the prompts and the listed values. `--yes` confirms the upgrade summary, pauses and later resumes the sending campaigns, and accepts the new settings.
- For new settings, add each one you want to keep off to the env file named next to it, as described below.

`--dry-run` in the same situation lists the settings, states that the real run would stop before Phase 2 with exit code `3`, and exits `0`.
:::

To keep a setting off without answering the prompt, add it to `.oempro_env` as `false` before upgrading, for example `ADMIN_API_ENFORCE_ALLOWED_IP=false`. The upgrade never changes a setting that is already there, and a setting you added is not listed. You can also change a value after the upgrade and run `/opt/octeth/cli/octeth.sh docker:up` to recreate the containers.

### Workers and cron stay stopped until the migrations finish

From v6.0.1, the upgrade holds cron and the supervisord workers from the moment it recreates the containers (step 7) until the database migrations are done. Before v6.0.1, the recreated containers started their workers and cron jobs straight away, so new code could run against the old database schema while the migrations were still running.

The hold is the file `data/.upgrade_in_progress`. The upgrade writes it before recreating the containers, and while it exists the containers start without cron and supervisord. The upgrade removes it in step 11, which then starts the workers and cron. A failed upgrade that rolls back, and an upgrade you stop with Ctrl+C, also remove it, so neither leaves the workers stopped. If the upgrade cannot write the file, it does not recreate the containers at all.

If an upgrade is killed outright (for example the server reboots or the process receives `SIGKILL`), the file can remain and the workers and cron stay stopped. `./cli/octeth.sh docker:up` warns when the file exists. If no upgrade is running, remove the file and recreate the containers:

```bash
rm /opt/octeth/data/.upgrade_in_progress
/opt/octeth/cli/octeth.sh docker:up
```

Held containers start their workers and cron within a few seconds of the file being removed, and `docker:up` brings the containers back on their normal startup configuration. An upgrade killed this way stopped part way, so read its log in `data/logs/` before relying on the installation.

### The Octeth containers move to a new image

v6.0.2 moves the five Octeth containers (`oempro_system`, `oempro`, `oempro_cron`, `oempro_supervisor` and the send engine, including the send engine in `docker-compose.mta.yml` for a dedicated MTA server) to the image `octeth/oempro:v6.0.2`. This image carries the fix for the critical PHP remote code execution vulnerability (CVE-2026-109618 and CVE-2026-109619), so an installation stays exposed until it runs this image. v6.0.1 moved the containers to `octeth/oempro:v6.0.1`, and installations before that ran `octeth/oempro:v5.7.4` (or an older tag). The image is built for both amd64 and arm64 servers, and it runs each container's startup script from the installed release.

The upgrade makes this change for you in step 6 and logs it as `octeth/oempro: v6.0.1 -> v6.0.2` (or `v5.7.4 -> v6.0.2` from an older release). It reads the tag from the release package rather than from the version number, so an installation that skips a release and upgrades straight to a later one still moves to the newest image.

The upgrade downloads the new image, so allow for that on a slow connection or a server with little free disk space.

If you edited `docker-compose.yml`:

- Only lines of the form `image: octeth/oempro:<tag>` change. Your resource limits, send engine replicas, volumes and other services are kept.
- If you pinned a different `octeth/oempro` tag on purpose, it is moved to `v6.0.2` too, and the log names the tag it replaced.
- If you set the image in `docker-compose.override.yml`, the upgrade does not edit that file and warns that it decides the tag. Change the tag there to `v6.0.2` yourself.
- If the release's tag cannot be read, or Docker Hub cannot be reached to confirm it, the upgrade keeps your current tag, warns, and continues. Once the server can reach Docker Hub, change the lines to `octeth/oempro:v6.0.2` and run `/opt/octeth/cli/octeth.sh docker:up`.

A failed upgrade restores your original `docker-compose.yml` from the backup it takes in step 3. With `--skip-backup` there is no such copy, so the old tag in the upgrade log is what to change the lines back to.

### The new user interface is always on

From v6.0.2 the new user interface cannot be turned off (issue #3494). Since user and user group management moved into it, an installation with the interface off could not manage accounts at all. The `UI_ENABLED` setting is removed.

If your `.oempro_env` has a `UI_ENABLED` line, `true` or `false`, the upgrade continues and prints one line during the environment merge (step 5):

```text
UI_ENABLED is no longer used and was removed from .oempro_env: the new user interface is always on, and oempro_ui and haproxy are recreated by this upgrade.
```

It deletes the line, and step 7 then recreates every container, `oempro_ui` and `haproxy` included, so the reverse proxy starts sending `/user/`, `/ui/` and `/livewire-` to the interface. A `--dry-run` run with the v6.0.2 runner lists the line under the environment merge preview. A failed upgrade that rolls back restores your original `.oempro_env`, line included.

**If your installation had `UI_ENABLED=false`:**

- After the upgrade, `/user/`, `/ui/` and `/livewire-` are served by the new interface and are reachable from the internet, like every other path on your app domain. The legacy admin area stays at `/app/admin/`. Every legacy user area page at `/app/user/` redirects to the new interface (v6.0.10), and its files are removed in v6.0.11.
- The AI assistant connector at `/mcp`, `/oauth/` and `/.well-known/oauth-` is on too. To keep it off, add `MCP_ENABLED=false` to `.oempro_env` before upgrading. The reverse proxy then answers 404 for those three paths. See [the configuration page](/v6.0.12/getting-started/octeth-configuration).
- The interface now runs fully booted (PHP 8.4, Apache, Laravel and its scheduler), so it uses more memory than the idle container did. Check the server against [Server Requirements](/v6.0.12/getting-started/server-requirements) before upgrading.

**The interface's setup steps now fail the upgrade.** The upgrade always waits for the interface's Composer install (step 8), creates its database when it is missing and runs its migrations (step 9), and builds its assets when the package lacks them (step 10). A timeout, a failed migration or a failed build stops the upgrade with the error and rolls it back, like any other failed step. Before v6.0.2 these only warned. Read `docker logs oempro_ui` for the cause. Once it is fixed, run the upgrade again, or finish by hand with `/opt/octeth/cli/octeth.sh ui:db-setup` (database and migrations) and `/opt/octeth/cli/octeth.sh ui:build` (assets).

### The legacy admin Users section is removed

User accounts are managed in the new interface's staff screens. The old `/app/admin/users/...` links redirect there, and a form posted to one of them is refused without changing anything. The payment history tab and the invoice editor are not carried over.

Plugins that added fields, tabs or actions to the old user page must use `Admin.User.PluginFields` and `Admin.User.PluginActions` instead. See [API Behavior Changes](/v6.0.2/api-reference/behavior-changes).

### The legacy admin User Groups section is removed

User groups are managed in the new interface at `/user/staff/user-groups`, and old `/app/admin/usergroups/` links forward there. A form posted to one of the old URLs is refused without changing anything.

The `usergroup.*` API commands are unchanged.

Plugins that registered `UserGroup.Update.FieldValidator` or `FormItem.AddTo.Admin.UserGroupLimitsForm` no longer have them called. See [API Behavior Changes](/v6.0.2/api-reference/behavior-changes).

### Outbound HTTPS requests verify certificates

Outbound HTTPS requests now check the server certificate. The upgrade adds `OUTBOUND_TLS_VERIFY=warn`: a request to a server with a self-signed, expired or otherwise untrusted certificate still goes through, and each failing endpoint is logged as an ERROR ("TLS certificate verification failed") and counted in the `oempro_outbound_tls_failures_total` metric. A later release changes the default to `enforce`, which fails those requests. Before then, check the log or the metric, and fix or replace the endpoints it names. See "Outbound TLS Certificate Verification" in [Octeth Configuration](/v6.0.12/getting-started/octeth-configuration).

## Post-Upgrade Verification

After the upgrade completes, verify everything is working:

**Check system health:**

```bash
/opt/octeth/cli/octeth.sh health:check
```

All services should show a green checkmark.

**Verify the new version:**

```bash
cat /opt/octeth/.oempro_env | grep PRODUCT_VERSION
```

**Log in to the admin dashboard** and check that you can access your campaigns, subscribers, and settings.

**Monitor logs** for the first few hours:

```bash
/opt/octeth/cli/octeth.sh logs:tail
```

## Review New Configuration

When the upgrade adds new environment keys, they are set to default values. Review these after upgrading and adjust as needed:

```bash
/opt/octeth/cli/octeth.sh env:search NEW_KEY_NAME
```

The upgrade summary lists all new keys that were added. Check the release notes for details on what each new setting controls.

### Migrating From the Old Configuration System

If you are upgrading from an older Octeth version that used a single `config.inc.php` file (with `define()` statements), use the `config:migrate` command to generate a migration report:

```bash
/opt/octeth/cli/octeth.sh config:migrate /path/to/old/config.inc.php
```

This compares your old configuration against the new modular system and tells you exactly which values to set in `.oempro_env` and which config files to update. See the [Octeth CLI Tool](./octeth-cli-tool#environment-and-configuration) documentation for full details.

## Manual Database Restore

If you need to restore the database from the upgrade backup:

```bash
# Stop backend services
/opt/octeth/cli/octeth.sh backend:stop

# Restore the database
docker exec -i oempro_mysql mysql -uoempro -p oempro < /opt/octeth/data/backups/upgrade_YYYYMMDD_HHMMSS/database.sql

# Restart backend services
/opt/octeth/cli/octeth.sh backend:start
```

Replace `YYYYMMDD_HHMMSS` with the actual timestamp from your backup directory.

## Restoring the Previous CLI

Each upgrade copies your existing `cli/` scripts to `data/backups/cli.bak.[version].[timestamp]/` before refreshing them from the release (step 1 above). To go back to the CLI you had before an upgrade attempt:

```bash
rsync -a --checksum --delete \
  /opt/octeth/data/backups/cli.bak.5.9.3.20260729_101500/ \
  /opt/octeth/cli/
```

Use the timestamped directory printed during the upgrade, or the newest `cli.bak.*` under `data/backups/`.

::: info
Setting `OCTETH_UPGRADE_SELF_UPDATED=1` in the environment makes the upgrade command skip the refresh and run with the CLI currently installed. This is a support and debugging escape hatch only — it is not needed for normal upgrades, and using it re-exposes an old installation to upgrade bugs that are already fixed in the target release.
:::

## Troubleshooting

### Upgrade Fails During Pre-Flight

**Problem:** The command exits before starting the upgrade.

**Solutions:**
1. Read the error message — it tells you exactly what's missing
2. Start any missing containers:
   ```bash
   /opt/octeth/cli/octeth.sh docker:up
   ```
3. Free up disk space if the space check fails
4. Verify the zip filename matches the pattern `oempro-rel-vX.Y.Z.zip`

### Composer Install Times Out

**Problem:** The upgrade hangs at "Waiting for composer install"

**Solutions:**
1. Check container logs for errors:
   ```bash
   docker logs oempro_app
   docker logs oempro_system
   docker logs oempro_ui
   ```
2. Verify the containers have internet access for downloading packages
3. Re-run the upgrade with `--debug` to see detailed output

### Database Migration Fails

**Problem:** Migrations report errors

**Solutions:**
1. Check the upgrade log file (path shown in the output) for the specific error
2. Verify MySQL is running and accessible:
   ```bash
   docker exec oempro_mysql mysqladmin ping -uoempro -p
   ```
3. If needed, restore from the backup and contact support with the error details

### New User Interface Migration or Build Fails

**Problem:** The upgrade stops with `New user interface migrations failed` or `Could not build the new user interface's assets`, then rolls back

From v6.0.2 the new user interface is always on, so these steps fail the upgrade instead of warning.

1. Read the interface container's log:
   ```bash
   docker logs oempro_ui 2>&1 | tail -50
   ```
2. A migration that cannot reach its database usually means the `oempro_ui` database was never created. Check that `MYSQL_ROOT_PASSWORD` is set in `.oempro_mysql_env`, because the upgrade uses it to create the database.
3. Fix the cause, then run the upgrade again. To finish by hand instead, run `/opt/octeth/cli/octeth.sh ui:db-setup` for the database and migrations, and `/opt/octeth/cli/octeth.sh ui:build` for the assets.

### Health Check Fails After Upgrade

**Problem:** Health check returns errors after the upgrade completes

**Solutions:**
1. Wait a few minutes — some services take time to fully start
2. Restart backend processes:
   ```bash
   /opt/octeth/cli/octeth.sh backend:restart
   ```
3. Check individual service status:
   ```bash
   /opt/octeth/cli/octeth.sh docker:status
   /opt/octeth/cli/octeth.sh backend:status
   ```
4. Review logs for specific error messages:
   ```bash
   /opt/octeth/cli/octeth.sh logs:tail
   ```

### Image Pull Fails

**Problem:** The upgrade stops with `Failed to pull Docker images` after `octeth/oempro: v6.0.1 -> v6.0.2`.

The upgrade rolls back and restores your `docker-compose.yml`. The usual cause is a server that cannot reach Docker Hub during the upgrade. Check with `docker pull octeth/oempro:v6.0.2`, then run the upgrade again.

### Image Rebuild Fails

**Problem:** The upgrade warns `Could not rebuild images for: ...` and the summary shows `Images: rebuild failed`

This is non-fatal. The upgrade completed on the images your server already had, which is how upgrades behaved before v6.0.1. The usual causes are a registry that could not be reached while pulling a base image, or a host that does not allow image builds (for example some nested container setups). The upgrade log in `data/logs/` holds the last lines of the build output.

Once the cause is fixed, run the command the warning printed from your installation directory, for example:

```bash
docker compose -f docker-compose.yml --env-file .oempro_env up -d --build oempro_ui haproxy
```

Until it succeeds, changes to those containers' startup scripts in this release do not take effect.

### Journey Builder Build Fails

**Problem:** The upgrade shows a warning about Journey Builder build failure

This is non-fatal. The release zip typically includes pre-built JavaScript assets. If the Journey Builder works in your browser after the upgrade, no action is needed. If it doesn't:

```bash
docker exec oempro_app bash -c "cd /var/www/html/templates/weefive/js/journey_builder && npm install && npm run build"
```

## Upgrade Best Practices

**Always preview first.** Run with `--dry-run` before performing the actual upgrade to see what will change.

**Schedule a maintenance window.** The upgrade stops email delivery while it runs. Plan for 5-15 minutes of downtime depending on your database size and server speed.

**Keep the backup.** The upgrade creates a backup at `data/backups/`. Don't delete it until you've verified the new version is stable.

**Review release notes.** Each version may introduce breaking changes or new configuration requirements. Read the [Upgrade Notes for your target version](/changelog) before upgrading.

**Test on staging first.** If you have a staging environment, upgrade it first to catch any issues before touching production.

## Getting Help

If you encounter issues during the upgrade:

1. **Check the upgrade log** at `data/logs/upgrade_[timestamp].log`
2. **Create a log snapshot:**
   ```bash
   /opt/octeth/cli/octeth.sh logs:snapshot
   ```
3. **Contact support** at support@octeth.com with:
   - Your current and target Octeth versions
   - The upgrade log file
   - Any error messages shown during the upgrade
