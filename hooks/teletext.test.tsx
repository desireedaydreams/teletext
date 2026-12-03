import { expect, test } from 'claude-code/testing'

test('session start sets the dark teletext look', async ($, on) => {
  const looks: unknown[] = []
  on('theme.set', (_, e) => {
    looks.push(e)
    return { value: { isDrawn: true as const, requestId: 'backdrop' } }
  })
  on('clock.every', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  expect(looks.length).toBe(1)
  const look = looks[0] as { overrideColorScheme?: string; backdrop?: { scene?: string } }
  expect(look.overrideColorScheme).toBe('dark')
  expect(look.backdrop?.scene).toBe('teletext')
})

test('the loader shows the page-search boxes with an English label', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })

  const ui = await $.ui.mount({
    plugin: 'teletext',
    surface: 'desktop',
    component: 'Spinner',
    props: { mode: 'responding', message: 'Reading files' },
  } as never)

  const svg = await ui.find({ type: 'Svg' })
  expect(svg).toBeDefined()
  expect(String((svg as { props?: { alt?: string } })?.props?.alt)).toBe('Loading: writing')
  await ui.unmount()
})

test('the backdrop draws the still scan-line scene', async ($, on) => {
  on('clock.now', () => ({ value: Date.UTC(2026, 11, 3, 12, 34) }))

  const ui = await $.ui.mount({
    plugin: 'teletext',
    surface: 'desktop',
    component: 'Backdrop',
    props: { scene: 'teletext' },
  } as never)

  expect(await ui.find({ type: 'Svg' })).toBeDefined()
  await ui.unmount()
})

test('a header line with day and time sits above the message box', async ($, on) => {
  on('clock.now', () => ({ value: Date.UTC(2026, 11, 3, 12, 34, 5) }))

  const ui = await $.ui.mount({
    plugin: 'teletext',
    surface: 'desktop',
    component: 'AbovePrompt',
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, columns: 80 },
  } as never)

  expect(await ui.find({ type: 'Text', text: /^ \d\d:34 $/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '\u275A\u275A' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^Do 03\.12\.$/ })).toBeDefined()
  await ui.unmount()
})

test('the folder, duration, changes and status show', async ($, on) => {
  on('clock.now', () => ({ value: Date.UTC(2026, 11, 3, 12, 34) }))
  on('theme.set', () => ({ value: { isDrawn: true as const, requestId: 'backdrop' } }))
  on('clock.every', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => e)
  on('session.usage', () => ({ value: { startedAt: Date.UTC(2026, 11, 3, 11, 9), context: { percent: 42 }, rateLimits: {}, cost: {} } as never }))
  on('vcs.detect', () => ({ vcs: 'git', root: '/Users/x/Projekte/Themes', mainRoot: null, revision: null, branch: 'main', defaultBranch: 'main', remote: null }))
  on('vcs.diff', () => ({
    base: 'HEAD',
    files: [
      { path: 'a.ts', renamedFrom: null, added: 10, removed: 2, isBinary: false, isUntracked: false },
      { path: 'b.ts', renamedFrom: null, added: 5, removed: 0, isBinary: false, isUntracked: false },
    ],
  }))

  await $.session.start({ cwd: '/Users/x/Projekte/Themes', surface: 'desktop', isInteractive: true })
  await $.prompt.submit({ text: 'hallo' } as never)

  const ui = await $.ui.mount({
    plugin: 'teletext',
    surface: 'desktop',
    component: 'AbovePrompt',
    props: { hasSurvey: false, isCollapsed: false, isWorking: true, maxRows: 10, columns: 80 },
  } as never)

  expect(await ui.find({ type: 'Text', text: ' THEMES 001 ' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '\u25B6\uFE0E' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '1H 25M' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'KONTEXT 42%' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '2 DATEIEN' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '+15' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '-2' })).toBeDefined()
  await ui.unmount()
})
