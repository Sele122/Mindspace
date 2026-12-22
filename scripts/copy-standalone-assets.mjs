import { cp, mkdir } from 'node:fs/promises'
import path from 'node:path'

const standalone = path.resolve('.next/standalone')
const publicTarget = path.join(standalone, 'public')
const staticTarget = path.join(standalone, '.next', 'static')

await mkdir(path.dirname(staticTarget), { recursive: true })
await cp(path.resolve('public'), publicTarget, { recursive: true })
await cp(path.resolve('.next/static'), staticTarget, { recursive: true })
