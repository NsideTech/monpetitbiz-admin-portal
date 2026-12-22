import Cookies from 'js-cookie';

export type CountryStatus = 'waitlist' | 'live' | 'paused';

export interface CountryAdminView {
  code: string;
  name: string;
  status: CountryStatus;
  currency: string | null;
  timezone: string | null;
  locale: string | null;
  configured: boolean;
  waitlistCount: number;
  launchedAt: string | null;
  updatedBy: string | null;
  updatedAt: string | null;
}

export interface CountryFormValues {
  code: string;
  name: string;
  currency: string;
  timezone: string;
  locale: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  UNSUPPORTED_BOT_LANGUAGE: 'Le bot ne parle pas encore cette langue : impossible d\'ouvrir ce pays.',
  COUNTRY_ALREADY_EXISTS: 'Ce pays est déjà configuré.',
  COUNTRY_NOT_FOUND: 'Ce pays n\'existe pas.',
};

export class CountryApiError extends Error {}

export async function fetchCountries(): Promise<CountryAdminView[]> {
  return request<CountryAdminView[]>('/api/backend/countries', 'GET');
}

export async function createCountry(values: CountryFormValues): Promise<void> {
  await request('/api/backend/countries', 'POST', values);
}

export async function updateCountry(code: string, changes: Partial<CountryFormValues> & { status?: CountryStatus }): Promise<void> {
  await request(`/api/backend/countries/${encodeURIComponent(code)}`, 'PATCH', changes);
}

/** UTC offset in minutes for the current date; notifications are scheduled for UTC+0 only. */
export function utcOffsetMinutes(timeZone: string, at: Date = new Date()): number {
  const local = new Date(at.toLocaleString('en-US', { timeZone }));
  const utc = new Date(at.toLocaleString('en-US', { timeZone: 'UTC' }));
  return Math.round((local.getTime() - utc.getTime()) / 60_000);
}

export function supportedValues(key: 'currency' | 'timeZone'): string[] {
  const intl = Intl as unknown as { supportedValuesOf?: (key: string) => string[] };
  return intl.supportedValuesOf ? intl.supportedValuesOf(key) : [];
}

async function request<T = unknown>(url: string, method: 'GET' | 'POST' | 'PATCH', body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const csrfToken = Cookies.get('csrf_token');
  if (method !== 'GET' && csrfToken) {
    headers['X-CSRF-Token'] = csrfToken;
  }

  const response = await fetch(url, {
    method,
    headers,
    credentials: 'same-origin',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const code = (data as { message?: string } | null)?.message ?? `HTTP ${response.status}`;
    throw new CountryApiError(ERROR_MESSAGES[code] ?? code);
  }
  return data as T;
}
