export type RoleId = 'researcher' | 'interviewer' | 'business' | 'sector' | 'designer' | 'developer' | 'marketer' | 'sales' | 'accountant' | 'supplier';

export const ROLES: Array<{ id: RoleId; label: string; blurb: string }> = [
  { id: 'researcher', label: 'Customer researcher', blurb: 'Finds out who has the problem and what they do today' },
  { id: 'interviewer', label: 'Field interviewer', blurb: 'Talks to people face to face and records answers' },
  { id: 'business', label: 'Business expert', blurb: 'Checks prices, costs and whether it can earn' },
  { id: 'sector', label: 'Sector specialist', blurb: 'Knows the field, such as farming, transport or health' },
  { id: 'designer', label: 'Designer', blurb: 'Makes the name, look and simple screens' },
  { id: 'developer', label: 'Developer', blurb: 'Builds the order page or tool' },
  { id: 'marketer', label: 'Marketer', blurb: 'Writes the posts and WhatsApp messages' },
  { id: 'sales', label: 'Sales contributor', blurb: 'Finds the first customers' },
  { id: 'accountant', label: 'Accountant', blurb: 'Keeps the numbers honest' },
  { id: 'supplier', label: 'Supplier researcher', blurb: 'Finds who can supply or deliver' },
];
export const roleLabel = (id: RoleId) => ROLES.find((r) => r.id === id)?.label ?? id;

export type Availability = 'now' | 'this-week' | 'later';

/** A contributor's public profile. CVs and documents are private: only a review status is shown. */
export interface Contributor {
  id: string;
  name: string;
  headline: string;
  location: string;
  roles: RoleId[];
  skills: string[];
  languages: string[];
  availability: Availability;
  about: string;
  /** Documents reviewed by a human Echo reviewer. */
  verified: boolean;
  completed: number;
  /** Assignments with a confirmed outcome. */
  outcomes: number;
  sample?: boolean;
}

export type AssignStatus = 'draft' | 'open' | 'invited' | 'accepted' | 'submitted' | 'done';

export interface Assignment {
  id: string;
  role: RoleId;
  title: string;
  task: string;
  deliverable: string;
  deadlineDays: number;
  hours: number;
  status: AssignStatus;
  contributorId?: string;
  /** Echo never pays in this version. Paid assignments need a funder and a licensed provider. */
  unpaid: true;
  /** A note from the contributor: submitted work, or a change they ask for. */
  note?: string;
}

export interface TeamPlan {
  mode: 'alone' | 'team';
  approved: boolean;
  weeks: number;
  assignments: Assignment[];
}
