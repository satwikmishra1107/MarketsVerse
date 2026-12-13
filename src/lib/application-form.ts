// The "Apply to join" form: reading what was sent, checking it, and showing saved answers.
// Used by /apply, the admin review page and the applicant's "My applications" page.
// Files (photo, government ID) are checked separately in uploads.ts.

import type { Answers } from './requests';

export interface Experience {
  company: string;
  jobTitle: string;
  fromYear: string;
  // A year, or 'present'
  toYear: string;
  details: string;
}

export interface ApplicationValues {
  // Every role ticked, e.g. ['educator', 'mentor']
  roles: string[];
  name: string;
  email: string;
  phone: string;
  linkedin: string;
  upi: string;
  experiences: Experience[];
  sebiRegistered: string;
  sebiNumber: string;
  sells: string;
}

export const MAX_EXPERIENCES = 8;
export const FIRST_YEAR = 1970;

export function blankExperience(): Experience {
  return { company: '', jobTitle: '', fromYear: '', toYear: '', details: '' };
}

// An empty form. `roles` are ticked to start with, e.g. Educator when coming from "Become an educator".
export function startingValues(roles: string[]): ApplicationValues {
  return {
    roles,
    name: '',
    email: '',
    phone: '',
    linkedin: '',
    upi: '',
    experiences: [blankExperience()],
    sebiRegistered: '',
    sebiNumber: '',
    sells: '',
  };
}

function text(form: FormData, name: string): string {
  return String(form.get(name) ?? '').trim();
}

function allText(form: FormData, name: string): string[] {
  return form.getAll(name).map((value) => String(value).trim());
}

function isLinkedInLink(value: string): boolean {
  if (!URL.canParse(value)) {
    return false;
  }
  const url = new URL(value);
  const isWeb = url.protocol === 'https:' || url.protocol === 'http:';
  const isLinkedIn = url.hostname === 'linkedin.com' || url.hostname.endsWith('.linkedin.com');
  return isWeb && isLinkedIn;
}

// Reads the text fields of the form and checks them.
// Errors are keyed by field name; experience errors by "experience0", "experience1", ...
export function readApplication(form: FormData): { values: ApplicationValues; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const thisYear = new Date().getFullYear();

  const values: ApplicationValues = {
    roles: allText(form, 'role'),
    name: text(form, 'name'),
    email: text(form, 'email'),
    // Keep only digits and a leading +, so "+91 98765-43210" becomes "+919876543210"
    phone: text(form, 'phone').replace(/[\s\-().]/g, ''),
    linkedin: text(form, 'linkedin'),
    upi: text(form, 'upi'),
    experiences: [],
    sebiRegistered: text(form, 'sebiRegistered'),
    sebiNumber: text(form, 'sebiNumber'),
    sells: text(form, 'sells'),
  };

  if (!values.name) {
    errors.name = 'Enter your full name.';
  } else if (values.name.length > 100) {
    errors.name = 'Keep this under 100 characters.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) || values.email.length > 254) {
    errors.email = 'Enter a valid email address.';
  }

  if (!/^\+?\d{7,15}$/.test(values.phone)) {
    errors.phone = 'Enter a valid phone number, with the country code if you are outside India.';
  }

  if (!isLinkedInLink(values.linkedin)) {
    errors.linkedin = 'Paste the full link to your LinkedIn profile, starting with https://';
  }

  if (values.upi && !/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(values.upi)) {
    errors.upi = 'Enter a UPI ID like name@bank, or leave this empty.';
  }

  // Experience entries come in as lists, one item per entry, in the same order
  const companies = allText(form, 'company');
  const jobTitles = allText(form, 'jobTitle');
  const fromYears = allText(form, 'fromYear');
  const toYears = allText(form, 'toYear');
  const details = allText(form, 'details');
  const count = Math.min(companies.length, MAX_EXPERIENCES);

  for (let i = 0; i < count; i++) {
    const entry: Experience = {
      company: companies[i] ?? '',
      jobTitle: jobTitles[i] ?? '',
      fromYear: fromYears[i] ?? '',
      toYear: toYears[i] ?? '',
      details: details[i] ?? '',
    };
    values.experiences.push(entry);

    const from = Number(entry.fromYear);
    const to = entry.toYear === 'present' ? thisYear : Number(entry.toYear);

    if (!entry.company || !entry.jobTitle) {
      errors[`experience${i}`] = 'Add the company and your job title.';
    } else if (entry.company.length > 100 || entry.jobTitle.length > 100) {
      errors[`experience${i}`] = 'Keep the company and job title under 100 characters each.';
    } else if (!Number.isInteger(from) || from < FIRST_YEAR || from > thisYear) {
      errors[`experience${i}`] = 'Choose the year you started.';
    } else if (!Number.isInteger(to) || to < from || to > thisYear) {
      errors[`experience${i}`] = 'Choose when you finished, or "Present". It can’t be before the start year.';
    } else if (entry.details.length > 1000) {
      errors[`experience${i}`] = 'Keep the description under 1,000 characters.';
    }
  }

  if (values.experiences.length === 0) {
    values.experiences.push(blankExperience());
    errors.experience0 = 'Add at least one job.';
  }

  if (values.sebiRegistered !== 'yes' && values.sebiRegistered !== 'no') {
    errors.sebiRegistered = 'Choose yes or no.';
  }
  if (values.sebiRegistered === 'yes' && !values.sebiNumber) {
    errors.sebiNumber = 'Add your SEBI registration number.';
  } else if (values.sebiNumber.length > 40) {
    errors.sebiNumber = 'Keep this under 40 characters.';
  }
  if (values.sebiRegistered !== 'yes') {
    values.sebiNumber = '';
  }

  if (values.sells.length > 1000) {
    errors.sells = 'Keep this under 1,000 characters.';
  }

  if (form.get('agree') !== 'yes') {
    errors.agree = 'You need to agree to these rules to apply.';
  }

  return { values, errors };
}

// ---------- Showing saved answers ----------

export interface AnswerRow {
  label: string;
  value: string;
  // Shown as a clickable link
  isLink?: boolean;
  // Worth a second look when reviewing: a SEBI number to verify, or what they sell
  flag?: boolean;
}

function asString(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }
  return '';
}

function yearsText(entry: Experience): string {
  if (entry.toYear === 'present') {
    return `${entry.fromYear} – Present`;
  }
  return `${entry.fromYear} – ${entry.toYear}`;
}

export function experiencesOf(answers: Answers): Experience[] {
  if (Array.isArray(answers.experiences)) {
    return answers.experiences as Experience[];
  }
  return [];
}

// A one-line summary, e.g. "Equity research analyst, Kotak Securities", from their most recent job
export function headlineOf(answers: Answers): string {
  const latest = experiencesOf(answers)[0];
  if (latest) {
    return `${latest.jobTitle}, ${latest.company}`;
  }
  // Applications sent before the current form
  return asString(answers.headline);
}

// IDs of the files sent with the application (0 if missing)
export function uploadIdsOf(answers: Answers): { photo: number; governmentId: number } {
  return { photo: Number(answers.photoUploadId) || 0, governmentId: Number(answers.governmentIdUploadId) || 0 };
}

export function answerRows(answers: Answers): AnswerRow[] {
  // Applications sent before the current form: show whatever text they had
  if (!Array.isArray(answers.experiences)) {
    const rows: AnswerRow[] = [];
    for (const [label, value] of Object.entries(answers)) {
      if (typeof value === 'string' && value) {
        rows.push({ label, value });
      }
    }
    return rows;
  }

  const rows: AnswerRow[] = [
    { label: 'Name', value: asString(answers.name) },
    { label: 'Email', value: asString(answers.email) },
    { label: 'Phone', value: asString(answers.phone) },
    { label: 'LinkedIn', value: asString(answers.linkedin), isLink: true },
    { label: 'UPI ID', value: asString(answers.upi) || 'Not given' },
  ];

  for (const entry of experiencesOf(answers)) {
    let value = yearsText(entry);
    if (entry.details) {
      value += `\n${entry.details}`;
    }
    rows.push({ label: `${entry.jobTitle}, ${entry.company}`, value });
  }

  const registered = answers.sebiRegistered === 'yes';
  rows.push({ label: 'Registered with SEBI', value: registered ? 'Yes' : 'No' });
  if (registered) {
    rows.push({ label: 'SEBI registration number', value: asString(answers.sebiNumber), flag: true });
  }

  const sells = asString(answers.sells);
  rows.push({ label: 'Sells / links', value: sells || 'Nothing', flag: Boolean(sells) });
  rows.push({ label: 'Agreed to the rules', value: answers.agreedToRules === 'yes' ? 'Yes' : 'No' });
  return rows;
}

// Only allow normal web links to be clickable
export function isWebLink(value: string): boolean {
  return /^https?:\/\//i.test(value);
}
