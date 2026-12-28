// Email logs are explicitly written by PHP in IST; older order timestamps
// follow the existing UTC display convention. Explicit offsets stay intact.
export function parseAdminTimestamp(value, naiveOffset = 'Z') {
  if (!value) return null;
  let text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$/.test(text)) {
    text = `${text.replace(' ', 'T')}${naiveOffset}`;
  }
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatAdminDateTime(value, naiveOffset = 'Z') {
  if (!value) return '—';
  const date = parseAdminTimestamp(value, naiveOffset);
  if (!date) return String(value);
  return date.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatEmailDateTime(value) {
  return formatAdminDateTime(value, '+05:30');
}
