---
layout: doc
---

# GreenArrow Engine Setup <Badge type="tip" text="New in v6.0.11" />

This guide takes you from an empty server to Octeth sending through GreenArrow Engine, with every delivery, bounce and spam complaint reported back to Octeth. You run GreenArrow in Docker, create a Mail Class for Octeth's mail, set up the bounce and complaint mailboxes, point GreenArrow's Event Notification System at Octeth, and add a GreenArrow delivery server in Octeth.

GreenArrow publishes its own [Docker guide](https://www.greenarrowemail.com/docs/greenarrow-engine/Getting-Started/Docker/). This guide follows it and adds only what Octeth needs. The configuration snippets from GreenArrow are quoted with GreenArrow's permission.

::: info Tested version
Every configuration block on this page was checked against GreenArrow Engine **4.384.0** (`greenarrowemail/greenarrow:4.384.0`) with Octeth v6.0.11. A message sent through it had its `X-GreenArrow-*` headers removed before delivery, and its delivery, hard bounce and spam complaint reached Octeth and were applied to the right contact.
:::

## How the Pieces Fit Together

1. Octeth's send engine connects to GreenArrow over SMTP and hands over each message with a few `X-GreenArrow-*` headers. They select the Mail Class and the sending IP, and carry a signed token that identifies the campaign, list and contact.
2. GreenArrow delivers the message. It removes every `X-GreenArrow-*` header first and writes its own Return-Path, which points at GreenArrow's bounce mailbox.
3. Bounces and spam complaints come back to GreenArrow's mailboxes, not to Octeth.
4. GreenArrow posts each delivery, bounce and complaint as a JSON event to Octeth. The event carries the signed token back, so Octeth applies it to the message it belongs to.

For mail sent through GreenArrow, step 4 is Octeth's only source of bounces and complaints. Octeth's own bounce domain and POP3 bounce mailbox never see them.

## Before You Start

You need:

- A **GreenArrow Engine license key**. [Contact GreenArrow](https://www.greenarrowemail.com/contact-us) if you do not have one.
- A **separate server for GreenArrow**, with Docker and Docker Compose. Octeth's HAProxy container already publishes ports 25, 80, 443 and 587 on the Octeth server, and GreenArrow needs ports 25, 80 and 443 of its own address. The examples below use `mail.example.com` at `203.0.113.20` for GreenArrow and `octeth.example.com` for Octeth.
- A **sending hostname** for GreenArrow, such as `mail.example.com`, with:
  - an A record pointing to the GreenArrow server,
  - a reverse DNS (PTR) record on the sending IP that returns the same hostname,
  - an MX record pointing to the GreenArrow server, so bounces and spam complaints reach it on port 25,
  - an SPF record that allows the sending IP, because GreenArrow's bounce address on this hostname is the envelope sender of every message.
- **DNS access** for each domain you send from, to publish DKIM keys.
- Inbound port **25** open to the internet on the GreenArrow server, and port **587** open from the Octeth server (or the server that runs the send engine).

## Step 1: Run GreenArrow in Docker

Create a directory for GreenArrow on its server, with a configuration directory inside it:

```bash
mkdir -p /opt/greenarrow/control.import
cd /opt/greenarrow
echo 'mail.example.com' > control.import/me
echo 'your-greenarrow-license-key' > control.import/license_key
chown -R 1000:1000 control.import
chmod 600 control.import/license_key
```

The container runs as uid `1000`, so every file in `control.import` must be readable by that user. On every start the container copies this directory into `/var/hvmail/control`. Instead of the `license_key` file you can set the `LICENSE_KEY` environment variable, or `LICENSE_KEY_FILE` with the path of a file you mount into the container.

Create the password hash for GreenArrow's administrator login. The command asks for the password twice and prints a hash that starts with `v1.`:

```bash
docker run --rm --interactive --tty greenarrowemail/greenarrow:4.384.0 generate_password_hash
```

Save the following as `/opt/greenarrow/compose.yaml`. It is the `compose.yaml` from GreenArrow's Docker guide (GreenArrow Engine 4.384.0) with three changes for Octeth: SMTP, HTTP and HTTPS are published on their standard ports, the POP3 port is left out, and the container gets a fixed address on its own network.

```yaml
# Based on the compose.yaml in GreenArrow's Docker guide, GreenArrow Engine 4.384.0.
services:
  greenarrow:
    image: greenarrowemail/greenarrow:4.384.0
    container_name: greenarrow
    restart: unless-stopped
    stop_grace_period: 120s
    ports:
      - "25:25"
      - "80:80"
      - "443:443"
      - "587:587"
    environment:
      ADMIN_EMAIL: admin@example.com
      ADMIN_PASSWORD_HASH: v1.your-password-hash
    volumes:
      - greenarrow-data:/mnt/greenarrow
      - ./control.import:/var/hvmail/control.import:ro
    tmpfs:
      - /var/hvmail/qmail-ram/queue:rw,noexec,nosuid,uid=1000,gid=1000,size=400m,nr_inodes=32000
      - /var/hvmail/qmail-bounce/queue:rw,noexec,nosuid,uid=1000,gid=1000,size=100m,nr_inodes=4000
    networks:
      greenarrow:
        ipv4_address: 172.30.0.10
volumes:
  greenarrow-data:
    name: greenarrow-vol1
networks:
  greenarrow:
    ipam:
      config:
        - subnet: 172.30.0.0/24
```

What each part does:

- **`ports`.** Port `25` must be published as `25`, because other mail servers deliver bounces and complaints only to port 25. Ports `80` and `443` let GreenArrow get a Let's Encrypt certificate and serve its web interface over HTTPS. Port `587` is where Octeth submits mail. Restrict port 587 in your firewall to the servers that run Octeth's send engine.
- **`environment`.** The administrator login is created the first time the container starts with an empty volume, and ignored after that. Use your own email address and the hash from the previous command.
- **`volumes`.** All of GreenArrow's data, including its queue and configuration, lives in the `greenarrow-vol1` volume.
- **`tmpfs`.** GreenArrow's RAM queue and bounce queue are `tmpfs` filesystems, so they use memory. The sizes above are GreenArrow's `xlarge_500mb_2000conn` setting. Pick the size for your volume from the table in [GreenArrow's Docker guide](https://www.greenarrowemail.com/docs/greenarrow-engine/Getting-Started/Docker/#3-size-the-ram-and-bounce-queues) and keep `uid=1000,gid=1000` in both entries.
- **`stop_grace_period`.** GreenArrow needs up to two minutes to write its state to the volume when it stops. Docker's default of 10 seconds is not enough.
- **`networks`.** Docker translates the container's private address to the server's public address. The fixed address `172.30.0.10` keeps the private address the same when the container is replaced, for example during an upgrade, so the sending IP configured in Step 2 stays valid. If you prefer to give the container a public address directly, use Docker's `macvlan` network driver instead, as GreenArrow's guide describes.

::: danger Never remove the volume
`docker compose down --volumes` and `docker volume rm greenarrow-vol1` delete GreenArrow's database, queue and configuration. Use `docker compose down` or `docker stop --time 120 greenarrow` to stop GreenArrow.
:::

Start GreenArrow and wait until it reports its database is ready:

```bash
cd /opt/greenarrow
docker compose up --detach
docker exec greenarrow /var/hvmail/libexec/greenarrow_test_database --wait=300 --postgres --redis
```

The first start initializes the volume and takes a few minutes. `docker logs greenarrow` shows its progress. GreenArrow may warn that `vm.overcommit_memory` and `vm.overcommit_ratio` are too low. These are kernel settings of the Docker host, see GreenArrow's documentation for the values it recommends.

## Step 2: Configure GreenArrow for Octeth

This step puts GreenArrow's whole setup in its configuration file, `control.import/greenarrow.conf`. You can make the same settings in GreenArrow's web interface instead, at `https://mail.example.com/greenarrowadmin/`. The `define_*_in_config_file` lines below tell GreenArrow that VirtualMTAs, Mail Classes, URL domains and incoming email domains come from this file, so remove them if you manage those in the web interface.

Save this as `/opt/greenarrow/control.import/greenarrow.conf`, with your own hostname, addresses and Octeth URL:

```
general {
  define_mail_classes_in_config_file yes
  define_incoming_email_domains_in_config_file yes
  define_url_domains_in_config_file yes
  define_virtual_mtas_in_config_file yes

  default_virtual_mta ip-1
  default_url_domain mail.example.com
  default_bounce_mailbox "return@mail.example.com"
}

ip_address ip-1 {
  smtp_source 172.30.0.10 mail.example.com
}

url_domain mail.example.com {
  use_ssl yes
}

incoming_email_domain mail.example.com {
  bounce_mailbox return
  spam_complaint_mailbox fbl
}

mail_class default {
  listid default
  virtual_mta ip-1
  handle_bounce_and_fbl yes
}

mail_class octeth {
  listid octeth
  virtual_mta ip-1
  statistic_report_grouping per_instanceid_and_day
  handle_bounce_and_fbl yes
  track_clicks_and_opens no
  manage_unsubscribe_links no
  auto_list_unsubscribe_header no
}

event_delivery_destination octeth {
  event_delivery_url "https://octeth.example.com/system/mta_events/greenarrow/your-url-token"
  event_delivery_filter_mail_class octeth
  event_delivery_events delivery_attempt, bounce_all, scomp
  event_delivery_delivery_attempt_config status_deferral=yes include_first_attempt_regardless_of_status=no
  event_delivery_format json
  event_delivery_max_batch_size 100
}
```

The sections below explain each block. To get a certificate from Let's Encrypt for `mail.example.com`, also add the two `lets_encrypt_*` lines from [GreenArrow's HTTPS instructions](https://www.greenarrowemail.com/docs/greenarrow-engine/Getting-Started/Docker/#configure-https) to the `general` block.

Check the file before you load it. The `validate` command runs a throwaway container, so it never touches your volume:

```bash
cd /opt/greenarrow
docker run --rm \
  --mount type=bind,source="$(pwd)"/control.import,target=/var/hvmail/control.import,readonly \
  greenarrowemail/greenarrow:4.384.0 validate
```

It ends with `No errors found. Configuration file is acceptable.` Then load the file into the running container:

```bash
docker exec greenarrow /var/hvmail/libexec/greenarrow_container_import_control_files
docker exec greenarrow /var/hvmail/bin/greenarrow config reload
```

Use the same three commands after every later change to the file.

### The sending IP and DNS

The `ip_address` block is GreenArrow's VirtualMTA for the sending IP. Behind Docker's network translation, `smtp_source` takes the container's private address and the hostname that the public IP's reverse DNS returns. See "Special Considerations when using NAT" in [IP Address VirtualMTAs](https://www.greenarrowemail.com/docs/greenarrow-engine/Delivering-Mail/VirtualMTAs/IP-Address-VirtualMTAs). Add one `ip_address` block per IP if the server has several, and group them with GreenArrow's routing rules if you want Octeth to choose between pools.

GreenArrow uses the URL domain for its own tracking links. Octeth's mail never uses it, because Octeth does its own click and open tracking. `use_ssl yes` needs a certificate, so without Let's Encrypt or your own certificate set `use_ssl no` and add `url_domains_always_use_tls no` to the `general` block.

### DKIM

Octeth does not sign messages with DKIM itself, so let GreenArrow sign them. One signature, by the server that delivers the message, is the setup to aim for.

Add a DKIM key in GreenArrow for every domain you send from (the domain of the From address), and publish each key's DNS record. The signing domain must match the From domain, or DMARC fails: the envelope sender is GreenArrow's bounce address on `mail.example.com`, so SPF never aligns with the From domain and DMARC depends on DKIM. If your sender domains follow Octeth's [master sender domain](./spf-dkim-dmarc#the-master-sender-domain-strategy) setup, where each domain's DKIM record is a CNAME to the master domain's key, add that one key for every sender domain in GreenArrow. See [Configuring a New From Address Domain](https://www.greenarrowemail.com/docs/greenarrow-engine/Email-Authentication/Adding-a-New-From-Address-Domain) and GreenArrow's [DKIM keys](https://www.greenarrowemail.com/docs/greenarrow-engine/Email-Authentication/DKIM/) documentation.

### The Mail Class for Octeth

Octeth's mail goes through its own Mail Class, `octeth` in the example. Its settings matter:

- **`track_clicks_and_opens no`.** Octeth already rewrites every link and adds its own open pixel. If GreenArrow tracked them too, each click would pass through two redirects and Octeth's reports would miss what GreenArrow recorded. Octeth also sends `X-GreenArrow-TrackClicks: no` and `X-GreenArrow-TrackOpens: no` on every message, as a second guard.
- **`manage_unsubscribe_links no` and `auto_list_unsubscribe_header no`.** Octeth adds its own unsubscribe links and `List-Unsubscribe` header.
- **`handle_bounce_and_fbl yes`.** GreenArrow rewrites the Return-Path to its bounce mailbox and processes bounces and complaints, which is what produces the `bounce_all` and `scomp` events Octeth needs.
- **`statistic_report_grouping per_instanceid_and_day`.** Octeth names each send in `X-GreenArrow-InstanceID`, for example `c42` for campaign 42, and GreenArrow keeps one reporting group per InstanceID and day. A campaign's InstanceID is short-lived, but a journey (`j`), an autoresponder (`a`), the email gateway (`g`) and the user-level sends (`u`) keep the same InstanceID for months, and GreenArrow advises against reporting groups that live that long. Octeth's own statistics do not read GreenArrow's reporting groups, so this changes nothing in Octeth. If you change it on a running server, GreenArrow's reports split per day from then on, and earlier reports keep their old grouping. The legacy `per_instanceid_legacy` grouping does not accept InstanceIDs that start with a letter, so do not use it.

Keep the `default` Mail Class for mail that is not Octeth's. GreenArrow needs it, and the [Docker guide](https://www.greenarrowemail.com/docs/greenarrow-engine/Getting-Started/Docker/#configure-sending) creates it in the web interface. Do not send Octeth's mail through it: a `default` class set up with tracking on would rewrite Octeth's links.

::: warning A Mail Class name GreenArrow does not know is not an error
Octeth selects the Mail Class with the `X-GreenArrow-MailClass` header, set from the delivery server's **Mail Class** field in Step 5. If the name does not match a Mail Class in GreenArrow, GreenArrow accepts the message and sends it through `default` without a warning. Use the exact name, with letters and underscores only, and check it after the first send (Step 6).
:::

See [Mail Classes](https://www.greenarrowemail.com/docs/greenarrow-engine/Injecting-Mail/SimpleMH-Injection/Mail-Classes) for the settings GreenArrow offers.

### Bounce and spam complaint mailboxes

The `incoming_email_domain` block creates two mailboxes on `mail.example.com`: `return@` for bounces and `fbl@` for spam complaints. `default_bounce_mailbox` makes `return@mail.example.com` the address GreenArrow writes into the Return-Path of every message, with the details GreenArrow needs to match a bounce to its message.

This replaces Octeth's own return path for mail sent through GreenArrow. Octeth still identifies the message, because it sends its signed return path token in the `X-GreenArrow-Click-Tracking-ID` header and GreenArrow returns that value as `click_tracking_id` in every event. A message's sender cannot set this header: Octeth removes any `X-GreenArrow-*` header a sender added before it adds its own. The **Mail From Domain** of the delivery server and Octeth's bounce mailbox play no part for these messages.

Register `fbl@mail.example.com` with the feedback loop programs of the mailbox providers you send to, see [Registering for Feedback Loops](./complaint-processing#registering-for-feedback-loops). GreenArrow turns each complaint report it receives there into an `scomp` event.

### Event notifications to Octeth

The `event_delivery_destination` block makes GreenArrow post its events to Octeth's [MTA event endpoint](./bounce-processing#mta-event-endpoint) as JSON. This is the reference copy of the block; the [Bounce Processing](./bounce-processing#greenarrow-engine-integration) and [Complaint Processing](./complaint-processing#greenarrow-engine) articles link here.

Get the URL from Octeth instead of typing it:

1. In Octeth's staff area, go to **Deliverability** > **Bounce processing** and open the **Webhooks** tab.
2. The **GreenArrow event notifications** card shows the event destination block for `greenarrow.conf`, with the URL token hidden.
3. Reveal the token and copy the block. Every reveal is recorded in the staff audit log.

The token is `MTA_EVENTS_URL_TOKEN` in Octeth's `.oempro_env`. GreenArrow cannot sign a request or add a header, so it authenticates with this token at the end of the URL. If the card says no token is configured, set one and recreate Octeth's containers, see [GreenArrow Engine Integration](./bounce-processing#greenarrow-engine-integration). Use an `https://` URL: the token is a credential, and over plain HTTP anyone on the network path can read it.

What each setting does:

- **`event_delivery_filter_mail_class`.** Posts only the events of mail sent through the listed Mail Classes, so a GreenArrow server that also sends mail for other software does not post that mail's events to Octeth. The value must equal the **Mail Class** field of the delivery server in Step 5, exactly. If it does not match, Octeth receives no events at all: bounces and complaints are never applied and Octeth keeps sending to those addresses. List several classes separated by commas, for example `octeth, octeth_transactional`, when several delivery servers use different Mail Classes. If a delivery server leaves **Mail Class** empty, its mail goes through the SMTP user's default Mail Class in GreenArrow, so name that class here. The **Bounce processing** screen fills this line from your GreenArrow delivery servers. Filtering on Mail Class names with upper-case letters needs GreenArrow 4.377.0 or later; this guide uses 4.384.0. If you copied the block before this line was added, add it: the block works without it, but then every event on the server reaches Octeth.
- **`event_delivery_events`.** `delivery_attempt` reports deliveries and deferrals, `bounce_all` every bounce, and `scomp` every spam complaint. Keep all three. Without `bounce_all` or `scomp`, Octeth never learns of bounces or complaints and keeps sending to those addresses.
- **`event_delivery_delivery_attempt_config status_deferral=yes include_first_attempt_regardless_of_status=no`.** Octeth needs deliveries and deferrals only, and shows deferrals for email gateway messages. Without `include_first_attempt_regardless_of_status=no`, GreenArrow also reports the first attempt of every message whatever its status, including internal statuses such as `connmaxout` (GreenArrow's own throttling), which Octeth ignores.
- **`event_delivery_max_batch_size 100`.** GreenArrow sends up to 100 events per request. Keep it at or below Octeth's `BOUNCE_WEBHOOK_FLUENTD_MAX_EVENTS` (default 1000): Octeth refuses a larger batch with HTTP 413 and queues nothing from it.
- **Retries.** GreenArrow keeps an event and retries it until Octeth answers with a 2xx status, so an outage on Octeth's side delays events but loses none.

Octeth ignores these GreenArrow events, so do not add them:

- **`bounce_bad_address`.** GreenArrow's own judgment that an address is bad. Octeth applies its own rules to every bounce in `bounce_all`, see [Soft-to-Hard Bounce Threshold](./bounce-processing#soft-to-hard-bounce-threshold).
- **Opens and clicks.** Tracking is off in the `octeth` Mail Class, and Octeth records opens and clicks itself.

A failed delivery appears twice in GreenArrow's feed, as a `delivery_attempt` with status `failure` and as a `bounce_all` event. Octeth applies only the `bounce_all` event, so every failure counts once.

## Step 3: Create an SMTP User for Octeth

Octeth submits mail on port 587 with SMTP authentication. Create a GreenArrow user that may only inject mail over SMTP:

```bash
docker exec -it greenarrow bash -lc 'read -rsp "Password: " P; echo; /var/hvmail/studio/script/engine_create_user --email=octeth-injection@example.com --password="$P" --permission-injection=smtp-only --permission-api=no --permission-ui=no'
```

The password needs at least one upper-case letter. The output ends with `Injection: smtp-only`. The email address is the SMTP username. Do not set GreenArrow's `engine_user_force_mail_class` on this user: it makes GreenArrow ignore the Mail Class that Octeth selects.

GreenArrow's current documentation names this command `greenarrow_create_user`. Image 4.384.0 ships it as `engine_create_user` at the path above.

## Step 4: Get a Certificate

Octeth connects to port 587 with TLS. After the Let's Encrypt lines are in `greenarrow.conf` and loaded, and ports 80 and 443 are reachable, check that GreenArrow has a certificate for `mail.example.com`:

```bash
docker exec greenarrow /var/hvmail/bin/greenarrow lets_encrypt_status
```

To use your own certificate instead, see GreenArrow's [TLS Certificate Configuration](https://www.greenarrowemail.com/docs/greenarrow-engine/Network-Services/TLS-Certificate-Configuration).

## Step 5: Add the Delivery Server in Octeth

1. In Octeth's staff area, go to **Settings** > **Delivery servers** and create a delivery server, or edit an existing one.
2. Fill in the connection, see [Delivery Method Settings](./email-sending#delivery-method-settings):

| Field | Value |
|---|---|
| **SMTP host** | `mail.example.com` |
| **Port** | `587` |
| **Encryption** | **TLS (STARTTLS)** |
| **Authentication** | On |
| **Username** | `octeth-injection@example.com`, the user from Step 3 |
| **Password** | That user's password |
| **MTA type** | **GreenArrow Engine** |
| **Mail Class** | `octeth`, the Mail Class from Step 2. Sent as `X-GreenArrow-MailClass`. Leave it empty only if GreenArrow should use its own default for this user. It must match `event_delivery_filter_mail_class` in Step 2: when you change one, change the other |
| **Pool** | Optional. A VirtualMTA or routing rule name, sent as `X-GreenArrow-MtaID`. Leave it empty to send through the Mail Class's VirtualMTA |

3. Set the **Domains** tab as for any delivery server, see [Domain Settings](./email-sending#domain-settings). The link and open tracking domains are Octeth's own and stay as they are. The **Mail From Domain** is not used for these messages, because GreenArrow writes its own Return-Path.
4. Save, then [test the delivery server](./email-sending#testing-a-delivery-server).
5. Assign the server to the user groups that should send through GreenArrow, see [Delivery Server Assignment](./email-sending#delivery-server-assignment).

With MTA type **GreenArrow Engine**, Octeth adds these headers to every message it sends through the server:

| Header | Value |
|---|---|
| `X-GreenArrow-MailClass` | The **Mail Class** field, when set |
| `X-GreenArrow-MtaID` | The **Pool** field, when set |
| `X-GreenArrow-InstanceID` | The send the message belongs to: `c` and the campaign ID, `a` and the autoresponder ID, `j` and the journey ID, `g` and the user ID for an email gateway message, or `u` and the user ID |
| `X-GreenArrow-Click-Tracking-ID` | The signed token that identifies the message's campaign or autoresponder, list and contact, or its email gateway message |
| `X-GreenArrow-TrackClicks`, `X-GreenArrow-TrackOpens` | `no` |

GreenArrow removes all of them before it delivers the message. The same settings are available through the API, see [GreenArrow delivery servers](../../api-reference/deliveryservers#greenarrow-delivery-servers).

## Step 6: Check It Works

Send a campaign to a small test list with an address you can read, then check each part of the loop.

**The message arrived without GreenArrow's headers.** Open the received message's source. It has no `X-GreenArrow-` header, and its `Return-Path` is an address at `mail.example.com` that starts with `return-`. GreenArrow adds an `X-Mailer-Info` header of its own.

**It went through the right Mail Class.** In GreenArrow's web interface, the send appears in the statistics of the `octeth` Mail Class. The Return-Path shows it too: after `return-` and the ListID comes the SendID, which is the Mail Class name, the day and the InstanceID. For campaign 42 sent on 9 December 2026 in the example's `octeth` class the Return-Path starts with `return-octeth-octeth=20261209=c42-`. A SendID that starts with `default=` means the Mail Class name in the delivery server did not match.

**GreenArrow delivered its events.** The `octeth` destination of the event queue should be empty a few seconds after a send:

```bash
docker exec greenarrow /var/hvmail/bin/greenarrow events status
```

```
+------------------+-----------------------------+-----------------------+
| Destination Name | Event Count (First Attempt) | Event Count (Retries) |
+------------------+-----------------------------+-----------------------+
| __legacy__       |                           0 |                   n/a |
| octeth           |                           0 |                     0 |
+------------------+-----------------------------+-----------------------+
```

A growing **Retries** count means Octeth is refusing the requests, see [Troubleshooting](#troubleshooting).

**Octeth applied them.** The campaign report counts the delivery. Then send to an address that does not exist at a domain you control, or ask a colleague to mark a test message as spam with a provider that has a feedback loop. Within a minute of GreenArrow receiving the bounce or complaint, the contact shows as hard bounced, or the address is on the account's suppression list with the source **SPAM complaint**.

## Troubleshooting

### GreenArrow keeps retrying events

GreenArrow logs every refused request with Octeth's status code, for example `destination(octeth) returned non-success status code 401, will repeat event`:

```bash
docker exec greenarrow bash -c 'grep -h "non-success" /var/hvmail/log/event-processor*/current | tail -5'
```

What the status code means:

- **HTTP 401.** The token in `event_delivery_url` is wrong or missing, or `MTA_EVENTS_URL_TOKEN` is empty in Octeth. Copy the block again from the **Bounce processing** screen. Octeth counts each refused request in its bounce webhook health check and in `octeth_bounce_webhook_rejected_total`.
- **HTTP 413.** `event_delivery_max_batch_size` is larger than `BOUNCE_WEBHOOK_FLUENTD_MAX_EVENTS`. Lower it and reload GreenArrow's configuration.
- **HTTP 503.** Octeth could not queue the events, usually because RabbitMQ is down. GreenArrow retries on its own.
- **No connection.** The GreenArrow server cannot reach `octeth.example.com` on port 443, or the certificate is not valid for that name.

### Sends work but no events reach Octeth

Messages are delivered, but Octeth's bounce webhook health check shows no GreenArrow events and GreenArrow logs no refused requests. Check the Mail Class first: `event_delivery_filter_mail_class` must name the Mail Class the mail really went through. Take the SendID from a received message's Return-Path (Step 6): it starts with that Mail Class name, for example `octeth=`. If it differs from the filter, correct the filter or the delivery server's **Mail Class** field so they match, then reload GreenArrow's configuration. A SendID that starts with `default=` means the delivery server's Mail Class matched no Mail Class in GreenArrow, see the warning in [The Mail Class for Octeth](#the-mail-class-for-octeth).

### Octeth accepts the events but nothing changes

Octeth queues events and applies them with the `oempro_mta_events_processor` worker. Check that it runs:

```bash
docker exec oempro_supervisor supervisorctl status oempro_mta_events_processor:*
```

An event whose `click_tracking_id` is missing or does not verify is ignored, so mail injected into GreenArrow by other software never changes Octeth's contacts. If every event is ignored, check that the delivery server's **MTA type** is **GreenArrow Engine**: a delivery server of type **Generic SMTP** sends no `X-GreenArrow-Click-Tracking-ID` header.

### Bounces arrive in GreenArrow but no event follows

GreenArrow processes a bounce only for mail sent through a Mail Class with `handle_bounce_and_fbl yes`, and only when the bounce reaches its bounce mailbox. Check the MX record of `mail.example.com`, that port 25 is published as `25`, and that nothing else on the server holds port 25.

## Upgrading GreenArrow

Read GreenArrow's [change log](https://www.greenarrowemail.com/docs/greenarrow-engine/Change-Log/) for every version between yours and the new one. Then change the version in the `image` line of `compose.yaml` and recreate the container:

```bash
cd /opt/greenarrow
docker compose up --detach
```

Keep the same `greenarrow-vol1` volume, the same `tmpfs` sizes and the same configuration directory. GreenArrow runs its data migrations when the new container starts, so the first start after an upgrade takes longer. See [Upgrading GreenArrow](https://www.greenarrowemail.com/docs/greenarrow-engine/Getting-Started/Docker/#upgrading-greenarrow). After an upgrade, run the `validate` command with the new image tag before you change `greenarrow.conf`.

## Related Features

- [Bounce Processing](./bounce-processing) explains how Octeth classifies and applies bounces, and how to rotate the GreenArrow URL token.
- [Complaint Processing](./complaint-processing) covers what happens when a recipient reports spam.
- [Email Sending](./email-sending) covers delivery servers and user group assignment.
- [SPF, DKIM, and DMARC](./spf-dkim-dmarc) covers the DNS records of your sender domains.
