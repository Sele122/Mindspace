import { randomBytes, timingSafeEqual } from 'node:crypto'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { getPayload } from 'payload'
import { NextRequest, NextResponse } from 'next/server'
import config from '@payload-config'
import { appAuth } from '@/lib/app-auth'

const stateCookie = 'mindspace-google-state'
const nonceCookie = 'mindspace-google-nonce'
const verifierCookie = 'mindspace-google-verifier'
const callbackPath = '/auth/google/callback'
const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))

class GoogleAccountConflict extends Error {}

type GoogleIdentity = {
  sub: string
  email: string
  email_verified: boolean
  name?: string
}

function siteOrigin(request: NextRequest) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL
  if (configured) return new URL(configured)
  if (process.env.NODE_ENV === 'production') throw Error('Site URL is not configured')
  return new URL(request.url)
}

function finish(request: NextRequest, destination: string) {
  const response = NextResponse.redirect(new URL(destination, request.url))
  response.cookies.set(stateCookie, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: callbackPath,
    maxAge: 0,
  })
  for (const name of [nonceCookie, verifierCookie]) {
    response.cookies.set(name, '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: callbackPath,
      maxAge: 0,
    })
  }
  return response
}

function validState(received: string, stored: string) {
  const a = Buffer.from(received)
  const b = Buffer.from(stored)
  return a.length === b.length && timingSafeEqual(a, b)
}

async function findOrCreateUser(identity: GoogleIdentity) {
  const payload = await getPayload({ config })
  const { docs: linked } = await payload.find({
    collection: 'users',
    where: { googleSubject: { equals: identity.sub } },
    limit: 1,
    overrideAccess: true,
  })
  if (linked[0]) return linked[0]

  const { docs: byEmail } = await payload.find({
    collection: 'users',
    where: { email: { equals: identity.email.toLowerCase() } },
    limit: 1,
    overrideAccess: true,
  })
  const existing = byEmail[0]
  if (existing) {
    if (existing.googleSubject && existing.googleSubject !== identity.sub)
      throw new GoogleAccountConflict()
    return payload.update({
      collection: 'users',
      id: existing.id,
      data: {
        googleSubject: identity.sub,
        name: existing.name || identity.name || identity.email.split('@')[0],
      },
      overrideAccess: true,
    })
  }

  return payload.create({
    collection: 'users',
    data: {
      email: identity.email.toLowerCase(),
      password: randomBytes(48).toString('hex'),
      name: identity.name || identity.email.split('@')[0],
      googleSubject: identity.sub,
    },
    context: { mindspaceSignup: true },
    overrideAccess: false,
  })
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  const receivedState = request.nextUrl.searchParams.get('state') || ''
  const storedState = request.cookies.get(stateCookie)?.value || ''
  const nonce = request.cookies.get(nonceCookie)?.value || ''
  const verifier = request.cookies.get(verifierCookie)?.value || ''
  if (!code || !receivedState || !storedState || !validState(receivedState, storedState))
    return finish(request, '/app?authError=google-failed')
  if (!nonce || !verifier) return finish(request, '/app?authError=google-failed')

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim()
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()
  if (!clientId || !clientSecret) return finish(request, '/app?authError=google-unconfigured')

  try {
    const redirectUri = new URL(callbackPath, siteOrigin(request)).toString()
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
        code_verifier: verifier,
      }),
      cache: 'no-store',
    })
    const tokenResult: unknown = await tokenResponse.json()
    if (
      !tokenResponse.ok ||
      typeof tokenResult !== 'object' ||
      tokenResult === null ||
      !('id_token' in tokenResult) ||
      typeof tokenResult.id_token !== 'string'
    )
      throw Error('Google token exchange failed')

    const verified = await jwtVerify(tokenResult.id_token, googleKeys, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: clientId,
      algorithms: ['RS256'],
    })
    const claims = verified.payload
    if (
      typeof claims.sub !== 'string' ||
      typeof claims.email !== 'string' ||
      claims.email_verified !== true ||
      typeof claims.nonce !== 'string' ||
      !validState(claims.nonce, nonce)
    )
      throw Error('Google account email is not verified')

    const identity: GoogleIdentity = {
      sub: claims.sub,
      email: claims.email,
      email_verified: true,
      name: typeof claims.name === 'string' ? claims.name : undefined,
    }
    const user = await findOrCreateUser(identity)
    await appAuth.googleLogin(user)
    return finish(request, '/app?auth=google')
  } catch (error) {
    if (error instanceof GoogleAccountConflict)
      return finish(request, '/app?authError=google-conflict')
    console.error(
      'Google sign-in callback failed',
      error instanceof Error ? error.name : 'UnknownError',
    )
    return finish(request, '/app?authError=google-failed')
  }
}
