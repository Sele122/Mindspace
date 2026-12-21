import { appAuth } from '@/lib/app-auth'
import { snapshot } from '@/lib/snapshot'
import { z } from 'zod'
const requestSchema = z.union([
  z.strictObject({
    action: z.literal('register'),
    email: z.email().max(254),
    password: z.string().min(10).max(128),
    name: z.string().trim().min(1).max(80),
  }),
  z.strictObject({
    action: z.literal('login'),
    email: z.email().max(254),
    password: z.string().min(10).max(128),
  }),
  z.strictObject({ action: z.enum(['logout', 'refresh', 'status']) }),
  z.strictObject({ action: z.literal('load'), id: z.string().max(150) }),
  z.strictObject({
    action: z.literal('save'),
    account: z.string(),
    previous: z.string().max(150),
    workspace: snapshot,
  }),
])
const reply = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { 'Cache-Control': 'no-store, private' } })
export async function POST(req: Request) {
  if (req.headers.get('x-mindspace') !== '1' || req.headers.get('sec-fetch-site') === 'cross-site')
    return reply({ error: 'Open Mindspace directly.' }, 403)
  const text = await req.text()
  if (text.length > 4_000_000)
    return reply(
      {
        error:
          'Your notes are too large to save to your account. Download a backup, then remove some attachments.',
      },
      413,
    )
  const input = requestSchema.safeParse(
    await Promise.resolve()
      .then(() => JSON.parse(text))
      .catch(() => null),
  )
  if (!input.success)
    return reply({ error: 'Check your account details or backup file and try again.' }, 400)
  const data = input.data
  try {
    if ('password' in data) {
      await appAuth.login(
        data.email,
        data.password,
        data.action === 'register',
        data.action === 'register' ? data.name : undefined,
      )
      return reply({ ok: true })
    }
    if (data.action === 'logout' || data.action === 'refresh') {
      await appAuth.session(data.action)
      return reply({ ok: true })
    }
    const current = await appAuth.resolve()
    if (!current) return reply({ error: 'Sign in to use your account.' }, 401)
    const { payload, user } = current
    const options = {
      collection: 'workspace-snapshots',
      overrideAccess: false,
      user,
      depth: 0,
    } as const
    const where = { owner: { equals: user.id } }
    if (data.action === 'load') {
      const targetId = /^\d+$/.test(data.id) ? Number(data.id) : data.id
      const { docs } = await payload.find({
        ...options,
        where: { ...where, id: { equals: targetId } },
        limit: 1,
      })
      return docs.length
        ? reply({ workspace: docs[0].workspace })
        : reply({ error: 'Backup unavailable.' }, 404)
    }
    const { docs } = await payload.find({
      ...options,
      where,
      sort: '-createdAt',
      limit: 12,
      select: { createdAt: true },
    })
    if (data.action === 'save') {
      const accountId = String(user.id)
      const headId = docs[0] ? String(docs[0].id) : ''
      if (data.account !== accountId || data.previous !== headId)
        return reply(
          { error: 'Your notes changed on another device. Choose which copy to keep in Settings.' },
          409,
        )
      const saved = await payload.create({
        ...options,
        context: { workspaceWrite: true, previous: data.previous },
        data: {
          owner: user.id,
          checkpoint: `${accountId}:${data.previous}`,
          workspace: data.workspace,
        },
      })
      const old = docs.slice(9).map((d) => d.id)
      if (old.length)
        await payload
          .delete({ ...options, where: { ...where, id: { in: old } } })
          .catch((err) =>
            payload.logger.error({ err, msg: 'Failed to prune old workspace backups' }),
          )
      return reply({ id: String(saved.id) })
    }
    return reply({
      email: user.email,
      name: 'name' in user ? user.name : undefined,
      account: String(user.id),
      backups: docs.map(({ id, createdAt }) => ({ id: String(id), createdAt })),
      ai: !!process.env.APP_GROQ_API_KEY?.trim(),
    })
  } catch (error) {
    console.error('Workspace request failed', error instanceof Error ? error.name : 'UnknownError')
    return reply(
      {
        error:
          'password' in data
            ? 'Unable to sign in or register. Check your details and try again.'
            : 'We couldn’t update your account. Your notes are still on this device.',
      },
      400,
    )
  }
}
