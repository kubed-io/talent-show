import type { Register } from 'claude-code'
import { SERVER, meOf, persistedPath, resourceText, type Me } from './hotline.ts'
import { CHECK_EVERY_MS, INBOX, mailNote, waitingOf, type Waiting } from './mail.ts'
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

// This chat's mail: what the last look at the inbox found, and what it was already told of.
type Mailbox = { found: Waiting[]; told: Set<string>; lookedAt: number; looking: boolean }

// Looks at the inbox when the last look is old enough. Nothing waits for it: it runs beside the work.
async function look($: any, mail: Mailbox): Promise<void> {
  if (mail.looking) return
  mail.looking = true
  try {
    const now = await $.clock.now()
    if (now - mail.lookedAt < CHECK_EVERY_MS) return
    mail.lookedAt = now
    mail.found = waitingOf(await readResource($, INBOX))
  } catch (err) {
    await $.ui.log(`hotline: ${INBOX} failed: ${(err as Error).message}`, { to: 'debug' })
  } finally {
    mail.looking = false
  }
}

// The note on what the last look found, each message once, or undefined.
function take(mail: Mailbox): string | undefined {
  const fresh = mail.found.filter(w => !mail.told.has(w.id))
  mail.found = []
  for (const w of fresh) mail.told.add(w.id)
  return fresh.length ? mailNote(fresh) : undefined
}

export const register: Register = on => {
  const mail: Mailbox = { found: [], told: new Set(), lookedAt: -Infinity, looking: false }

  // Mail shows up while the chat works: a prompt or a tool call looks at the inbox, and the note
  // goes with the first prompt or tool result after the look's answer. An idle chat looks at nothing.
  on('prompt.submit', async ($, e, next) => {
    void look($, mail)
    const note = take(mail)
    return next(note ? { ...e, context: [...(e.context ?? []), note] } : e)
  })

  // Only the chat's own calls: a subagent's is not the chat's mail to hear of, and the model never
  // sees what is put on a plugin's call, so a note there would be lost.
  on('tool.call', async ($, e, next) => {
    if ((e as any).agentId !== undefined || next.origin.plugin !== 'engine') return next(e)
    void look($, mail)
    const r: any = await next(e)
    if (e.tool === 'ReadMcpResourceTool' && String((e as any).uri).startsWith('a2a://inbox')) {
      // The model is reading its mail: what was found before may be gone from the inbox.
      mail.found = []
      return r
    }
    if (r?.deny !== undefined) return r
    const note = take(mail)
    return note ? { ...r, context: [...(r.context ?? []), note] } : r
  })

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
