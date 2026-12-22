/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

jest.mock('@/lib/auth-helpers', () => ({ requireAdmin: jest.fn() }));
jest.mock('@/lib/backend-auth', () => ({ getBackendServiceToken: jest.fn(() => 'service-token-for-tests') }));
jest.mock('@/lib/csrf', () => ({ validateCsrfToken: jest.fn() }));

import { requireAdmin } from '@/lib/auth-helpers';
import { validateCsrfToken } from '@/lib/csrf';
import { GET, POST } from '@/app/api/backend/countries/route';
import { PATCH } from '@/app/api/backend/countries/[code]/route';

const mockedRequireAdmin = requireAdmin as jest.MockedFunction<typeof requireAdmin>;
const mockedValidateCsrf = validateCsrfToken as jest.MockedFunction<typeof validateCsrfToken>;
const fetchMock = jest.fn();

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const patchRequest = (body: unknown) =>
  new NextRequest('http://portal.test/api/backend/countries/SN', {
    method: 'PATCH',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });

const params = (code: string) => ({ params: Promise.resolve({ code }) });

describe('countries proxy routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = fetchMock as unknown as typeof fetch;
    mockedRequireAdmin.mockResolvedValue({ userId: '1', username: 'fabrice', role: 'admin', expiresAt: Date.now() + 60_000 });
    mockedValidateCsrf.mockResolvedValue(true);
  });

  it('rejects a PATCH without a valid CSRF token and never calls the backend', async () => {
    mockedValidateCsrf.mockResolvedValue(false);

    const response = await PATCH(patchRequest({ status: 'live' }), params('SN'));

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('overrides updatedBy with the signed-in admin', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { code: 'SN', status: 'live' }));

    await PATCH(patchRequest({ status: 'live', updatedBy: 'pirate' }), params('SN'));

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/admin\/countries\/SN$/);
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body)).toEqual({ status: 'live', updatedBy: 'fabrice' });
    expect(init.headers.Authorization).toBe('Bearer service-token-for-tests');
  });

  it('forwards the backend status and message', async () => {
    fetchMock.mockResolvedValue(jsonResponse(422, { message: 'UNSUPPORTED_BOT_LANGUAGE', statusCode: 422 }));

    const response = await PATCH(patchRequest({ status: 'live', locale: 'en-SN' }), params('SN'));

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ success: false, message: 'UNSUPPORTED_BOT_LANGUAGE' });
  });

  it('refuses a non-admin user', async () => {
    mockedRequireAdmin.mockRejectedValue(new Error('Forbidden: Admin access required'));

    const response = await GET(new NextRequest('http://portal.test/api/backend/countries'));

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses an anonymous user', async () => {
    mockedRequireAdmin.mockRejectedValue(new Error('Unauthorized'));

    const response = await GET(new NextRequest('http://portal.test/api/backend/countries'));

    expect(response.status).toBe(401);
  });

  it('returns the backend list on GET', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, [{ code: 'CI', status: 'live' }]));

    const response = await GET(new NextRequest('http://portal.test/api/backend/countries'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([{ code: 'CI', status: 'live' }]);
  });

  it('creates a country on POST with the admin as author', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { code: 'SN' }));

    const response = await POST(
      new NextRequest('http://portal.test/api/backend/countries', {
        method: 'POST',
        body: JSON.stringify({ code: 'SN', name: 'Sénégal' }),
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    expect(response.status).toBe(201);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ code: 'SN', name: 'Sénégal', updatedBy: 'fabrice' });
  });

  it('rejects a malformed JSON body with 400', async () => {
    const response = await PATCH(
      new NextRequest('http://portal.test/api/backend/countries/SN', { method: 'PATCH', body: '{not json' }),
      params('SN'),
    );

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
