import { NextRequest, NextResponse } from 'next/server'

const DJANGO_API = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8088/api/v1'

export async function POST(req: NextRequest) {
  const refreshToken = req.cookies.get('refresh_token')?.value
  if (!refreshToken) {
    return NextResponse.json({ detail: 'No refresh token' }, { status: 401 })
  }

  try {
    const res = await fetch(`${DJANGO_API}/auth/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: refreshToken }),
    })

    if (!res.ok) {
      const response = NextResponse.json({ detail: 'Token refresh failed' }, { status: 401 })
      response.cookies.delete('refresh_token')
      return response
    }

    const data = await res.json()

    // Fetch user info
    const userRes = await fetch(`${DJANGO_API}/auth/me/`, {
      headers: { Authorization: `Bearer ${data.access}` },
    })

    const user = userRes.ok ? await userRes.json() : null

    const response = NextResponse.json({ access: data.access, user })

    if (data.refresh) {
      response.cookies.set('refresh_token', data.refresh, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 30 * 24 * 60 * 60,
        path: '/',
      })
    }
    return response
  } catch {
    return NextResponse.json({ detail: 'Server error' }, { status: 500 })
  }
}
