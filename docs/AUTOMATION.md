# Automation

One event bus, three doors (WhatsApp, email, Echo app) plus the Claude Code plugin.

| Event | Trigger | Automatic action | Channel |
| --- | --- | --- | --- |
| Problem sent | WhatsApp message or Echo post | Oasis builds the plan | WhatsApp reply, in-app card |
| Plan accepted | Tap Start | Prefill the 5-person test message as a click-to-chat link; remind in 24 hours | WhatsApp |
| No replies | 24 hours | Offer a second group message | WhatsApp template |
| 3 of 5 YES | Count reached | Draft order page and catalog text; email the Problem Package | Email, in-app |
| 0-2 YES | Count reached | Rethink or pivot with 3 interview questions | WhatsApp |
| First sale logged | Sale entered | Ask each customer: what should we fix? | WhatsApp template |
| Stuck twice | Two skips | Hand the package to a verified mentor | Email to mentor |
| Weekly | Monday | Sales, money left, one action | WhatsApp, email |

Rules: see CLAUDE.md hard rules. Quiet hours 20:00-07:00 Africa/Kigali. Store only a hashed id for a phone number.
