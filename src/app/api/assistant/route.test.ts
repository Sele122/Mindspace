import { afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { POST } from './route.ts'

const originalKey = process.env.GROQ_API_KEY
const originalFetch = globalThis.fetch
let requestNumber = 0

afterEach(() => {
  if (originalKey === undefined) delete process.env.GROQ_API_KEY
  else process.env.GROQ_API_KEY = originalKey
  globalThis.fetch = originalFetch
})

function request(
  body: unknown,
  origin = 'https://mindspace.test',
  ip = `192.0.2.${requestNumber + 1}`,
) {
  requestNumber++
  return new Request('https://mindspace.test/api/assistant', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: origin,
      'x-real-ip': ip,
    },
    body: JSON.stringify(body),
  })
}

const validBody = {
  prompt: 'Summarize these notes',
  notes: [{ title: 'A note', text: 'Some note text.', tags: ['ideas'] }],
}

test('rejects requests from a different origin', async () => {
  const response = await POST(request(validBody, 'https://attacker.test'))
  assert.equal(response.status, 403)
})

test('rejects malformed origins', async () => {
  const response = await POST(request(validBody, 'not a URL'))
  assert.equal(response.status, 403)
})

test('rejects oversized note collections before calling Groq', async () => {
  process.env.GROQ_API_KEY = 'test-key'
  const notes = Array.from({ length: 13 }, () => validBody.notes[0])
  const response = await POST(request({ ...validBody, notes }))
  assert.equal(response.status, 400)
})

test('rejects note context over the aggregate size limit', async () => {
  process.env.GROQ_API_KEY = 'test-key'
  const notes = Array.from({ length: 6 }, () => ({ ...validBody.notes[0], text: 'x'.repeat(6000) }))
  const response = await POST(request({ ...validBody, notes }))
  assert.equal(response.status, 400)
})

test('returns a clear error when the server key is missing', async () => {
  delete process.env.GROQ_API_KEY
  const response = await POST(request(validBody))
  assert.equal(response.status, 503)
})

test('sends bounded note context to Groq and returns its answer', async () => {
  process.env.GROQ_API_KEY = 'test-key'
  let authorization = ''
  let payload: { model: string; messages: { role: string; content: string }[] } | undefined
  globalThis.fetch = async (_input, init) => {
    authorization = new Headers(init?.headers).get('Authorization') || ''
    payload = JSON.parse(String(init?.body))
    return Response.json({ choices: [{ message: { content: 'A concise answer.' } }] })
  }

  const response = await POST(request(validBody))
  assert.equal(response.status, 200)
  assert.equal(authorization, 'Bearer test-key')
  assert.equal(payload?.model, 'openai/gpt-oss-20b')
  assert.equal((await response.json()).text, 'A concise answer.')
})

test('limits each client to six requests per minute', async () => {
  process.env.GROQ_API_KEY = 'test-key'
  globalThis.fetch = async () => Response.json({ choices: [{ message: { content: 'Answer.' } }] })
  const ip = '192.0.2.200'

  for (let i = 0; i < 6; i++)
    assert.equal((await POST(request(validBody, 'https://mindspace.test', ip))).status, 200)
  const response = await POST(request(validBody, 'https://mindspace.test', ip))
  assert.equal(response.status, 429)
  assert.equal(response.headers.get('Retry-After'), '60')
})
