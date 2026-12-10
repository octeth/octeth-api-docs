---
layout: doc
---

# PowerMTA Setup <Badge type="tip" text="New in v6.0.11" />

This guide takes you from a licensed PowerMTA server to Octeth sending through it, with every delivery, deferral, bounce and spam complaint reported back to Octeth. You give PowerMTA an SMTP user and source for Octeth, virtual MTAs and DKIM keys for your sender domains, and an accounting file that a forwarder posts to Octeth. Then you add a PowerMTA delivery server in Octeth and, optionally, let Octeth read PowerMTA's management API.

PowerMTA's own User's Guide covers installation, licensing, traffic shaping and operations. This guide adds only what Octeth needs.

::: info About the configuration on this page
PowerMTA is commercial software, and no PowerMTA server was run for this guide. The PowerMTA directives on this page are the ones Octeth's setup panel and its `oempro:generate-dns-records` command print, plus directives documented in the PowerMTA User's Guide. What was verified is Octeth's side: accounting rows in the field order of the panel's `<acct-file>` block, one per record type and built from the User's Guide field tables, are read by Octeth's PowerMTA event reader as the right delivery, deferral, bounce and complaint events, and Octeth's management API reader was checked against sample `/status` and `/queues` answers in PowerMTA's XML and JSON formats.
:::

## How the Pieces Fit Together

1. Octeth's send engine connects to PowerMTA over SMTP, logs in with SMTP AUTH as Octeth's SMTP user, and hands over each message with two headers: `X-Virtual-MTA` (the delivery server's virtual MTA or pool) and `X-Job` (the sending user and campaign).
2. PowerMTA assigns the login to Octeth's source. With `process-x-virtual-mta yes` on that source it sends the message from the virtual MTA or pool the header names, and with `process-x-job yes` it records the `X-Job` value as the accounting `jobId`. It signs the message with DKIM and keeps Octeth's return path as the envelope sender.
3. PowerMTA writes a record for every delivery, deferral and bounce to an accounting file.
4. Bounce messages that arrive later and spam complaint reports go to the bounce domain. When its MX points at PowerMTA, PowerMTA writes them to the same accounting file as remote bounce (`rb`) and feedback loop (`f`) records.
5. A forwarder reads the accounting file and posts each record to Octeth's event URL, signed with the `X-Octeth-Signature` header.
6. Octeth matches every record to its message through the envelope sender (the `orig` field), which carries a signed token for the campaign or autoresponder, list and contact, or the email gateway message.
7. Optionally, Octeth reads PowerMTA's management API every minute and shows the queue and any virtual MTA with problems on the delivery server.

## Before You Start

You need:

- A **licensed PowerMTA server**, separate from the Octeth server. Octeth's HAProxy container already publishes port 25 on the Octeth server, and PowerMTA needs port 25 of its own. The examples below use `pmta.example.com` at `203.0.113.20` for PowerMTA, `octeth.example.com` for Octeth, and `203.0.113.10` for the address Octeth connects from.
- A **sending hostname** for each sending IP, with a reverse DNS (PTR) record that returns a hostname with a matching A record.
- A **bounce domain**, such as `m1.example.com`. It is the **Mail From Domain** of the delivery server in Octeth, so it is the domain of every return path. It needs an SPF record that allows the sending IPs, and an MX record that decides where bounce messages and complaint reports go, see [Step 7](#step-7-bounce-messages-and-complaint-reports).
- **DNS access** for each sender domain, to publish DKIM keys.
- **Network access**: the PowerMTA SMTP port Octeth uses open from the Octeth server (or every server that runs Octeth's send engine), HTTPS from the PowerMTA server to Octeth for the forwarder, and, for monitoring, PowerMTA's management port open to Octeth's address only.
- **[Vector](https://vector.dev/) 0.36 or later** on the PowerMTA server, to forward the accounting records. Octeth prints its configuration, see [Step 6](#step-6-forward-the-accounting-records-to-octeth).
- Octeth's **Admin API key**, to fetch the bounce and relay domain files.

## Step 1: Generate the Configuration for Your Sender Domains

Octeth's `oempro:generate-dns-records` command prints the DNS records of a sender domain and the PowerMTA directives that go with them. Run it in the `oempro_system` container, with `--vmta-routing` so the source it prints reads `X-Virtual-MTA`:

```bash
docker exec -it oempro_system php /var/www/html/system/artisan oempro:generate-dns-records \
  --mta=powermta --vmta-routing --domain=example.com
```

The command asks for the Octeth server's IP address and domain name, the DMARC report address, the SPF directives to allow and the sending IP of each domain. It then prints, for each domain:

- the DNS records: the bounce domain `m1.example.com` with its A, MX and SPF records, the DKIM key at `key1._domainkey.m1.example.com`, a DMARC record, the tracking domain `track.m1.example.com` and the sending hostname of the IP,
- a `domain-key` directive and the DKIM private and public keys, see [Step 4](#step-4-dkim-signing),
- an `<smtp-user>` and a `<source>` block, see [Step 2](#step-2-the-smtp-user-and-source-for-octeth),
- a `<virtual-mta>` block, see [Step 3](#step-3-virtual-mtas-and-pools),
- the accounting block of [Step 5](#step-5-the-accounting-file).

Put the PowerMTA directives in `/etc/pmta/config`, or in a file it includes. The command also prints SQL that inserts a generic SMTP delivery server. Do not run it: add the delivery server in the staff area as [Step 8](#step-8-add-the-delivery-server-in-octeth) shows, so it gets the PowerMTA type.

::: warning Keep the generated SMTP users for Octeth
With `--vmta-routing`, anyone who logs in as a generated `smtp-user` can choose any virtual MTA or pool on the PowerMTA host with an `X-Virtual-MTA` header, including the IP addresses other customers send from. Use these credentials only for Octeth's own delivery server and never give them to users or third parties. The command prints this warning, and the source block it prints carries it as a comment. If someone needs direct SMTP relay, give them a separate `<smtp-user>` whose source has `process-x-virtual-mta no`.
:::

## Step 2: The SMTP User and Source for Octeth

Octeth logs in to PowerMTA as an SMTP user, and PowerMTA applies that user's source to every message Octeth sends. This is the block the command prints, with `process-x-job yes` added:

```
#---------------- SMTP Account & Source For example.com
<smtp-user m1_example_com_smtp>
        password "generated-password"
        source m1_example_com_source
</smtp-user>

<source m1_example_com_source>
        smtp-service yes
        always-allow-relaying yes
        allow-auth true
        require-auth yes
        # WARNING: process-x-virtual-mta yes lets anyone who logs in as this smtp-user choose any virtual MTA or pool on this host.
        # Use this smtp-user only for Octeth's own delivery server. Never give it to users or third parties.
        process-x-virtual-mta yes
        process-x-job yes
        #remove-header return-path
        default-virtual-mta m1_example_com_vmta
        log-connections no
        log-commands no
        log-data no
</source>
```

What the settings do:

- **`require-auth yes`.** Only a client that logged in may send through this source. The user name and password are the ones you enter on the delivery server in Octeth.
- **`process-x-virtual-mta yes`.** PowerMTA sends the message from the virtual MTA or pool named in `X-Virtual-MTA`, which Octeth fills from the delivery server's **Virtual MTA or pool** field. Without it PowerMTA ignores the header and uses `default-virtual-mta`.
- **`process-x-job yes`.** PowerMTA records the `X-Job` value as the accounting `jobId`, so each accounting record names the user and campaign. Without it `jobId` stays empty. Octeth does not need `jobId` to apply a record, but it lets you find a campaign's records in PowerMTA.
- **`default-virtual-mta`.** The virtual MTA used when the delivery server's **Virtual MTA or pool** is empty.

Set `process-x-virtual-mta yes` and `process-x-job yes` on Octeth's source only. Octeth removes any `X-Virtual-MTA` or `X-Job` header a sender adds to a message, on every delivery server type, before it adds its own, so a sender cannot pick a virtual MTA through Octeth. That protection covers only mail Octeth sends. Anyone who logs in to PowerMTA directly with this `smtp-user` bypasses Octeth and can pick any virtual MTA or pool on the host, so use the generated credentials only for Octeth's own delivery server and never give them to users or third parties. The one exception is an `X-Virtual-MTA` or `X-Job` header an administrator sets in the system-wide email headers under Settings: Octeth keeps it, and on a PowerMTA server it replaces the generated value, see [the behavior change note](../../api-reference/behavior-changes#custom-x-virtual-mta-and-x-job-headers-are-removed-from-outgoing-mail).

Keep the envelope sender Octeth sends. Leave `remove-header return-path` commented out and do not rewrite the MAIL FROM address: Octeth attributes every bounce and complaint through it.

## Step 3: Virtual MTAs and Pools

The command prints one `<virtual-mta>` per sender domain, with its sending IP and hostname and per-domain delivery rates. Its last line binds the virtual MTA to the IP:

```
<virtual-mta m1_example_com_vmta>
    max-smtp-out 100
    ...
    smtp-source-host 203.0.113.20 s20-113.m1.example.com
</virtual-mta>
```

To send through several IPs, group virtual MTAs in a pool with PowerMTA's `<virtual-mta-pool>` directive:

```
<virtual-mta-pool vmta-pool-a>
    virtual-mta m1_example_com_vmta
    virtual-mta m2_example_com_vmta
</virtual-mta-pool>
```

The **Virtual MTA or pool** field of a delivery server in Octeth takes the name of a virtual MTA or a pool, such as `vmta-pool-a`, up to 64 letters, digits, dots, hyphens and underscores. To send different user groups through different IPs, add one delivery server per virtual MTA or pool in Octeth, each with its own value, and assign them to different user groups. All of them can log in as the same SMTP user.

Delivery rates, backoff and retry settings per receiving domain are PowerMTA settings Octeth does not depend on. See the PowerMTA User's Guide.

## Step 4: DKIM Signing

Octeth does not sign messages with DKIM itself, so PowerMTA signs them. For each sender domain the command prints:

- a private key, to save on the PowerMTA server as `/etc/pmta/conf.d/dkim-custom/dkim_key_<timestamp>.pem` (the command names the file),
- the `domain-key` directive that loads it, for example `domain-key key1,m1.example.com,/etc/pmta/conf.d/dkim-custom/dkim_key_1796703012.pem`,
- a `dkim-identity @m1.example.com` line inside the virtual MTA's `<domain *>` block, so the signature uses the bounce domain,
- the TXT record to publish at `key1._domainkey.m1.example.com`.

Each run generates a new key pair and a new file name, so a later run never overwrites the key of a domain set up earlier. See [SPF, DKIM, and DMARC](./spf-dkim-dmarc) for how the DKIM domain and the From domain line up for DMARC.

## Step 5: The Accounting File

Octeth reads PowerMTA's accounting records. Add this block to `/etc/pmta/config` exactly as the PowerMTA delivery server's setup panel in Octeth shows it under **Accounting directives**, then run `pmta reload`:

```
# PowerMTA accounting for Octeth's event pipeline (/system/mta_events/pmta).
# Add it to /etc/pmta/config and run: pmta reload
<acct-file /var/log/pmta/octeth-acct.csv>
    move-interval 1h
    max-size 250M
    delete-after 8d
    records d, b, t, rb, f
    record-fields d timeLogged,orig,rcpt,dsnStatus,dsnDiag,jobId,vmta,header_X-Octeth-Token
    record-fields b timeLogged,orig,rcpt,bounceCat,dsnStatus,dsnDiag,jobId,vmta,header_X-Octeth-Token
    record-fields t timeLogged,orig,rcpt,bounceCat,dsnStatus,dsnDiag,jobId,vmta,header_X-Octeth-Token
    record-fields rb timeLogged,orig,rcpt,bounceCat,dsnStatus,dsnDiag,jobId,vmta
    record-fields f timeLogged,orig,rcpt,header_X-Octeth-Token
    world-readable yes
</acct-file>
```

`oempro:generate-dns-records` prints the same block. Each line of the file is one record, and its first column is the record type:

| Record | What it means | Octeth event |
|---|---|---|
| `d` | The receiving server accepted the message. | Delivered |
| `t` | A temporary failure. PowerMTA retries. | Deferred |
| `b` | The message bounced: the receiving server refused it, or PowerMTA gave up. | Bounced |
| `rb` | A bounce message that arrived after the receiving server had accepted the message. | Bounced |
| `f` | A feedback loop (complaint) report. | Complained |

PowerMTA writes `rb` records only when it has a `<bounce-processor>`, and `f` records only when it has a `<feedback-loop-processor>`, see [Step 7](#step-7-bounce-messages-and-complaint-reports). Octeth also reads `tq` records as deferrals, but they describe a whole queue and name no recipient, so the block does not write them.

Octeth decides whether a bounce is hard from the enhanced status code in `dsnStatus` or `dsnDiag`, and uses PowerMTA's `bounceCat` only when the code does not say. See [MTA Event Endpoint](./bounce-processing#mta-event-endpoint) for the rules.

## Step 6: Forward the Accounting Records to Octeth <Badge type="tip" text="Vector configuration new in v6.0.11" />

Vector on the PowerMTA server reads `/var/log/pmta/octeth-acct.csv` and posts the records to Octeth's PowerMTA event URL:

```
POST https://octeth.example.com/system/mta_events/pmta
```

The delivery server's setup panel in Octeth shows this URL as **Event URL**, and below it, under **Vector forwarder**, a complete Vector configuration for this install. The same configuration, with `octeth.example.com` as the host, ships as `_dockerfiles/examples/vector-powermta.yaml` in the Octeth package.

1. **Install Vector** on the PowerMTA server from its [package repository](https://vector.dev/docs/setup/installation/package-managers/). The package runs Vector as a service that reads `/etc/vector/vector.yaml`.
2. **Save the configuration.** Copy the **Vector forwarder** block from the setup panel to `/etc/vector/vector.yaml`, replacing the sample the package installed.
3. **Set the signature.** Go to **Deliverability** > **Bounce processing** in the staff area, open the **Webhooks** tab and reveal **Signature (X-Octeth-Signature header)**. Every reveal is recorded in the staff audit log. The value is `BOUNCE_WEBHOOK_SECRET` in Octeth's `.oempro_env`. Add it to Vector's environment file, `/etc/default/vector`, and keep that file readable by root only:

   ```bash
   OCTETH_SIGNATURE=your-signature
   ```

   The configuration reads the header value from `OCTETH_SIGNATURE`, so the secret is never written into `vector.yaml`. Vector refuses to start when the variable is empty.
4. **Start Vector**: `systemctl restart vector`, then `journalctl -u vector -f` to follow it.

What the configuration does:

- **Reads the accounting file and its moved copies.** PowerMTA moves the file aside every hour or at 250 MB and deletes old files after eight days (`move-interval`, `max-size` and `delete-after`). The configuration follows `/var/log/pmta/octeth-acct*.csv` and tracks each file by inode, so a moved file is finished and the new one is picked up. Its position is kept in `/var/lib/vector`, so a restart does not post records again. On its first start it reads the files from the beginning. If another forwarder already posted the records of this file, set `read_from: end` before the first start, or every record it already posted is applied again.
- **Names each record's fields.** The accounting file mixes record types with different field lists, so each line is named by the `record-fields` line of its type in [Step 5](#step-5-the-accounting-file). Header rows and record types Octeth does not read are dropped. If you change the accounting block, copy the Vector configuration from the panel again.
- **Posts batches.** Up to 500 records per request, as a JSON array with `Content-Type: application/json` and the `X-Octeth-Signature` header. Octeth accepts up to `BOUNCE_WEBHOOK_FLUENTD_MAX_EVENTS` records per request (default 1000). If you lowered that setting below 500, lower `max_events` to match, or Octeth refuses each full batch with HTTP 413. Use the `https://` URL: the signature travels in a header of every request.
- **Retries until Octeth accepts them.** Octeth answers HTTP 200 once every record is queued and HTTP 503 when it could not queue them. Vector retries a 5xx answer or a timeout and buffers records on disk meanwhile. The file position moves on only after Octeth accepted the batch. Posting a record again is safe: Octeth applies each event once.

If you run another log shipper instead, it must do the same: name the fields per record type, with the first column as `type`, and post one JSON object, or several as a JSON array, with the signature header. For example:

```json
{
  "type": "d",
  "timeLogged": "2026-12-01 10:00:00+0000",
  "orig": "bounce-b2-…@m1.example.com",
  "rcpt": "user@example.net",
  "dsnStatus": "2.0.0 (success)",
  "dsnDiag": "smtp;250 2.0.0 OK",
  "jobId": "u12-c345",
  "vmta": "vmta-pool-a",
  "header_X-Octeth-Token": ""
}
```

Leave the field names exactly as PowerMTA writes them: Octeth reads `type`, `orig`, `rcpt`, `bounceCat`, `dsnStatus`, `dsnDiag` and `timeLogged`, and keeps `jobId` and `vmta` with the event. Do not retry a 401 (wrong signature), 400 (the body is not JSON) or 413 without fixing the cause.

::: warning Run one forwarder
Installs set up before v6.0.11 may run a Logstash pipeline that posts PowerMTA bounces to `/system/bounce_webhook?type=pmta`, or a shipper that posts `f` records to the `process_pmta_log_file` API command. Each route applies what it receives, so running one of them next to this forwarder counts every bounce or complaint twice. Stop the old route when the forwarder starts. The Logstash pipeline also reports bounces only, without deliveries, deferrals or complaints. See [PowerMTA Integration](./bounce-processing#powermta-integration). From v6.0.11 these routes log a deprecation warning in Octeth's log, at most once an hour each, until they stop receiving records.
:::

## Step 7: Bounce Messages and Complaint Reports

A bounce message that arrives after delivery, and a spam complaint report, go to the bounce domain (`m1.example.com`). Choose one route for each bounce domain:

- **PowerMTA receives them.** Point the bounce domain's MX at the PowerMTA server. PowerMTA logs bounce messages as `rb` records and complaint reports as `f` records, and the forwarder posts them to Octeth. This is the route the rest of this step sets up.
- **Octeth receives them.** The DNS records `oempro:generate-dns-records` prints point the MX at the Octeth server, whose bounce mailbox processes bounce messages itself, see [Bounce Processing](./bounce-processing). Complaint reports then go to Octeth's **FBL Incoming Email Address**, see [Complaint Processing](./complaint-processing#powermta-integration). PowerMTA writes no `rb` or `f` records, and you can skip the rest of this step.

Do not use both for the same domain: a report processed twice is counted twice.

For the PowerMTA route, PowerMTA must accept mail for Octeth's return-path domains and process it as bounces. Octeth's `sender.domains` API prints both parts from the enabled sender domains: a `<bounce-processor>` block that lists each return-path domain, and a `relay-domain` line for each. Fetch them on a schedule with these commands, which the setup panel shows under **Bounce and relay domains**, and run `pmta reload` after each fetch that changed a file:

```
# Fetch Octeth's return-path domains on a schedule, then run: pmta reload
curl -fsS -X POST https://octeth.example.com/api/v1/sender.domains \
  -H "Content-Type: application/json" \
  -d '{"AdminAPIKey": "<admin API key>", "DomainsResponseFormat": "powermta-bounce-domains"}' \
  -o /etc/pmta/octeth-bounce-domains.conf

curl -fsS -X POST https://octeth.example.com/api/v1/sender.domains \
  -H "Content-Type: application/json" \
  -d '{"AdminAPIKey": "<admin API key>", "DomainsResponseFormat": "powermta-relay-domains"}' \
  -o /etc/pmta/octeth-relay-domains.conf

# In /etc/pmta/config, at the top level:
include /etc/pmta/octeth-bounce-domains.conf
include /etc/pmta/octeth-relay-domains.conf
```

Replace `<admin API key>` with Octeth's Admin API key, and keep the key in a file only root can read rather than in a crontab line on a shared host. The bounce domains file holds the whole block, because PowerMTA does not support `include` inside `<bounce-processor>`:

```
<bounce-processor>
  <address-list>
      domain m1.example.com
  </address-list>
</bounce-processor>
```

The relay domains file lists return-path domains only, never sender domains, so the fetch cannot open PowerMTA to relaying for a sender domain. Both files list enabled sender domains only. If the delivery server's **Mail From Domain** is not the return-path domain of an enabled sender domain, it is not in these files: write the `<bounce-processor>` block and `relay-domain` line for it yourself, in the same shape, instead of fetching them. See [Get All Sender Domains for MTA Configuration](../../api-reference/emailgateway#get-all-sender-domains-for-mta-configuration) for the formats.

For complaints, set up PowerMTA's `<feedback-loop-processor>` for an address on the bounce domain, such as `fbl@m1.example.com`, as the PowerMTA User's Guide describes, and register that address with the feedback loop programs of the mailbox providers you send to, see [Registering for Feedback Loops](./complaint-processing#registering-for-feedback-loops).

Octeth applies a remote bounce or a complaint only when the return path it names carries a valid Octeth signature, so a forged report cannot bounce or suppress your contacts. A complaint suppresses the address only for the account that sent the message.

## Step 8: Add the Delivery Server in Octeth

1. In Octeth's staff area, go to **Settings** > **Delivery servers** and create a delivery server, or edit an existing one.
2. Fill in the connection, see [Delivery Method Settings](./email-sending#delivery-method-settings):

| Field | Value |
|---|---|
| **SMTP host** | `pmta.example.com` |
| **Port** | The port of PowerMTA's SMTP listener for Octeth |
| **Encryption** | **TLS (STARTTLS)** when the listener offers it. Use **None** only over a private network |
| **Authentication** | On |
| **Username** | The `<smtp-user>` name, such as `m1_example_com_smtp` |
| **Password** | The `password` of that `<smtp-user>` |
| **MTA type** | **PowerMTA** |
| **Virtual MTA or pool** | Optional. A virtual MTA or pool name, such as `vmta-pool-a`, sent as `X-Virtual-MTA`. Leave it empty to use the source's `default-virtual-mta` |

3. On the **Domains** tab, set **Mail From Domain** to the bounce domain, such as `m1.example.com`. The link and open tracking domains stay as for any delivery server, see [Domain Settings](./email-sending#domain-settings).
4. With MTA type **PowerMTA**, the form shows the setup panel under the connection fields: the **Event URL**, the **Authentication header**, the **Accounting directives**, the **Bounce and relay domains** commands and a checklist. They are the values of Steps 2 and 5 to 7.
5. Save, then [test the delivery server](./email-sending#testing-a-delivery-server).
6. Assign the server to the user groups that should send through PowerMTA, see [Delivery Server Assignment](./email-sending#delivery-server-assignment).

With MTA type **PowerMTA**, Octeth adds these headers to every message it sends through the server:

| Header | Value |
|---|---|
| `X-Virtual-MTA` | The **Virtual MTA or pool** field, when set |
| `X-Job` | `u` and the user ID, a hyphen, then the send: `c` and the campaign ID, `a` and the autoresponder ID, `j` and the journey ID, or `g` and the user ID for an email gateway message. For example `u12-c345` |

The same settings are available through the API, see [PowerMTA delivery servers](../../api-reference/deliveryservers#powermta-delivery-servers).

## Step 9: Monitor PowerMTA Through Its Management API

This step is optional. Octeth can read PowerMTA's management API (its web monitor) every minute and show whether PowerMTA answered, how many recipients are queued, and which virtual MTAs have a paused queue, a queue in backoff or a delivery error. The reads are for staff only: they never mark the delivery server down or up.

1. Let Octeth in. PowerMTA answers the management API only from the addresses its `http-access` directive allows. Add the address Octeth connects from with `monitor` access, which is read-only, then restart the `pmtahttp` service:

   ```
   http-mgmt-port 8080
   http-access 203.0.113.10 monitor     # Octeth's address
   http-access 127.0.0.1 admin
   ```

   Never use `http-access 0/0`. Keep the management port closed to the internet with a firewall rule that allows only Octeth's address, or reach it over a private network or VPN. When Octeth runs behind NAT, allow the public address it leaves from.

2. Edit the delivery server in Octeth and open the **PowerMTA monitoring** tab, which only PowerMTA servers have.
3. Set **Management API URL** to the web monitor's address: `http` or `https`, the host and the `http-mgmt-port`, for example `http://10.0.0.5:8080`. Fill in **Username** and **Password** only if the management API asks for them. Octeth sends them with HTTP Basic authentication and stores the password encrypted. If you change the URL to another host, port or scheme without entering the password again, the stored password is cleared, so it is never sent to an address it was not entered for.
4. Save. Within a minute the tab shows the **Last read**: whether the management API answered, the queued recipients and the PowerMTA version, and a table of the virtual MTAs with errors or paused queues. The **Delivery servers** list shows a **PowerMTA** pill under the server's status: **Reachable**, **Unreachable** with the reason, or **Not read yet**.

Octeth reads `/status?format=xml` and `/queues?format=xml`, and keeps each read for one hour. The same data is in the `PowerMta` field of the `admin.deliveryservers.health.get` API command, see [PowerMTA management API](../../api-reference/deliveryservers#powermta-management-api).

## Convert an Existing SMTP Delivery Server

If Octeth already sends through PowerMTA with a delivery server of MTA type **Generic SMTP**, switch it to the PowerMTA type.

Octeth checks which software each generic SMTP delivery server runs. Its health check connects to each server once, and again every week, and reads the SMTP greeting and EHLO reply without logging in or sending mail. **Send test and check DNS** on the server's Verification section reads them too. When the greeting names PowerMTA, or the EHLO reply lists PowerMTA's `XMRG` or `XDFN` extensions, the **Delivery servers** list and the server's Edit page show **This server identifies as PowerMTA** with a **Switch to PowerMTA** button.

The switch changes only the server's MTA type, with an empty **Virtual MTA or pool**. Every message then carries an `X-Job` header for PowerMTA's accounting and no `X-Virtual-MTA` header, so PowerMTA keeps sending from the source's `default-virtual-mta` and needs no configuration change. Nothing changes until you switch.

A PowerMTA that hides both its name and those extensions is not detected. Choose **PowerMTA** as the **MTA type** on the server's Connection tab instead.

After the switch, the server's setup panel shows the event URL and directives. To move from a Logstash pipeline to the event URL, add the accounting block of [Step 5](#step-5-the-accounting-file), start the forwarder of [Step 6](#step-6-forward-the-accounting-records-to-octeth), and stop Logstash at the same time.

## Check It Works

Send a campaign to a small test list with an address you can read, then check each part of the loop.

**Octeth accepts the forwarder's requests.** From the PowerMTA server, post an empty batch with the signature:

```bash
curl -sS -X POST https://octeth.example.com/system/mta_events/pmta \
  -H "Content-Type: application/json" \
  -H "X-Octeth-Signature: your-signature" \
  -d '[]'
```

The answer is `{"StatusCode":250,"StatusMsg":"Received 0 records, queued 0 events."}`. HTTP 401 means the signature is wrong.

**Vector is posting.** `journalctl -u vector` shows no `http` sink errors after the first records are written. An error with `status=401` means the signature in `/etc/default/vector` is wrong.

**The message went out with Octeth's return path.** Open the received message's source. Its `Return-Path` starts with `bounce-` on the bounce domain, and it carries a `DKIM-Signature`.

**PowerMTA recorded the campaign and the virtual MTA.** Follow the accounting file while you send:

```bash
tail -f /var/log/pmta/octeth-acct.csv
```

A `d` record for campaign 345 of user 12, sent through a delivery server with **Virtual MTA or pool** `vmta-pool-a`, has `u12-c345` in the `jobId` column and the virtual MTA that sent it in the `vmta` column. An empty `jobId` means the source lacks `process-x-job yes`. A `vmta` that is the source's `default-virtual-mta` although the delivery server names a pool means the source lacks `process-x-virtual-mta yes`.

**Octeth applied the records.** The campaign report counts the delivery. Then send to an address that does not exist at a domain you control. Shortly after the bounce, the contact shows as hard bounced and the address is on the suppression list with the source **Hard Bounced**. A complaint about a test message puts the address on the account's suppression list with the source **SPAM complaint**.

**Monitoring works.** If you set up [Step 9](#step-9-monitor-powermta-through-its-management-api), the delivery server list shows **PowerMTA: Reachable** under the server's status.

## Troubleshooting

### Vector does not start

- **`Non-empty environment variable required in config. name = "OCTETH_SIGNATURE"`.** The signature is missing from `/etc/default/vector`, or the service does not read that file. Add it and restart Vector.
- **Permission denied on the accounting file.** Vector runs as the `vector` user. The accounting block sets `world-readable yes`, so check that it is in `/etc/pmta/config` and that PowerMTA was reloaded.

### Octeth refuses the forwarder's requests

- **HTTP 401.** The `X-Octeth-Signature` value does not match `BOUNCE_WEBHOOK_SECRET`, or it carries extra characters. Copy it again from the **Bounce processing** screen. Octeth counts each refused request in its bounce webhook health check and in `octeth_bounce_webhook_rejected_total`.
- **HTTP 400.** The body is not a JSON object or an array of objects. Check that the forwarder sends JSON, not the raw CSV line.
- **HTTP 413.** The request holds more than `BOUNCE_WEBHOOK_FLUENTD_MAX_EVENTS` records. Lower the forwarder's batch size.
- **HTTP 503.** Octeth could not queue the records, usually because RabbitMQ is down. Retry later.
- **No connection.** The PowerMTA server cannot reach `octeth.example.com` on port 443, or the certificate is not valid for that name.

### Octeth accepts the records but nothing changes

Octeth queues the records and applies them with the `oempro_mta_events_processor` worker. Check that it runs:

```bash
docker exec oempro_supervisor supervisorctl status oempro_mta_events_processor:*
```

A record is applied only when its `orig` is a return path Octeth wrote, with a valid signature. If none is applied, check that the forwarder keeps the `orig` field, that nothing in the PowerMTA configuration rewrites the envelope sender, and that the delivery server's **Mail From Domain** is the bounce domain. Records Octeth could not read or apply are kept in the `mta.events.normalized.dlq` RabbitMQ queue for inspection.

### Mail leaves from the wrong virtual MTA

The `vmta` column of the accounting file shows which virtual MTA sent each message.

- **Always the default virtual MTA.** The source Octeth's SMTP user maps to lacks `process-x-virtual-mta yes`, or Octeth logs in as another `<smtp-user>` whose source lacks it. Check the delivery server's **Username**.
- **A different name than the delivery server's.** An administrator set an `X-Virtual-MTA` header in the system-wide email headers under Settings. On a PowerMTA server it replaces the delivery server's value.
- **The header is missing.** Check that the delivery server's **MTA type** is **PowerMTA** and that **Virtual MTA or pool** is set and matches a `<virtual-mta>` or `<virtual-mta-pool>` name in PowerMTA exactly. On a **Generic SMTP** server Octeth adds neither header.

### Bounces or complaints are counted twice

Two routes deliver the same reports. Look for a Logstash pipeline that still posts to `/system/bounce_webhook?type=pmta`, a shipper that still posts `f` records to `process_pmta_log_file`, or two forwarders reading the same accounting file. Keep one.

### Remote bounces or complaints never arrive

PowerMTA writes `rb` and `f` records only for mail it receives. Check that the bounce domain's MX points at PowerMTA, that port 25 is open from the internet, that `/etc/pmta/config` includes both fetched files, that the bounce domain is listed in them, and that the `<feedback-loop-processor>` is set up for the address you registered with the feedback loop programs.

### The PowerMTA monitoring tab shows Unreachable

- **PowerMTA refused Octeth's address (HTTP 403).** Add Octeth's address to `http-access` with `monitor` access and restart `pmtahttp`.
- **PowerMTA refused the username or password (HTTP 401).** Correct the **Username** and **Password** on the PowerMTA monitoring tab.
- **A timeout or a refused connection.** Octeth waits 3 seconds to connect and 5 seconds for an answer. Check the firewall and the port in **Management API URL**.

## Related Features

- [Bounce Processing](./bounce-processing) explains how Octeth classifies and applies bounces, and the legacy Logstash route for PowerMTA.
- [Complaint Processing](./complaint-processing) covers what happens when a recipient reports spam.
- [Email Sending](./email-sending) covers delivery servers and user group assignment.
- [SPF, DKIM, and DMARC](./spf-dkim-dmarc) covers the DNS records of your sender domains.
- [KumoMTA Setup](./kumomta) and [GreenArrow Engine Setup](./greenarrow) are the same guide for KumoMTA and GreenArrow Engine.
