import type { Register } from 'claude-code'
import { SERVER, hotlineTool, persistedPath, resourceText, selfAddress } from './hotline.ts'
import { AGENTS_INDEX, NO_NAME, agentRows, agentsSection, nativeNames } from './agents.ts'

// `ListAgents` waits this long for Hotline's index, then answers as it would without the plugin.
export const AGENTS_WAIT_MS = 2_000

// A tool's answer as text, read from its file when it was too long to come back whole.
async function toolText($: any, r: any): Promise<string> {
  const result = r?.result
  const text = String(r?.text ?? (typeof result === 'string' ? result : JSON.stringify(result ?? '')))
  const path = persistedPath(text)
  return path ? await $.fs.read(path) : text
}

// Hotline's agents index, or a throw when it can't be read in AGENTS_WAIT_MS.
async function readIndex($: any): Promise<string> {
  const stop = new AbortController()
  const timeout = Symbol('timeout')
  let read: any
  try {
    read = await Promise.race([
      $.tool.call({ tool: 'ReadMcpResourceTool', server: SERVER, uri: AGENTS_INDEX }),
      $.clock.sleep(AGENTS_WAIT_MS, { signal: stop.signal }).then(() => timeout, () => new Promise<never>(() => {})),
    ])
  } finally {
    stop.abort()
  }
  if (read === timeout) throw new Error(`no answer in ${AGENTS_WAIT_MS} ms`)
  if (read?.deny !== undefined || read?.isError) throw new Error(String(read.deny ?? read.text ?? read.result))
  return resourceText(await toolText($, read), AGENTS_INDEX)
}

export const register: Register = (on, options) => {
  const self = selfAddress(options)

  // A Hotline that still lists these would let the model make this chat a member; the workspace's
  // name is the `agent` option alone.
  on('tool.offer', { tool: hotlineTool('join') }, async () => ({ isOffered: false }))
  on('tool.offer', { tool: hotlineTool('leave') }, async () => ({ isOffered: false }))

  // `ListAgents` ends with Hotline's agents. The model reads `result.listing`, whose native text
  // stays as it is. A subagent's call, a denied or errored one, and a failed read are left alone.
  on('tool.call', { tool: 'ListAgents' }, async ($, e, next) => {
    const r: any = await next(e)
    if ((e as any).agentId !== undefined || r?.deny !== undefined || r?.isError) return r
    if (typeof r?.result?.listing !== 'string') return r
    try {
      const section = self ? agentsSection(agentRows(await readIndex($)), nativeNames(r.result), self) : NO_NAME
      return section ? { ...r, result: { ...r.result, listing: `${r.result.listing}\n\n${section}` } } : r
    } catch (err) {
      await $.ui.log(`hotline: the agents index failed: ${(err as Error).message}`, { to: 'debug' })
      return r
    }
  })
}
