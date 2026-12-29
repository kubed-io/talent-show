// A skill linked by name, `[style](drawio:style)`, that no installed plugin has: Claude Code
// answers the Skill tool "Unknown skill", and a connected server may serve that very skill.

import type { Listed } from './agents.ts'
import { firstLine, type PluginName } from './names.ts'

export type Qualified = { plugin: string; skill: string }
export type Served = { server: string; uri: string }

// `<plugin>:<skill>`, each part a name as Claude Code and kb write them.
const NAME = '[a-z0-9](?:[a-z0-9-]*[a-z0-9])?'
const QUALIFIED = new RegExp(`^(${NAME}):(${NAME})$`)

export function qualified(name: unknown): Qualified | undefined {
  const m = typeof name === 'string' ? QUALIFIED.exec(name.trim()) : null
  return m ? { plugin: m[1], skill: m[2] } : undefined
}

// The same for a prompt, whose name may have folders in it and more kinds of letters.
export function pluginName(name: unknown): PluginName | undefined {
  const line = typeof name === 'string' ? firstLine(`/${name.trim()}`) : undefined
  return line?.form === 'plugin' && line.name === String(name).trim() ? line : undefined
}

// Whether a Skill call failed only because Claude Code knows no skill by that name: its own error,
// word for word. Any other words are a refusal, and so are these without the tag, which a hook's
// own text comes without (2.1.358).
export function unknownSkill(r: any, name: string): boolean {
  return r?.isError === true && r.deny === undefined && r.text === `<tool_use_error>Unknown skill: ${name.trim()}</tool_use_error>`
}

// The served `SKILL.md`s that are the plugin's skill. A row that names its plugin
// (`_meta["io.kubed/skill"]`, quick-mcp 0.16) is that plugin's, wherever its library put it:
// a library's main plugin sits at the library's own name. A row that names none, from an older
// server, is guessed from its path, `…/<plugin>/<skill>/SKILL.md`: the plugin as a library of its
// own (`skill://drawio/style/SKILL.md`, behind a gateway `skill://kb/drawio/style/SKILL.md`) or
// as a folder in another (`skill://kb/drawio/modeling/uml/SKILL.md`). Shortest first, so its own
// library wins.
export function servedSkill(listings: Iterable<[string, Listed[]]>, q: Qualified): Served[] {
  const found: Served[] = []
  for (const [server, rows] of listings) {
    for (const { uri, plugin } of rows) {
      if (!uri.startsWith('skill://')) continue
      const parts = uri.slice('skill://'.length).split('/')
      if (parts.length < 2 || parts.at(-1) !== 'SKILL.md' || parts.at(-2) !== q.skill) continue
      if (plugin === undefined ? parts.at(-3) === q.plugin : plugin === q.plugin) found.push({ server, uri })
    }
  }
  return found.sort((a, b) => a.uri.split('/').length - b.uri.split('/').length)
}

// What the model reads in the Skill call's place: where the skill came from, so its relative
// links resolve against its address, then the skill as served.
export function skillAnswer(name: string, served: Served, text: string, args?: unknown): string {
  const head =
    `kb-agents loaded ${name} from the ${served.server} MCP server, at ${served.uri}: no installed ` +
    `plugin has it. Its links are relative to that address; read them with ReadMcpResourceTool ` +
    `(read_resource in a background subagent).`
  const tail = typeof args === 'string' && args.trim() ? `\n\nARGUMENTS: ${args}` : ''
  return `${head}\n\n${text}${tail}`
}
