import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { refreshToken } = await req.json()
  const response = NextResponse.json({ ok: true })
  response.cookies.set('refresh_token', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 30 * 24 * 60 * 60,
    path: '/',
  })
  return response
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true })
  response.cookies.delete('refresh_token')
  return response
}
