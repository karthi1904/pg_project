export function formatCurrency(amount) {
  const value = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatEta(minutes) {
  if (minutes == null || Number.isNaN(Number(minutes))) return '—';
  const m = Math.max(0, Math.round(Number(minutes)));
  if (m === 0) return 'Arriving now';
  if (m === 1) return '1 min';
  return `${m} mins`;
}

export function formatDistance(km) {
  if (km == null || Number.isNaN(Number(km))) return '—';
  const n = Number(km);
  if (n < 1) return `${Math.round(n * 1000)} m`;
  return `${n.toFixed(1)} km`;
}

export const STATUS_META = {
  pending: {
    label: 'Finding Electrician',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  },
  accepted: {
    label: 'Accepted',
    badge: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300',
  },
  en_route: {
    label: 'Electrician On The Way',
    badge: 'bg-volt-400/30 text-zinc-900 dark:bg-volt-400/20 dark:text-volt-300',
  },
  arrived: {
    label: 'Arrived at Doorstep',
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  in_progress: {
    label: 'Work In Progress',
    badge: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300',
  },
  completed: {
    label: 'Completed',
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  cancelled: {
    label: 'Cancelled',
    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300',
  },
};
