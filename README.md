# Kelvin Support Desk demo

A self-contained inbox triage prototype built from the invented `client-inbox.json` sample. It categorizes all 24 messages, assigns urgency, proposes a reply, explains routing, and lets an admin change the category × priority policy. Download the current batch as JSON from the inbox queue.

## Run

Open `index.html` in a current desktop browser. No installation, API key, email connection, or ticket connection is needed. Policy switches and reference file names are stored in browser local storage. The reference upload control stores filenames only; the prototype does not read or upload documents.

Run the policy checks with Node.js:

```sh
node policy.test.js
```

## Client note

**Subject: A safe first step for inbox automation**

I built a local demo that categorizes each of the 24 sample messages, assigns low, medium, or high urgency, drafts a reply using the supplied ticket export, and explains whether the current policy allows auto-send or requires review. Your operations admin can adjust the category-by-urgency rules and attach category-specific reference files. Inbox and ticket connection buttons are demonstrations; nothing is connected or sent.

I would not turn on automatic replies for every message on Monday. This sample includes a burning-appliance report, an Aadhaar number, a repeat repair and escalation, a cash-solicitation complaint, and a cancellation request. Those should go to a person even if a general automation switch is enabled. I’d start with reviewed drafts, verify ticket matching and reply quality with the team, then enable auto-send for low-risk categories whose facts can be confirmed from the ticket system.

Next I’d connect the inbox and ticket platform in read-only mode, agree on category and escalation rules with the team, and measure errors on a representative sample. Then I’d add draft creation and audit logs before considering limited auto-send. The document control in this prototype is only a UI placeholder: a live version needs secure storage, document parsing, access controls, and retrieval checks before those files can ground replies.
