export function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(new Date(value));
}

export function formatDuration(minutes) {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0m';
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hours = minutes / 60;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`;
}

export function resolutionDuration(createdAt, resolvedAt) {
  if (!createdAt || !resolvedAt) return '';
  const minutes = Math.max(0, (new Date(resolvedAt) - new Date(createdAt)) / 60000);
  return `Resolved in ${formatDuration(minutes)}`;
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error.response?.data?.message || fallback;
}
