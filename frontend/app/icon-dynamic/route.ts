import { NextRequest, NextResponse } from 'next/server'

const INTERNAL_API = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8088/api/v1'

const DATA_URL_RE = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/

export async function GET(req: NextRequest) {
  try {
    const res = await fetch(`${INTERNAL_API}/cms/settings/`, {
      next: { revalidate: 300 },
    })
    if (res.ok) {
      const d = await res.json()
      const match = (d.favicon || '').match(DATA_URL_RE)
      if (match) {
        const [, mime, base64] = match
        return new Response(Buffer.from(base64, 'base64'), {
          headers: {
            'Content-Type': mime,
            'Cache-Control': 'public, max-age=3600, s-maxage=86400',
          },
        })
      }
    }
  } catch {
    // fall through to default favicon
  }
  return NextResponse.redirect(new URL('/favicon.ico', req.url), 302)
}
