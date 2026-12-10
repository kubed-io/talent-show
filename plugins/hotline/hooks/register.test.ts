import { expect, mock, test } from 'claude-code/testing'

// The engine beneath the plugin, grown by each task. Every mock is registered before it returns.
function engine(
  on: any,
  { joinListed = true, serverAt = 0, sessionId = 's1' } = {},
) {
  const clock = mock.clock(on)
  const logs: { text: string; to?: string }[] = []
  const state = { sessionId, bound: false }
  on('session.id', () => ({ value: state.sessionId }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('ui.log', (_: any, e: any) => {
    logs.push({ text: e.text, to: e.to })
    return { value: undefined }
  })
  on('tool.offer', () => ({ isOffered: true }))
  on('tool.list', () => ({
    value: [
      { name: 'Read' },
      { name: 'ListMcpResourcesTool' },
      { name: 'ReadMcpResourceTool' },
      ...(clock.now() >= serverAt
        ? [
            { name: 'mcp__hotline__send_message' },
            ...(joinListed ? [{ name: 'mcp__hotline__join' }, { name: 'mcp__hotline__leave' }] : []),
          ]
        : []),
    ],
  }))
  return { clock, state, logs }
}

test('join and leave are hidden everywhere, and the mod is offered nothing else to hide', {}, async ($, on) => {
  engine(on)
  const offer = (tool: string, agentId?: string) =>
    $.tool.offer({ tool, provider: { server: 'hotline' }, for: 'list', agentId } as any)
  expect(await offer('mcp__hotline__join')).toEqual({ isOffered: false })
  expect(await offer('mcp__hotline__leave')).toEqual({ isOffered: false })
  expect(await offer('mcp__hotline__join', 'a1')).toEqual({ isOffered: false })
  expect(await offer('mcp__hotline__send_message')).toEqual({ isOffered: true })
})

test('the server option names the tools that are hidden', { options: { server: 'hot.line' } }, async ($, on) => {
  engine(on)
  const offer = (tool: string) => $.tool.offer({ tool, provider: {}, for: 'list' } as any)
  expect(await offer('mcp__hot_line__join')).toEqual({ isOffered: false })
  expect(await offer('mcp__hotline__join')).toEqual({ isOffered: true })
})
