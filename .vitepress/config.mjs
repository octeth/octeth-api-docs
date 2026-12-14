import {defineConfig} from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

// Rolling window of built versions (Cem, 2026-10-25). Building every version
// directory ran the VitePress build out of memory on the GitHub runner, so the
// site builds only the newest BUILT_VERSIONS directories: the latest six
// releases plus the version in development. Older directories stay in the
// repository and leave the build, the version menu and the sidebar map
// automatically, one per release. Raise the number to bring one back.
const BUILT_VERSIONS = 7
// The released version the menu marks "(Current)" and purged pages redirect to.
// Move it to the new version on release day, not when its directory is created.
const CURRENT_VERSION = 'v6.0.11'
const DEV_REPO_BLOB = 'https://github.com/octeth/octeth-api-docs/blob/main'
const DOCS_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const versionParts = (dir) => dir.slice(1).split('.').map((part) => (part === 'x' ? 0 : Number(part)))
const compareVersions = (a, b) => {
    const [pa, pb] = [versionParts(a), versionParts(b)]
    for (let i = 0; i < 3; i++) {
        if (pa[i] !== pb[i]) return pa[i] - pb[i]
    }
    return 0
}
const versionDirs = fs.readdirSync(DOCS_ROOT)
    .filter((name) => /^v\d+\.\d+\.(\d+|x)$/.test(name) && fs.statSync(path.join(DOCS_ROOT, name)).isDirectory())
    .sort(compareVersions)
const builtVersions = new Set(versionDirs.slice(-BUILT_VERSIONS))
const excludedVersions = versionDirs.filter((dir) => !builtVersions.has(dir))
// A link or sidebar prefix outside any version directory ('/', '/changelog') is always built.
const isBuiltLink = (link) => {
    const match = /^\/(v[^/]+)\//.exec(link || '')
    return !match || !versionDirs.includes(match[1]) || builtVersions.has(match[1])
}

// https://vitepress.dev/reference/site-config
export default defineConfig({
    lang: 'en-US',
    title: "Octeth Help Portal",
    description: "Octeth Help Portal",

    // TODO: I temporarily turned this on to ignore dead links. We need to turn it off later.
    ignoreDeadLinks: true,

    cleanUrls: true,

    srcExclude: excludedVersions.map((dir) => `${dir}/**`),

    appearance: false,

    sitemap: {
        hostname: 'https://dev.octeth.com',
        lastmodDateOnly: false
    },

    lastUpdated: true,

    head: [
        [
            'link',
            {rel: 'icon', href: '/logo_icon.png'}
        ],
        // Fathom
        ['script', {defer: '', 'data-site': 'HSMUHQVG', src: 'https://cdn.usefathom.com/script.js'}],
        ['script', {}, '!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.async=!0,p.src=s.api_host+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures getActiveMatchingSurveys getSurveys onSessionId".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);\n' +
        '    posthog.init(\'phc_ygHo6UNsJBeftPHqARO3gDFqYnsug63Xy5d9QW6cKEg\',{api_host:\'https://app.posthog.com\'})'],
        // ContactWidget.com
        ['script', {}, '(()=>{(function(d,i){let t={apiBase:"https://b.contactwidget.com",widgetId:null,scriptLoaded:!1};function a(){if(t.scriptLoaded)return;let e=i.createElement("script");e.src=`${t.apiBase}/widget/${t.widgetId}/widget.min.js`,e.async=!0,e.onload=()=>{t.scriptLoaded=!0,d.ContactWidget.init({widgetId:t.widgetId,domain:d.location.hostname})},i.body?i.body.appendChild(e):i.addEventListener("DOMContentLoaded",function(){i.body.appendChild(e)})}function n(e){if(typeof e=="string")t.widgetId=e;else if(typeof e=="object"&&e!==null){if(!e.widgetId){console.error("ContactWidget: Widget ID is required");return}t.widgetId=e.widgetId,e.apiBase&&(t.apiBase=e.apiBase),t.widgetOptions={domain:e.domain||window.location.hostname,primaryColor:e.primaryColor,position:e.position}}else{console.error("ContactWidget: Invalid initialization parameters");return}i.readyState==="complete"||i.readyState==="interactive"?a():i.addEventListener("DOMContentLoaded",a)}d.ContactWidgetLoader={init:n}})(window,document);})();'],
        ['script', {}, 'ContactWidgetLoader.init({widgetId: "25a184cc-085d-42fd-b6b7-53f72f2b8c21", domain: window.location.hostname});']
    ],

    base: '/',
    externalLinkIcon: true,

    themeConfig: {
        // https://vitepress.dev/reference/default-theme-config
        lastUpdated: {
            text: "Updated at",
            formatOptions: {
                dateStyle: 'full',
                timeStyle: 'medium'
            }
        },
        logo: {
            light: '/logo_black.png',
            dark: '/logo_white.png',
            alt: 'Octeth'
        },
        search: {
            provider: 'local'
        },
        siteTitle: 'Help Portal',

        nav: [
            {
                text: CURRENT_VERSION,
                items: [
                    {text: 'v6.0.12 (In development)', link: '/v6.0.12/'},
                    {text: 'v6.0.11', link: '/v6.0.11/'},
                    {text: 'v6.0.10', link: '/v6.0.10/'},
                    {text: 'v6.0.9', link: '/v6.0.9/'},
                    {text: 'v6.0.8', link: '/v6.0.8/'},
                    {text: 'v6.0.7', link: '/v6.0.7/'},
                    {text: 'v6.0.6', link: '/v6.0.6/'},
                    {text: 'v6.0.5', link: '/v6.0.5/'},
                    {text: 'v6.0.4', link: '/v6.0.4/'},
                    {text: 'v6.0.3', link: '/v6.0.3/'},
                    {text: 'v6.0.2', link: '/v6.0.2/'},
                    {text: 'v6.0.1', link: '/v6.0.1/'},
                    {text: 'v6.0.0', link: '/v6.0.0/'},
                    {text: 'v5.9.6', link: '/v5.9.6/'},
                    {text: 'v5.9.5', link: '/v5.9.5/'},
                    {text: 'v5.9.4', link: '/v5.9.4/'},
                    {text: 'v5.9.3', link: '/v5.9.3/'},
                    {text: 'v5.9.2', link: '/v5.9.2/'},
                    {text: 'v5.9.1', link: '/v5.9.1/'},
                    {text: 'v5.9.0', link: '/v5.9.0/'},
                    {text: 'v5.8.3', link: '/v5.8.3/'},
                    {text: 'v5.8.2', link: '/v5.8.2/'},
                    {text: 'v5.8.1', link: '/v5.8.1/'},
                    {text: 'v5.8.0', link: '/v5.8.0/'},
                    {text: 'v5.7.3', link: '/v5.7.3/'},
                    {text: 'v5.7.2', link: '/v5.7.2/'},
                    {text: 'v5.6.x', link: '/v5.6.x/'},
                    {text: 'v5.5.x', link: '/v5.5.x/'},
                    {text: 'Changelog', link: '/changelog'}
                ].filter((item) => isBuiltLink(item.link))
                    .map((item) => item.link === `/${CURRENT_VERSION}/` ? {...item, text: `${CURRENT_VERSION} (Current)`} : item)
            },
            {
                text: "Add-Ons",
                items: [
                    {text: "Octeth Backup Tools", link: 'https://github.com/octeth/octeth-backup-tools', target: '_blank', rel: 'dofollow'},
                    {text: "Octeth phpMyAdmin", link: 'https://github.com/octeth/oempro-phpmyadmin', target: '_blank', rel: 'dofollow'},
                    {text: "Octeth phpMyAdmin", link: 'https://github.com/octeth/oempro-phpmyadmin', target: '_blank', rel: 'dofollow'},
                    {text: "Octeth Link Proxy", link: 'https://github.com/octeth/oempro-link-proxy', target: '_blank', rel: 'dofollow'},
                    {text: "Octeth MX Server", link: 'https://github.com/octeth/oempro-mx-server', target: '_blank', rel: 'dofollow'}
                ]
            },
            {text: 'Try Octeth', link: '/try-octeth'},
            {text: 'Homepage', link: 'https://octeth.com/', target: '_blank', rel: 'dofollow'},
            {text: 'Client Area', link: 'https://my.octeth.com/', target: '_blank', rel: 'dofollow'},
            {text: 'Help Portal', link: 'https://dev.octeth.com/', target: '_blank', rel: 'dofollow'},
            {text: 'Contact Us', link: 'https://octeth.com/contact/', target: '_blank', rel: 'dofollow'}
        ],

        sidebar: (() => {
            // Define v5.9.1 sidebar config ONCE
            const v5_9_2_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v5.9.2/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v5.9.2/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v5.9.2/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v5.9.2/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v5.9.2/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v5.9.2/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v5.9.2/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v5.9.2/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v5.9.2/getting-started/octeth-configuration'},
                        {text: 'Google Postmaster Tools Integration', link: '/v5.9.2/getting-started/google-postmaster-integration'},
                        {text: 'Monitoring', link: '/v5.9.2/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v5.9.2/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v5.9.2/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v5.9.2/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v5.9.2/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v5.9.2/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v5.9.2/using-octeth/users'},
                                {text: 'Subscribers', link: '/v5.9.2/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v5.9.2/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v5.9.2/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v5.9.2/using-octeth/journeys'},
                                {text: 'Segments', link: '/v5.9.2/using-octeth/segments'},
                                {text: 'Tags', link: '/v5.9.2/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v5.9.2/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v5.9.2/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v5.9.2/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v5.9.2/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v5.9.2/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v5.9.2/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v5.9.2/using-octeth/sms-messages'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v5.9.2/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v5.9.2/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v5.9.2/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v5.9.2/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v5.9.2/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v5.9.2/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v5.9.2/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v5.9.2/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v5.9.2/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v5.9.2/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v5.9.2/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v5.9.2/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v5.9.2/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v5.9.2/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v5.9.2/api-reference/error-handling'},
                                {text: 'Admin', link: '/v5.9.2/api-reference/admin'},
                                {text: 'Reports', link: '/v5.9.2/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v5.9.2/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v5.9.2/api-reference/campaigns'},
                                {text: 'Saved Search Filters', link: '/v5.9.2/api-reference/search'},
                                {text: 'Custom Fields', link: '/v5.9.2/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v5.9.2/api-reference/deliveryservers'},
                                {text: 'DNS', link: '/v5.9.2/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v5.9.2/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v5.9.2/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v5.9.2/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v5.9.2/api-reference/lists'},
                                {text: 'Personalization', link: '/v5.9.2/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v5.9.2/api-reference/rebranding'},
                                {text: 'Clients', link: '/v5.9.2/api-reference/clients'},
                                {text: 'Emails', link: '/v5.9.2/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v5.9.2/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v5.9.2/api-reference/user-webhooks'},
                                {text: 'User Sender Domains', link: '/v5.9.2/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v5.9.2/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v5.9.2/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v5.9.2/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v5.9.2/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v5.9.2/api-reference/sms-suppression'},
                                {text: 'Settings', link: '/v5.9.2/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v5.9.2/api-reference/eventtracking'},
                                {text: 'System', link: '/v5.9.2/api-reference/system'},
                                {text: 'Monitoring', link: '/v5.9.2/api-reference/monitoring'},
                                {text: 'Users', link: '/v5.9.2/api-reference/users'},
                                {text: 'Segments', link: '/v5.9.2/api-reference/segments'},
                                {text: 'Subscribers', link: '/v5.9.2/api-reference/subscribers'},
                                {text: 'Internal', link: '/v5.9.2/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v5.9.2/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v5_9_3_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v5.9.3/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v5.9.3/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v5.9.3/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v5.9.3/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v5.9.3/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v5.9.3/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v5.9.3/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v5.9.3/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v5.9.3/getting-started/octeth-configuration'},
                        {text: 'Google Postmaster Tools Integration', link: '/v5.9.3/getting-started/google-postmaster-integration'},
                        {text: 'Monitoring', link: '/v5.9.3/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v5.9.3/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v5.9.3/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v5.9.3/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v5.9.3/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v5.9.3/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v5.9.3/using-octeth/users'},
                                {text: 'Subscribers', link: '/v5.9.3/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v5.9.3/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v5.9.3/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v5.9.3/using-octeth/journeys'},
                                {text: 'Segments', link: '/v5.9.3/using-octeth/segments'},
                                {text: 'Tags', link: '/v5.9.3/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v5.9.3/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v5.9.3/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v5.9.3/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v5.9.3/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v5.9.3/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v5.9.3/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v5.9.3/using-octeth/sms-messages'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v5.9.3/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v5.9.3/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v5.9.3/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v5.9.3/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v5.9.3/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v5.9.3/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v5.9.3/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v5.9.3/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v5.9.3/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v5.9.3/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v5.9.3/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v5.9.3/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v5.9.3/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v5.9.3/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v5.9.3/api-reference/error-handling'},
                                {text: 'Behavior Changes in v5.9.3', link: '/v5.9.3/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v5.9.3/api-reference/admin'},
                                {text: 'Reports', link: '/v5.9.3/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v5.9.3/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v5.9.3/api-reference/campaigns'},
                                {text: 'Saved Search Filters', link: '/v5.9.3/api-reference/search'},
                                {text: 'Custom Fields', link: '/v5.9.3/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v5.9.3/api-reference/deliveryservers'},
                                {text: 'DNS', link: '/v5.9.3/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v5.9.3/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v5.9.3/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v5.9.3/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v5.9.3/api-reference/lists'},
                                {text: 'Personalization', link: '/v5.9.3/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v5.9.3/api-reference/rebranding'},
                                {text: 'Clients', link: '/v5.9.3/api-reference/clients'},
                                {text: 'Emails', link: '/v5.9.3/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v5.9.3/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v5.9.3/api-reference/user-webhooks'},
                                {text: 'User Sender Domains', link: '/v5.9.3/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v5.9.3/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v5.9.3/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v5.9.3/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v5.9.3/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v5.9.3/api-reference/sms-suppression'},
                                {text: 'Settings', link: '/v5.9.3/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v5.9.3/api-reference/eventtracking'},
                                {text: 'System', link: '/v5.9.3/api-reference/system'},
                                {text: 'Monitoring', link: '/v5.9.3/api-reference/monitoring'},
                                {text: 'Users', link: '/v5.9.3/api-reference/users'},
                                {text: 'Segments', link: '/v5.9.3/api-reference/segments'},
                                {text: 'Subscribers', link: '/v5.9.3/api-reference/subscribers'},
                                {text: 'Internal', link: '/v5.9.3/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v5.9.3/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v5_9_4_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v5.9.4/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v5.9.4/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v5.9.4/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v5.9.4/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v5.9.4/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v5.9.4/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v5.9.4/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v5.9.4/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v5.9.4/getting-started/octeth-configuration'},
                        {text: 'Google Postmaster Tools Integration', link: '/v5.9.4/getting-started/google-postmaster-integration'},
                        {text: 'Monitoring', link: '/v5.9.4/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v5.9.4/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v5.9.4/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v5.9.4/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v5.9.4/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v5.9.4/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v5.9.4/using-octeth/users'},
                                {text: 'Subscribers', link: '/v5.9.4/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v5.9.4/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v5.9.4/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v5.9.4/using-octeth/journeys'},
                                {text: 'Segments', link: '/v5.9.4/using-octeth/segments'},
                                {text: 'Tags', link: '/v5.9.4/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v5.9.4/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v5.9.4/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v5.9.4/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v5.9.4/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v5.9.4/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v5.9.4/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v5.9.4/using-octeth/sms-messages'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v5.9.4/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v5.9.4/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v5.9.4/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v5.9.4/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v5.9.4/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v5.9.4/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v5.9.4/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v5.9.4/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v5.9.4/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v5.9.4/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v5.9.4/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v5.9.4/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v5.9.4/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v5.9.4/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v5.9.4/api-reference/error-handling'},
                                {text: 'Behavior Changes in v5.9.4', link: '/v5.9.4/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v5.9.4/api-reference/admin'},
                                {text: 'Reports', link: '/v5.9.4/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v5.9.4/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v5.9.4/api-reference/campaigns'},
                                {text: 'Saved Search Filters', link: '/v5.9.4/api-reference/search'},
                                {text: 'Custom Fields', link: '/v5.9.4/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v5.9.4/api-reference/deliveryservers'},
                                {text: 'DNS', link: '/v5.9.4/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v5.9.4/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v5.9.4/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v5.9.4/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v5.9.4/api-reference/lists'},
                                {text: 'Personalization', link: '/v5.9.4/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v5.9.4/api-reference/rebranding'},
                                {text: 'Clients', link: '/v5.9.4/api-reference/clients'},
                                {text: 'Emails', link: '/v5.9.4/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v5.9.4/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v5.9.4/api-reference/user-webhooks'},
                                {text: 'User Sender Domains', link: '/v5.9.4/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v5.9.4/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v5.9.4/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v5.9.4/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v5.9.4/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v5.9.4/api-reference/sms-suppression'},
                                {text: 'Settings', link: '/v5.9.4/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v5.9.4/api-reference/eventtracking'},
                                {text: 'System', link: '/v5.9.4/api-reference/system'},
                                {text: 'Monitoring', link: '/v5.9.4/api-reference/monitoring'},
                                {text: 'Users', link: '/v5.9.4/api-reference/users'},
                                {text: 'Segments', link: '/v5.9.4/api-reference/segments'},
                                {text: 'Subscribers', link: '/v5.9.4/api-reference/subscribers'},
                                {text: 'Internal', link: '/v5.9.4/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v5.9.4/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v5_9_5_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v5.9.5/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v5.9.5/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v5.9.5/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v5.9.5/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v5.9.5/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v5.9.5/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v5.9.5/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v5.9.5/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v5.9.5/getting-started/octeth-configuration'},
                        {text: 'Google Postmaster Tools Integration', link: '/v5.9.5/getting-started/google-postmaster-integration'},
                        {text: 'Monitoring', link: '/v5.9.5/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v5.9.5/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v5.9.5/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v5.9.5/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v5.9.5/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v5.9.5/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v5.9.5/using-octeth/users'},
                                {text: 'Subscribers', link: '/v5.9.5/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v5.9.5/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v5.9.5/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v5.9.5/using-octeth/journeys'},
                                {text: 'Segments', link: '/v5.9.5/using-octeth/segments'},
                                {text: 'Tags', link: '/v5.9.5/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v5.9.5/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v5.9.5/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v5.9.5/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v5.9.5/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v5.9.5/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v5.9.5/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v5.9.5/using-octeth/sms-messages'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v5.9.5/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v5.9.5/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v5.9.5/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v5.9.5/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v5.9.5/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v5.9.5/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v5.9.5/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v5.9.5/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v5.9.5/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v5.9.5/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v5.9.5/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v5.9.5/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v5.9.5/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v5.9.5/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v5.9.5/api-reference/error-handling'},
                                {text: 'Behavior Changes in v5.9.5', link: '/v5.9.5/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v5.9.5/api-reference/admin'},
                                {text: 'Reports', link: '/v5.9.5/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v5.9.5/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v5.9.5/api-reference/campaigns'},
                                {text: 'Saved Search Filters', link: '/v5.9.5/api-reference/search'},
                                {text: 'Custom Fields', link: '/v5.9.5/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v5.9.5/api-reference/deliveryservers'},
                                {text: 'DNS', link: '/v5.9.5/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v5.9.5/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v5.9.5/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v5.9.5/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v5.9.5/api-reference/lists'},
                                {text: 'Personalization', link: '/v5.9.5/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v5.9.5/api-reference/rebranding'},
                                {text: 'Clients', link: '/v5.9.5/api-reference/clients'},
                                {text: 'Emails', link: '/v5.9.5/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v5.9.5/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v5.9.5/api-reference/user-webhooks'},
                                {text: 'User Sender Domains', link: '/v5.9.5/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v5.9.5/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v5.9.5/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v5.9.5/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v5.9.5/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v5.9.5/api-reference/sms-suppression'},
                                {text: 'Settings', link: '/v5.9.5/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v5.9.5/api-reference/eventtracking'},
                                {text: 'System', link: '/v5.9.5/api-reference/system'},
                                {text: 'Monitoring', link: '/v5.9.5/api-reference/monitoring'},
                                {text: 'Users', link: '/v5.9.5/api-reference/users'},
                                {text: 'Segments', link: '/v5.9.5/api-reference/segments'},
                                {text: 'Subscribers', link: '/v5.9.5/api-reference/subscribers'},
                                {text: 'Internal', link: '/v5.9.5/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v5.9.5/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v5_9_6_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v5.9.6/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v5.9.6/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v5.9.6/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v5.9.6/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v5.9.6/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v5.9.6/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v5.9.6/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v5.9.6/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v5.9.6/getting-started/octeth-configuration'},
                        {text: 'Whitelabel Deployment Checklist', link: '/v5.9.6/getting-started/whitelabel-deployment-checklist'},
                        {text: 'Google Postmaster Tools Integration', link: '/v5.9.6/getting-started/google-postmaster-integration'},
                        {text: 'Monitoring', link: '/v5.9.6/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v5.9.6/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v5.9.6/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v5.9.6/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v5.9.6/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v5.9.6/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'NEW USER INTERFACE',
                    collapsed: true,
                    items: [
                        {text: 'Overview', link: '/v5.9.6/new-user-interface/'},
                        {text: 'Branding', link: '/v5.9.6/new-user-interface/branding'},
                        {text: 'Setting Up Billing', link: '/v5.9.6/new-user-interface/billing-setup'},
                        {text: 'Payment Gateways', link: '/v5.9.6/new-user-interface/payment-gateways'},
                        {text: 'Running Billing', link: '/v5.9.6/new-user-interface/billing-operations'},
                        {text: 'Configuration Reference', link: '/v5.9.6/new-user-interface/configuration-reference'},
                        {text: 'Troubleshooting', link: '/v5.9.6/new-user-interface/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v5.9.6/using-octeth/users'},
                                {text: 'Subscribers', link: '/v5.9.6/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v5.9.6/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v5.9.6/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v5.9.6/using-octeth/journeys'},
                                {text: 'Segments', link: '/v5.9.6/using-octeth/segments'},
                                {text: 'Tags', link: '/v5.9.6/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v5.9.6/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v5.9.6/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v5.9.6/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v5.9.6/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v5.9.6/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v5.9.6/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v5.9.6/using-octeth/sms-messages'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v5.9.6/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v5.9.6/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v5.9.6/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v5.9.6/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v5.9.6/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v5.9.6/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v5.9.6/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v5.9.6/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v5.9.6/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v5.9.6/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v5.9.6/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v5.9.6/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v5.9.6/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v5.9.6/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v5.9.6/api-reference/error-handling'},
                                {text: 'Behavior Changes in v5.9.6', link: '/v5.9.6/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v5.9.6/api-reference/admin'},
                                {text: 'Bounce Processing', link: '/v5.9.6/api-reference/bounce'},
                                {text: 'Reports', link: '/v5.9.6/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v5.9.6/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v5.9.6/api-reference/campaigns'},
                                {text: 'Saved Search Filters', link: '/v5.9.6/api-reference/search'},
                                {text: 'Custom Fields', link: '/v5.9.6/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v5.9.6/api-reference/deliveryservers'},
                                {text: 'SMS Gateways', link: '/v5.9.6/api-reference/sms-gateways'},
                                {text: 'Google Postmaster Tools', link: '/v5.9.6/api-reference/postmaster'},
                                {text: 'DNS', link: '/v5.9.6/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v5.9.6/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v5.9.6/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v5.9.6/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v5.9.6/api-reference/lists'},
                                {text: 'Personalization', link: '/v5.9.6/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v5.9.6/api-reference/rebranding'},
                                {text: 'Clients (removed)', link: '/v5.9.6/api-reference/clients'},
                                {text: 'Emails', link: '/v5.9.6/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v5.9.6/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v5.9.6/api-reference/user-webhooks'},
                                {text: 'User Sender Domains', link: '/v5.9.6/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v5.9.6/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v5.9.6/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v5.9.6/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v5.9.6/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v5.9.6/api-reference/sms-suppression'},
                                {text: 'Settings', link: '/v5.9.6/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v5.9.6/api-reference/eventtracking'},
                                {text: 'System', link: '/v5.9.6/api-reference/system'},
                                {text: 'Monitoring', link: '/v5.9.6/api-reference/monitoring'},
                                {text: 'Users', link: '/v5.9.6/api-reference/users'},
                                {text: 'Segments', link: '/v5.9.6/api-reference/segments'},
                                {text: 'Subscribers', link: '/v5.9.6/api-reference/subscribers'},
                                {text: 'Internal', link: '/v5.9.6/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v5.9.6/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v6_0_0_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v6.0.0/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v6.0.0/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v6.0.0/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v6.0.0/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v6.0.0/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v6.0.0/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v6.0.0/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v6.0.0/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v6.0.0/getting-started/octeth-configuration'},
                        {text: 'Whitelabel Deployment Checklist', link: '/v6.0.0/getting-started/whitelabel-deployment-checklist'},
                        {text: 'Google Postmaster Tools Integration', link: '/v6.0.0/getting-started/google-postmaster-integration'},
                        {text: 'Monitoring', link: '/v6.0.0/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v6.0.0/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v6.0.0/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v6.0.0/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v6.0.0/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v6.0.0/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'NEW USER INTERFACE',
                    collapsed: true,
                    items: [
                        {text: 'Overview', link: '/v6.0.0/new-user-interface/'},
                        {text: 'Branding', link: '/v6.0.0/new-user-interface/branding'},
                        {text: 'Setting Up Billing', link: '/v6.0.0/new-user-interface/billing-setup'},
                        {text: 'Payment Gateways', link: '/v6.0.0/new-user-interface/payment-gateways'},
                        {text: 'Running Billing', link: '/v6.0.0/new-user-interface/billing-operations'},
                        {text: 'Configuration Reference', link: '/v6.0.0/new-user-interface/configuration-reference'},
                        {text: 'Troubleshooting', link: '/v6.0.0/new-user-interface/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v6.0.0/using-octeth/users'},
                                {text: 'Subscribers', link: '/v6.0.0/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v6.0.0/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v6.0.0/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v6.0.0/using-octeth/journeys'},
                                {text: 'Segments', link: '/v6.0.0/using-octeth/segments'},
                                {text: 'Tags', link: '/v6.0.0/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v6.0.0/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v6.0.0/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v6.0.0/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v6.0.0/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v6.0.0/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v6.0.0/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v6.0.0/using-octeth/sms-messages'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v6.0.0/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v6.0.0/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v6.0.0/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v6.0.0/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v6.0.0/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v6.0.0/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v6.0.0/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v6.0.0/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v6.0.0/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v6.0.0/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v6.0.0/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v6.0.0/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v6.0.0/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v6.0.0/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v6.0.0/api-reference/error-handling'},
                                {text: 'Behavior Changes in v6.0.0', link: '/v6.0.0/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v6.0.0/api-reference/admin'},
                                {text: 'Bounce Processing', link: '/v6.0.0/api-reference/bounce'},
                                {text: 'Reports', link: '/v6.0.0/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v6.0.0/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v6.0.0/api-reference/campaigns'},
                                {text: 'Saved Search Filters', link: '/v6.0.0/api-reference/search'},
                                {text: 'Custom Fields', link: '/v6.0.0/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v6.0.0/api-reference/deliveryservers'},
                                {text: 'SMS Gateways', link: '/v6.0.0/api-reference/sms-gateways'},
                                {text: 'Google Postmaster Tools', link: '/v6.0.0/api-reference/postmaster'},
                                {text: 'DNS', link: '/v6.0.0/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v6.0.0/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v6.0.0/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v6.0.0/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v6.0.0/api-reference/lists'},
                                {text: 'Personalization', link: '/v6.0.0/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v6.0.0/api-reference/rebranding'},
                                {text: 'Clients (removed)', link: '/v6.0.0/api-reference/clients'},
                                {text: 'Emails', link: '/v6.0.0/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v6.0.0/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v6.0.0/api-reference/user-webhooks'},
                                {text: 'User Sender Domains', link: '/v6.0.0/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v6.0.0/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v6.0.0/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v6.0.0/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v6.0.0/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v6.0.0/api-reference/sms-suppression'},
                                {text: 'SMS Campaigns', link: '/v6.0.0/api-reference/sms-campaigns'},
                                {text: 'SMS Reporting', link: '/v6.0.0/api-reference/sms-reporting'},
                                {text: 'Settings', link: '/v6.0.0/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v6.0.0/api-reference/eventtracking'},
                                {text: 'System', link: '/v6.0.0/api-reference/system'},
                                {text: 'Monitoring', link: '/v6.0.0/api-reference/monitoring'},
                                {text: 'Users', link: '/v6.0.0/api-reference/users'},
                                {text: 'Segments', link: '/v6.0.0/api-reference/segments'},
                                {text: 'Subscribers', link: '/v6.0.0/api-reference/subscribers'},
                                {text: 'Internal', link: '/v6.0.0/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v6.0.0/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v6_0_1_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v6.0.1/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v6.0.1/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v6.0.1/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v6.0.1/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v6.0.1/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v6.0.1/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v6.0.1/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v6.0.1/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v6.0.1/getting-started/octeth-configuration'},
                        {text: 'Whitelabel Deployment Checklist', link: '/v6.0.1/getting-started/whitelabel-deployment-checklist'},
                        {text: 'Google Postmaster Tools Integration', link: '/v6.0.1/getting-started/google-postmaster-integration'},
                        {text: 'Monitoring', link: '/v6.0.1/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v6.0.1/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v6.0.1/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v6.0.1/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v6.0.1/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v6.0.1/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'NEW USER INTERFACE',
                    collapsed: true,
                    items: [
                        {text: 'Overview', link: '/v6.0.1/new-user-interface/'},
                        {text: 'Branding', link: '/v6.0.1/new-user-interface/branding'},
                        {text: 'Setting Up Billing', link: '/v6.0.1/new-user-interface/billing-setup'},
                        {text: 'Payment Gateways', link: '/v6.0.1/new-user-interface/payment-gateways'},
                        {text: 'Running Billing', link: '/v6.0.1/new-user-interface/billing-operations'},
                        {text: 'Webhooks', link: '/v6.0.1/new-user-interface/webhooks'},
                        {text: 'SMS Campaigns', link: '/v6.0.1/new-user-interface/sms-campaigns'},
                        {text: 'Configuration Reference', link: '/v6.0.1/new-user-interface/configuration-reference'},
                        {text: 'Troubleshooting', link: '/v6.0.1/new-user-interface/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v6.0.1/using-octeth/users'},
                                {text: 'Subscribers', link: '/v6.0.1/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v6.0.1/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v6.0.1/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v6.0.1/using-octeth/journeys'},
                                {text: 'Segments', link: '/v6.0.1/using-octeth/segments'},
                                {text: 'Tags', link: '/v6.0.1/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v6.0.1/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v6.0.1/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v6.0.1/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v6.0.1/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v6.0.1/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v6.0.1/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v6.0.1/using-octeth/sms-messages'},
                                {text: 'Xeebi SMS Gateway', link: '/v6.0.1/using-octeth/sms-gateways/xeebi'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v6.0.1/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v6.0.1/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v6.0.1/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v6.0.1/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v6.0.1/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v6.0.1/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v6.0.1/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }, {
                            text: 'Administration', items: [
                                {text: 'Security Settings', link: '/v6.0.1/using-octeth/administration/security'},
                                {text: 'License', link: '/v6.0.1/using-octeth/administration/license'},
                                {text: 'Sender Domain Health', link: '/v6.0.1/using-octeth/administration/sender-domain-health'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v6.0.1/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v6.0.1/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v6.0.1/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v6.0.1/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v6.0.1/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v6.0.1/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v6.0.1/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v6.0.1/api-reference/error-handling'},
                                {text: 'Behavior Changes in v6.0.1', link: '/v6.0.1/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v6.0.1/api-reference/admin'},
                                {text: 'Bounce Processing', link: '/v6.0.1/api-reference/bounce'},
                                {text: 'Reports', link: '/v6.0.1/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v6.0.1/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v6.0.1/api-reference/campaigns'},
                                {text: 'Saved Search Filters', link: '/v6.0.1/api-reference/search'},
                                {text: 'Custom Fields', link: '/v6.0.1/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v6.0.1/api-reference/deliveryservers'},
                                {text: 'SMS Gateways', link: '/v6.0.1/api-reference/sms-gateways'},
                                {text: 'Google Postmaster Tools', link: '/v6.0.1/api-reference/postmaster'},
                                {text: 'DNS', link: '/v6.0.1/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v6.0.1/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v6.0.1/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v6.0.1/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v6.0.1/api-reference/lists'},
                                {text: 'Personalization', link: '/v6.0.1/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v6.0.1/api-reference/rebranding'},
                                {text: 'Clients (removed)', link: '/v6.0.1/api-reference/clients'},
                                {text: 'Emails', link: '/v6.0.1/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v6.0.1/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v6.0.1/api-reference/user-webhooks'},
                                {text: 'User Sender Domains', link: '/v6.0.1/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v6.0.1/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v6.0.1/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v6.0.1/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v6.0.1/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v6.0.1/api-reference/sms-suppression'},
                                {text: 'SMS Campaigns', link: '/v6.0.1/api-reference/sms-campaigns'},
                                {text: 'SMS Reporting', link: '/v6.0.1/api-reference/sms-reporting'},
                                {text: 'Settings', link: '/v6.0.1/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v6.0.1/api-reference/eventtracking'},
                                {text: 'System', link: '/v6.0.1/api-reference/system'},
                                {text: 'Monitoring', link: '/v6.0.1/api-reference/monitoring'},
                                {text: 'Users', link: '/v6.0.1/api-reference/users'},
                                {text: 'Segments', link: '/v6.0.1/api-reference/segments'},
                                {text: 'Subscribers', link: '/v6.0.1/api-reference/subscribers'},
                                {text: 'Internal', link: '/v6.0.1/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v6.0.1/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v6_0_12_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Try Octeth', link: '/try-octeth'},
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v6.0.12/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v6.0.12/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v6.0.12/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v6.0.12/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v6.0.12/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v6.0.12/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v6.0.12/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v6.0.12/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v6.0.12/getting-started/octeth-configuration'},
                        {text: 'Email Verification', link: '/v6.0.12/getting-started/email-verification'},
                        {text: 'Whitelabel Deployment Checklist', link: '/v6.0.12/getting-started/whitelabel-deployment-checklist'},
                        {text: 'Monitoring', link: '/v6.0.12/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v6.0.12/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v6.0.12/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v6.0.12/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v6.0.12/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v6.0.12/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'NEW USER INTERFACE',
                    collapsed: true,
                    items: [
                        {text: 'Overview', link: '/v6.0.12/new-user-interface/'},
                        {text: 'The Staff Dashboard', link: '/v6.0.12/new-user-interface/staff-dashboard'},
                        {text: 'Managing Users in the Staff Area', link: '/v6.0.12/new-user-interface/staff-users'},
                        {text: 'Managing User Groups in the Staff Area', link: '/v6.0.12/new-user-interface/staff-user-groups'},
                        {text: 'Managing Sub-admins in the Staff Area', link: '/v6.0.12/new-user-interface/staff-sub-admins'},
                        {text: 'Searching Subscribers in the Staff Area', link: '/v6.0.12/new-user-interface/staff-subscriber-search'},
                        {text: 'The Staff Campaign Report', link: '/v6.0.12/new-user-interface/staff-campaign-report'},
                        {text: 'The List Freshness Report', link: '/v6.0.12/new-user-interface/staff-list-freshness'},
                        {text: 'The Staff Sender Domain Health Report', link: '/v6.0.12/new-user-interface/staff-sender-domain-health'},
                        {text: 'The Staff SMS Campaigns Screen', link: '/v6.0.12/new-user-interface/staff-sms-campaigns'},
                        {text: 'The Staff Inbound SMS Screen', link: '/v6.0.12/new-user-interface/staff-sms-inbound'},
                        {text: 'The Staff SMS Settings Screen', link: '/v6.0.12/new-user-interface/staff-sms-settings'},
                        {text: 'The Staff SMS Suppression Screen', link: '/v6.0.12/new-user-interface/staff-sms-suppression'},
                        {text: 'Staff Preferences', link: '/v6.0.12/new-user-interface/staff-preferences'},
                        {text: 'Staff Sign-up', link: '/v6.0.12/new-user-interface/staff-signup'},
                        {text: 'Google Sign-in', link: '/v6.0.12/new-user-interface/google-sign-in'},
                        {text: 'Reviewing New Accounts', link: '/v6.0.12/new-user-interface/staff-account-review'},
                        {text: 'Branding from the Staff Area', link: '/v6.0.12/new-user-interface/staff-branding'},
                        {text: 'Managing Delivery Servers in the Staff Area', link: '/v6.0.12/new-user-interface/staff-delivery-servers'},
                        {text: 'The Staff Email Delivery Screen', link: '/v6.0.12/new-user-interface/staff-email-delivery'},
                        {text: 'Routing Email by Recipient Mail Server', link: '/v6.0.12/new-user-interface/staff-delivery-routes'},
                        {text: 'Routing Segments Through Delivery Servers', link: '/v6.0.12/new-user-interface/staff-segment-routing'},
                        {text: 'Managing SMS Gateways in the Staff Area', link: '/v6.0.12/new-user-interface/staff-sms-gateways'},
                        {text: 'The Default Opt-in Email', link: '/v6.0.12/new-user-interface/staff-optin-email'},
                        {text: 'Managing Global Custom Fields in the Staff Area', link: '/v6.0.12/new-user-interface/staff-custom-fields'},
                        {text: 'Media Library', link: '/v6.0.12/new-user-interface/media-library'},
                        {text: 'Staff Uploads and Media', link: '/v6.0.12/new-user-interface/staff-uploads-media'},
                        {text: 'The Staff S2S Postback Screen', link: '/v6.0.12/new-user-interface/staff-s2s-postback'},
                        {text: 'Managing SSO Sources in the Staff Area', link: '/v6.0.12/new-user-interface/staff-sso'},
                        {text: 'Staff Integrations', link: '/v6.0.12/new-user-interface/staff-integrations'},
                        {text: 'The Staff Plugins Screen', link: '/v6.0.12/new-user-interface/staff-plugins'},
                        {text: 'The Staff Bounce Processing Screen', link: '/v6.0.12/new-user-interface/staff-bounces'},
                        {text: 'The Staff Email Suppression Screen', link: '/v6.0.12/new-user-interface/staff-email-suppression'},
                        {text: 'Your Staff Profile', link: '/v6.0.12/new-user-interface/staff-profile'},
                        {text: 'The Staff System Screen', link: '/v6.0.12/new-user-interface/staff-system'},
                        {text: 'The Staff Workers Screen', link: '/v6.0.12/new-user-interface/staff-workers'},
                        {text: 'The Staff Security Screen', link: '/v6.0.12/new-user-interface/staff-security'},
                        {text: 'The Staff Logs Screen', link: '/v6.0.12/new-user-interface/staff-logs'},
                        {text: 'Branding', link: '/v6.0.12/new-user-interface/branding'},
                        {text: 'Setting Up Billing', link: '/v6.0.12/new-user-interface/billing-setup'},
                        {text: 'Payment Gateways', link: '/v6.0.12/new-user-interface/payment-gateways'},
                        {text: 'Running Billing', link: '/v6.0.12/new-user-interface/billing-operations'},
                        {text: 'Webhooks', link: '/v6.0.12/new-user-interface/webhooks'},
                        {text: 'SMS Campaigns', link: '/v6.0.12/new-user-interface/sms-campaigns'},
                        {text: 'Keitaro for SMS', link: '/v6.0.12/new-user-interface/sms-keitaro'},
                        {text: 'Connect Claude or ChatGPT', link: '/v6.0.12/new-user-interface/ai-assistants'},
                        {text: 'Team Members', link: '/v6.0.12/new-user-interface/team-members'},
                        {text: 'Configuration Reference', link: '/v6.0.12/new-user-interface/configuration-reference'},
                        {text: 'Troubleshooting', link: '/v6.0.12/new-user-interface/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v6.0.12/using-octeth/users'},
                                {text: 'Subscribers', link: '/v6.0.12/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v6.0.12/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v6.0.12/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v6.0.12/using-octeth/journeys'},
                                {text: 'Segments', link: '/v6.0.12/using-octeth/segments'},
                                {text: 'Tags', link: '/v6.0.12/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v6.0.12/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v6.0.12/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v6.0.12/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v6.0.12/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v6.0.12/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v6.0.12/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v6.0.12/using-octeth/sms-messages'},
                                {text: 'Xeebi SMS Gateway', link: '/v6.0.12/using-octeth/sms-gateways/xeebi'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v6.0.12/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v6.0.12/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v6.0.12/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v6.0.12/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'GreenArrow Engine Setup', link: '/v6.0.12/using-octeth/email-deliverability/greenarrow'},
                                {text: 'KumoMTA Setup', link: '/v6.0.12/using-octeth/email-deliverability/kumomta'},
                                {text: 'PowerMTA Setup', link: '/v6.0.12/using-octeth/email-deliverability/powermta'},
                                {text: 'Unsubscriptions', link: '/v6.0.12/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v6.0.12/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v6.0.12/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }, {
                            text: 'Administration', items: [
                                {text: 'Security Settings', link: '/v6.0.12/using-octeth/administration/security'},
                                {text: 'Abuse Protection', link: '/v6.0.12/using-octeth/administration/abuse-protection'},
                                {text: 'License', link: '/v6.0.12/using-octeth/administration/license'},
                                {text: 'Sender Domain Health', link: '/v6.0.12/using-octeth/administration/sender-domain-health'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v6.0.12/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v6.0.12/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v6.0.12/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v6.0.12/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v6.0.12/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v6.0.12/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v6.0.12/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v6.0.12/api-reference/error-handling'},
                                {text: 'Behavior Changes in v6.0.12', link: '/v6.0.12/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v6.0.12/api-reference/admin'},
                                {text: 'Setup and Alerts', link: '/v6.0.12/api-reference/setup'},
                                {text: 'Bounce Processing', link: '/v6.0.12/api-reference/bounce'},
                                {text: 'Reports', link: '/v6.0.12/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v6.0.12/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v6.0.12/api-reference/campaigns'},
                                {text: 'Search', link: '/v6.0.12/api-reference/search'},
                                {text: 'Custom Fields', link: '/v6.0.12/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v6.0.12/api-reference/deliveryservers'},
                                {text: 'SMS Gateways', link: '/v6.0.12/api-reference/sms-gateways'},
                                {text: 'Google Postmaster Tools', link: '/v6.0.12/api-reference/postmaster'},
                                {text: 'DNS', link: '/v6.0.12/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v6.0.12/api-reference/emailgateway'},
                                {text: 'Email Verification', link: '/v6.0.12/api-reference/email-verification'},
                                {text: 'Journeys', link: '/v6.0.12/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v6.0.12/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v6.0.12/api-reference/lists'},
                                {text: 'Personalization', link: '/v6.0.12/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v6.0.12/api-reference/rebranding'},
                                {text: 'Clients (removed)', link: '/v6.0.12/api-reference/clients'},
                                {text: 'Emails', link: '/v6.0.12/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v6.0.12/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v6.0.12/api-reference/user-webhooks'},
                                {text: 'User Integrations', link: '/v6.0.12/api-reference/user-integrations'},
                                {text: 'User Sender Domains', link: '/v6.0.12/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v6.0.12/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v6.0.12/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v6.0.12/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v6.0.12/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v6.0.12/api-reference/sms-suppression'},
                                {text: 'SMS Campaigns', link: '/v6.0.12/api-reference/sms-campaigns'},
                                {text: 'SMS Reporting', link: '/v6.0.12/api-reference/sms-reporting'},
                                {text: 'Settings', link: '/v6.0.12/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v6.0.12/api-reference/eventtracking'},
                                {text: 'System', link: '/v6.0.12/api-reference/system'},
                                {text: 'Monitoring', link: '/v6.0.12/api-reference/monitoring'},
                                {text: 'Users', link: '/v6.0.12/api-reference/users'},
                                {text: 'Team Members', link: '/v6.0.12/api-reference/team-members'},
                                {text: 'Segments', link: '/v6.0.12/api-reference/segments'},
                                {text: 'Subscribers', link: '/v6.0.12/api-reference/subscribers'},
                                {text: 'Internal', link: '/v6.0.12/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v6.0.12/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v6_0_11_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Try Octeth', link: '/try-octeth'},
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v6.0.11/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v6.0.11/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v6.0.11/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v6.0.11/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v6.0.11/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v6.0.11/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v6.0.11/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v6.0.11/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v6.0.11/getting-started/octeth-configuration'},
                        {text: 'Email Verification', link: '/v6.0.11/getting-started/email-verification'},
                        {text: 'Whitelabel Deployment Checklist', link: '/v6.0.11/getting-started/whitelabel-deployment-checklist'},
                        {text: 'Monitoring', link: '/v6.0.11/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v6.0.11/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v6.0.11/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v6.0.11/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v6.0.11/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v6.0.11/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'NEW USER INTERFACE',
                    collapsed: true,
                    items: [
                        {text: 'Overview', link: '/v6.0.11/new-user-interface/'},
                        {text: 'The Staff Dashboard', link: '/v6.0.11/new-user-interface/staff-dashboard'},
                        {text: 'Managing Users in the Staff Area', link: '/v6.0.11/new-user-interface/staff-users'},
                        {text: 'Managing User Groups in the Staff Area', link: '/v6.0.11/new-user-interface/staff-user-groups'},
                        {text: 'Managing Sub-admins in the Staff Area', link: '/v6.0.11/new-user-interface/staff-sub-admins'},
                        {text: 'Searching Subscribers in the Staff Area', link: '/v6.0.11/new-user-interface/staff-subscriber-search'},
                        {text: 'The Staff Campaign Report', link: '/v6.0.11/new-user-interface/staff-campaign-report'},
                        {text: 'The List Freshness Report', link: '/v6.0.11/new-user-interface/staff-list-freshness'},
                        {text: 'The Staff Sender Domain Health Report', link: '/v6.0.11/new-user-interface/staff-sender-domain-health'},
                        {text: 'The Staff SMS Campaigns Screen', link: '/v6.0.11/new-user-interface/staff-sms-campaigns'},
                        {text: 'The Staff Inbound SMS Screen', link: '/v6.0.11/new-user-interface/staff-sms-inbound'},
                        {text: 'The Staff SMS Settings Screen', link: '/v6.0.11/new-user-interface/staff-sms-settings'},
                        {text: 'The Staff SMS Suppression Screen', link: '/v6.0.11/new-user-interface/staff-sms-suppression'},
                        {text: 'Staff Preferences', link: '/v6.0.11/new-user-interface/staff-preferences'},
                        {text: 'Staff Sign-up', link: '/v6.0.11/new-user-interface/staff-signup'},
                        {text: 'Google Sign-in', link: '/v6.0.11/new-user-interface/google-sign-in'},
                        {text: 'Reviewing New Accounts', link: '/v6.0.11/new-user-interface/staff-account-review'},
                        {text: 'Branding from the Staff Area', link: '/v6.0.11/new-user-interface/staff-branding'},
                        {text: 'Managing Delivery Servers in the Staff Area', link: '/v6.0.11/new-user-interface/staff-delivery-servers'},
                        {text: 'The Staff Email Delivery Screen', link: '/v6.0.11/new-user-interface/staff-email-delivery'},
                        {text: 'Routing Email by Recipient Mail Server', link: '/v6.0.11/new-user-interface/staff-delivery-routes'},
                        {text: 'Routing Segments Through Delivery Servers', link: '/v6.0.11/new-user-interface/staff-segment-routing'},
                        {text: 'Managing SMS Gateways in the Staff Area', link: '/v6.0.11/new-user-interface/staff-sms-gateways'},
                        {text: 'The Default Opt-in Email', link: '/v6.0.11/new-user-interface/staff-optin-email'},
                        {text: 'Managing Global Custom Fields in the Staff Area', link: '/v6.0.11/new-user-interface/staff-custom-fields'},
                        {text: 'Media Library', link: '/v6.0.11/new-user-interface/media-library'},
                        {text: 'Staff Uploads and Media', link: '/v6.0.11/new-user-interface/staff-uploads-media'},
                        {text: 'The Staff S2S Postback Screen', link: '/v6.0.11/new-user-interface/staff-s2s-postback'},
                        {text: 'Managing SSO Sources in the Staff Area', link: '/v6.0.11/new-user-interface/staff-sso'},
                        {text: 'Staff Integrations', link: '/v6.0.11/new-user-interface/staff-integrations'},
                        {text: 'The Staff Plugins Screen', link: '/v6.0.11/new-user-interface/staff-plugins'},
                        {text: 'The Staff Bounce Processing Screen', link: '/v6.0.11/new-user-interface/staff-bounces'},
                        {text: 'The Staff Email Suppression Screen', link: '/v6.0.11/new-user-interface/staff-email-suppression'},
                        {text: 'Your Staff Profile', link: '/v6.0.11/new-user-interface/staff-profile'},
                        {text: 'The Staff System Screen', link: '/v6.0.11/new-user-interface/staff-system'},
                        {text: 'The Staff Workers Screen', link: '/v6.0.11/new-user-interface/staff-workers'},
                        {text: 'The Staff Security Screen', link: '/v6.0.11/new-user-interface/staff-security'},
                        {text: 'The Staff Logs Screen', link: '/v6.0.11/new-user-interface/staff-logs'},
                        {text: 'Branding', link: '/v6.0.11/new-user-interface/branding'},
                        {text: 'Setting Up Billing', link: '/v6.0.11/new-user-interface/billing-setup'},
                        {text: 'Payment Gateways', link: '/v6.0.11/new-user-interface/payment-gateways'},
                        {text: 'Running Billing', link: '/v6.0.11/new-user-interface/billing-operations'},
                        {text: 'Webhooks', link: '/v6.0.11/new-user-interface/webhooks'},
                        {text: 'SMS Campaigns', link: '/v6.0.11/new-user-interface/sms-campaigns'},
                        {text: 'Keitaro for SMS', link: '/v6.0.11/new-user-interface/sms-keitaro'},
                        {text: 'Connect Claude or ChatGPT', link: '/v6.0.11/new-user-interface/ai-assistants'},
                        {text: 'Team Members', link: '/v6.0.11/new-user-interface/team-members'},
                        {text: 'Configuration Reference', link: '/v6.0.11/new-user-interface/configuration-reference'},
                        {text: 'Troubleshooting', link: '/v6.0.11/new-user-interface/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v6.0.11/using-octeth/users'},
                                {text: 'Subscribers', link: '/v6.0.11/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v6.0.11/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v6.0.11/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v6.0.11/using-octeth/journeys'},
                                {text: 'Segments', link: '/v6.0.11/using-octeth/segments'},
                                {text: 'Tags', link: '/v6.0.11/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v6.0.11/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v6.0.11/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v6.0.11/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v6.0.11/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v6.0.11/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v6.0.11/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v6.0.11/using-octeth/sms-messages'},
                                {text: 'Xeebi SMS Gateway', link: '/v6.0.11/using-octeth/sms-gateways/xeebi'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v6.0.11/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v6.0.11/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v6.0.11/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v6.0.11/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'GreenArrow Engine Setup', link: '/v6.0.11/using-octeth/email-deliverability/greenarrow'},
                                {text: 'KumoMTA Setup', link: '/v6.0.11/using-octeth/email-deliverability/kumomta'},
                                {text: 'PowerMTA Setup', link: '/v6.0.11/using-octeth/email-deliverability/powermta'},
                                {text: 'Unsubscriptions', link: '/v6.0.11/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v6.0.11/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v6.0.11/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }, {
                            text: 'Administration', items: [
                                {text: 'Security Settings', link: '/v6.0.11/using-octeth/administration/security'},
                                {text: 'Abuse Protection', link: '/v6.0.11/using-octeth/administration/abuse-protection'},
                                {text: 'License', link: '/v6.0.11/using-octeth/administration/license'},
                                {text: 'Sender Domain Health', link: '/v6.0.11/using-octeth/administration/sender-domain-health'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v6.0.11/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v6.0.11/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v6.0.11/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v6.0.11/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v6.0.11/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v6.0.11/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v6.0.11/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v6.0.11/api-reference/error-handling'},
                                {text: 'Behavior Changes in v6.0.11', link: '/v6.0.11/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v6.0.11/api-reference/admin'},
                                {text: 'Setup and Alerts', link: '/v6.0.11/api-reference/setup'},
                                {text: 'Bounce Processing', link: '/v6.0.11/api-reference/bounce'},
                                {text: 'Reports', link: '/v6.0.11/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v6.0.11/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v6.0.11/api-reference/campaigns'},
                                {text: 'Search', link: '/v6.0.11/api-reference/search'},
                                {text: 'Custom Fields', link: '/v6.0.11/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v6.0.11/api-reference/deliveryservers'},
                                {text: 'SMS Gateways', link: '/v6.0.11/api-reference/sms-gateways'},
                                {text: 'Google Postmaster Tools', link: '/v6.0.11/api-reference/postmaster'},
                                {text: 'DNS', link: '/v6.0.11/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v6.0.11/api-reference/emailgateway'},
                                {text: 'Email Verification', link: '/v6.0.11/api-reference/email-verification'},
                                {text: 'Journeys', link: '/v6.0.11/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v6.0.11/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v6.0.11/api-reference/lists'},
                                {text: 'Personalization', link: '/v6.0.11/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v6.0.11/api-reference/rebranding'},
                                {text: 'Clients (removed)', link: '/v6.0.11/api-reference/clients'},
                                {text: 'Emails', link: '/v6.0.11/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v6.0.11/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v6.0.11/api-reference/user-webhooks'},
                                {text: 'User Integrations', link: '/v6.0.11/api-reference/user-integrations'},
                                {text: 'User Sender Domains', link: '/v6.0.11/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v6.0.11/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v6.0.11/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v6.0.11/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v6.0.11/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v6.0.11/api-reference/sms-suppression'},
                                {text: 'SMS Campaigns', link: '/v6.0.11/api-reference/sms-campaigns'},
                                {text: 'SMS Reporting', link: '/v6.0.11/api-reference/sms-reporting'},
                                {text: 'Settings', link: '/v6.0.11/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v6.0.11/api-reference/eventtracking'},
                                {text: 'System', link: '/v6.0.11/api-reference/system'},
                                {text: 'Monitoring', link: '/v6.0.11/api-reference/monitoring'},
                                {text: 'Users', link: '/v6.0.11/api-reference/users'},
                                {text: 'Team Members', link: '/v6.0.11/api-reference/team-members'},
                                {text: 'Segments', link: '/v6.0.11/api-reference/segments'},
                                {text: 'Subscribers', link: '/v6.0.11/api-reference/subscribers'},
                                {text: 'Internal', link: '/v6.0.11/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v6.0.11/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v6_0_10_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Try Octeth', link: '/try-octeth'},
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v6.0.10/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v6.0.10/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v6.0.10/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v6.0.10/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v6.0.10/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v6.0.10/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v6.0.10/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v6.0.10/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v6.0.10/getting-started/octeth-configuration'},
                        {text: 'Email Verification', link: '/v6.0.10/getting-started/email-verification'},
                        {text: 'Whitelabel Deployment Checklist', link: '/v6.0.10/getting-started/whitelabel-deployment-checklist'},
                        {text: 'Monitoring', link: '/v6.0.10/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v6.0.10/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v6.0.10/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v6.0.10/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v6.0.10/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v6.0.10/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'NEW USER INTERFACE',
                    collapsed: true,
                    items: [
                        {text: 'Overview', link: '/v6.0.10/new-user-interface/'},
                        {text: 'The Staff Dashboard', link: '/v6.0.10/new-user-interface/staff-dashboard'},
                        {text: 'Managing Users in the Staff Area', link: '/v6.0.10/new-user-interface/staff-users'},
                        {text: 'Managing User Groups in the Staff Area', link: '/v6.0.10/new-user-interface/staff-user-groups'},
                        {text: 'Managing Sub-admins in the Staff Area', link: '/v6.0.10/new-user-interface/staff-sub-admins'},
                        {text: 'Searching Subscribers in the Staff Area', link: '/v6.0.10/new-user-interface/staff-subscriber-search'},
                        {text: 'The Staff Campaign Report', link: '/v6.0.10/new-user-interface/staff-campaign-report'},
                        {text: 'The List Freshness Report', link: '/v6.0.10/new-user-interface/staff-list-freshness'},
                        {text: 'The Staff Sender Domain Health Report', link: '/v6.0.10/new-user-interface/staff-sender-domain-health'},
                        {text: 'The Staff SMS Campaigns Screen', link: '/v6.0.10/new-user-interface/staff-sms-campaigns'},
                        {text: 'The Staff Inbound SMS Screen', link: '/v6.0.10/new-user-interface/staff-sms-inbound'},
                        {text: 'The Staff SMS Settings Screen', link: '/v6.0.10/new-user-interface/staff-sms-settings'},
                        {text: 'The Staff SMS Suppression Screen', link: '/v6.0.10/new-user-interface/staff-sms-suppression'},
                        {text: 'Staff Preferences', link: '/v6.0.10/new-user-interface/staff-preferences'},
                        {text: 'Staff Sign-up', link: '/v6.0.10/new-user-interface/staff-signup'},
                        {text: 'Google Sign-in', link: '/v6.0.10/new-user-interface/google-sign-in'},
                        {text: 'Reviewing New Accounts', link: '/v6.0.10/new-user-interface/staff-account-review'},
                        {text: 'Branding from the Staff Area', link: '/v6.0.10/new-user-interface/staff-branding'},
                        {text: 'Managing Delivery Servers in the Staff Area', link: '/v6.0.10/new-user-interface/staff-delivery-servers'},
                        {text: 'The Staff Email Delivery Screen', link: '/v6.0.10/new-user-interface/staff-email-delivery'},
                        {text: 'Routing Email by Recipient Mail Server', link: '/v6.0.10/new-user-interface/staff-delivery-routes'},
                        {text: 'Routing Segments Through Delivery Servers', link: '/v6.0.10/new-user-interface/staff-segment-routing'},
                        {text: 'Managing SMS Gateways in the Staff Area', link: '/v6.0.10/new-user-interface/staff-sms-gateways'},
                        {text: 'The Default Opt-in Email', link: '/v6.0.10/new-user-interface/staff-optin-email'},
                        {text: 'Managing Global Custom Fields in the Staff Area', link: '/v6.0.10/new-user-interface/staff-custom-fields'},
                        {text: 'Media Library', link: '/v6.0.10/new-user-interface/media-library'},
                        {text: 'Staff Uploads and Media', link: '/v6.0.10/new-user-interface/staff-uploads-media'},
                        {text: 'The Staff S2S Postback Screen', link: '/v6.0.10/new-user-interface/staff-s2s-postback'},
                        {text: 'Managing SSO Sources in the Staff Area', link: '/v6.0.10/new-user-interface/staff-sso'},
                        {text: 'Staff Integrations', link: '/v6.0.10/new-user-interface/staff-integrations'},
                        {text: 'The Staff Plugins Screen', link: '/v6.0.10/new-user-interface/staff-plugins'},
                        {text: 'The Staff Bounce Processing Screen', link: '/v6.0.10/new-user-interface/staff-bounces'},
                        {text: 'The Staff Email Suppression Screen', link: '/v6.0.10/new-user-interface/staff-email-suppression'},
                        {text: 'Your Staff Profile', link: '/v6.0.10/new-user-interface/staff-profile'},
                        {text: 'The Staff System Screen', link: '/v6.0.10/new-user-interface/staff-system'},
                        {text: 'The Staff Workers Screen', link: '/v6.0.10/new-user-interface/staff-workers'},
                        {text: 'The Staff Security Screen', link: '/v6.0.10/new-user-interface/staff-security'},
                        {text: 'The Staff Logs Screen', link: '/v6.0.10/new-user-interface/staff-logs'},
                        {text: 'Branding', link: '/v6.0.10/new-user-interface/branding'},
                        {text: 'Setting Up Billing', link: '/v6.0.10/new-user-interface/billing-setup'},
                        {text: 'Payment Gateways', link: '/v6.0.10/new-user-interface/payment-gateways'},
                        {text: 'Running Billing', link: '/v6.0.10/new-user-interface/billing-operations'},
                        {text: 'Webhooks', link: '/v6.0.10/new-user-interface/webhooks'},
                        {text: 'SMS Campaigns', link: '/v6.0.10/new-user-interface/sms-campaigns'},
                        {text: 'Keitaro for SMS', link: '/v6.0.10/new-user-interface/sms-keitaro'},
                        {text: 'Connect Claude or ChatGPT', link: '/v6.0.10/new-user-interface/ai-assistants'},
                        {text: 'Team Members', link: '/v6.0.10/new-user-interface/team-members'},
                        {text: 'Configuration Reference', link: '/v6.0.10/new-user-interface/configuration-reference'},
                        {text: 'Troubleshooting', link: '/v6.0.10/new-user-interface/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v6.0.10/using-octeth/users'},
                                {text: 'Subscribers', link: '/v6.0.10/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v6.0.10/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v6.0.10/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v6.0.10/using-octeth/journeys'},
                                {text: 'Segments', link: '/v6.0.10/using-octeth/segments'},
                                {text: 'Tags', link: '/v6.0.10/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v6.0.10/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v6.0.10/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v6.0.10/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v6.0.10/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v6.0.10/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v6.0.10/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v6.0.10/using-octeth/sms-messages'},
                                {text: 'Xeebi SMS Gateway', link: '/v6.0.10/using-octeth/sms-gateways/xeebi'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v6.0.10/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v6.0.10/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v6.0.10/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v6.0.10/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v6.0.10/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v6.0.10/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v6.0.10/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }, {
                            text: 'Administration', items: [
                                {text: 'Security Settings', link: '/v6.0.10/using-octeth/administration/security'},
                                {text: 'Abuse Protection', link: '/v6.0.10/using-octeth/administration/abuse-protection'},
                                {text: 'License', link: '/v6.0.10/using-octeth/administration/license'},
                                {text: 'Sender Domain Health', link: '/v6.0.10/using-octeth/administration/sender-domain-health'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v6.0.10/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v6.0.10/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v6.0.10/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v6.0.10/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v6.0.10/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v6.0.10/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v6.0.10/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v6.0.10/api-reference/error-handling'},
                                {text: 'Behavior Changes in v6.0.10', link: '/v6.0.10/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v6.0.10/api-reference/admin'},
                                {text: 'Setup and Alerts', link: '/v6.0.10/api-reference/setup'},
                                {text: 'Bounce Processing', link: '/v6.0.10/api-reference/bounce'},
                                {text: 'Reports', link: '/v6.0.10/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v6.0.10/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v6.0.10/api-reference/campaigns'},
                                {text: 'Search', link: '/v6.0.10/api-reference/search'},
                                {text: 'Custom Fields', link: '/v6.0.10/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v6.0.10/api-reference/deliveryservers'},
                                {text: 'SMS Gateways', link: '/v6.0.10/api-reference/sms-gateways'},
                                {text: 'Google Postmaster Tools', link: '/v6.0.10/api-reference/postmaster'},
                                {text: 'DNS', link: '/v6.0.10/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v6.0.10/api-reference/emailgateway'},
                                {text: 'Email Verification', link: '/v6.0.10/api-reference/email-verification'},
                                {text: 'Journeys', link: '/v6.0.10/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v6.0.10/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v6.0.10/api-reference/lists'},
                                {text: 'Personalization', link: '/v6.0.10/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v6.0.10/api-reference/rebranding'},
                                {text: 'Clients (removed)', link: '/v6.0.10/api-reference/clients'},
                                {text: 'Emails', link: '/v6.0.10/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v6.0.10/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v6.0.10/api-reference/user-webhooks'},
                                {text: 'User Integrations', link: '/v6.0.10/api-reference/user-integrations'},
                                {text: 'User Sender Domains', link: '/v6.0.10/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v6.0.10/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v6.0.10/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v6.0.10/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v6.0.10/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v6.0.10/api-reference/sms-suppression'},
                                {text: 'SMS Campaigns', link: '/v6.0.10/api-reference/sms-campaigns'},
                                {text: 'SMS Reporting', link: '/v6.0.10/api-reference/sms-reporting'},
                                {text: 'Settings', link: '/v6.0.10/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v6.0.10/api-reference/eventtracking'},
                                {text: 'System', link: '/v6.0.10/api-reference/system'},
                                {text: 'Monitoring', link: '/v6.0.10/api-reference/monitoring'},
                                {text: 'Users', link: '/v6.0.10/api-reference/users'},
                                {text: 'Team Members', link: '/v6.0.10/api-reference/team-members'},
                                {text: 'Segments', link: '/v6.0.10/api-reference/segments'},
                                {text: 'Subscribers', link: '/v6.0.10/api-reference/subscribers'},
                                {text: 'Internal', link: '/v6.0.10/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v6.0.10/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v6_0_9_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Try Octeth', link: '/try-octeth'},
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v6.0.9/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v6.0.9/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v6.0.9/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v6.0.9/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v6.0.9/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v6.0.9/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v6.0.9/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v6.0.9/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v6.0.9/getting-started/octeth-configuration'},
                        {text: 'Email Verification', link: '/v6.0.9/getting-started/email-verification'},
                        {text: 'Whitelabel Deployment Checklist', link: '/v6.0.9/getting-started/whitelabel-deployment-checklist'},
                        {text: 'Monitoring', link: '/v6.0.9/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v6.0.9/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v6.0.9/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v6.0.9/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v6.0.9/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v6.0.9/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'NEW USER INTERFACE',
                    collapsed: true,
                    items: [
                        {text: 'Overview', link: '/v6.0.9/new-user-interface/'},
                        {text: 'The Staff Dashboard', link: '/v6.0.9/new-user-interface/staff-dashboard'},
                        {text: 'Managing Users in the Staff Area', link: '/v6.0.9/new-user-interface/staff-users'},
                        {text: 'Managing User Groups in the Staff Area', link: '/v6.0.9/new-user-interface/staff-user-groups'},
                        {text: 'Managing Sub-admins in the Staff Area', link: '/v6.0.9/new-user-interface/staff-sub-admins'},
                        {text: 'Searching Subscribers in the Staff Area', link: '/v6.0.9/new-user-interface/staff-subscriber-search'},
                        {text: 'The Staff Campaign Report', link: '/v6.0.9/new-user-interface/staff-campaign-report'},
                        {text: 'The List Freshness Report', link: '/v6.0.9/new-user-interface/staff-list-freshness'},
                        {text: 'The Staff Sender Domain Health Report', link: '/v6.0.9/new-user-interface/staff-sender-domain-health'},
                        {text: 'The Staff SMS Campaigns Screen', link: '/v6.0.9/new-user-interface/staff-sms-campaigns'},
                        {text: 'The Staff Inbound SMS Screen', link: '/v6.0.9/new-user-interface/staff-sms-inbound'},
                        {text: 'The Staff SMS Settings Screen', link: '/v6.0.9/new-user-interface/staff-sms-settings'},
                        {text: 'The Staff SMS Suppression Screen', link: '/v6.0.9/new-user-interface/staff-sms-suppression'},
                        {text: 'Staff Preferences', link: '/v6.0.9/new-user-interface/staff-preferences'},
                        {text: 'Staff Sign-up', link: '/v6.0.9/new-user-interface/staff-signup'},
                        {text: 'Google Sign-in', link: '/v6.0.9/new-user-interface/google-sign-in'},
                        {text: 'Reviewing New Accounts', link: '/v6.0.9/new-user-interface/staff-account-review'},
                        {text: 'Branding from the Staff Area', link: '/v6.0.9/new-user-interface/staff-branding'},
                        {text: 'Managing Delivery Servers in the Staff Area', link: '/v6.0.9/new-user-interface/staff-delivery-servers'},
                        {text: 'The Staff Email Delivery Screen', link: '/v6.0.9/new-user-interface/staff-email-delivery'},
                        {text: 'Routing Email by Recipient Mail Server', link: '/v6.0.9/new-user-interface/staff-delivery-routes'},
                        {text: 'Routing Segments Through Delivery Servers', link: '/v6.0.9/new-user-interface/staff-segment-routing'},
                        {text: 'Managing SMS Gateways in the Staff Area', link: '/v6.0.9/new-user-interface/staff-sms-gateways'},
                        {text: 'The Default Opt-in Email', link: '/v6.0.9/new-user-interface/staff-optin-email'},
                        {text: 'Managing Global Custom Fields in the Staff Area', link: '/v6.0.9/new-user-interface/staff-custom-fields'},
                        {text: 'Media Library', link: '/v6.0.9/new-user-interface/media-library'},
                        {text: 'Staff Uploads and Media', link: '/v6.0.9/new-user-interface/staff-uploads-media'},
                        {text: 'The Staff S2S Postback Screen', link: '/v6.0.9/new-user-interface/staff-s2s-postback'},
                        {text: 'Managing SSO Sources in the Staff Area', link: '/v6.0.9/new-user-interface/staff-sso'},
                        {text: 'Staff Integrations', link: '/v6.0.9/new-user-interface/staff-integrations'},
                        {text: 'The Staff Plugins Screen', link: '/v6.0.9/new-user-interface/staff-plugins'},
                        {text: 'The Staff Bounce Processing Screen', link: '/v6.0.9/new-user-interface/staff-bounces'},
                        {text: 'The Staff Email Suppression Screen', link: '/v6.0.9/new-user-interface/staff-email-suppression'},
                        {text: 'Your Staff Profile', link: '/v6.0.9/new-user-interface/staff-profile'},
                        {text: 'The Staff System Screen', link: '/v6.0.9/new-user-interface/staff-system'},
                        {text: 'The Staff Workers Screen', link: '/v6.0.9/new-user-interface/staff-workers'},
                        {text: 'The Staff Security Screen', link: '/v6.0.9/new-user-interface/staff-security'},
                        {text: 'The Staff Logs Screen', link: '/v6.0.9/new-user-interface/staff-logs'},
                        {text: 'Branding', link: '/v6.0.9/new-user-interface/branding'},
                        {text: 'Setting Up Billing', link: '/v6.0.9/new-user-interface/billing-setup'},
                        {text: 'Payment Gateways', link: '/v6.0.9/new-user-interface/payment-gateways'},
                        {text: 'Running Billing', link: '/v6.0.9/new-user-interface/billing-operations'},
                        {text: 'Webhooks', link: '/v6.0.9/new-user-interface/webhooks'},
                        {text: 'SMS Campaigns', link: '/v6.0.9/new-user-interface/sms-campaigns'},
                        {text: 'Keitaro for SMS', link: '/v6.0.9/new-user-interface/sms-keitaro'},
                        {text: 'Connect Claude or ChatGPT', link: '/v6.0.9/new-user-interface/ai-assistants'},
                        {text: 'Team Members', link: '/v6.0.9/new-user-interface/team-members'},
                        {text: 'Configuration Reference', link: '/v6.0.9/new-user-interface/configuration-reference'},
                        {text: 'Troubleshooting', link: '/v6.0.9/new-user-interface/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v6.0.9/using-octeth/users'},
                                {text: 'Subscribers', link: '/v6.0.9/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v6.0.9/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v6.0.9/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v6.0.9/using-octeth/journeys'},
                                {text: 'Segments', link: '/v6.0.9/using-octeth/segments'},
                                {text: 'Tags', link: '/v6.0.9/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v6.0.9/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v6.0.9/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v6.0.9/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v6.0.9/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v6.0.9/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v6.0.9/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v6.0.9/using-octeth/sms-messages'},
                                {text: 'Xeebi SMS Gateway', link: '/v6.0.9/using-octeth/sms-gateways/xeebi'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v6.0.9/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v6.0.9/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v6.0.9/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v6.0.9/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v6.0.9/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v6.0.9/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v6.0.9/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }, {
                            text: 'Administration', items: [
                                {text: 'Security Settings', link: '/v6.0.9/using-octeth/administration/security'},
                                {text: 'Abuse Protection', link: '/v6.0.9/using-octeth/administration/abuse-protection'},
                                {text: 'License', link: '/v6.0.9/using-octeth/administration/license'},
                                {text: 'Sender Domain Health', link: '/v6.0.9/using-octeth/administration/sender-domain-health'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v6.0.9/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v6.0.9/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v6.0.9/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v6.0.9/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v6.0.9/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v6.0.9/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v6.0.9/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v6.0.9/api-reference/error-handling'},
                                {text: 'Behavior Changes in v6.0.9', link: '/v6.0.9/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v6.0.9/api-reference/admin'},
                                {text: 'Setup and Alerts', link: '/v6.0.9/api-reference/setup'},
                                {text: 'Bounce Processing', link: '/v6.0.9/api-reference/bounce'},
                                {text: 'Reports', link: '/v6.0.9/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v6.0.9/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v6.0.9/api-reference/campaigns'},
                                {text: 'Search', link: '/v6.0.9/api-reference/search'},
                                {text: 'Custom Fields', link: '/v6.0.9/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v6.0.9/api-reference/deliveryservers'},
                                {text: 'SMS Gateways', link: '/v6.0.9/api-reference/sms-gateways'},
                                {text: 'Google Postmaster Tools', link: '/v6.0.9/api-reference/postmaster'},
                                {text: 'DNS', link: '/v6.0.9/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v6.0.9/api-reference/emailgateway'},
                                {text: 'Email Verification', link: '/v6.0.9/api-reference/email-verification'},
                                {text: 'Journeys', link: '/v6.0.9/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v6.0.9/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v6.0.9/api-reference/lists'},
                                {text: 'Personalization', link: '/v6.0.9/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v6.0.9/api-reference/rebranding'},
                                {text: 'Clients (removed)', link: '/v6.0.9/api-reference/clients'},
                                {text: 'Emails', link: '/v6.0.9/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v6.0.9/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v6.0.9/api-reference/user-webhooks'},
                                {text: 'User Integrations', link: '/v6.0.9/api-reference/user-integrations'},
                                {text: 'User Sender Domains', link: '/v6.0.9/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v6.0.9/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v6.0.9/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v6.0.9/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v6.0.9/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v6.0.9/api-reference/sms-suppression'},
                                {text: 'SMS Campaigns', link: '/v6.0.9/api-reference/sms-campaigns'},
                                {text: 'SMS Reporting', link: '/v6.0.9/api-reference/sms-reporting'},
                                {text: 'Settings', link: '/v6.0.9/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v6.0.9/api-reference/eventtracking'},
                                {text: 'System', link: '/v6.0.9/api-reference/system'},
                                {text: 'Monitoring', link: '/v6.0.9/api-reference/monitoring'},
                                {text: 'Users', link: '/v6.0.9/api-reference/users'},
                                {text: 'Team Members', link: '/v6.0.9/api-reference/team-members'},
                                {text: 'Segments', link: '/v6.0.9/api-reference/segments'},
                                {text: 'Subscribers', link: '/v6.0.9/api-reference/subscribers'},
                                {text: 'Internal', link: '/v6.0.9/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v6.0.9/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v6_0_8_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Try Octeth', link: '/try-octeth'},
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v6.0.8/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v6.0.8/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v6.0.8/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v6.0.8/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v6.0.8/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v6.0.8/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v6.0.8/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v6.0.8/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v6.0.8/getting-started/octeth-configuration'},
                        {text: 'Email Verification', link: '/v6.0.8/getting-started/email-verification'},
                        {text: 'Whitelabel Deployment Checklist', link: '/v6.0.8/getting-started/whitelabel-deployment-checklist'},
                        {text: 'Monitoring', link: '/v6.0.8/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v6.0.8/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v6.0.8/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v6.0.8/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v6.0.8/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v6.0.8/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'NEW USER INTERFACE',
                    collapsed: true,
                    items: [
                        {text: 'Overview', link: '/v6.0.8/new-user-interface/'},
                        {text: 'The Staff Dashboard', link: '/v6.0.8/new-user-interface/staff-dashboard'},
                        {text: 'Managing Users in the Staff Area', link: '/v6.0.8/new-user-interface/staff-users'},
                        {text: 'Managing User Groups in the Staff Area', link: '/v6.0.8/new-user-interface/staff-user-groups'},
                        {text: 'Managing Sub-admins in the Staff Area', link: '/v6.0.8/new-user-interface/staff-sub-admins'},
                        {text: 'Searching Subscribers in the Staff Area', link: '/v6.0.8/new-user-interface/staff-subscriber-search'},
                        {text: 'The Staff Campaign Report', link: '/v6.0.8/new-user-interface/staff-campaign-report'},
                        {text: 'The List Freshness Report', link: '/v6.0.8/new-user-interface/staff-list-freshness'},
                        {text: 'The Staff Sender Domain Health Report', link: '/v6.0.8/new-user-interface/staff-sender-domain-health'},
                        {text: 'The Staff SMS Campaigns Screen', link: '/v6.0.8/new-user-interface/staff-sms-campaigns'},
                        {text: 'The Staff Inbound SMS Screen', link: '/v6.0.8/new-user-interface/staff-sms-inbound'},
                        {text: 'The Staff SMS Settings Screen', link: '/v6.0.8/new-user-interface/staff-sms-settings'},
                        {text: 'The Staff SMS Suppression Screen', link: '/v6.0.8/new-user-interface/staff-sms-suppression'},
                        {text: 'Staff Preferences', link: '/v6.0.8/new-user-interface/staff-preferences'},
                        {text: 'Staff Sign-up', link: '/v6.0.8/new-user-interface/staff-signup'},
                        {text: 'Google Sign-in', link: '/v6.0.8/new-user-interface/google-sign-in'},
                        {text: 'Reviewing New Accounts', link: '/v6.0.8/new-user-interface/staff-account-review'},
                        {text: 'Branding from the Staff Area', link: '/v6.0.8/new-user-interface/staff-branding'},
                        {text: 'Managing Delivery Servers in the Staff Area', link: '/v6.0.8/new-user-interface/staff-delivery-servers'},
                        {text: 'The Staff Email Delivery Screen', link: '/v6.0.8/new-user-interface/staff-email-delivery'},
                        {text: 'Routing Email by Recipient Mail Server', link: '/v6.0.8/new-user-interface/staff-delivery-routes'},
                        {text: 'Routing Segments Through Delivery Servers', link: '/v6.0.8/new-user-interface/staff-segment-routing'},
                        {text: 'Managing SMS Gateways in the Staff Area', link: '/v6.0.8/new-user-interface/staff-sms-gateways'},
                        {text: 'The Default Opt-in Email', link: '/v6.0.8/new-user-interface/staff-optin-email'},
                        {text: 'Managing Global Custom Fields in the Staff Area', link: '/v6.0.8/new-user-interface/staff-custom-fields'},
                        {text: 'Media Library', link: '/v6.0.8/new-user-interface/media-library'},
                        {text: 'Staff Uploads and Media', link: '/v6.0.8/new-user-interface/staff-uploads-media'},
                        {text: 'The Staff S2S Postback Screen', link: '/v6.0.8/new-user-interface/staff-s2s-postback'},
                        {text: 'Managing SSO Sources in the Staff Area', link: '/v6.0.8/new-user-interface/staff-sso'},
                        {text: 'Staff Integrations', link: '/v6.0.8/new-user-interface/staff-integrations'},
                        {text: 'The Staff Plugins Screen', link: '/v6.0.8/new-user-interface/staff-plugins'},
                        {text: 'The Staff Bounce Processing Screen', link: '/v6.0.8/new-user-interface/staff-bounces'},
                        {text: 'The Staff Email Suppression Screen', link: '/v6.0.8/new-user-interface/staff-email-suppression'},
                        {text: 'Your Staff Profile', link: '/v6.0.8/new-user-interface/staff-profile'},
                        {text: 'The Staff System Screen', link: '/v6.0.8/new-user-interface/staff-system'},
                        {text: 'The Staff Workers Screen', link: '/v6.0.8/new-user-interface/staff-workers'},
                        {text: 'The Staff Security Screen', link: '/v6.0.8/new-user-interface/staff-security'},
                        {text: 'The Staff Logs Screen', link: '/v6.0.8/new-user-interface/staff-logs'},
                        {text: 'Branding', link: '/v6.0.8/new-user-interface/branding'},
                        {text: 'Setting Up Billing', link: '/v6.0.8/new-user-interface/billing-setup'},
                        {text: 'Payment Gateways', link: '/v6.0.8/new-user-interface/payment-gateways'},
                        {text: 'Running Billing', link: '/v6.0.8/new-user-interface/billing-operations'},
                        {text: 'Webhooks', link: '/v6.0.8/new-user-interface/webhooks'},
                        {text: 'SMS Campaigns', link: '/v6.0.8/new-user-interface/sms-campaigns'},
                        {text: 'Keitaro for SMS', link: '/v6.0.8/new-user-interface/sms-keitaro'},
                        {text: 'Connect Claude or ChatGPT', link: '/v6.0.8/new-user-interface/ai-assistants'},
                        {text: 'Team Members', link: '/v6.0.8/new-user-interface/team-members'},
                        {text: 'Configuration Reference', link: '/v6.0.8/new-user-interface/configuration-reference'},
                        {text: 'Troubleshooting', link: '/v6.0.8/new-user-interface/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v6.0.8/using-octeth/users'},
                                {text: 'Subscribers', link: '/v6.0.8/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v6.0.8/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v6.0.8/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v6.0.8/using-octeth/journeys'},
                                {text: 'Segments', link: '/v6.0.8/using-octeth/segments'},
                                {text: 'Tags', link: '/v6.0.8/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v6.0.8/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v6.0.8/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v6.0.8/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v6.0.8/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v6.0.8/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v6.0.8/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v6.0.8/using-octeth/sms-messages'},
                                {text: 'Xeebi SMS Gateway', link: '/v6.0.8/using-octeth/sms-gateways/xeebi'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v6.0.8/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v6.0.8/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v6.0.8/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v6.0.8/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v6.0.8/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v6.0.8/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v6.0.8/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }, {
                            text: 'Administration', items: [
                                {text: 'Security Settings', link: '/v6.0.8/using-octeth/administration/security'},
                                {text: 'Abuse Protection', link: '/v6.0.8/using-octeth/administration/abuse-protection'},
                                {text: 'License', link: '/v6.0.8/using-octeth/administration/license'},
                                {text: 'Sender Domain Health', link: '/v6.0.8/using-octeth/administration/sender-domain-health'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v6.0.8/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v6.0.8/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v6.0.8/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v6.0.8/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v6.0.8/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v6.0.8/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v6.0.8/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v6.0.8/api-reference/error-handling'},
                                {text: 'Behavior Changes in v6.0.8', link: '/v6.0.8/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v6.0.8/api-reference/admin'},
                                {text: 'Setup and Alerts', link: '/v6.0.8/api-reference/setup'},
                                {text: 'Bounce Processing', link: '/v6.0.8/api-reference/bounce'},
                                {text: 'Reports', link: '/v6.0.8/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v6.0.8/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v6.0.8/api-reference/campaigns'},
                                {text: 'Search', link: '/v6.0.8/api-reference/search'},
                                {text: 'Custom Fields', link: '/v6.0.8/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v6.0.8/api-reference/deliveryservers'},
                                {text: 'SMS Gateways', link: '/v6.0.8/api-reference/sms-gateways'},
                                {text: 'Google Postmaster Tools', link: '/v6.0.8/api-reference/postmaster'},
                                {text: 'DNS', link: '/v6.0.8/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v6.0.8/api-reference/emailgateway'},
                                {text: 'Email Verification', link: '/v6.0.8/api-reference/email-verification'},
                                {text: 'Journeys', link: '/v6.0.8/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v6.0.8/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v6.0.8/api-reference/lists'},
                                {text: 'Personalization', link: '/v6.0.8/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v6.0.8/api-reference/rebranding'},
                                {text: 'Clients (removed)', link: '/v6.0.8/api-reference/clients'},
                                {text: 'Emails', link: '/v6.0.8/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v6.0.8/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v6.0.8/api-reference/user-webhooks'},
                                {text: 'User Integrations', link: '/v6.0.8/api-reference/user-integrations'},
                                {text: 'User Sender Domains', link: '/v6.0.8/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v6.0.8/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v6.0.8/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v6.0.8/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v6.0.8/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v6.0.8/api-reference/sms-suppression'},
                                {text: 'SMS Campaigns', link: '/v6.0.8/api-reference/sms-campaigns'},
                                {text: 'SMS Reporting', link: '/v6.0.8/api-reference/sms-reporting'},
                                {text: 'Settings', link: '/v6.0.8/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v6.0.8/api-reference/eventtracking'},
                                {text: 'System', link: '/v6.0.8/api-reference/system'},
                                {text: 'Monitoring', link: '/v6.0.8/api-reference/monitoring'},
                                {text: 'Users', link: '/v6.0.8/api-reference/users'},
                                {text: 'Team Members', link: '/v6.0.8/api-reference/team-members'},
                                {text: 'Segments', link: '/v6.0.8/api-reference/segments'},
                                {text: 'Subscribers', link: '/v6.0.8/api-reference/subscribers'},
                                {text: 'Internal', link: '/v6.0.8/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v6.0.8/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v6_0_7_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Try Octeth', link: '/try-octeth'},
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v6.0.7/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v6.0.7/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v6.0.7/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v6.0.7/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v6.0.7/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v6.0.7/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v6.0.7/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v6.0.7/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v6.0.7/getting-started/octeth-configuration'},
                        {text: 'Email Verification', link: '/v6.0.7/getting-started/email-verification'},
                        {text: 'Whitelabel Deployment Checklist', link: '/v6.0.7/getting-started/whitelabel-deployment-checklist'},
                        {text: 'Monitoring', link: '/v6.0.7/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v6.0.7/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v6.0.7/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v6.0.7/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v6.0.7/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v6.0.7/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'NEW USER INTERFACE',
                    collapsed: true,
                    items: [
                        {text: 'Overview', link: '/v6.0.7/new-user-interface/'},
                        {text: 'The Staff Dashboard', link: '/v6.0.7/new-user-interface/staff-dashboard'},
                        {text: 'Managing Users in the Staff Area', link: '/v6.0.7/new-user-interface/staff-users'},
                        {text: 'Managing User Groups in the Staff Area', link: '/v6.0.7/new-user-interface/staff-user-groups'},
                        {text: 'Managing Sub-admins in the Staff Area', link: '/v6.0.7/new-user-interface/staff-sub-admins'},
                        {text: 'Searching Subscribers in the Staff Area', link: '/v6.0.7/new-user-interface/staff-subscriber-search'},
                        {text: 'The Staff Campaign Report', link: '/v6.0.7/new-user-interface/staff-campaign-report'},
                        {text: 'The List Freshness Report', link: '/v6.0.7/new-user-interface/staff-list-freshness'},
                        {text: 'The Staff Sender Domain Health Report', link: '/v6.0.7/new-user-interface/staff-sender-domain-health'},
                        {text: 'The Staff SMS Campaigns Screen', link: '/v6.0.7/new-user-interface/staff-sms-campaigns'},
                        {text: 'The Staff Inbound SMS Screen', link: '/v6.0.7/new-user-interface/staff-sms-inbound'},
                        {text: 'The Staff SMS Settings Screen', link: '/v6.0.7/new-user-interface/staff-sms-settings'},
                        {text: 'The Staff SMS Suppression Screen', link: '/v6.0.7/new-user-interface/staff-sms-suppression'},
                        {text: 'Staff Preferences', link: '/v6.0.7/new-user-interface/staff-preferences'},
                        {text: 'Staff Sign-up', link: '/v6.0.7/new-user-interface/staff-signup'},
                        {text: 'Google Sign-in', link: '/v6.0.7/new-user-interface/google-sign-in'},
                        {text: 'Reviewing New Accounts', link: '/v6.0.7/new-user-interface/staff-account-review'},
                        {text: 'Branding from the Staff Area', link: '/v6.0.7/new-user-interface/staff-branding'},
                        {text: 'Managing Delivery Servers in the Staff Area', link: '/v6.0.7/new-user-interface/staff-delivery-servers'},
                        {text: 'The Staff Email Delivery Screen', link: '/v6.0.7/new-user-interface/staff-email-delivery'},
                        {text: 'Routing Email by Recipient Mail Server', link: '/v6.0.7/new-user-interface/staff-delivery-routes'},
                        {text: 'Routing Segments Through Delivery Servers', link: '/v6.0.7/new-user-interface/staff-segment-routing'},
                        {text: 'Managing SMS Gateways in the Staff Area', link: '/v6.0.7/new-user-interface/staff-sms-gateways'},
                        {text: 'The Default Opt-in Email', link: '/v6.0.7/new-user-interface/staff-optin-email'},
                        {text: 'Managing Global Custom Fields in the Staff Area', link: '/v6.0.7/new-user-interface/staff-custom-fields'},
                        {text: 'Staff Uploads and Media', link: '/v6.0.7/new-user-interface/staff-uploads-media'},
                        {text: 'The Staff S2S Postback Screen', link: '/v6.0.7/new-user-interface/staff-s2s-postback'},
                        {text: 'Managing SSO Sources in the Staff Area', link: '/v6.0.7/new-user-interface/staff-sso'},
                        {text: 'Staff Integrations', link: '/v6.0.7/new-user-interface/staff-integrations'},
                        {text: 'The Staff Plugins Screen', link: '/v6.0.7/new-user-interface/staff-plugins'},
                        {text: 'The Staff Bounce Processing Screen', link: '/v6.0.7/new-user-interface/staff-bounces'},
                        {text: 'The Staff Email Suppression Screen', link: '/v6.0.7/new-user-interface/staff-email-suppression'},
                        {text: 'Your Staff Profile', link: '/v6.0.7/new-user-interface/staff-profile'},
                        {text: 'The Staff System Screen', link: '/v6.0.7/new-user-interface/staff-system'},
                        {text: 'The Staff Workers Screen', link: '/v6.0.7/new-user-interface/staff-workers'},
                        {text: 'The Staff Security Screen', link: '/v6.0.7/new-user-interface/staff-security'},
                        {text: 'The Staff Logs Screen', link: '/v6.0.7/new-user-interface/staff-logs'},
                        {text: 'Branding', link: '/v6.0.7/new-user-interface/branding'},
                        {text: 'Setting Up Billing', link: '/v6.0.7/new-user-interface/billing-setup'},
                        {text: 'Payment Gateways', link: '/v6.0.7/new-user-interface/payment-gateways'},
                        {text: 'Running Billing', link: '/v6.0.7/new-user-interface/billing-operations'},
                        {text: 'Webhooks', link: '/v6.0.7/new-user-interface/webhooks'},
                        {text: 'SMS Campaigns', link: '/v6.0.7/new-user-interface/sms-campaigns'},
                        {text: 'Keitaro for SMS', link: '/v6.0.7/new-user-interface/sms-keitaro'},
                        {text: 'Connect Claude or ChatGPT', link: '/v6.0.7/new-user-interface/ai-assistants'},
                        {text: 'Team Members', link: '/v6.0.7/new-user-interface/team-members'},
                        {text: 'Configuration Reference', link: '/v6.0.7/new-user-interface/configuration-reference'},
                        {text: 'Troubleshooting', link: '/v6.0.7/new-user-interface/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v6.0.7/using-octeth/users'},
                                {text: 'Subscribers', link: '/v6.0.7/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v6.0.7/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v6.0.7/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v6.0.7/using-octeth/journeys'},
                                {text: 'Segments', link: '/v6.0.7/using-octeth/segments'},
                                {text: 'Tags', link: '/v6.0.7/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v6.0.7/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v6.0.7/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v6.0.7/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v6.0.7/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v6.0.7/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v6.0.7/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v6.0.7/using-octeth/sms-messages'},
                                {text: 'Xeebi SMS Gateway', link: '/v6.0.7/using-octeth/sms-gateways/xeebi'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v6.0.7/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v6.0.7/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v6.0.7/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v6.0.7/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v6.0.7/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v6.0.7/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v6.0.7/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }, {
                            text: 'Administration', items: [
                                {text: 'Security Settings', link: '/v6.0.7/using-octeth/administration/security'},
                                {text: 'Abuse Protection', link: '/v6.0.7/using-octeth/administration/abuse-protection'},
                                {text: 'License', link: '/v6.0.7/using-octeth/administration/license'},
                                {text: 'Sender Domain Health', link: '/v6.0.7/using-octeth/administration/sender-domain-health'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v6.0.7/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v6.0.7/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v6.0.7/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v6.0.7/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v6.0.7/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v6.0.7/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v6.0.7/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v6.0.7/api-reference/error-handling'},
                                {text: 'Behavior Changes in v6.0.7', link: '/v6.0.7/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v6.0.7/api-reference/admin'},
                                {text: 'Setup and Alerts', link: '/v6.0.7/api-reference/setup'},
                                {text: 'Bounce Processing', link: '/v6.0.7/api-reference/bounce'},
                                {text: 'Reports', link: '/v6.0.7/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v6.0.7/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v6.0.7/api-reference/campaigns'},
                                {text: 'Search', link: '/v6.0.7/api-reference/search'},
                                {text: 'Custom Fields', link: '/v6.0.7/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v6.0.7/api-reference/deliveryservers'},
                                {text: 'SMS Gateways', link: '/v6.0.7/api-reference/sms-gateways'},
                                {text: 'Google Postmaster Tools', link: '/v6.0.7/api-reference/postmaster'},
                                {text: 'DNS', link: '/v6.0.7/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v6.0.7/api-reference/emailgateway'},
                                {text: 'Email Verification', link: '/v6.0.7/api-reference/email-verification'},
                                {text: 'Journeys', link: '/v6.0.7/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v6.0.7/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v6.0.7/api-reference/lists'},
                                {text: 'Personalization', link: '/v6.0.7/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v6.0.7/api-reference/rebranding'},
                                {text: 'Clients (removed)', link: '/v6.0.7/api-reference/clients'},
                                {text: 'Emails', link: '/v6.0.7/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v6.0.7/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v6.0.7/api-reference/user-webhooks'},
                                {text: 'User Integrations', link: '/v6.0.7/api-reference/user-integrations'},
                                {text: 'User Sender Domains', link: '/v6.0.7/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v6.0.7/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v6.0.7/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v6.0.7/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v6.0.7/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v6.0.7/api-reference/sms-suppression'},
                                {text: 'SMS Campaigns', link: '/v6.0.7/api-reference/sms-campaigns'},
                                {text: 'SMS Reporting', link: '/v6.0.7/api-reference/sms-reporting'},
                                {text: 'Settings', link: '/v6.0.7/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v6.0.7/api-reference/eventtracking'},
                                {text: 'System', link: '/v6.0.7/api-reference/system'},
                                {text: 'Monitoring', link: '/v6.0.7/api-reference/monitoring'},
                                {text: 'Users', link: '/v6.0.7/api-reference/users'},
                                {text: 'Team Members', link: '/v6.0.7/api-reference/team-members'},
                                {text: 'Segments', link: '/v6.0.7/api-reference/segments'},
                                {text: 'Subscribers', link: '/v6.0.7/api-reference/subscribers'},
                                {text: 'Internal', link: '/v6.0.7/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v6.0.7/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v6_0_6_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Try Octeth', link: '/try-octeth'},
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v6.0.6/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v6.0.6/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v6.0.6/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v6.0.6/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v6.0.6/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v6.0.6/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v6.0.6/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v6.0.6/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v6.0.6/getting-started/octeth-configuration'},
                        {text: 'Email Verification', link: '/v6.0.6/getting-started/email-verification'},
                        {text: 'Whitelabel Deployment Checklist', link: '/v6.0.6/getting-started/whitelabel-deployment-checklist'},
                        {text: 'Monitoring', link: '/v6.0.6/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v6.0.6/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v6.0.6/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v6.0.6/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v6.0.6/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v6.0.6/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'NEW USER INTERFACE',
                    collapsed: true,
                    items: [
                        {text: 'Overview', link: '/v6.0.6/new-user-interface/'},
                        {text: 'The Staff Dashboard', link: '/v6.0.6/new-user-interface/staff-dashboard'},
                        {text: 'Managing Users in the Staff Area', link: '/v6.0.6/new-user-interface/staff-users'},
                        {text: 'Managing User Groups in the Staff Area', link: '/v6.0.6/new-user-interface/staff-user-groups'},
                        {text: 'Managing Sub-admins in the Staff Area', link: '/v6.0.6/new-user-interface/staff-sub-admins'},
                        {text: 'Searching Subscribers in the Staff Area', link: '/v6.0.6/new-user-interface/staff-subscriber-search'},
                        {text: 'The Staff Campaign Report', link: '/v6.0.6/new-user-interface/staff-campaign-report'},
                        {text: 'The List Freshness Report', link: '/v6.0.6/new-user-interface/staff-list-freshness'},
                        {text: 'The Staff Sender Domain Health Report', link: '/v6.0.6/new-user-interface/staff-sender-domain-health'},
                        {text: 'The Staff SMS Campaigns Screen', link: '/v6.0.6/new-user-interface/staff-sms-campaigns'},
                        {text: 'The Staff Inbound SMS Screen', link: '/v6.0.6/new-user-interface/staff-sms-inbound'},
                        {text: 'The Staff SMS Settings Screen', link: '/v6.0.6/new-user-interface/staff-sms-settings'},
                        {text: 'The Staff SMS Suppression Screen', link: '/v6.0.6/new-user-interface/staff-sms-suppression'},
                        {text: 'Staff Preferences', link: '/v6.0.6/new-user-interface/staff-preferences'},
                        {text: 'Staff Sign-up', link: '/v6.0.6/new-user-interface/staff-signup'},
                        {text: 'Reviewing New Accounts', link: '/v6.0.6/new-user-interface/staff-account-review'},
                        {text: 'Branding from the Staff Area', link: '/v6.0.6/new-user-interface/staff-branding'},
                        {text: 'Managing Delivery Servers in the Staff Area', link: '/v6.0.6/new-user-interface/staff-delivery-servers'},
                        {text: 'The Staff Email Delivery Screen', link: '/v6.0.6/new-user-interface/staff-email-delivery'},
                        {text: 'Routing Email by Recipient Mail Server', link: '/v6.0.6/new-user-interface/staff-delivery-routes'},
                        {text: 'Routing Segments Through Delivery Servers', link: '/v6.0.6/new-user-interface/staff-segment-routing'},
                        {text: 'Managing SMS Gateways in the Staff Area', link: '/v6.0.6/new-user-interface/staff-sms-gateways'},
                        {text: 'The Default Opt-in Email', link: '/v6.0.6/new-user-interface/staff-optin-email'},
                        {text: 'Managing Global Custom Fields in the Staff Area', link: '/v6.0.6/new-user-interface/staff-custom-fields'},
                        {text: 'Staff Uploads and Media', link: '/v6.0.6/new-user-interface/staff-uploads-media'},
                        {text: 'The Staff S2S Postback Screen', link: '/v6.0.6/new-user-interface/staff-s2s-postback'},
                        {text: 'Managing SSO Sources in the Staff Area', link: '/v6.0.6/new-user-interface/staff-sso'},
                        {text: 'Staff Integrations', link: '/v6.0.6/new-user-interface/staff-integrations'},
                        {text: 'The Staff Plugins Screen', link: '/v6.0.6/new-user-interface/staff-plugins'},
                        {text: 'The Staff Bounce Processing Screen', link: '/v6.0.6/new-user-interface/staff-bounces'},
                        {text: 'The Staff Email Suppression Screen', link: '/v6.0.6/new-user-interface/staff-email-suppression'},
                        {text: 'Your Staff Profile', link: '/v6.0.6/new-user-interface/staff-profile'},
                        {text: 'The Staff System Screen', link: '/v6.0.6/new-user-interface/staff-system'},
                        {text: 'The Staff Workers Screen', link: '/v6.0.6/new-user-interface/staff-workers'},
                        {text: 'The Staff Security Screen', link: '/v6.0.6/new-user-interface/staff-security'},
                        {text: 'The Staff Logs Screen', link: '/v6.0.6/new-user-interface/staff-logs'},
                        {text: 'Branding', link: '/v6.0.6/new-user-interface/branding'},
                        {text: 'Setting Up Billing', link: '/v6.0.6/new-user-interface/billing-setup'},
                        {text: 'Payment Gateways', link: '/v6.0.6/new-user-interface/payment-gateways'},
                        {text: 'Running Billing', link: '/v6.0.6/new-user-interface/billing-operations'},
                        {text: 'Webhooks', link: '/v6.0.6/new-user-interface/webhooks'},
                        {text: 'SMS Campaigns', link: '/v6.0.6/new-user-interface/sms-campaigns'},
                        {text: 'Keitaro for SMS', link: '/v6.0.6/new-user-interface/sms-keitaro'},
                        {text: 'Connect Claude or ChatGPT', link: '/v6.0.6/new-user-interface/ai-assistants'},
                        {text: 'Team Members', link: '/v6.0.6/new-user-interface/team-members'},
                        {text: 'Configuration Reference', link: '/v6.0.6/new-user-interface/configuration-reference'},
                        {text: 'Troubleshooting', link: '/v6.0.6/new-user-interface/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v6.0.6/using-octeth/users'},
                                {text: 'Subscribers', link: '/v6.0.6/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v6.0.6/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v6.0.6/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v6.0.6/using-octeth/journeys'},
                                {text: 'Segments', link: '/v6.0.6/using-octeth/segments'},
                                {text: 'Tags', link: '/v6.0.6/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v6.0.6/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v6.0.6/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v6.0.6/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v6.0.6/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v6.0.6/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v6.0.6/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v6.0.6/using-octeth/sms-messages'},
                                {text: 'Xeebi SMS Gateway', link: '/v6.0.6/using-octeth/sms-gateways/xeebi'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v6.0.6/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v6.0.6/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v6.0.6/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v6.0.6/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v6.0.6/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v6.0.6/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v6.0.6/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }, {
                            text: 'Administration', items: [
                                {text: 'Security Settings', link: '/v6.0.6/using-octeth/administration/security'},
                                {text: 'Abuse Protection', link: '/v6.0.6/using-octeth/administration/abuse-protection'},
                                {text: 'License', link: '/v6.0.6/using-octeth/administration/license'},
                                {text: 'Sender Domain Health', link: '/v6.0.6/using-octeth/administration/sender-domain-health'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v6.0.6/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v6.0.6/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v6.0.6/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v6.0.6/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v6.0.6/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v6.0.6/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v6.0.6/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v6.0.6/api-reference/error-handling'},
                                {text: 'Behavior Changes in v6.0.6', link: '/v6.0.6/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v6.0.6/api-reference/admin'},
                                {text: 'Setup and Alerts', link: '/v6.0.6/api-reference/setup'},
                                {text: 'Bounce Processing', link: '/v6.0.6/api-reference/bounce'},
                                {text: 'Reports', link: '/v6.0.6/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v6.0.6/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v6.0.6/api-reference/campaigns'},
                                {text: 'Saved Search Filters', link: '/v6.0.6/api-reference/search'},
                                {text: 'Custom Fields', link: '/v6.0.6/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v6.0.6/api-reference/deliveryservers'},
                                {text: 'SMS Gateways', link: '/v6.0.6/api-reference/sms-gateways'},
                                {text: 'Google Postmaster Tools', link: '/v6.0.6/api-reference/postmaster'},
                                {text: 'DNS', link: '/v6.0.6/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v6.0.6/api-reference/emailgateway'},
                                {text: 'Email Verification', link: '/v6.0.6/api-reference/email-verification'},
                                {text: 'Journeys', link: '/v6.0.6/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v6.0.6/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v6.0.6/api-reference/lists'},
                                {text: 'Personalization', link: '/v6.0.6/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v6.0.6/api-reference/rebranding'},
                                {text: 'Clients (removed)', link: '/v6.0.6/api-reference/clients'},
                                {text: 'Emails', link: '/v6.0.6/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v6.0.6/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v6.0.6/api-reference/user-webhooks'},
                                {text: 'User Integrations', link: '/v6.0.6/api-reference/user-integrations'},
                                {text: 'User Sender Domains', link: '/v6.0.6/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v6.0.6/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v6.0.6/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v6.0.6/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v6.0.6/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v6.0.6/api-reference/sms-suppression'},
                                {text: 'SMS Campaigns', link: '/v6.0.6/api-reference/sms-campaigns'},
                                {text: 'SMS Reporting', link: '/v6.0.6/api-reference/sms-reporting'},
                                {text: 'Settings', link: '/v6.0.6/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v6.0.6/api-reference/eventtracking'},
                                {text: 'System', link: '/v6.0.6/api-reference/system'},
                                {text: 'Monitoring', link: '/v6.0.6/api-reference/monitoring'},
                                {text: 'Users', link: '/v6.0.6/api-reference/users'},
                                {text: 'Team Members', link: '/v6.0.6/api-reference/team-members'},
                                {text: 'Segments', link: '/v6.0.6/api-reference/segments'},
                                {text: 'Subscribers', link: '/v6.0.6/api-reference/subscribers'},
                                {text: 'Internal', link: '/v6.0.6/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v6.0.6/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v6_0_5_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Try Octeth', link: '/try-octeth'},
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v6.0.5/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v6.0.5/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v6.0.5/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v6.0.5/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v6.0.5/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v6.0.5/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v6.0.5/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v6.0.5/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v6.0.5/getting-started/octeth-configuration'},
                        {text: 'Whitelabel Deployment Checklist', link: '/v6.0.5/getting-started/whitelabel-deployment-checklist'},
                        {text: 'Monitoring', link: '/v6.0.5/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v6.0.5/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v6.0.5/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v6.0.5/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v6.0.5/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v6.0.5/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'NEW USER INTERFACE',
                    collapsed: true,
                    items: [
                        {text: 'Overview', link: '/v6.0.5/new-user-interface/'},
                        {text: 'The Staff Dashboard', link: '/v6.0.5/new-user-interface/staff-dashboard'},
                        {text: 'Managing Users in the Staff Area', link: '/v6.0.5/new-user-interface/staff-users'},
                        {text: 'Managing User Groups in the Staff Area', link: '/v6.0.5/new-user-interface/staff-user-groups'},
                        {text: 'Managing Sub-admins in the Staff Area', link: '/v6.0.5/new-user-interface/staff-sub-admins'},
                        {text: 'Searching Subscribers in the Staff Area', link: '/v6.0.5/new-user-interface/staff-subscriber-search'},
                        {text: 'The Staff Campaign Report', link: '/v6.0.5/new-user-interface/staff-campaign-report'},
                        {text: 'The List Freshness Report', link: '/v6.0.5/new-user-interface/staff-list-freshness'},
                        {text: 'The Staff Sender Domain Health Report', link: '/v6.0.5/new-user-interface/staff-sender-domain-health'},
                        {text: 'The Staff SMS Campaigns Screen', link: '/v6.0.5/new-user-interface/staff-sms-campaigns'},
                        {text: 'The Staff Inbound SMS Screen', link: '/v6.0.5/new-user-interface/staff-sms-inbound'},
                        {text: 'The Staff SMS Settings Screen', link: '/v6.0.5/new-user-interface/staff-sms-settings'},
                        {text: 'The Staff SMS Suppression Screen', link: '/v6.0.5/new-user-interface/staff-sms-suppression'},
                        {text: 'Staff Preferences', link: '/v6.0.5/new-user-interface/staff-preferences'},
                        {text: 'Branding from the Staff Area', link: '/v6.0.5/new-user-interface/staff-branding'},
                        {text: 'Managing Delivery Servers in the Staff Area', link: '/v6.0.5/new-user-interface/staff-delivery-servers'},
                        {text: 'The Staff Email Delivery Screen', link: '/v6.0.5/new-user-interface/staff-email-delivery'},
                        {text: 'Routing Email by Recipient Mail Server', link: '/v6.0.5/new-user-interface/staff-delivery-routes'},
                        {text: 'Routing Segments Through Delivery Servers', link: '/v6.0.5/new-user-interface/staff-segment-routing'},
                        {text: 'Managing SMS Gateways in the Staff Area', link: '/v6.0.5/new-user-interface/staff-sms-gateways'},
                        {text: 'The Default Opt-in Email', link: '/v6.0.5/new-user-interface/staff-optin-email'},
                        {text: 'Managing Global Custom Fields in the Staff Area', link: '/v6.0.5/new-user-interface/staff-custom-fields'},
                        {text: 'The Staff S2S Postback Screen', link: '/v6.0.5/new-user-interface/staff-s2s-postback'},
                        {text: 'Managing SSO Sources in the Staff Area', link: '/v6.0.5/new-user-interface/staff-sso'},
                        {text: 'Staff Integrations', link: '/v6.0.5/new-user-interface/staff-integrations'},
                        {text: 'The Staff Plugins Screen', link: '/v6.0.5/new-user-interface/staff-plugins'},
                        {text: 'The Staff Bounce Processing Screen', link: '/v6.0.5/new-user-interface/staff-bounces'},
                        {text: 'The Staff Email Suppression Screen', link: '/v6.0.5/new-user-interface/staff-email-suppression'},
                        {text: 'Your Staff Profile', link: '/v6.0.5/new-user-interface/staff-profile'},
                        {text: 'The Staff System Screen', link: '/v6.0.5/new-user-interface/staff-system'},
                        {text: 'The Staff Security Screen', link: '/v6.0.5/new-user-interface/staff-security'},
                        {text: 'The Staff Logs Screen', link: '/v6.0.5/new-user-interface/staff-logs'},
                        {text: 'Branding', link: '/v6.0.5/new-user-interface/branding'},
                        {text: 'Setting Up Billing', link: '/v6.0.5/new-user-interface/billing-setup'},
                        {text: 'Payment Gateways', link: '/v6.0.5/new-user-interface/payment-gateways'},
                        {text: 'Running Billing', link: '/v6.0.5/new-user-interface/billing-operations'},
                        {text: 'Webhooks', link: '/v6.0.5/new-user-interface/webhooks'},
                        {text: 'SMS Campaigns', link: '/v6.0.5/new-user-interface/sms-campaigns'},
                        {text: 'Keitaro for SMS', link: '/v6.0.5/new-user-interface/sms-keitaro'},
                        {text: 'Connect Claude or ChatGPT', link: '/v6.0.5/new-user-interface/ai-assistants'},
                        {text: 'Team Members', link: '/v6.0.5/new-user-interface/team-members'},
                        {text: 'Configuration Reference', link: '/v6.0.5/new-user-interface/configuration-reference'},
                        {text: 'Troubleshooting', link: '/v6.0.5/new-user-interface/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v6.0.5/using-octeth/users'},
                                {text: 'Subscribers', link: '/v6.0.5/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v6.0.5/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v6.0.5/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v6.0.5/using-octeth/journeys'},
                                {text: 'Segments', link: '/v6.0.5/using-octeth/segments'},
                                {text: 'Tags', link: '/v6.0.5/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v6.0.5/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v6.0.5/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v6.0.5/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v6.0.5/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v6.0.5/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v6.0.5/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v6.0.5/using-octeth/sms-messages'},
                                {text: 'Xeebi SMS Gateway', link: '/v6.0.5/using-octeth/sms-gateways/xeebi'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v6.0.5/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v6.0.5/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v6.0.5/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v6.0.5/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v6.0.5/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v6.0.5/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v6.0.5/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }, {
                            text: 'Administration', items: [
                                {text: 'Security Settings', link: '/v6.0.5/using-octeth/administration/security'},
                                {text: 'License', link: '/v6.0.5/using-octeth/administration/license'},
                                {text: 'Sender Domain Health', link: '/v6.0.5/using-octeth/administration/sender-domain-health'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v6.0.5/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v6.0.5/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v6.0.5/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v6.0.5/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v6.0.5/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v6.0.5/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v6.0.5/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v6.0.5/api-reference/error-handling'},
                                {text: 'Behavior Changes in v6.0.5', link: '/v6.0.5/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v6.0.5/api-reference/admin'},
                                {text: 'Setup and Alerts', link: '/v6.0.5/api-reference/setup'},
                                {text: 'Bounce Processing', link: '/v6.0.5/api-reference/bounce'},
                                {text: 'Reports', link: '/v6.0.5/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v6.0.5/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v6.0.5/api-reference/campaigns'},
                                {text: 'Saved Search Filters', link: '/v6.0.5/api-reference/search'},
                                {text: 'Custom Fields', link: '/v6.0.5/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v6.0.5/api-reference/deliveryservers'},
                                {text: 'SMS Gateways', link: '/v6.0.5/api-reference/sms-gateways'},
                                {text: 'Google Postmaster Tools', link: '/v6.0.5/api-reference/postmaster'},
                                {text: 'DNS', link: '/v6.0.5/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v6.0.5/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v6.0.5/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v6.0.5/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v6.0.5/api-reference/lists'},
                                {text: 'Personalization', link: '/v6.0.5/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v6.0.5/api-reference/rebranding'},
                                {text: 'Clients (removed)', link: '/v6.0.5/api-reference/clients'},
                                {text: 'Emails', link: '/v6.0.5/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v6.0.5/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v6.0.5/api-reference/user-webhooks'},
                                {text: 'User Integrations', link: '/v6.0.5/api-reference/user-integrations'},
                                {text: 'User Sender Domains', link: '/v6.0.5/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v6.0.5/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v6.0.5/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v6.0.5/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v6.0.5/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v6.0.5/api-reference/sms-suppression'},
                                {text: 'SMS Campaigns', link: '/v6.0.5/api-reference/sms-campaigns'},
                                {text: 'SMS Reporting', link: '/v6.0.5/api-reference/sms-reporting'},
                                {text: 'Settings', link: '/v6.0.5/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v6.0.5/api-reference/eventtracking'},
                                {text: 'System', link: '/v6.0.5/api-reference/system'},
                                {text: 'Monitoring', link: '/v6.0.5/api-reference/monitoring'},
                                {text: 'Users', link: '/v6.0.5/api-reference/users'},
                                {text: 'Team Members', link: '/v6.0.5/api-reference/team-members'},
                                {text: 'Segments', link: '/v6.0.5/api-reference/segments'},
                                {text: 'Subscribers', link: '/v6.0.5/api-reference/subscribers'},
                                {text: 'Internal', link: '/v6.0.5/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v6.0.5/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v6_0_4_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v6.0.4/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v6.0.4/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v6.0.4/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v6.0.4/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v6.0.4/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v6.0.4/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v6.0.4/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v6.0.4/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v6.0.4/getting-started/octeth-configuration'},
                        {text: 'Whitelabel Deployment Checklist', link: '/v6.0.4/getting-started/whitelabel-deployment-checklist'},
                        {text: 'Monitoring', link: '/v6.0.4/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v6.0.4/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v6.0.4/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v6.0.4/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v6.0.4/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v6.0.4/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'NEW USER INTERFACE',
                    collapsed: true,
                    items: [
                        {text: 'Overview', link: '/v6.0.4/new-user-interface/'},
                        {text: 'The Staff Dashboard', link: '/v6.0.4/new-user-interface/staff-dashboard'},
                        {text: 'Managing Users in the Staff Area', link: '/v6.0.4/new-user-interface/staff-users'},
                        {text: 'Managing User Groups in the Staff Area', link: '/v6.0.4/new-user-interface/staff-user-groups'},
                        {text: 'Managing Sub-admins in the Staff Area', link: '/v6.0.4/new-user-interface/staff-sub-admins'},
                        {text: 'Searching Subscribers in the Staff Area', link: '/v6.0.4/new-user-interface/staff-subscriber-search'},
                        {text: 'The Staff Campaign Report', link: '/v6.0.4/new-user-interface/staff-campaign-report'},
                        {text: 'The List Freshness Report', link: '/v6.0.4/new-user-interface/staff-list-freshness'},
                        {text: 'The Staff Sender Domain Health Report', link: '/v6.0.4/new-user-interface/staff-sender-domain-health'},
                        {text: 'The Staff SMS Campaigns Screen', link: '/v6.0.4/new-user-interface/staff-sms-campaigns'},
                        {text: 'The Staff Inbound SMS Screen', link: '/v6.0.4/new-user-interface/staff-sms-inbound'},
                        {text: 'The Staff SMS Settings Screen', link: '/v6.0.4/new-user-interface/staff-sms-settings'},
                        {text: 'The Staff SMS Suppression Screen', link: '/v6.0.4/new-user-interface/staff-sms-suppression'},
                        {text: 'Staff Preferences', link: '/v6.0.4/new-user-interface/staff-preferences'},
                        {text: 'Branding from the Staff Area', link: '/v6.0.4/new-user-interface/staff-branding'},
                        {text: 'Managing Delivery Servers in the Staff Area', link: '/v6.0.4/new-user-interface/staff-delivery-servers'},
                        {text: 'The Staff Email Delivery Screen', link: '/v6.0.4/new-user-interface/staff-email-delivery'},
                        {text: 'Routing Email by Recipient Mail Server', link: '/v6.0.4/new-user-interface/staff-delivery-routes'},
                        {text: 'Routing Segments Through Delivery Servers', link: '/v6.0.4/new-user-interface/staff-segment-routing'},
                        {text: 'Managing SMS Gateways in the Staff Area', link: '/v6.0.4/new-user-interface/staff-sms-gateways'},
                        {text: 'The Default Opt-in Email', link: '/v6.0.4/new-user-interface/staff-optin-email'},
                        {text: 'Managing Global Custom Fields in the Staff Area', link: '/v6.0.4/new-user-interface/staff-custom-fields'},
                        {text: 'The Staff S2S Postback Screen', link: '/v6.0.4/new-user-interface/staff-s2s-postback'},
                        {text: 'Managing SSO Sources in the Staff Area', link: '/v6.0.4/new-user-interface/staff-sso'},
                        {text: 'Staff Integrations', link: '/v6.0.4/new-user-interface/staff-integrations'},
                        {text: 'The Staff Plugins Screen', link: '/v6.0.4/new-user-interface/staff-plugins'},
                        {text: 'The Staff Bounce Processing Screen', link: '/v6.0.4/new-user-interface/staff-bounces'},
                        {text: 'The Staff Email Suppression Screen', link: '/v6.0.4/new-user-interface/staff-email-suppression'},
                        {text: 'Your Staff Profile', link: '/v6.0.4/new-user-interface/staff-profile'},
                        {text: 'The Staff System Screen', link: '/v6.0.4/new-user-interface/staff-system'},
                        {text: 'The Staff Security Screen', link: '/v6.0.4/new-user-interface/staff-security'},
                        {text: 'The Staff Logs Screen', link: '/v6.0.4/new-user-interface/staff-logs'},
                        {text: 'Branding', link: '/v6.0.4/new-user-interface/branding'},
                        {text: 'Setting Up Billing', link: '/v6.0.4/new-user-interface/billing-setup'},
                        {text: 'Payment Gateways', link: '/v6.0.4/new-user-interface/payment-gateways'},
                        {text: 'Running Billing', link: '/v6.0.4/new-user-interface/billing-operations'},
                        {text: 'Webhooks', link: '/v6.0.4/new-user-interface/webhooks'},
                        {text: 'SMS Campaigns', link: '/v6.0.4/new-user-interface/sms-campaigns'},
                        {text: 'Keitaro for SMS', link: '/v6.0.4/new-user-interface/sms-keitaro'},
                        {text: 'Connect Claude or ChatGPT', link: '/v6.0.4/new-user-interface/ai-assistants'},
                        {text: 'Configuration Reference', link: '/v6.0.4/new-user-interface/configuration-reference'},
                        {text: 'Troubleshooting', link: '/v6.0.4/new-user-interface/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v6.0.4/using-octeth/users'},
                                {text: 'Subscribers', link: '/v6.0.4/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v6.0.4/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v6.0.4/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v6.0.4/using-octeth/journeys'},
                                {text: 'Segments', link: '/v6.0.4/using-octeth/segments'},
                                {text: 'Tags', link: '/v6.0.4/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v6.0.4/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v6.0.4/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v6.0.4/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v6.0.4/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v6.0.4/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v6.0.4/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v6.0.4/using-octeth/sms-messages'},
                                {text: 'Xeebi SMS Gateway', link: '/v6.0.4/using-octeth/sms-gateways/xeebi'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v6.0.4/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v6.0.4/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v6.0.4/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v6.0.4/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v6.0.4/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v6.0.4/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v6.0.4/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }, {
                            text: 'Administration', items: [
                                {text: 'Security Settings', link: '/v6.0.4/using-octeth/administration/security'},
                                {text: 'License', link: '/v6.0.4/using-octeth/administration/license'},
                                {text: 'Sender Domain Health', link: '/v6.0.4/using-octeth/administration/sender-domain-health'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v6.0.4/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v6.0.4/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v6.0.4/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v6.0.4/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v6.0.4/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v6.0.4/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v6.0.4/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v6.0.4/api-reference/error-handling'},
                                {text: 'Behavior Changes in v6.0.4', link: '/v6.0.4/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v6.0.4/api-reference/admin'},
                                {text: 'Setup and Alerts', link: '/v6.0.4/api-reference/setup'},
                                {text: 'Bounce Processing', link: '/v6.0.4/api-reference/bounce'},
                                {text: 'Reports', link: '/v6.0.4/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v6.0.4/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v6.0.4/api-reference/campaigns'},
                                {text: 'Saved Search Filters', link: '/v6.0.4/api-reference/search'},
                                {text: 'Custom Fields', link: '/v6.0.4/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v6.0.4/api-reference/deliveryservers'},
                                {text: 'SMS Gateways', link: '/v6.0.4/api-reference/sms-gateways'},
                                {text: 'Google Postmaster Tools', link: '/v6.0.4/api-reference/postmaster'},
                                {text: 'DNS', link: '/v6.0.4/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v6.0.4/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v6.0.4/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v6.0.4/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v6.0.4/api-reference/lists'},
                                {text: 'Personalization', link: '/v6.0.4/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v6.0.4/api-reference/rebranding'},
                                {text: 'Clients (removed)', link: '/v6.0.4/api-reference/clients'},
                                {text: 'Emails', link: '/v6.0.4/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v6.0.4/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v6.0.4/api-reference/user-webhooks'},
                                {text: 'User Integrations', link: '/v6.0.4/api-reference/user-integrations'},
                                {text: 'User Sender Domains', link: '/v6.0.4/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v6.0.4/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v6.0.4/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v6.0.4/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v6.0.4/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v6.0.4/api-reference/sms-suppression'},
                                {text: 'SMS Campaigns', link: '/v6.0.4/api-reference/sms-campaigns'},
                                {text: 'SMS Reporting', link: '/v6.0.4/api-reference/sms-reporting'},
                                {text: 'Settings', link: '/v6.0.4/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v6.0.4/api-reference/eventtracking'},
                                {text: 'System', link: '/v6.0.4/api-reference/system'},
                                {text: 'Monitoring', link: '/v6.0.4/api-reference/monitoring'},
                                {text: 'Users', link: '/v6.0.4/api-reference/users'},
                                {text: 'Segments', link: '/v6.0.4/api-reference/segments'},
                                {text: 'Subscribers', link: '/v6.0.4/api-reference/subscribers'},
                                {text: 'Internal', link: '/v6.0.4/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v6.0.4/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v6_0_3_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v6.0.3/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v6.0.3/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v6.0.3/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v6.0.3/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v6.0.3/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v6.0.3/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v6.0.3/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v6.0.3/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v6.0.3/getting-started/octeth-configuration'},
                        {text: 'Whitelabel Deployment Checklist', link: '/v6.0.3/getting-started/whitelabel-deployment-checklist'},
                        {text: 'Monitoring', link: '/v6.0.3/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v6.0.3/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v6.0.3/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v6.0.3/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v6.0.3/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v6.0.3/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'NEW USER INTERFACE',
                    collapsed: true,
                    items: [
                        {text: 'Overview', link: '/v6.0.3/new-user-interface/'},
                        {text: 'The Staff Dashboard', link: '/v6.0.3/new-user-interface/staff-dashboard'},
                        {text: 'Managing Users in the Staff Area', link: '/v6.0.3/new-user-interface/staff-users'},
                        {text: 'Managing User Groups in the Staff Area', link: '/v6.0.3/new-user-interface/staff-user-groups'},
                        {text: 'Managing Sub-admins in the Staff Area', link: '/v6.0.3/new-user-interface/staff-sub-admins'},
                        {text: 'Searching Subscribers in the Staff Area', link: '/v6.0.3/new-user-interface/staff-subscriber-search'},
                        {text: 'The Staff Campaign Report', link: '/v6.0.3/new-user-interface/staff-campaign-report'},
                        {text: 'The List Freshness Report', link: '/v6.0.3/new-user-interface/staff-list-freshness'},
                        {text: 'The Staff Sender Domain Health Report', link: '/v6.0.3/new-user-interface/staff-sender-domain-health'},
                        {text: 'The Staff SMS Campaigns Screen', link: '/v6.0.3/new-user-interface/staff-sms-campaigns'},
                        {text: 'The Staff Inbound SMS Screen', link: '/v6.0.3/new-user-interface/staff-sms-inbound'},
                        {text: 'The Staff SMS Settings Screen', link: '/v6.0.3/new-user-interface/staff-sms-settings'},
                        {text: 'The Staff SMS Suppression Screen', link: '/v6.0.3/new-user-interface/staff-sms-suppression'},
                        {text: 'Staff Preferences', link: '/v6.0.3/new-user-interface/staff-preferences'},
                        {text: 'Branding from the Staff Area', link: '/v6.0.3/new-user-interface/staff-branding'},
                        {text: 'Managing Delivery Servers in the Staff Area', link: '/v6.0.3/new-user-interface/staff-delivery-servers'},
                        {text: 'The Staff Email Delivery Screen', link: '/v6.0.3/new-user-interface/staff-email-delivery'},
                        {text: 'Routing Email by Recipient Mail Server', link: '/v6.0.3/new-user-interface/staff-delivery-routes'},
                        {text: 'Routing Segments Through Delivery Servers', link: '/v6.0.3/new-user-interface/staff-segment-routing'},
                        {text: 'Managing SMS Gateways in the Staff Area', link: '/v6.0.3/new-user-interface/staff-sms-gateways'},
                        {text: 'The Default Opt-in Email', link: '/v6.0.3/new-user-interface/staff-optin-email'},
                        {text: 'Managing Global Custom Fields in the Staff Area', link: '/v6.0.3/new-user-interface/staff-custom-fields'},
                        {text: 'The Staff S2S Postback Screen', link: '/v6.0.3/new-user-interface/staff-s2s-postback'},
                        {text: 'Managing SSO Sources in the Staff Area', link: '/v6.0.3/new-user-interface/staff-sso'},
                        {text: 'Staff Integrations', link: '/v6.0.3/new-user-interface/staff-integrations'},
                        {text: 'The Staff Plugins Screen', link: '/v6.0.3/new-user-interface/staff-plugins'},
                        {text: 'The Staff Bounce Processing Screen', link: '/v6.0.3/new-user-interface/staff-bounces'},
                        {text: 'The Staff Email Suppression Screen', link: '/v6.0.3/new-user-interface/staff-email-suppression'},
                        {text: 'Your Staff Profile', link: '/v6.0.3/new-user-interface/staff-profile'},
                        {text: 'The Staff System Screen', link: '/v6.0.3/new-user-interface/staff-system'},
                        {text: 'The Staff Security Screen', link: '/v6.0.3/new-user-interface/staff-security'},
                        {text: 'The Staff Logs Screen', link: '/v6.0.3/new-user-interface/staff-logs'},
                        {text: 'Branding', link: '/v6.0.3/new-user-interface/branding'},
                        {text: 'Setting Up Billing', link: '/v6.0.3/new-user-interface/billing-setup'},
                        {text: 'Payment Gateways', link: '/v6.0.3/new-user-interface/payment-gateways'},
                        {text: 'Running Billing', link: '/v6.0.3/new-user-interface/billing-operations'},
                        {text: 'Webhooks', link: '/v6.0.3/new-user-interface/webhooks'},
                        {text: 'SMS Campaigns', link: '/v6.0.3/new-user-interface/sms-campaigns'},
                        {text: 'Connect Claude or ChatGPT', link: '/v6.0.3/new-user-interface/ai-assistants'},
                        {text: 'Configuration Reference', link: '/v6.0.3/new-user-interface/configuration-reference'},
                        {text: 'Troubleshooting', link: '/v6.0.3/new-user-interface/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v6.0.3/using-octeth/users'},
                                {text: 'Subscribers', link: '/v6.0.3/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v6.0.3/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v6.0.3/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v6.0.3/using-octeth/journeys'},
                                {text: 'Segments', link: '/v6.0.3/using-octeth/segments'},
                                {text: 'Tags', link: '/v6.0.3/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v6.0.3/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v6.0.3/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v6.0.3/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v6.0.3/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v6.0.3/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v6.0.3/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v6.0.3/using-octeth/sms-messages'},
                                {text: 'Xeebi SMS Gateway', link: '/v6.0.3/using-octeth/sms-gateways/xeebi'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v6.0.3/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v6.0.3/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v6.0.3/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v6.0.3/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v6.0.3/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v6.0.3/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v6.0.3/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }, {
                            text: 'Administration', items: [
                                {text: 'Security Settings', link: '/v6.0.3/using-octeth/administration/security'},
                                {text: 'License', link: '/v6.0.3/using-octeth/administration/license'},
                                {text: 'Sender Domain Health', link: '/v6.0.3/using-octeth/administration/sender-domain-health'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v6.0.3/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v6.0.3/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v6.0.3/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v6.0.3/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v6.0.3/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v6.0.3/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v6.0.3/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v6.0.3/api-reference/error-handling'},
                                {text: 'Behavior Changes in v6.0.3', link: '/v6.0.3/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v6.0.3/api-reference/admin'},
                                {text: 'Setup and Alerts', link: '/v6.0.3/api-reference/setup'},
                                {text: 'Bounce Processing', link: '/v6.0.3/api-reference/bounce'},
                                {text: 'Reports', link: '/v6.0.3/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v6.0.3/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v6.0.3/api-reference/campaigns'},
                                {text: 'Saved Search Filters', link: '/v6.0.3/api-reference/search'},
                                {text: 'Custom Fields', link: '/v6.0.3/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v6.0.3/api-reference/deliveryservers'},
                                {text: 'SMS Gateways', link: '/v6.0.3/api-reference/sms-gateways'},
                                {text: 'Google Postmaster Tools', link: '/v6.0.3/api-reference/postmaster'},
                                {text: 'DNS', link: '/v6.0.3/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v6.0.3/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v6.0.3/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v6.0.3/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v6.0.3/api-reference/lists'},
                                {text: 'Personalization', link: '/v6.0.3/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v6.0.3/api-reference/rebranding'},
                                {text: 'Clients (removed)', link: '/v6.0.3/api-reference/clients'},
                                {text: 'Emails', link: '/v6.0.3/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v6.0.3/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v6.0.3/api-reference/user-webhooks'},
                                {text: 'User Sender Domains', link: '/v6.0.3/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v6.0.3/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v6.0.3/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v6.0.3/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v6.0.3/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v6.0.3/api-reference/sms-suppression'},
                                {text: 'SMS Campaigns', link: '/v6.0.3/api-reference/sms-campaigns'},
                                {text: 'SMS Reporting', link: '/v6.0.3/api-reference/sms-reporting'},
                                {text: 'Settings', link: '/v6.0.3/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v6.0.3/api-reference/eventtracking'},
                                {text: 'System', link: '/v6.0.3/api-reference/system'},
                                {text: 'Monitoring', link: '/v6.0.3/api-reference/monitoring'},
                                {text: 'Users', link: '/v6.0.3/api-reference/users'},
                                {text: 'Segments', link: '/v6.0.3/api-reference/segments'},
                                {text: 'Subscribers', link: '/v6.0.3/api-reference/subscribers'},
                                {text: 'Internal', link: '/v6.0.3/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v6.0.3/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            const v6_0_2_sidebar = [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v6.0.2/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v6.0.2/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v6.0.2/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v6.0.2/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v6.0.2/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v6.0.2/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v6.0.2/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v6.0.2/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v6.0.2/getting-started/octeth-configuration'},
                        {text: 'Whitelabel Deployment Checklist', link: '/v6.0.2/getting-started/whitelabel-deployment-checklist'},
                        {text: 'Monitoring', link: '/v6.0.2/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v6.0.2/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v6.0.2/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v6.0.2/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v6.0.2/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v6.0.2/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'NEW USER INTERFACE',
                    collapsed: true,
                    items: [
                        {text: 'Overview', link: '/v6.0.2/new-user-interface/'},
                        {text: 'The Staff Dashboard', link: '/v6.0.2/new-user-interface/staff-dashboard'},
                        {text: 'Managing Users in the Staff Area', link: '/v6.0.2/new-user-interface/staff-users'},
                        {text: 'Managing User Groups in the Staff Area', link: '/v6.0.2/new-user-interface/staff-user-groups'},
                        {text: 'Managing Sub-admins in the Staff Area', link: '/v6.0.2/new-user-interface/staff-sub-admins'},
                        {text: 'Searching Subscribers in the Staff Area', link: '/v6.0.2/new-user-interface/staff-subscriber-search'},
                        {text: 'The Staff Campaign Report', link: '/v6.0.2/new-user-interface/staff-campaign-report'},
                        {text: 'The List Freshness Report', link: '/v6.0.2/new-user-interface/staff-list-freshness'},
                        {text: 'The Staff Sender Domain Health Report', link: '/v6.0.2/new-user-interface/staff-sender-domain-health'},
                        {text: 'The Staff SMS Campaigns Screen', link: '/v6.0.2/new-user-interface/staff-sms-campaigns'},
                        {text: 'The Staff Inbound SMS Screen', link: '/v6.0.2/new-user-interface/staff-sms-inbound'},
                        {text: 'The Staff SMS Settings Screen', link: '/v6.0.2/new-user-interface/staff-sms-settings'},
                        {text: 'The Staff SMS Suppression Screen', link: '/v6.0.2/new-user-interface/staff-sms-suppression'},
                        {text: 'Staff Preferences', link: '/v6.0.2/new-user-interface/staff-preferences'},
                        {text: 'Branding from the Staff Area', link: '/v6.0.2/new-user-interface/staff-branding'},
                        {text: 'Managing Delivery Servers in the Staff Area', link: '/v6.0.2/new-user-interface/staff-delivery-servers'},
                        {text: 'The Staff Email Delivery Screen', link: '/v6.0.2/new-user-interface/staff-email-delivery'},
                        {text: 'Routing Email by Recipient Mail Server', link: '/v6.0.2/new-user-interface/staff-delivery-routes'},
                        {text: 'Routing Segments Through Delivery Servers', link: '/v6.0.2/new-user-interface/staff-segment-routing'},
                        {text: 'Managing SMS Gateways in the Staff Area', link: '/v6.0.2/new-user-interface/staff-sms-gateways'},
                        {text: 'The Default Opt-in Email', link: '/v6.0.2/new-user-interface/staff-optin-email'},
                        {text: 'Managing Global Custom Fields in the Staff Area', link: '/v6.0.2/new-user-interface/staff-custom-fields'},
                        {text: 'The Staff S2S Postback Screen', link: '/v6.0.2/new-user-interface/staff-s2s-postback'},
                        {text: 'Managing SSO Sources in the Staff Area', link: '/v6.0.2/new-user-interface/staff-sso'},
                        {text: 'Staff Integrations', link: '/v6.0.2/new-user-interface/staff-integrations'},
                        {text: 'The Staff Plugins Screen', link: '/v6.0.2/new-user-interface/staff-plugins'},
                        {text: 'The Staff Bounce Processing Screen', link: '/v6.0.2/new-user-interface/staff-bounces'},
                        {text: 'The Staff Email Suppression Screen', link: '/v6.0.2/new-user-interface/staff-email-suppression'},
                        {text: 'Your Staff Profile', link: '/v6.0.2/new-user-interface/staff-profile'},
                        {text: 'The Staff System Screen', link: '/v6.0.2/new-user-interface/staff-system'},
                        {text: 'The Staff Security Screen', link: '/v6.0.2/new-user-interface/staff-security'},
                        {text: 'The Staff Logs Screen', link: '/v6.0.2/new-user-interface/staff-logs'},
                        {text: 'Branding', link: '/v6.0.2/new-user-interface/branding'},
                        {text: 'Setting Up Billing', link: '/v6.0.2/new-user-interface/billing-setup'},
                        {text: 'Payment Gateways', link: '/v6.0.2/new-user-interface/payment-gateways'},
                        {text: 'Running Billing', link: '/v6.0.2/new-user-interface/billing-operations'},
                        {text: 'Webhooks', link: '/v6.0.2/new-user-interface/webhooks'},
                        {text: 'SMS Campaigns', link: '/v6.0.2/new-user-interface/sms-campaigns'},
                        {text: 'Connect Claude or ChatGPT', link: '/v6.0.2/new-user-interface/ai-assistants'},
                        {text: 'Configuration Reference', link: '/v6.0.2/new-user-interface/configuration-reference'},
                        {text: 'Troubleshooting', link: '/v6.0.2/new-user-interface/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v6.0.2/using-octeth/users'},
                                {text: 'Subscribers', link: '/v6.0.2/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v6.0.2/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v6.0.2/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v6.0.2/using-octeth/journeys'},
                                {text: 'Segments', link: '/v6.0.2/using-octeth/segments'},
                                {text: 'Tags', link: '/v6.0.2/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v6.0.2/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v6.0.2/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v6.0.2/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v6.0.2/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v6.0.2/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v6.0.2/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v6.0.2/using-octeth/sms-messages'},
                                {text: 'Xeebi SMS Gateway', link: '/v6.0.2/using-octeth/sms-gateways/xeebi'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v6.0.2/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v6.0.2/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v6.0.2/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v6.0.2/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v6.0.2/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v6.0.2/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v6.0.2/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }, {
                            text: 'Administration', items: [
                                {text: 'Security Settings', link: '/v6.0.2/using-octeth/administration/security'},
                                {text: 'License', link: '/v6.0.2/using-octeth/administration/license'},
                                {text: 'Sender Domain Health', link: '/v6.0.2/using-octeth/administration/sender-domain-health'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v6.0.2/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v6.0.2/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v6.0.2/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v6.0.2/using-octeth/integrations/n8n-integration'},
                        {text: 'MCP Server (AI Assistant)', link: '/v6.0.2/using-octeth/integrations/mcp-server'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v6.0.2/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v6.0.2/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v6.0.2/api-reference/error-handling'},
                                {text: 'Behavior Changes in v6.0.2', link: '/v6.0.2/api-reference/behavior-changes'},
                                {text: 'Admin', link: '/v6.0.2/api-reference/admin'},
                                {text: 'Setup and Alerts', link: '/v6.0.2/api-reference/setup'},
                                {text: 'Bounce Processing', link: '/v6.0.2/api-reference/bounce'},
                                {text: 'Reports', link: '/v6.0.2/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v6.0.2/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v6.0.2/api-reference/campaigns'},
                                {text: 'Saved Search Filters', link: '/v6.0.2/api-reference/search'},
                                {text: 'Custom Fields', link: '/v6.0.2/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v6.0.2/api-reference/deliveryservers'},
                                {text: 'SMS Gateways', link: '/v6.0.2/api-reference/sms-gateways'},
                                {text: 'Google Postmaster Tools', link: '/v6.0.2/api-reference/postmaster'},
                                {text: 'DNS', link: '/v6.0.2/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v6.0.2/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v6.0.2/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v6.0.2/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v6.0.2/api-reference/lists'},
                                {text: 'Personalization', link: '/v6.0.2/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v6.0.2/api-reference/rebranding'},
                                {text: 'Clients (removed)', link: '/v6.0.2/api-reference/clients'},
                                {text: 'Emails', link: '/v6.0.2/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v6.0.2/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v6.0.2/api-reference/user-webhooks'},
                                {text: 'User Sender Domains', link: '/v6.0.2/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v6.0.2/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v6.0.2/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v6.0.2/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v6.0.2/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v6.0.2/api-reference/sms-suppression'},
                                {text: 'SMS Campaigns', link: '/v6.0.2/api-reference/sms-campaigns'},
                                {text: 'SMS Reporting', link: '/v6.0.2/api-reference/sms-reporting'},
                                {text: 'Settings', link: '/v6.0.2/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v6.0.2/api-reference/eventtracking'},
                                {text: 'System', link: '/v6.0.2/api-reference/system'},
                                {text: 'Monitoring', link: '/v6.0.2/api-reference/monitoring'},
                                {text: 'Users', link: '/v6.0.2/api-reference/users'},
                                {text: 'Segments', link: '/v6.0.2/api-reference/segments'},
                                {text: 'Subscribers', link: '/v6.0.2/api-reference/subscribers'},
                                {text: 'Internal', link: '/v6.0.2/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v6.0.2/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ]

            // Return sidebar config with shared reference
            return Object.fromEntries(Object.entries({
                '/': v6_0_11_sidebar,  // Root pages use the CURRENT_VERSION (released) sidebar
                '/v6.0.12/': v6_0_12_sidebar,
                '/v6.0.11/': v6_0_11_sidebar,
                '/v6.0.10/': v6_0_10_sidebar,
                '/v6.0.9/': v6_0_9_sidebar,
                '/v6.0.8/': v6_0_8_sidebar,
                '/v6.0.7/': v6_0_7_sidebar,
                '/v6.0.6/': v6_0_6_sidebar,
                '/v6.0.5/': v6_0_5_sidebar,  // Reference same config
                '/v6.0.4/': v6_0_4_sidebar,  // Reference same config
                '/v6.0.3/': v6_0_3_sidebar,  // Reference same config
                '/v6.0.2/': v6_0_2_sidebar,  // Reference same config
                '/v6.0.1/': v6_0_1_sidebar,
                '/v6.0.0/': v6_0_0_sidebar,
                '/v5.9.6/': v5_9_6_sidebar,
                '/v5.9.5/': v5_9_5_sidebar,
                '/v5.9.4/': v5_9_4_sidebar,
                '/v5.9.3/': v5_9_3_sidebar,
                '/v5.9.2/': v5_9_2_sidebar,
                '/v5.9.1/': [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v5.9.1/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v5.9.1/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v5.9.1/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v5.9.1/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v5.9.1/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v5.9.1/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v5.9.1/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v5.9.1/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v5.9.1/getting-started/octeth-configuration'},
                        {text: 'Monitoring', link: '/v5.9.1/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v5.9.1/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v5.9.1/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v5.9.1/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v5.9.1/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v5.9.1/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v5.9.1/using-octeth/users'},
                                {text: 'Subscribers', link: '/v5.9.1/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v5.9.1/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v5.9.1/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v5.9.1/using-octeth/journeys'},
                                {text: 'Segments', link: '/v5.9.1/using-octeth/segments'},
                                {text: 'Tags', link: '/v5.9.1/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v5.9.1/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v5.9.1/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v5.9.1/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v5.9.1/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v5.9.1/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v5.9.1/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v5.9.1/using-octeth/sms-messages'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v5.9.1/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v5.9.1/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v5.9.1/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v5.9.1/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v5.9.1/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v5.9.1/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v5.9.1/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v5.9.1/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v5.9.1/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v5.9.1/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v5.9.1/using-octeth/integrations/n8n-integration'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v5.9.1/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v5.9.1/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v5.9.1/api-reference/error-handling'},
                                {text: 'Admin', link: '/v5.9.1/api-reference/admin'},
                                {text: 'Reports', link: '/v5.9.1/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v5.9.1/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v5.9.1/api-reference/campaigns'},
                                {text: 'Saved Search Filters', link: '/v5.9.1/api-reference/search'},
                                {text: 'Custom Fields', link: '/v5.9.1/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v5.9.1/api-reference/deliveryservers'},
                                {text: 'DNS', link: '/v5.9.1/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v5.9.1/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v5.9.1/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v5.9.1/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v5.9.1/api-reference/lists'},
                                {text: 'Personalization', link: '/v5.9.1/api-reference/personalization'},
                                {text: 'Re-Branding', link: '/v5.9.1/api-reference/rebranding'},
                                {text: 'Clients', link: '/v5.9.1/api-reference/clients'},
                                {text: 'Emails', link: '/v5.9.1/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v5.9.1/api-reference/user-email-templates'},
                                {text: 'User Webhooks', link: '/v5.9.1/api-reference/user-webhooks'},
                                {text: 'User Sender Domains', link: '/v5.9.1/api-reference/user-senderdomains'},
                                {text: 'User Email Content', link: '/v5.9.1/api-reference/user-emailcontent'},
                                {text: 'Media Library', link: '/v5.9.1/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v5.9.1/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v5.9.1/api-reference/suppression'},
                                {text: 'SMS Suppression Lists', link: '/v5.9.1/api-reference/sms-suppression'},
                                {text: 'Settings', link: '/v5.9.1/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v5.9.1/api-reference/eventtracking'},
                                {text: 'System', link: '/v5.9.1/api-reference/system'},
                                {text: 'Monitoring', link: '/v5.9.1/api-reference/monitoring'},
                                {text: 'Users', link: '/v5.9.1/api-reference/users'},
                                {text: 'Segments', link: '/v5.9.1/api-reference/segments'},
                                {text: 'Subscribers', link: '/v5.9.1/api-reference/subscribers'},
                                {text: 'Internal', link: '/v5.9.1/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v5.9.1/plugin-development/reference'}
                            ]
                        }
                    ]
                }
            ],
                '/v5.9.0/': [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v5.9.0/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v5.9.0/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v5.9.0/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v5.9.0/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v5.9.0/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v5.9.0/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v5.9.0/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v5.9.0/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v5.9.0/getting-started/octeth-configuration'},
                        {text: 'Monitoring', link: '/v5.9.0/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v5.9.0/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v5.9.0/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v5.9.0/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v5.9.0/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v5.9.0/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v5.9.0/using-octeth/users'},
                                {text: 'Subscribers', link: '/v5.9.0/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v5.9.0/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v5.9.0/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v5.9.0/using-octeth/journeys'},
                                {text: 'Segments', link: '/v5.9.0/using-octeth/segments'},
                                {text: 'Tags', link: '/v5.9.0/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v5.9.0/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v5.9.0/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v5.9.0/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v5.9.0/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v5.9.0/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v5.9.0/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v5.9.0/using-octeth/sms-messages'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v5.9.0/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v5.9.0/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v5.9.0/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v5.9.0/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v5.9.0/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v5.9.0/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v5.9.0/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v5.9.0/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v5.9.0/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v5.9.0/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v5.9.0/using-octeth/integrations/n8n-integration'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v5.9.0/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v5.9.0/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v5.9.0/api-reference/error-handling'},
                                {text: 'Admin', link: '/v5.9.0/api-reference/admin'},
                                {text: 'Reports', link: '/v5.9.0/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v5.9.0/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v5.9.0/api-reference/campaigns'},
                                {text: 'Custom Fields', link: '/v5.9.0/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v5.9.0/api-reference/deliveryservers'},
                                {text: 'DNS', link: '/v5.9.0/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v5.9.0/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v5.9.0/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v5.9.0/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v5.9.0/api-reference/lists'},
                                {text: 'Re-Branding', link: '/v5.9.0/api-reference/rebranding'},
                                {text: 'Clients', link: '/v5.9.0/api-reference/clients'},
                                {text: 'Emails', link: '/v5.9.0/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v5.9.0/api-reference/user-email-templates'},
                                {text: 'Media Library', link: '/v5.9.0/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v5.9.0/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v5.9.0/api-reference/suppression'},
                                {text: 'Settings', link: '/v5.9.0/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v5.9.0/api-reference/eventtracking'},
                                {text: 'System', link: '/v5.9.0/api-reference/system'},
                                {text: 'Monitoring', link: '/v5.9.0/api-reference/monitoring'},
                                {text: 'Users', link: '/v5.9.0/api-reference/users'},
                                {text: 'Segments', link: '/v5.9.0/api-reference/segments'},
                                {text: 'Subscribers', link: '/v5.9.0/api-reference/subscribers'},
                                {text: 'Internal', link: '/v5.9.0/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v5.9.0/plugin-development/reference'}
                            ]
                        }
                    ]
                }
                ],
                '/v5.8.3/': [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v5.8.3/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v5.8.3/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v5.8.3/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v5.8.3/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v5.8.3/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v5.8.3/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v5.8.3/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v5.8.3/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v5.8.3/getting-started/octeth-configuration'},
                        {text: 'Monitoring', link: '/v5.8.3/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v5.8.3/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v5.8.3/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v5.8.3/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v5.8.3/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v5.8.3/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v5.8.3/using-octeth/users'},
                                {text: 'Subscribers', link: '/v5.8.3/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v5.8.3/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v5.8.3/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v5.8.3/using-octeth/journeys'},
                                {text: 'Segments', link: '/v5.8.3/using-octeth/segments'},
                                {text: 'Tags', link: '/v5.8.3/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v5.8.3/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v5.8.3/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v5.8.3/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v5.8.3/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v5.8.3/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v5.8.3/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v5.8.3/using-octeth/sms-messages'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v5.8.3/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v5.8.3/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v5.8.3/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v5.8.3/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v5.8.3/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v5.8.3/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v5.8.3/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v5.8.3/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v5.8.3/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v5.8.3/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v5.8.3/using-octeth/integrations/n8n-integration'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v5.8.3/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v5.8.3/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v5.8.3/api-reference/error-handling'},
                                {text: 'Admin', link: '/v5.8.3/api-reference/admin'},
                                {text: 'Reports', link: '/v5.8.3/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v5.8.3/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v5.8.3/api-reference/campaigns'},
                                {text: 'Custom Fields', link: '/v5.8.3/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v5.8.3/api-reference/deliveryservers'},
                                {text: 'DNS', link: '/v5.8.3/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v5.8.3/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v5.8.3/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v5.8.3/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v5.8.3/api-reference/lists'},
                                {text: 'Re-Branding', link: '/v5.8.3/api-reference/rebranding'},
                                {text: 'Clients', link: '/v5.8.3/api-reference/clients'},
                                {text: 'Emails', link: '/v5.8.3/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v5.8.3/api-reference/user-email-templates'},
                                {text: 'Media Library', link: '/v5.8.3/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v5.8.3/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v5.8.3/api-reference/suppression'},
                                {text: 'Settings', link: '/v5.8.3/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v5.8.3/api-reference/eventtracking'},
                                {text: 'System', link: '/v5.8.3/api-reference/system'},
                                {text: 'Monitoring', link: '/v5.8.3/api-reference/monitoring'},
                                {text: 'Users', link: '/v5.8.3/api-reference/users'},
                                {text: 'Segments', link: '/v5.8.3/api-reference/segments'},
                                {text: 'Subscribers', link: '/v5.8.3/api-reference/subscribers'},
                                {text: 'Internal', link: '/v5.8.3/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v5.8.3/plugin-development/reference'}
                            ]
                        }
                    ]
                }
                ],
                '/v5.8.2/': [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v5.8.2/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v5.8.2/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v5.8.2/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v5.8.2/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v5.8.2/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v5.8.2/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v5.8.2/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v5.8.2/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v5.8.2/getting-started/octeth-configuration'},
                        {text: 'Monitoring', link: '/v5.8.2/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v5.8.2/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v5.8.2/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v5.8.2/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v5.8.2/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v5.8.2/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v5.8.2/using-octeth/users'},
                                {text: 'Subscribers', link: '/v5.8.2/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v5.8.2/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v5.8.2/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v5.8.2/using-octeth/journeys'},
                                {text: 'Segments', link: '/v5.8.2/using-octeth/segments'},
                                {text: 'Tags', link: '/v5.8.2/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v5.8.2/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v5.8.2/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v5.8.2/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v5.8.2/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v5.8.2/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v5.8.2/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v5.8.2/using-octeth/sms-messages'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v5.8.2/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v5.8.2/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v5.8.2/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v5.8.2/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v5.8.2/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v5.8.2/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v5.8.2/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v5.8.2/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v5.8.2/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v5.8.2/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v5.8.2/using-octeth/integrations/n8n-integration'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v5.8.2/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v5.8.2/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v5.8.2/api-reference/error-handling'},
                                {text: 'Admin', link: '/v5.8.2/api-reference/admin'},
                                {text: 'Reports', link: '/v5.8.2/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v5.8.2/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v5.8.2/api-reference/campaigns'},
                                {text: 'Custom Fields', link: '/v5.8.2/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v5.8.2/api-reference/deliveryservers'},
                                {text: 'DNS', link: '/v5.8.2/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v5.8.2/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v5.8.2/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v5.8.2/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v5.8.2/api-reference/lists'},
                                {text: 'Re-Branding', link: '/v5.8.2/api-reference/rebranding'},
                                {text: 'Clients', link: '/v5.8.2/api-reference/clients'},
                                {text: 'Emails', link: '/v5.8.2/api-reference/emails'},
                                {text: 'User Email Templates', link: '/v5.8.2/api-reference/user-email-templates'},
                                {text: 'Media Library', link: '/v5.8.2/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v5.8.2/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v5.8.2/api-reference/suppression'},
                                {text: 'Settings', link: '/v5.8.2/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v5.8.2/api-reference/eventtracking'},
                                {text: 'System', link: '/v5.8.2/api-reference/system'},
                                {text: 'Monitoring', link: '/v5.8.2/api-reference/monitoring'},
                                {text: 'Users', link: '/v5.8.2/api-reference/users'},
                                {text: 'Segments', link: '/v5.8.2/api-reference/segments'},
                                {text: 'Subscribers', link: '/v5.8.2/api-reference/subscribers'},
                                {text: 'Internal', link: '/v5.8.2/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v5.8.2/plugin-development/reference'}
                            ]
                        }
                    ]
                }
                ],
                '/v5.8.1/': [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v5.8.1/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v5.8.1/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v5.8.1/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v5.8.1/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v5.8.1/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v5.8.1/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v5.8.1/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v5.8.1/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v5.8.1/getting-started/octeth-configuration'},
                        {text: 'Monitoring', link: '/v5.8.1/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v5.8.1/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v5.8.1/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v5.8.1/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v5.8.1/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v5.8.1/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v5.8.1/using-octeth/users'},
                                {text: 'Subscribers', link: '/v5.8.1/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v5.8.1/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v5.8.1/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v5.8.1/using-octeth/journeys'},
                                {text: 'Segments', link: '/v5.8.1/using-octeth/segments'},
                                {text: 'Tags', link: '/v5.8.1/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v5.8.1/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v5.8.1/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v5.8.1/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v5.8.1/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v5.8.1/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v5.8.1/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v5.8.1/using-octeth/sms-messages'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v5.8.1/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v5.8.1/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v5.8.1/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v5.8.1/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v5.8.1/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v5.8.1/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v5.8.1/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v5.8.1/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v5.8.1/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v5.8.1/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v5.8.1/using-octeth/integrations/n8n-integration'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v5.8.1/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v5.8.1/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v5.8.1/api-reference/error-handling'},
                                {text: 'Admin', link: '/v5.8.1/api-reference/admin'},
                                {text: 'Reports', link: '/v5.8.1/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v5.8.1/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v5.8.1/api-reference/campaigns'},
                                {text: 'Custom Fields', link: '/v5.8.1/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v5.8.1/api-reference/deliveryservers'},
                                {text: 'DNS', link: '/v5.8.1/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v5.8.1/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v5.8.1/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v5.8.1/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v5.8.1/api-reference/lists'},
                                {text: 'Re-Branding', link: '/v5.8.1/api-reference/rebranding'},
                                {text: 'Clients', link: '/v5.8.1/api-reference/clients'},
                                {text: 'Emails', link: '/v5.8.1/api-reference/emails'},
                                {text: 'Media Library', link: '/v5.8.1/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v5.8.1/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v5.8.1/api-reference/suppression'},
                                {text: 'Settings', link: '/v5.8.1/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v5.8.1/api-reference/eventtracking'},
                                {text: 'System', link: '/v5.8.1/api-reference/system'},
                                {text: 'Monitoring', link: '/v5.8.1/api-reference/monitoring'},
                                {text: 'Users', link: '/v5.8.1/api-reference/users'},
                                {text: 'Segments', link: '/v5.8.1/api-reference/segments'},
                                {text: 'Subscribers', link: '/v5.8.1/api-reference/subscribers'},
                                {text: 'Internal', link: '/v5.8.1/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v5.8.1/plugin-development/reference'}
                            ]
                        }
                    ]
                }
                ],
                '/v5.8.0/': [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v5.8.0/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v5.8.0/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v5.8.0/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v5.8.0/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v5.8.0/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v5.8.0/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v5.8.0/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v5.8.0/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v5.8.0/getting-started/octeth-configuration'},
                        {text: 'Monitoring', link: '/v5.8.0/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v5.8.0/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v5.8.0/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v5.8.0/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v5.8.0/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v5.8.0/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v5.8.0/using-octeth/users'},
                                {text: 'Subscribers', link: '/v5.8.0/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v5.8.0/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v5.8.0/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v5.8.0/using-octeth/journeys'},
                                {text: 'Segments', link: '/v5.8.0/using-octeth/segments'},
                                {text: 'Tags', link: '/v5.8.0/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v5.8.0/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v5.8.0/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v5.8.0/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v5.8.0/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v5.8.0/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v5.8.0/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v5.8.0/using-octeth/sms-messages'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v5.8.0/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v5.8.0/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v5.8.0/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v5.8.0/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v5.8.0/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v5.8.0/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v5.8.0/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v5.8.0/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v5.8.0/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v5.8.0/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v5.8.0/using-octeth/integrations/n8n-integration'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v5.8.0/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v5.8.0/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v5.8.0/api-reference/error-handling'},
                                {text: 'Admin', link: '/v5.8.0/api-reference/admin'},
                                {text: 'Reports', link: '/v5.8.0/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v5.8.0/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v5.8.0/api-reference/campaigns'},
                                {text: 'Custom Fields', link: '/v5.8.0/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v5.8.0/api-reference/deliveryservers'},
                                {text: 'DNS', link: '/v5.8.0/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v5.8.0/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v5.8.0/api-reference/journeys'},
                                {text: 'Journey Actions', link: '/v5.8.0/api-reference/journey-actions'},
                                {text: 'Lists', link: '/v5.8.0/api-reference/lists'},
                                {text: 'Re-Branding', link: '/v5.8.0/api-reference/rebranding'},
                                {text: 'Clients', link: '/v5.8.0/api-reference/clients'},
                                {text: 'Emails', link: '/v5.8.0/api-reference/emails'},
                                {text: 'Media Library', link: '/v5.8.0/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v5.8.0/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v5.8.0/api-reference/suppression'},
                                {text: 'Settings', link: '/v5.8.0/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v5.8.0/api-reference/eventtracking'},
                                {text: 'System', link: '/v5.8.0/api-reference/system'},
                                {text: 'Users', link: '/v5.8.0/api-reference/users'},
                                {text: 'Segments', link: '/v5.8.0/api-reference/segments'},
                                {text: 'Subscribers', link: '/v5.8.0/api-reference/subscribers'},
                                {text: 'Internal', link: '/v5.8.0/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v5.8.0/plugin-development/reference'}
                            ]
                        }
                    ]
                }
                ],
                '/v5.7.3/': [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v5.7.3/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v5.7.3/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v5.7.3/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v5.7.3/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v5.7.3/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v5.7.3/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v5.7.3/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v5.7.3/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v5.7.3/getting-started/octeth-configuration'},
                        {text: 'Monitoring', link: '/v5.7.3/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v5.7.3/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v5.7.3/getting-started/sender-domain-dns-settings'},
                        {text: 'SSL Certificates', link: '/v5.7.3/getting-started/ssl-certificates'},
                        {text: 'Upgrading Octeth', link: '/v5.7.3/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v5.7.3/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'USING OCTETH',
                    collapsed: true,
                    items: [
                        {
                            text: 'Features', items: [
                                {text: 'Users', link: '/v5.7.3/using-octeth/users'},
                                {text: 'Subscribers', link: '/v5.7.3/using-octeth/subscribers'},
                                {text: 'Lists', link: '/v5.7.3/using-octeth/lists'},
                                {text: 'Email Campaigns', link: '/v5.7.3/using-octeth/email-campaigns'},
                                {text: 'Journeys', link: '/v5.7.3/using-octeth/journeys'},
                                {text: 'Segments', link: '/v5.7.3/using-octeth/segments'},
                                {text: 'Tags', link: '/v5.7.3/using-octeth/tags'},
                                {text: 'Custom Fields', link: '/v5.7.3/using-octeth/custom-fields'},
                                {text: 'Auto Responders', link: '/v5.7.3/using-octeth/auto-responders'},
                                {text: 'Sender Domains', link: '/v5.7.3/using-octeth/sender-domains'},
                                {text: 'Email Builder', link: '/v5.7.3/using-octeth/email-builder'},
                                {text: 'Email Personalization', link: '/v5.7.3/using-octeth/email-personalization'},
                                {text: 'Event Tracking', link: '/v5.7.3/using-octeth/event-tracking'},
                                {text: 'SMS Messages', link: '/v5.7.3/using-octeth/sms-messages'}
                            ],
                        }, {
                            text: 'Email Deliverability', items: [
                                {text: 'Email Sending', link: '/v5.7.3/using-octeth/email-deliverability/email-sending'},
                                {text: 'Email Tracking', link: '/v5.7.3/using-octeth/email-deliverability/email-tracking'},
                                {text: 'Bounce Processing', link: '/v5.7.3/using-octeth/email-deliverability/bounce-processing'},
                                {text: 'Complaint Processing', link: '/v5.7.3/using-octeth/email-deliverability/complaint-processing'},
                                {text: 'Unsubscriptions', link: '/v5.7.3/using-octeth/email-deliverability/unsubscriptions'},
                                {text: 'Suppression Lists', link: '/v5.7.3/using-octeth/email-deliverability/suppression-lists'},
                                {text: 'SPF/DKIM/DMARC', link: '/v5.7.3/using-octeth/email-deliverability/spf-dkim-dmarc'}
                            ],
                        }
                    ]
                },
                {
                    text: 'INTEGRATIONS',
                    collapsed: true,
                    items: [
                        {text: 'Google Analytics', link: '/v5.7.3/using-octeth/integrations/google-analytics'},
                        {text: 'Stripo Email Builder', link: '/v5.7.3/using-octeth/integrations/stripo-email-builder'},
                        {text: 'Single Sign On (SSO)', link: '/v5.7.3/using-octeth/integrations/sso'},
                        {text: 'n8n Integration', link: '/v5.7.3/using-octeth/integrations/n8n-integration'}
                    ]
                },
                {
                    text: 'DEVELOPERS',
                    collapsed: true,
                    items: [
                        {
                            text: 'API Reference', items: [
                                {text: 'Getting Started', link: '/v5.7.3/api-reference/getting-started'},
                                {text: 'Authorization', link: '/v5.7.3/api-reference/authorization'},
                                {text: 'Error Handling', link: '/v5.7.3/api-reference/error-handling'},
                                {text: 'Admin', link: '/v5.7.3/api-reference/admin'},
                                {text: 'Reports', link: '/v5.7.3/api-reference/reports'},
                                {text: 'Auto Responders', link: '/v5.7.3/api-reference/autoresponders'},
                                {text: 'Campaigns', link: '/v5.7.3/api-reference/campaigns'},
                                {text: 'Custom Fields', link: '/v5.7.3/api-reference/customfields'},
                                {text: 'Delivery Servers', link: '/v5.7.3/api-reference/deliveryservers'},
                                {text: 'DNS', link: '/v5.7.3/api-reference/dns'},
                                {text: 'Email Gateway', link: '/v5.7.3/api-reference/emailgateway'},
                                {text: 'Journeys', link: '/v5.7.3/api-reference/journeys'},
                                {text: 'Lists', link: '/v5.7.3/api-reference/lists'},
                                {text: 'Re-Branding', link: '/v5.7.3/api-reference/rebranding'},
                                {text: 'Clients', link: '/v5.7.3/api-reference/clients'},
                                {text: 'Emails', link: '/v5.7.3/api-reference/emails'},
                                {text: 'Media Library', link: '/v5.7.3/api-reference/medialibrary'},
                                {text: 'SSO', link: '/v5.7.3/api-reference/sso'},
                                {text: 'Suppression Lists', link: '/v5.7.3/api-reference/suppression'},
                                {text: 'Settings', link: '/v5.7.3/api-reference/settings'},
                                {text: 'Event Tracking', link: '/v5.7.3/api-reference/eventtracking'},
                                {text: 'System', link: '/v5.7.3/api-reference/system'},
                                {text: 'Users', link: '/v5.7.3/api-reference/users'},
                                {text: 'Segments', link: '/v5.7.3/api-reference/segments'},
                                {text: 'Subscribers', link: '/v5.7.3/api-reference/subscribers'},
                                {text: 'Internal', link: '/v5.7.3/api-reference/internal'}
                            ]
                        },
                        {
                            text: 'Plug-In Development', items: [
                                {text: 'Hook Reference', link: '/v5.7.3/plugin-development/reference'}
                            ]
                        }
                    ]
                }
                ],
                '/v5.7.2/': [
                {
                    text: 'INTRODUCTION',
                    collapsed: false,
                    items: [
                        {text: 'Changelog', link: '/changelog'},
                        {text: 'Roadmap', link: '/roadmap'},
                        {text: 'Support', link: '/support'},
                        {text: 'Security', link: '/security'}
                    ]
                },
                {
                    text: 'INSTALLATION GUIDE',
                    collapsed: true,
                    items: [
                        {text: 'Server Requirements', link: '/v5.7.2/getting-started/server-requirements'},
                        {text: 'Preparations', link: '/v5.7.2/getting-started/preparations'},
                        {text: 'Server Initialization', link: '/v5.7.2/getting-started/server-initialization'},
                        {text: 'Server Setup', link: '/v5.7.2/getting-started/server-setup'},
                        {text: 'Upload Octeth To The Server', link: '/v5.7.2/getting-started/upload-octeth-to-server'},
                        {text: 'Octeth Installation', link: '/v5.7.2/getting-started/octeth-installation'},
                        {text: 'Backup Add-On Setup', link: '/v5.7.2/getting-started/backup-addon-setup'},
                        {text: 'Link Proxy Add-On Setup', link: '/v5.7.2/getting-started/link-proxy-addon-setup'},
                        {text: 'Octeth Configuration', link: '/v5.7.2/getting-started/octeth-configuration'},
                        {text: 'Monitoring', link: '/v5.7.2/getting-started/monitoring'},
                        {text: 'Octeth CLI Tool', link: '/v5.7.2/getting-started/octeth-cli-tool'},
                        {text: 'Sender Domain DNS Settings', link: '/v5.7.2/getting-started/sender-domain-dns-settings'},
                        {text: 'Upgrading Octeth', link: '/v5.7.2/getting-started/upgrading-octeth'},
                        {text: 'Troubleshooting', link: '/v5.7.2/getting-started/troubleshooting'}
                    ]
                },
                {
                    text: 'API REFERENCE',
                    collapsed: true,
                    items: [
                        {text: 'Getting Started', link: '/v5.7.2/getting-started'},
                        {text: 'Authorization', link: '/v5.7.2/authorization'},
                        {text: 'Error Handling', link: '/v5.7.2/error-handling'},

                        // Admin API Endpoints
                        {text: 'Admin', link: '/v5.7.2/api-reference/admin'},
                        {text: 'Reports', link: '/v5.7.2/api-reference/reports'},
                        {text: 'Auto Responders', link: '/v5.7.2/api-reference/autoresponders'},
                        {text: 'Campaigns', link: '/v5.7.2/api-reference/campaigns'},
                        {text: 'Custom Fields', link: '/v5.7.2/api-reference/customfields'},
                        {text: 'Delivery Servers', link: '/v5.7.2/api-reference/deliveryservers'},
                        {text: 'DNS', link: '/v5.7.2/api-reference/dns'},
                        {text: 'Email Gateway', link: '/v5.7.2/api-reference/emailgateway'},
                        {text: 'Journeys', link: '/v5.7.2/api-reference/journeys'},
                        {text: 'Lists', link: '/v5.7.2/api-reference/lists'},
                        {text: 'Re-Branding', link: '/v5.7.2/api-reference/rebranding'},
                        {text: 'Clients', link: '/v5.7.2/api-reference/clients'},
                        {text: 'Emails', link: '/v5.7.2/api-reference/emails'},
                        {text: 'Media Library', link: '/v5.7.2/api-reference/medialibrary'},
                        {text: 'SSO', link: '/v5.7.2/api-reference/sso'},
                        {text: 'Suppression Lists', link: '/v5.7.2/api-reference/suppression'},
                        {text: 'Settings', link: '/v5.7.2/api-reference/settings'},
                        {text: 'Event Tracking', link: '/v5.7.2/api-reference/eventtracking'},
                        {text: 'System', link: '/v5.7.2/api-reference/system'},
                        {text: 'Users', link: '/v5.7.2/api-reference/users'},
                        {text: 'Segments', link: '/v5.7.2/api-reference/segments'},
                        {text: 'Subscribers', link: '/v5.7.2/api-reference/subscribers'},
                        {text: 'Internal', link: '/v5.7.2/api-reference/internal'}
                    ]
                },
                {
                    text: 'PLUGIN DEVELOPMENT',
                    collapsed: true,
                    items: [
                        {text: 'Hook Reference', link: '/v5.7.2/plugin-development/reference'},
                    ]
                }

                ],
                '/v5.6.x/': [
                    {
                        text: 'INTRODUCTION',
                        collapsed: false,
                        items: [
                            {text: 'Changelog', link: '/changelog'},
                            {text: 'Roadmap', link: '/roadmap'},
                            {text: 'Support', link: '/support'},
                            {text: 'Security', link: '/security'}
                        ]
                    },
                    {
                        text: 'API REFERENCE',
                        collapsed: false,
                        items: [
                            {text: 'Administrators', link: '/v5.6.x/api-reference/administrators'},
                            {text: 'Users', link: '/v5.6.x/api-reference/users'},
                            {text: 'Subscriber Lists', link: '/v5.6.x/api-reference/subscriber-lists'},
                            {text: 'Custom Fields', link: '/v5.6.x/api-reference/custom-fields'},
                            {text: 'Segments', link: '/v5.6.x/api-reference/segments'},
                            {text: 'Tags', link: '/v5.6.x/api-reference/tags'},
                            {text: 'Sender Domains', link: '/v5.6.x/api-reference/sender-domains'},
                            {text: 'Subscribers', link: '/v5.6.x/api-reference/subscribers'},
                            {text: 'Suppression Lists', link: '/v5.6.x/api-reference/suppression-lists'},
                            {text: 'Journeys', link: '/v5.6.x/api-reference/journeys'},
                            {text: 'Email Contents', link: '/v5.6.x/api-reference/email-contents'},
                            {text: 'Email Campaigns', link: '/v5.6.x/api-reference/email-campaigns'},
                            {text: 'Events', link: '/v5.6.x/api-reference/events'},
                            {text: 'System Management', link: '/v5.6.x/api-reference/system-management'},
                        ]
                    },
                    {
                        text: 'PLUGIN DEVELOPMENT',
                        collapsed: false,
                        items: [
                            {text: 'Hook Reference', link: '/v5.6.x/plugin-development/hook-reference'},
                        ]
                    }

                ],
                '/v5.5.x/': [
                    {
                        text: 'INTRODUCTION',
                        collapsed: false,
                        items: [
                            {text: 'Changelog', link: '/changelog'},
                            {text: 'Roadmap', link: '/roadmap'},
                            {text: 'Support', link: '/support'},
                            {text: 'Security', link: '/security'}
                        ]
                    },
                    {
                        text: 'API REFERENCE',
                        collapsed: false,
                        items: [
                            {text: 'Administrators', link: '/v5.5.x/api-reference/administrators'},
                            {text: 'Users', link: '/v5.5.x/api-reference/users'},
                            {text: 'Subscriber Lists', link: '/v5.5.x/api-reference/subscriber-lists'},
                            {text: 'Custom Fields', link: '/v5.5.x/api-reference/custom-fields'},
                            {text: 'Segments', link: '/v5.5.x/api-reference/segments'},
                            {text: 'Tags', link: '/v5.5.x/api-reference/tags'},
                            {text: 'Sender Domains', link: '/v5.5.x/api-reference/sender-domains'},
                            {text: 'Subscribers', link: '/v5.5.x/api-reference/subscribers'},
                            {text: 'Suppression Lists', link: '/v5.5.x/api-reference/suppression-lists'},
                            {text: 'Journeys', link: '/v5.5.x/api-reference/journeys'},
                            {text: 'Email Contents', link: '/v5.5.x/api-reference/email-contents'},
                            {text: 'Email Campaigns', link: '/v5.5.x/api-reference/email-campaigns'},
                            {text: 'System Management', link: '/v5.5.x/api-reference/system-management'},
                        ]
                    },
                    {
                        text: 'PLUGIN DEVELOPMENT',
                        collapsed: false,
                        items: [
                            {text: 'Hook Reference', link: '/v5.5.x/plugin-development/hook-reference'},
                        ]
                    }

                ]
            }).filter(([prefix]) => isBuiltLink(prefix)))
        })(),

        socialLinks: [
            {icon: 'github', link: 'https://github.com/orgs/octeth/repositories'}
        ],

        footer: {
            message: 'Any questions? <a href="https://octeth.com/contact/" target="_blank" rel="dofollow">Contact us</a>.',
            copyright: "&copy;Copyright 50SAAS LLC. All rights reserved."
        }
    },

    // Every built version page gets a canonical to the same page of
    // CURRENT_VERSION, so search engines index one copy instead of one per
    // version. The version in development points there too. A page missing from
    // CURRENT_VERSION, and a behavior-changes page (one release only), are
    // canonical to themselves. Pages outside version directories get none.
    transformHead({pageData}) {
        const match = /^(v[^/]+)\/(.+)\.md$/.exec(pageData.relativePath)
        if (!match || !versionDirs.includes(match[1])) return
        const [, dir, page] = match
        if (!currentPageSet) currentPageSet = new Set(listPages(CURRENT_VERSION))
        const target = !/(^|\/)behavior-changes$/.test(page) && currentPageSet.has(page) ? CURRENT_VERSION : dir
        const rest = page.replace(/(^|\/)index$/, '$1')
        return [['link', {rel: 'canonical', href: `https://dev.octeth.com/${target}/${rest}`}]]
    },

    // GitHub Pages cannot send a 301, so every page of a version that left the
    // build window gets a static redirect stub at its old URL. A page that also
    // exists in CURRENT_VERSION redirects there. A behavior-changes page describes
    // one release only, so it redirects to its source on GitHub. Anything else
    // redirects to the version's changelog entry.
    buildEnd(siteConfig) {
        const currentPages = new Set(listPages(CURRENT_VERSION))
        let count = 0
        for (const dir of excludedVersions) {
            for (const page of listPages(dir)) {
                let target
                if (/(^|\/)behavior-changes$/.test(page)) {
                    target = `${DEV_REPO_BLOB}/${dir}/${page}.md`
                } else if (currentPages.has(page)) {
                    target = `/${CURRENT_VERSION}/${page === 'index' ? '' : page}`
                } else {
                    target = dir.endsWith('.x') ? '/changelog' : `/changelog#${dir.replace(/\./g, '-')}`
                }
                const out = path.join(siteConfig.outDir, dir, `${page}.html`)
                fs.mkdirSync(path.dirname(out), {recursive: true})
                fs.writeFileSync(out, redirectStub(target))
                count++
            }
        }
        console.log(`wrote ${count} redirect stub(s) for ${excludedVersions.length} purged version(s)`)

        // /latest/<page> redirects to the same page of CURRENT_VERSION, so pages
        // outside the site (public/agent/*.md, octeth.com) can link to a version
        // page without going stale. Link to it only from outside the site: the
        // VitePress router does not know these stubs, so an in-site link 404s.
        let latest = 0
        for (const page of currentPages) {
            const rest = page === 'index' ? '' : page.replace(/(^|\/)index$/, '$1')
            const out = path.join(siteConfig.outDir, 'latest', `${page}.html`)
            fs.mkdirSync(path.dirname(out), {recursive: true})
            fs.writeFileSync(out, redirectStub(`/${CURRENT_VERSION}/${rest}`))
            latest++
        }
        console.log(`wrote ${latest} /latest/ redirect stub(s) for ${CURRENT_VERSION}`)
    }
})

let currentPageSet = null

// Page paths of a version directory without the .md suffix, e.g. 'api-reference/behavior-changes'.
function listPages(dir) {
    const root = path.join(DOCS_ROOT, dir)
    return fs.readdirSync(root, {recursive: true})
        .filter((file) => file.endsWith('.md'))
        .map((file) => file.slice(0, -3).split(path.sep).join('/'))
}

function redirectStub(target) {
    const url = target.startsWith('/') ? `https://dev.octeth.com${target}` : target
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Moved</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${url}">
<meta http-equiv="refresh" content="0; url=${target}">
<script>location.replace(${JSON.stringify(target)} + (location.hash && !${JSON.stringify(target)}.includes('#') ? location.hash : ''))</script>
</head>
<body><p>This page moved to <a href="${target}">${url}</a>.</p></body>
</html>
`
}
