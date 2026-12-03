const MONTHS_PT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

export function getDefaultCurrentCompetence(date: Date = new Date()): {
  id: string;
  label: string;
} {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  return {
    id: `${year}-${String(month).padStart(2, '0')}`,
    label: `${MONTHS_PT[month - 1]}/${year}`,
  };
}
