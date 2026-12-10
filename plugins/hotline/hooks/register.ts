import type { Register } from 'claude-code'
import { persistedPath, readOptions, toolName } from './hotline.ts'

// A tool's answer as text, read from its file when it was too long to come back whole. Core
// sets `text`; a hook that answers gives only its `result`.
export async function toolText($: any, r: any): Promise<string> {
  const result = r?.result
  const text = String(r?.text ?? (typeof result === 'string' ? result : JSON.stringify(result ?? '')))
  const path = persistedPath(text)
  return path ? await $.fs.read(path) : text
}

// Hotline is reached only through the session's own MCP connection: no URL is configured here.
export const register: Register = (on, options) => {
  const o = readOptions(options)

  // Joining and leaving are the mod's: the model never sees either tool, and a subagent can't
  // call them. No agentId check, so the hide holds wherever the offer is raised.
  on('tool.offer', { tool: toolName(o.server, 'join') }, async () => ({ isOffered: false }))
  on('tool.offer', { tool: toolName(o.server, 'leave') }, async () => ({ isOffered: false }))
}
