import type { Template } from './types';

/** English copy. Every message is short and ends with the STOP footer when sent to a person. Kinyarwanda and French go in sibling files later. */
const T: Record<Template, string> = {
  plan_ready: 'Your Tornship plan is ready: {fix}. Next: send this to 5 people who have the problem, then tell me who said YES.\n\n{say}',
  test_message: '{say}',
  nudge_no_replies: 'No replies yet? Try one more group, like a market or school WhatsApp group. Same message works: {say}',
  go_build: '{yes} of {total} said YES. That is a go. Next step: let Claude build your first version. I made a prompt for you: {link}',
  ask_more: '{yes} of {total} said YES. Close, but ask 5 more people with the same message before you build.',
  pivot_questions: 'Not enough YES yet. Before you give up, ask 3 people: 1) What is the hardest part of this? 2) What do you do today? 3) What would you pay to stop it?',
  build_ready: 'Your first version is ready. Next: tell 10 people the price ({price}) and make your first sale today.',
  first_sale: 'Your first sale. Well done. Ask that customer one question: what is the one thing we should fix?',
  customer_fix_question: 'Thank you for buying from {name}. What is the one thing we should fix?',
  mentor_handoff: 'Mentor request from Tornship.\nProblem: {title}\nWho has it: {who}\nTest result: {yes} of {total} YES\nPlan: {fix}\nWhere they are stuck: {stuck}',
  weekly_numbers: 'This week: {sales} sales, {left} left after costs. One action for the week: {action}',
  help_asked: 'New help request on "{title}": {ask}\nSet your price in Tornship, or reply here to ask a question.',
  help_priced: '{helper} can help for {price}. Pay in Tornship. Tornship holds the money until you confirm the work.',
  help_paid: 'Paid: {price} for "{title}". You can start. You get {payout} when the work is confirmed.',
  help_delivered: '{helper} says the work is done. Check it, then confirm in Tornship.',
  help_payout: 'Confirmed. {payout} is on its way to you.',
  help_relay: '{from}: {text}\n\nReply here to answer.',
  oasis_reply: '{text}',
  metoo_checkin: 'You said Me too on "{title}". How much does it affect you? Reply 1 (a little) to 5 (a lot). Want to back a fix? Reply INVEST.',
  invest_offer: 'New offer on your pitch "{title}": {offer}. Reply here to answer. Tornship passes it on; numbers stay private.',
  invest_check: 'Did the founder of "{title}" answer your offer? Reply YES, NO or HELP. Agree terms in writing first.',
};

export function render(t: Template, vars: Record<string, string | number>): string {
  return T[t].replace(/\{(\w+)\}/g, (_, k) => (vars[k] === undefined ? '' : String(vars[k])));
}
