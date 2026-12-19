export const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'ongoing', label: 'Ongoing' },
  { value: 'completed', label: 'Completed' },
];

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export const PRIORITY_STYLES = {
  low: 'bg-neutral-100 text-neutral-600 border-neutral-200',
  medium: 'bg-neutral-100 text-neutral-900 border-neutral-300',
  high: 'bg-orange-50 text-orange-700 border-orange-200',
  critical: 'bg-neutral-950 text-orange-400 border-neutral-950',
};

export function todayInputValue() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toDateInputValue(iso) {
  if (!iso) return todayInputValue();
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return todayInputValue();
  return date.toISOString().slice(0, 10);
}

export function formatShortDate(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getDueMeta(dueDate, status) {
  if (status === 'completed') {
    return { text: 'Completed', urgent: false };
  }
  const now = new Date();
  const target = new Date(dueDate);
  const diffMs = target.getTime() - now.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  const diffDays = Math.ceil(diffHours / 24);

  if (diffMs < 0) {
    const overdueDays = Math.max(1, Math.floor(Math.abs(diffHours) / 24));
    return {
      text: overdueDays === 1 && Math.abs(diffHours) < 24 ? 'Overdue today' : `${overdueDays}d overdue`,
      urgent: true,
    };
  }
  if (diffHours <= 24) return { text: 'Due soon', urgent: true };
  if (diffDays === 1) return { text: 'Due tomorrow', urgent: false };
  return { text: `Due in ${diffDays}d`, urgent: false };
}

export function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || '?'
  );
}
