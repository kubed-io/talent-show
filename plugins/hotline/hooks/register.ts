import type { Register } from 'claude-code'
import { SERVER, meOf, persistedPath, resourceText, type Me } from './hotline.ts'
import { AGENTS_INDEX, AGENTS_ME, agentRows, agentsSection, nativeNames } from './agents.ts'

// `ListAgents` waits this long for Hotline, then answers as it would without the plugin.
export const AGENTS_WAIT_MS = 2_000

// A tool's answer as text, read from its file when it was too long to come back whole.
async function toolText($: any, r: any): Promise<string> {
  const result = r?.result
  const text = String(r?.text ?? (typeof result === 'string' ? result : JSON.stringify(result ?? '')))
  const path = persistedPath(text)
  return path ? await $.fs.read(path) : text
}

// One of Hotline's resources as text, or a throw when it can't be read in AGENTS_WAIT_MS.
async function readResource($: any, uri: string): Promise<string> {
  const stop = new AbortController()
  const timeout = Symbol('timeout')
  let read: any
  try {
    read = await Promise.race([
      $.tool.call({ tool: 'ReadMcpResourceTool', server: SERVER, uri }),
      $.clock.sleep(AGENTS_WAIT_MS, { signal: stop.signal }).then(() => timeout, () => new Promise<never>(() => {})),
    ])
  } finally {
    stop.abort()
  }
  if (read === timeout) throw new Error(`no answer in ${AGENTS_WAIT_MS} ms`)
  if (read?.deny !== undefined || read?.isError) throw new Error(String(read.deny ?? read.text ?? read.result))
  return resourceText(await toolText($, read), uri)
}

// Who this chat is, or undefined when Hotline can't say, as one older than 0.8 can't.
async function readMe($: any): Promise<Me | undefined> {
  try {
    return meOf(await readResource($, AGENTS_ME))
  } catch (err) {
    await $.ui.log(`hotline: ${AGENTS_ME} failed: ${(err as Error).message}`, { to: 'debug' })
    return undefined
  }
}

export const register: Register = on => {
  // `ListAgents` ends with Hotline's agents. The model reads `result.listing`, whose native text
  // stays as it is. A subagent's call, a denied or errored one, and a failed read are left alone.
  on('tool.call', { tool: 'ListAgents' }, async ($, e, next) => {
    const r: any = await next(e)
    if ((e as any).agentId !== undefined || r?.deny !== undefined || r?.isError) return r
    if (typeof r?.result?.listing !== 'string') return r
    try {
      const [index, me] = await Promise.all([readResource($, AGENTS_INDEX), readMe($)])
      const section = agentsSection(agentRows(index), nativeNames(r.result), me)
      return section ? { ...r, result: { ...r.result, listing: `${r.result.listing}\n\n${section}` } } : r
    } catch (err) {
      await $.ui.log(`hotline: the agents index failed: ${(err as Error).message}`, { to: 'debug' })
      return r
    }
  })
}
