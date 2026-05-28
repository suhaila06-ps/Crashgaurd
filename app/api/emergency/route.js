import { NextResponse } from 'next/server';
import { getEmergencyNumbers, DEFAULT_EMERGENCY } from '../../utils/emergencyNumbers';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const code = (searchParams.get('code') || '').toUpperCase();
  const data = getEmergencyNumbers(code);
  if (!data.country && code) {
    return NextResponse.json({ ...DEFAULT_EMERGENCY, country: 'International' });
  }
  return NextResponse.json(data);
}
