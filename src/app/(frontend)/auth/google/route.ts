import { createHash, randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'

const stateCookie = 'mindspace-google-state'
const nonceCookie = 'mindspace-google-nonce'
const verifierCookie = 'mindspace-google-verifier'
const callbackPath = '/auth/google/callback'

function siteOrigin(request: NextRequest) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL
  if (configured) return new URL(configured)
  if (process.env.NODE_ENV === 'production') throw Error('Site URL is not configured')
  return new URL(request.url)
}

function failure(request: NextRequest, reason: string) {
  return NextResponse.redirect(new URL(`/app?authError=${reason}`, request.url))
}

export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim()
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()
  if (!clientId || !clientSecret) return failure(request, 'google-unconfigured')

  let origin: URL
  try {
    origin = siteOrigin(request)
  } catch {
    return failure(request, 'google-unconfigured')
  }

  const state = randomBytes(32).toString('base64url')
  const nonce = randomBytes(32).toString('base64url')
  const verifier = randomBytes(32).toString('base64url')
  const challenge = createHash('sha256').update(verifier).digest('base64url')
  const redirectUri = new URL(callbackPath, origin)
  const authorize = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  authorize.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri.toString(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString()

  const response = NextResponse.redirect(authorize)
  response.cookies.set(stateCookie, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: callbackPath,
    maxAge: 600,
  })
  for (const [name, value] of [
    [nonceCookie, nonce],
    [verifierCookie, verifier],
  ] as const) {
    response.cookies.set(name, value, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: callbackPath,
      maxAge: 600,
    })
  }
  return response
}
