import 'server-only'
import { cookies } from 'next/headers'
import {
  getPayload,
  createPayloadRequest,
  createAuthToken,
  logoutOperation,
  refreshOperation,
  type User,
} from 'payload'
import config from '@payload-config'

export function createAppAuth(collection: 'users') {
  const name = 'app-session'
  async function setToken(token: string) {
    ;(await cookies()).set(name, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 604800,
    })
  }
  async function resolve() {
    const token = (await cookies()).get(name)?.value
    if (!token) return null
    const payload = await getPayload({ config })
    const headers = new Headers({ Authorization: `JWT ${token}` })
    const { user } = await payload.auth({ headers })
    if (user?.collection !== collection) return null
    return { user, payload, headers }
  }
  async function login(email: string, password: string, register: boolean, displayName?: string) {
    const payload = await getPayload({ config })
    const data = { email, password, ...(displayName ? { name: displayName } : {}) }
    if (register)
      await payload.create({
        collection,
        data,
        overrideAccess: false,
        context: { mindspaceSignup: true },
      })
    const { token } = await payload.login({ collection, data, overrideAccess: false })
    if (!token) throw Error('Unable to sign in')
    await setToken(token)
  }
  async function googleLogin(user: User) {
    const payload = await getPayload({ config })
    const req = await createPayloadRequest({ payload, user, req: { headers: new Headers() } })
    const { token } = await createAuthToken({
      type: 'login',
      collectionConfig: payload.collections[collection].config,
      email: user.email,
      req,
      user,
    })
    await setToken(token)
  }
  async function session(action: 'logout' | 'refresh') {
    const current = await resolve()
    if (current) {
      const { payload, user, headers } = current
      const req = await createPayloadRequest({ payload, user, req: { headers } })
      const args = { collection: payload.collections[collection], req }
      if (action === 'refresh') {
        const result = await refreshOperation(args)
        await setToken(result.refreshedToken)
        return
      }
      await logoutOperation(args)
    }
    ;(await cookies()).delete(name)
  }
  return { resolve, login, googleLogin, session }
}
export const appAuth = createAppAuth('users')
