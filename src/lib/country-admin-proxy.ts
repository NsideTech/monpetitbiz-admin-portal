import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, SessionUser } from '@/lib/auth-helpers';
import { getBackendServiceToken } from '@/lib/backend-auth';
import { validateCsrfToken } from '@/lib/csrf';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000';

type CountryMethod = 'GET' | 'POST' | 'PATCH';

/**
 * Proxies country administration calls to the backend.
 * Mutations are CSRF-protected and always attributed to the signed-in admin: a client-supplied
 * `updatedBy` is discarded so the audit trail cannot be forged from the browser.
 */
export async function proxyCountryRequest(
  request: NextRequest,
  backendPath: string,
  method: CountryMethod,
): Promise<NextResponse> {
  let admin: SessionUser;
  try {
    admin = await requireAdmin();
  } catch (error) {
    const forbidden = error instanceof Error && error.message.startsWith('Forbidden');
    return failure(forbidden ? 403 : 401, forbidden ? 'Admin access required' : 'Unauthorized');
  }

  let body: string | undefined;
  if (method !== 'GET') {
    if (!(await validateCsrfToken(request))) {
      return failure(403, 'Invalid CSRF token');
    }
    let payload: Record<string, unknown>;
    try {
      payload = await request.json();
    } catch {
      return failure(400, 'Invalid JSON body');
    }
    body = JSON.stringify({ ...payload, updatedBy: admin.username });
  }

  try {
    const response = await fetch(`${BACKEND_URL}${backendPath}`, {
      method,
      headers: {
        Authorization: `Bearer ${getBackendServiceToken()}`,
        'Content-Type': 'application/json',
      },
      body,
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      console.error(`Country admin backend error (${response.status}) on ${method} ${backendPath}`);
      return failure(response.status, backendMessage(data) ?? response.statusText);
    }
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('Country admin proxy error:', error);
    return failure(502, 'Backend unreachable');
  }
}

function failure(status: number, message: string): NextResponse {
  return NextResponse.json({ success: false, message }, { status });
}

function backendMessage(data: unknown): string | null {
  const message = (data as { message?: unknown } | null)?.message;
  if (Array.isArray(message)) {
    return message.join(', ');
  }
  return typeof message === 'string' ? message : null;
}
