// A skill linked by name, `[style](drawio:style)`, that no installed plugin has: Claude Code
// answers the Skill tool "Unknown skill", and a connected server may serve that very skill.

export type Qualified = { plugin: string; skill: string }
export type Served = { server: string; uri: string }

// `<plugin>:<skill>`, each part a name as Claude Code and kb write them.
const NAME = '[a-z0-9](?:[a-z0-9-]*[a-z0-9])?'
const QUALIFIED = new RegExp(`^(${NAME}):(${NAME})$`)

export function qualified(name: unknown): Qualified | undefined {
  const m = typeof name === 'string' ? QUALIFIED.exec(name.trim()) : null
  return m ? { plugin: m[1], skill: m[2] } : undefined
}

// Whether a Skill call failed only because Claude Code knows no skill by that name. A refusal,
// the person's or auto mode's, says something else and is left alone.
export function unknownSkill(r: any): boolean {
  if (!r || !(r.isError || r.deny !== undefined)) return false
  return /Unknown skill/i.test(String(r.deny ?? r.text ?? r.result ?? ''))
}

// The served `SKILL.md`s that are the plugin's skill: `…/<plugin>/<skill>/SKILL.md`. That is
// the plugin as a library of its own (`skill://drawio/style/SKILL.md`, behind a gateway
// `skill://kb/drawio/style/SKILL.md`) or as a folder in another library
// (`skill://kb/drawio/modeling/uml/SKILL.md`). Shortest first, so its own library wins.
export function servedSkill(listings: Iterable<[string, string[]]>, q: Qualified): Served[] {
  const found: Served[] = []
  for (const [server, uris] of listings) {
    for (const uri of uris) {
      if (!uri.startsWith('skill://')) continue
      const parts = uri.slice('skill://'.length).split('/')
      if (parts.length >= 3 && parts.at(-1) === 'SKILL.md' && parts.at(-2) === q.skill && parts.at(-3) === q.plugin) {
        found.push({ server, uri })
      }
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
