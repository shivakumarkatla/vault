export const CATEGORIES = ['Course', 'Book', 'Software', 'Gear', 'Workshop', 'Membership', 'Other'] as const;
export type Category = (typeof CATEGORIES)[number];

export const STATUS_LABEL = {
  todo: 'Not started',
  doing: 'In progress',
  paused: 'Paused',
  done: 'Completed',
  dropped: 'Dropped',
} as const;
export type Status = keyof typeof STATUS_LABEL;

export const BILLING_LABEL = { once: 'One-time', monthly: 'Monthly', yearly: 'Yearly' } as const;
export type Billing = keyof typeof BILLING_LABEL;

/** One logged block of time. `d` is a local YYYY-MM-DD date, `m` minutes, `n` an optional note. */
export interface Session {
  d: string;
  m: number;
  n?: string;
}

export interface Resource {
  id: string;
  title: string;
  category: Category;
  platform: string;
  /** Price of one purchase, or of one billing period for subscriptions. */
  cost: number;
  billing: Billing;
  /** YYYY-MM-DD */
  purchased: string;
  /** YYYY-MM-DD the user stopped paying, or '' while active. */
  endDate: string;
  status: Status;
  /** 0–100 */
  progress: number;
  estHours: number | null;
  url: string;
  tags: string;
  notes: string;
  /** 0 = unrated, 1–5 */
  rating: number;
  sample?: boolean;
  sessions: Session[];
  createdAt: number;
  /** Client timestamp (ms) of the last change; drives last-write-wins sync. */
  updatedAt: number;
  /** Soft delete so the deletion can sync to other devices. */
  deleted?: boolean;
  /** 1 while the change has not been pushed to the cloud. Local-only field. */
  dirty?: 0 | 1;
}

export interface Settings {
  cur: string;
}

export const DEFAULT_SETTINGS: Settings = { cur: '₹' };
