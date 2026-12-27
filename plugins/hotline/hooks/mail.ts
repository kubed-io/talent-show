// What waits in this chat's inbox, and the one line that says so. No `$` here, so it can be
// tested alone.
import { oneLine } from './hotline.ts'

export const INBOX = 'a2a://inbox/_index.json'

export const NEXT = 'a2a://inbox/next'

// Hotline is asked at most this often, however many tools run.
export const CHECK_EVERY_MS = 60_000

export type Waiting = { id: string; from: string }

// A message nobody has taken, then an outcome of a send whose caller had gone. A message already
// taken is listed too, until it is answered, as `working` or `input_required`.
const WAITS = new Set(['submitted', 'completed', 'failed', 'canceled', 'rejected'])
const META = 'io.kubed.hotline/'
// An address is `<namespace>/<name>@<client>`: this leaves room for a long one.
const MAX_FROM = 120

// The inbox's rows that wait to be read; text that isn't JSON throws, as it is no empty inbox.
export function waitingOf(text: string): Waiting[] {
  const body = JSON.parse(text)
  return (Array.isArray(body) ? body : []).flatMap((row: any) => {
    const id = row?._meta?.[`${META}task_id`]
    const from = row?._meta?.[`${META}from`]
    if (typeof id !== 'string' || typeof from !== 'string' || !WAITS.has(row._meta[`${META}state`])) return []
    return [{ id, from: oneLine(from, MAX_FROM) }]
  })
}

// The line the model reads: who wrote, never what, since the words are another agent's.
export function mailNote(waiting: Waiting[]): string {
  const senders = [...new Set(waiting.map(w => w.from))]
  const from = senders.length > 3 ? `${senders.slice(0, 3).join(', ')} and ${senders.length - 3} more` : senders.join(', ')
  const count = waiting.length === 1 ? 'mail' : `${waiting.length} new messages`
  return `By the way, you've got ${count} on Hotline from ${from}. It keeps: finish the step you're on, then read ${NEXT}.`
}
