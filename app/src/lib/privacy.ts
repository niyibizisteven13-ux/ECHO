/** True when text looks like it holds a phone number. Echo never stores phone numbers. */
export const hasPhone = (t: string) => /(?:\+?\d[\s().-]?){9,}/.test(t);
