const LOCALE = 'en-US';

const gregory: Pick<Intl.DateTimeFormatOptions, 'calendar'> = { calendar: 'gregory' };

export function formatGregorianLongDate(d: Date): string {
  return d.toLocaleDateString(LOCALE, {
    ...gregory,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatGregorianTimeHms(d: Date): string {
  return d.toLocaleTimeString(LOCALE, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatGregorianMonthYear(d: Date): string {
  return d.toLocaleDateString(LOCALE, {
    ...gregory,
    month: 'long',
    year: 'numeric',
  });
}

export function formatGregorianShortWeekdayDate(d: Date): string {
  return d.toLocaleDateString(LOCALE, {
    ...gregory,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
