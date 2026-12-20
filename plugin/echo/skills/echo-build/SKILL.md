---
name: echo-build
description: Build the first version of a solution for an Echo problem once enough people said YES: a one-page order site, a WhatsApp catalog text, and a simple sales sheet. Use after a test is a go, or when asked to build the Echo solution.
---

# Echo build

Input: an Echo code (starts with `E1.`, from Build in Claude in the Echo app) or the Echo build prompt.

If the input has an Echo code and the `echo` connector is connected, call its `echo_build` tool with the code first and follow that brief: it is fitted to the kind of business (food, farm, transport, learning, shop, service, information, health, community). `echo_playbook` gives one kind's playbook.

Build, in this order, the smallest thing that can take a first order:
1. **One-page site** (single HTML file): the fix in one line, the price, one big "Order on WhatsApp" button (click-to-chat link with a prefilled message). Works on a cheap phone, no external scripts.
2. **WhatsApp catalog text**: 3 to 5 short lines a seller can paste.
3. **Sales sheet** (CSV): date, customer first name, item, amount, paid yes/no, notes.

Rules:
- Echo never holds or moves money. Payments are between seller and customer (cash or the seller's own mobile money).
- No phone numbers or private data of other people in anything you create.
- Ask before publishing, deploying, buying a domain or sending any message. Prepare it, then say what is ready and ask.
- Finish by telling the person the one next step: show it to 10 people and make the first sale.
