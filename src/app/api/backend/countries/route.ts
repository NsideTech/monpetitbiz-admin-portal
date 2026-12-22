import { NextRequest } from 'next/server';
import { proxyCountryRequest } from '@/lib/country-admin-proxy';

export async function GET(request: NextRequest) {
  return proxyCountryRequest(request, '/admin/countries', 'GET');
}

export async function POST(request: NextRequest) {
  return proxyCountryRequest(request, '/admin/countries', 'POST');
}
