import type { Template } from './types';

/** English copy. Every message is short and ends with the STOP footer when sent to a person. Kinyarwanda and French go in sibling files later. */
const T: Record<Template, string> = {
  plan_ready: 'Your Echo plan is ready: {fix}. Next: send this to 5 people who have the problem, then tell me who said YES.\n\n{say}',
  test_message: '{say}',
  nudge_no_replies: 'No replies yet? Try one more group, like a market or school WhatsApp group. Same message works: {say}',
  go_build: '{yes} of {total} said YES. That is a go. Next step: let Claude build your first version. I made a prompt for you: {link}',
  ask_more: '{yes} of {total} said YES. Close, but ask 5 more people with the same message before you build.',
  pivot_questions: 'Not enough YES yet. Before you give up, ask 3 people: 1) What is the hardest part of this? 2) What do you do today? 3) What would you pay to stop it?',
  build_ready: 'Your first version is ready. Next: tell 10 people the price ({price}) and make your first sale today.',
  first_sale: 'Your first sale. Well done. Ask that customer one question: what is the one thing we should fix?',
  customer_fix_question: 'Thank you for buying from {name}. What is the one thing we should fix?',
  mentor_handoff: 'Mentor request from Echo.\nProblem: {title}\nWho has it: {who}\nTest result: {yes} of {total} YES\nPlan: {fix}\nWhere they are stuck: {stuck}',
  weekly_numbers: 'This week: {sales} sales, {left} left after costs. One action for the week: {action}',
};

export function render(t: Template, vars: Record<string, string | number>): string {
  return T[t].replace(/\{(\w+)\}/g, (_, k) => (vars[k] === undefined ? '' : String(vars[k])));
}
