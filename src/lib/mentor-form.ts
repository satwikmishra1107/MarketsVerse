// Turns saved mentor-form answers into labelled rows, in the order the questions were asked.
// Used by the admin review page and by the applicant's own history page.

export interface AnswerRow {
  label: string;
  value: string;
  // Worth a second look when reviewing: a SEBI number to verify, or products they sell
  flag?: boolean;
}

function yesNo(value: string | undefined): string {
  if (value === 'yes') {
    return 'Yes';
  }
  return 'No';
}

export function mentorAnswerRows(answers: Record<string, string>): AnswerRow[] {
  const rows: AnswerRow[] = [
    { label: 'Job title', value: answers.headline },
    { label: 'Works at', value: answers.organisation || 'Not given' },
    { label: 'Experience', value: answers.experience },
    { label: 'Topics to teach', value: answers.topics },
    { label: 'Registered with SEBI', value: yesNo(answers.sebiRegistered) },
  ];
  if (answers.sebiRegistered === 'yes') {
    rows.push({ label: 'SEBI registration number', value: answers.sebiNumber, flag: true });
  }
  rows.push({ label: 'Sells financial products or services', value: yesNo(answers.sellsProducts) });
  if (answers.sellsProducts === 'yes') {
    rows.push({ label: 'Products or services sold', value: answers.sellsDetails, flag: true });
  }
  rows.push({ label: 'Agreed to the mentor rules', value: yesNo(answers.agreedToRules) });
  return rows;
}

// The link they gave, only if it's a normal web address
export function safeLink(answers: Record<string, string>): string {
  if (answers.link && /^https?:\/\//i.test(answers.link)) {
    return answers.link;
  }
  return '';
}
