import { NextRequest, NextResponse } from 'next/server'

const DJANGO_API =
  process.env.INTERNAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://127.0.0.1:8088/api/v1'

/**
 * POST /api/auth/logout
 *
 * Reads the httpOnly refresh_token cookie (unreachable from JS),
 * forwards it to Django's blacklist endpoint, then clears the cookie.
 * The Authorization header (Bearer access token) is forwarded from
 * the incoming request so Django's IsAuthenticated check passes.
 */
export async function POST(req: NextRequest) {
  const refreshToken = req.cookies.get('refresh_token')?.value
  const authHeader = req.headers.get('authorization') ?? ''

  // Clear the cookie regardless of whether Django call succeeds
  const response = NextResponse.json({ ok: true })
  response.cookies.delete('refresh_token')

  if (!refreshToken) {
    // Nothing to blacklist — cookie already gone or never existed
    return response
  }

  try {
    await fetch(`${DJANGO_API}/auth/logout/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({ refresh: refreshToken }),
    })
  } catch {
    // Best-effort: even if Django is unreachable, clear the cookie
  }

  return response
}
