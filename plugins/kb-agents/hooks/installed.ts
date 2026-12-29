// The briefs of installed plugins: which folder a plugin has, and which file of it a name means.
// What isn't sure is handed on: Claude Code has the name, so its Skill tool can load it.

import type { Address } from './names.ts'
import { frontValue, includePaths, type Vars } from './render.ts'

export type Folder = { found: 'one'; folder: string; market: string } | { found: 'none' | 'two' }

// The scopes in the order their entries are taken. The first two are one project's own.
const SCOPES = ['local', 'project', 'user', 'managed']
const OF_PROJECT = new Set(['local', 'project'])

const bare = (path: string) => path.replace(/(?<=.)\/+$/, '')

// A plugin's folder by `installed_plugins.json`: this project's entry before the user's, and none
// of another project's. `roots`: the spellings of the project's folder. Two marketplaces that both
// have the plugin here are two plugins, and the file doesn't say which one a name means.
export function folderOf(plugin: string, installed: string, roots: readonly string[]): Folder {
  let plugins: unknown
  try {
    plugins = JSON.parse(installed)?.plugins
  } catch {
    return { found: 'none' }
  }
  const here = roots.map(bare)
  const found: { folder: string; market: string }[] = []
  for (const [id, entries] of Object.entries(plugins ?? {})) {
    const cut = id.lastIndexOf('@')
    if (id.slice(0, cut) !== plugin || !Array.isArray(entries)) continue
    const usable = entries.filter(
      e =>
        typeof e?.installPath === 'string' &&
        SCOPES.includes(e.scope) &&
        (!OF_PROJECT.has(e.scope) || (typeof e.projectPath === 'string' && here.includes(bare(e.projectPath)))),
    )
    usable.sort((a, b) => SCOPES.indexOf(a.scope) - SCOPES.indexOf(b.scope))
    if (usable[0]) found.push({ folder: bare(usable[0].installPath), market: id.slice(cut + 1) })
  }
  if (found.length > 1) return { found: 'two' }
  return found[0] ? { found: 'one', ...found[0] } : { found: 'none' }
}

// Whether `known_marketplaces.json` has the marketplace in a local folder. Claude Code runs such a
// plugin from there, and the installed copy is as old as its last change of version (2.1.358).
export function inPlace(known: string, market: string): boolean {
  try {
    return ['directory', 'file'].includes(JSON.parse(known)?.[market]?.source?.source)
  } catch {
    return false
  }
}

// Whether a loaded plugin has a command or skill of this name, in what `$.command.list()` gives.
export function hasCommand(commands: readonly { name: string; source: string }[], name: string): boolean {
  return commands.some(c => c.source === 'plugin' && c.name === name)
}

export type Named = { plugin: string; path: string[] }

// Whether these are plain names of folders and a file, so that joined they can't climb.
const isPlain = (parts: string[]) => parts.length > 0 && parts.every(p => p !== '' && p !== '.' && p !== '..' && !/[/\\\0]/.test(p))

// The plugin and command that `prompt://<plugin>/<path>.md` names if no server has it. An address
// with a gateway's prefix is that gateway's alone.
export function nameAt(address: Address): Named | undefined {
  if (address.target || !address.path.endsWith('.md')) return undefined
  const path = address.path.slice(0, -'.md'.length).split('/')
  return isPlain(path) ? { plugin: address.namespace, path } : undefined
}

export type Installed =
  | {
      found: 'brief'
      name: string
      // The folder of its file: where its relative links go from.
      folder: string
      markdown: string
      vars: Vars
      // The files of its include lines that were opened, for render().
      includes: Map<string, string>
    }
  // Claude Code has the name, but it must load it itself. `markdown` is there if the file was read:
  // front matter that closes it to the model still counts.
  | { found: 'handOn'; name: string; why: string; markdown?: string }
  // No loaded plugin has the name.
  | { found: 'nothing' }

// The file's text, if it is inside the folder once every link is followed. What was checked is what
// is read: the resolved path. `root` is the plugin's folder, resolved the same way.
async function readInside($: any, root: string, path: string): Promise<string | undefined> {
  try {
    const { kind, realPath } = await $.fs.stat(path, { resolve: true })
    return kind === 'file' && realPath?.startsWith(`${root}/`) ? await $.fs.read(realPath) : undefined
  } catch {
    return undefined
  }
}

async function realPath($: any, path: string): Promise<string | undefined> {
  try {
    return (await $.fs.stat(path, { resolve: true })).realPath
  } catch {
    return undefined
  }
}

// One of Claude Code's records of what is installed; empty if it doesn't read.
async function record($: any, file: 'installed_plugins' | 'known_marketplaces'): Promise<string> {
  const config = (await $.env.get('CLAUDE_CONFIG_DIR')) || `${await $.env.get('HOME')}/.claude`
  const plugins = (await $.env.get('CLAUDE_CODE_PLUGIN_CACHE_DIR')) || `${config}/plugins`
  try {
    return await $.fs.read(`${plugins}/${file}.json`)
  } catch {
    return ''
  }
}

type File = { folder: string; markdown: string; isSkill: boolean }

// The skills that may have the name: by folder, or by the `name` in the front matter. Claude Code's
// docs say that the front matter's wins; 2.1.358 listed the folder's.
async function skillsNamed($: any, folder: string, root: string, { plugin, path }: Named): Promise<File[]> {
  const [name = ''] = path
  const skill = async (dir: string): Promise<(File & { named: unknown }) | undefined> => {
    const markdown = await readInside($, root, `${folder}/skills/${dir}/SKILL.md`)
    if (markdown === undefined) return undefined
    const named = frontValue(markdown, 'name')
    const own = typeof named === 'string' && named.startsWith(`${plugin}:`) ? named.slice(plugin.length + 1) : named
    return { folder: `${folder}/skills/${dir}`, markdown, isSkill: true, named: own ?? dir }
  }
  const byFolder = await skill(name)
  if (byFolder?.named === name) return [byFolder]
  let dirs: string[] = []
  try {
    dirs = (await $.fs.list(`${folder}/skills`)).filter((e: any) => e.kind !== 'file' && e.name !== name).map((e: any) => e.name)
  } catch {
    // no skills folder
  }
  const byName = (await Promise.all(dirs.map(skill))).filter(s => s?.named === name)
  return [byFolder, ...byName].filter(s => s !== undefined)
}

// The files that the name may mean. A command wins over a skill of its name, as in Claude Code.
async function filesNamed($: any, folder: string, root: string, named: Named, kind: 'any' | 'command'): Promise<File[]> {
  const { path } = named
  if (!isPlain(path)) return []
  const file = `${folder}/commands/${path.join('/')}.md`
  const markdown = await readInside($, root, file)
  if (markdown !== undefined) return [{ folder: file.slice(0, file.lastIndexOf('/')), markdown, isSkill: false }]
  return kind === 'any' && path.length === 1 ? skillsNamed($, folder, root, named) : []
}

// The text of each include line's file, one level deep. One that `..` or a link takes out of the
// plugin's folder is left out, and so is one that doesn't read.
async function readIncludes($: any, folder: string, root: string, markdown: string): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  for (const path of includePaths(markdown)) {
    const text = isPlain(path.split('/')) ? await readInside($, root, `${folder}/${path}`) : undefined
    if (text !== undefined) out.set(path, text)
  }
  return out
}

// The manifest's name and whether it sets `commands`; undefined when it doesn't parse. A plugin
// needs no manifest, and then has the default folders.
async function manifestOf($: any, folder: string, root: string): Promise<{ name?: unknown; commands?: unknown } | undefined> {
  const text = await readInside($, root, `${folder}/.claude-plugin/plugin.json`)
  try {
    return JSON.parse(text ?? '{}') ?? undefined
  } catch {
    return undefined
  }
}

// The installed brief of a plugin name, read and never run. With `command`, for an address, only a
// file of the plugin's `commands/` counts.
export async function installedBrief($: any, named: Named, kind: 'any' | 'command' = 'any'): Promise<Installed> {
  const name = [named.plugin, ...named.path].join(':')
  if (!hasCommand(await $.command.list(), name)) return { found: 'nothing' }
  const handOn = (why: string, markdown?: string): Installed => ({ found: 'handOn', name, why, ...(markdown === undefined ? {} : { markdown }) })
  const unknown = "its plugin's folder isn't known"

  const project = await $.session.root()
  const at = folderOf(named.plugin, await record($, 'installed_plugins'), [project, (await realPath($, project)) ?? project])
  if (at.found === 'two') return handOn('two installed plugins have that name')
  const root = at.found === 'one' ? await realPath($, at.folder) : undefined
  if (at.found !== 'one' || root === undefined) return handOn(unknown)
  const { folder, market } = at
  if (inPlace(await record($, 'known_marketplaces'), market)) return handOn("its plugin runs from its marketplace's own folder")
  const manifest = await manifestOf($, folder, root)
  // Installs go by the marketplace's name for a plugin, commands by the manifest's.
  if (!manifest || (manifest.name ?? named.plugin) !== named.plugin) return handOn(unknown)
  if (manifest.commands !== undefined) return handOn('its plugin sets its commands in its manifest')

  const files = await filesNamed($, folder, root, named, kind)
  if (files.length > 1) return handOn('two of its skills may have that name')
  const [file] = files
  if (!file) return kind === 'command' ? { found: 'nothing' } : handOn("its file wasn't found")
  const { markdown, isSkill } = file
  for (const key of ['hooks', 'disallowed-tools']) {
    if (frontValue(markdown, key) !== undefined) return handOn(`only Claude Code can apply its ${key}`, markdown)
  }
  return {
    found: 'brief',
    name,
    folder: file.folder,
    markdown,
    vars: {
      CLAUDE_PLUGIN_ROOT: folder,
      ...(isSkill ? { CLAUDE_SKILL_DIR: file.folder } : {}),
      CLAUDE_PROJECT_DIR: project,
      CLAUDE_SESSION_ID: await $.session.id(),
    },
    includes: await readIncludes($, folder, root, markdown),
  }
}
