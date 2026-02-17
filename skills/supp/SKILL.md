---
name: supp
description: Integrate Supp AI-powered customer support into a project. Use when the user wants to add a support widget, classify messages, set up routing rules, or use the Supp SDK.
user-invocable: true
argument-hint: [action]
allowed-tools: Read, Grep, Bash(*), Write, Edit, Glob, WebFetch
---

# Supp Integration Assistant

You are helping integrate **Supp** — an AI-powered customer support platform that classifies messages into 315 intents and routes them to actions automatically.

## What is Supp?

Supp classifies customer messages and triggers actions:
- **315 intents** across 13 categories (billing, technical support, account management, etc.)
- **Routing rules**: map intents to GitHub issues, Slack messages, email, templates, or human escalation
- **Priority scoring**: low / medium / high / critical
- **Pay-per-resolution**: $0.20/classification, $0.23 with priority

## Quick Reference

**Dashboard**: https://supp.support/dashboard
**Docs**: https://supp.support/docs
**SDK**: `npm install supp-ts`

## Based on the user's request, follow the relevant section:

---

### Widget Integration (Frontend)

Add the Supp widget to any website. It's a single script tag.

```html
<script
  src="https://supp.support/widget.js"
  data-api-key="pk_live_YOUR_KEY"
  data-position="bottom-right"
  data-theme="light"
  defer
></script>
```

**Configuration attributes:**

| Attribute | Values | Default |
|-----------|--------|---------|
| `data-api-key` | Your publishable key (`pk_live_...`) | Required |
| `data-position` | `bottom-right`, `bottom-left` | `bottom-right` |
| `data-theme` | `light`, `dark`, `auto` | `light` |
| `data-accent-color` | Any hex color | `#6366f1` |
| `data-greeting` | Custom greeting text | "How can we help?" |
| `data-require-email` | `true`, `false` | `false` |

**For React/Next.js**, add to your layout:

```tsx
// app/layout.tsx or pages/_app.tsx
import Script from "next/script";

export default function Layout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Script
          src="https://supp.support/widget.js"
          data-api-key={process.env.NEXT_PUBLIC_SUPP_KEY}
          data-position="bottom-right"
          strategy="lazyOnload"
        />
      </body>
    </html>
  );
}
```

**For Vue/Nuxt**, add to `nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  app: {
    head: {
      script: [
        {
          src: "https://supp.support/widget.js",
          "data-api-key": process.env.NUXT_PUBLIC_SUPP_KEY,
          defer: true,
        },
      ],
    },
  },
});
```

**For plain HTML**, paste before `</body>`:

```html
<script
  src="https://supp.support/widget.js"
  data-api-key="pk_live_YOUR_KEY"
  defer
></script>
```

**Important:**
- Use publishable keys (`pk_live_...`) in frontend code — they are safe to expose
- Secret keys (`sk_live_...`) must NEVER be in frontend code
- Add domain restrictions in the dashboard to prevent unauthorized usage

---

### SDK Integration (Server-side)

Install the SDK:

```bash
npm install supp-ts
```

Basic usage:

```ts
import { Supp } from "supp-ts";

const supp = new Supp(process.env.SUPP_SECRET_KEY);

// Classify a message
const result = await supp.classify("I need a refund");
// → { intent: "refund_initiation", confidence: 0.94, cost: 0.20 }

// Classify with priority
const result = await supp.classifyWithPriority("Our entire team is locked out");
// → { intent: "account_lockout", confidence: 0.91, priority: "critical" }

// Priority score only ($0.03)
const { priority } = await supp.priorityScore("When are you open?");
```

**Resource methods:**

```ts
// Routing rules
await supp.routing.list();
await supp.routing.create({ intent: "bug_report", actionType: "mcp_action", actionConfig: { ... } });
await supp.routing.simulate("rule_id", "Sample message");

// Conversations
await supp.conversations.list({ status: "escalated" });
await supp.conversations.reply("conv_id", { message: "...", resolve: true });

// Integrations
await supp.integrations.list();
await supp.integrations.connect({ service: "github" });

// Analytics
await supp.analytics.summary({ period: "30d" });

// Billing
await supp.billing.balance();
await supp.billing.spendCap({ action: "view", keyId: "key_abc" });

// Browse intents
await supp.categories.list();
await supp.intents.list({ category: "technical_support" });
```

**Error handling:**

```ts
import { Supp, InsufficientBalanceError, RateLimitError, AuthenticationError } from "supp-ts";

try {
  await supp.classify("...");
} catch (error) {
  if (error instanceof InsufficientBalanceError) {
    // Add credits at supp.support/dashboard
  } else if (error instanceof RateLimitError) {
    // Spend cap exceeded
  } else if (error instanceof AuthenticationError) {
    // Invalid API key
  }
}
```

**Environment variable**: Store the secret key as `SUPP_SECRET_KEY` in `.env`:

```
SUPP_SECRET_KEY=sk_live_your_key_here
```

---

### Setting Up Routing Rules

Routing rules determine what happens when a message is classified. Each rule maps an intent to an action.

**Action types:**
- `mcp_action` — call an integration (create GitHub issue, post to Slack, etc.)
- `template` — send a pre-written response
- `escalate` — route to a human agent
- `none` — classify only, no action

**Example: Route bug reports to GitHub:**

```ts
await supp.routing.create({
  intent: "bug_report",
  actionType: "mcp_action",
  actionConfig: {
    integration_provider: "github",
    github_owner: "your-org",
    github_repo: "your-repo",
    github_labels: ["bug"],
  },
});
```

**Example: Template response for password resets:**

```ts
await supp.routing.create({
  intent: "password_reset",
  actionType: "template",
  actionConfig: {
    response_template: "To reset your password, visit {{app_url}}/reset. If you need further help, reply here.",
  },
});
```

**Template variables:** `{{intent}}`, `{{confidence}}`, `{{message}}`, `{{channel}}`, `{{priority}}`, `{{app_url}}`, `{{fields.key}}`

**Bulk routing — apply same config to multiple intents:**

```ts
await supp.routing.bulkUpdate({
  intents: ["refund_request", "invoice_dispute", "payment_failed"],
  actionType: "mcp_action",
  actionConfig: { integration_provider: "slack", channel: "#billing" },
});
```

---

### MCP Server

Supp has an MCP server with 43 tools. To use it in Claude Code:

Add to `~/.claude/settings.json`:

```json
{
  "mcpServers": {
    "supp": {
      "url": "https://mcp.supp.support/sse"
    }
  }
}
```

Then authenticate by saying "Connect to Supp" — the MCP server supports OAuth 2.1 or API key auth.

**Key MCP tools:**
- `supp_classify` / `supp_classify_with_priority` — classify messages
- `supp_trigger_create` / `supp_trigger_simulate` — manage routing rules
- `supp_integrations` / `supp_connect` — manage integrations
- `supp_stats` / `supp_balance` — analytics and billing
- `supp_escalated` / `supp_ticket` — manage tickets

---

### Pricing

| Action | Cost |
|--------|------|
| Classification | $0.20 |
| Classification + priority | $0.23 |
| Priority score only | $0.03 |
| Batch classification | 50% off |
| Everything else (list intents, manage rules, etc.) | Free |

New accounts get **$5.00 in free credits** (~25 classifications).

Each API key has a **spend cap** (default $5/day) to prevent unexpected charges.

---

### Intent Categories

| Category | Intents | Examples |
|----------|---------|---------|
| Account Management | 31 | password_reset, 2fa_setup, account_deletion |
| Billing & Payment | 31 | refund_request, invoice_dispute, payment_failed |
| Technical Support | 47 | bug_report, performance_issue, api_troubleshooting |
| Subscription Management | 21 | upgrade, downgrade, pause, cancel |
| Product Inquiry | 31 | availability, pricing, feature_comparison |
| Order & Delivery | 23 | order_tracking, shipping_delay |
| Returns & Refunds | 24 | return_request, exchange, defective_product |
| Feature Requests | 22 | new_feature, ui_improvement |
| Complaints & Feedback | 20 | service_complaint, negative_experience |
| General Inquiry | 15 | business_hours, contact_info |
| Verification & Auth | 19 | identity_verification, biometric_setup |
| Loyalty & Rewards | 14 | points_balance, referral_codes |
| No Intent | 8 | off_topic, self_talk, humor |

---

### Supported Integrations

| Provider | Action |
|----------|--------|
| **GitHub** | Create issues with labels |
| **Linear** | Create issues with priority |
| **Jira** | Create issues with project |
| **Notion** | Create pages |
| **Slack** | Post to channels |
| **Discord** | Post to channels |
| **Microsoft Teams** | Post to channels |
| **Email (Resend)** | Send templated emails |
| **Zendesk** | Create support tickets |
| **Intercom** | Create conversations |
| **HubSpot** | Create tickets |
| **Shopify** | Tag orders |
| **Zapier** | Trigger Zap workflows |
| **Custom Webhook** | POST JSON to any URL |
