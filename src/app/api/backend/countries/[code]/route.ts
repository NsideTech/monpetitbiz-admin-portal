import { NextRequest, NextResponse } from 'next/server';
import { proxyCountryRequest } from '@/lib/country-admin-proxy';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[A-Za-z]{2}$/.test(code)) {
    return NextResponse.json({ success: false, message: 'Invalid country code' }, { status: 400 });
  }
  return proxyCountryRequest(request, `/admin/countries/${code.toUpperCase()}`, 'PATCH');
}
