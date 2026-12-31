// 45 -> "45 s", 720 -> "12 min", 19440 -> "5 h 24 min".
export function formatDuration(seconds) {
  if (seconds == null) return 'Unavailable';
  const whole = Math.max(0, Math.round(Number(seconds) || 0));
  if (whole < 60) return `${whole} s`;
  const minutes = Math.floor(whole / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
