import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { theme } from './palette'

// ── Broadcast colors ───────────────────────────────────────────────────────
const BLACK = '#000000'
const WHITE = '#FFFFFF'
const YELLOW = '#FFE81A'
const BLUE = '#1E3CFF'
// Unlit boxes and the field behind the loader
const OFF = '#1E1E22'
const FIELD = '#1A1A1E'

const BASE: ThemeSetArgs = {
  colors: theme,
  // A light veil, so the scan lines stay faint behind loose text
  backdrop: { scene: 'teletext', glass: { blur: 0, tint: BLACK, opacity: 0.15 } },
  overrideColorScheme: 'dark',
}

// Flat blocks, no rounded corners, as on a teletext page. Fills are opaque.
const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    Text: { fontFamily: ['mono'] },
    Heading: { fontWeight: 'bold' },
    UserMessage: {
      color: WHITE,
      backgroundColor: '#D4160B',
      radius: 0,
      paddingX: 16,
      paddingY: 10,
    },
    AssistantMessage: {
      color: WHITE,
      backgroundColor: BLACK,
      borderColor: '#1C1C22',
      borderWidth: 1,
      radius: 0,
      paddingX: 18,
      paddingY: 14,
    },
    ToolUse: { color: YELLOW, backgroundColor: '#0A22C8', radius: 0, paddingX: 10 },
  },
}

// ── Pixel font (3×5) ───────────────────────────────────────────────────────
const FONT: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
  E: '111100110100111', G: '011100101101011', H: '101101111101101', I: '111010010010111',
  K: '101101110101101', L: '100100100100111', M: '10001|11011|10101|10001|10001', N: '1001|1101|1011|1001|1001',
  O: '010101101101010', P: '110101110100100', R: '110101110101101', S: '011100010001110',
  T: '111010010010010', U: '101101101101111', W: '10001|10001|10101|11011|10001', X: '101101010101101',
  Y: '101101010010010',
  '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
  '4': '101101111001001', '5': '111100110001110', '6': '011100111101111', '7': '111001010010010',
  '8': '111101111101111', '9': '111101111001110', ':': '000010000010000', ' ': '000000000000000',
}

const glyph = (ch: string): string[] => {
  const g = FONT[ch] ?? '000000000000000'
  return g.includes('|') ? g.split('|') : [0, 1, 2, 3, 4].map(r => g.slice(r * 3, r * 3 + 3))
}

const pixelPath = (text: string, x: number, y: number, px: number) => {
  let d = ''
  let cx = x
  for (const ch of text.toUpperCase()) {
    const rows = glyph(ch)
    rows.forEach((row, r) => {
      ;[...row].forEach((bit, c) => {
        if (bit === '1') {
          d += `M${cx + c * px} ${y + r * px}h${px}v${px}h-${px}z`
        }
      })
    })
    cx += ((rows[0] ?? '').length + 1) * px
  }
  return d
}
const pixelWidth = (text: string, px: number) =>
  [...text.toUpperCase()].reduce((w, ch) => w + ((glyph(ch)[0] ?? '').length + 1) * px, 0) - px

// ── Backdrop: one still SVG, built once ────────────────────────────────────
// Black with faint scan lines; nothing sits behind the conversation.
const W = 1600
const H = 1000
const SCAN = Array.from({ length: H / 4 }, (_, i) => `M0 ${i * 4 + 2}H${W}`).join('')

const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<rect width="${W}" height="${H}" fill="${BLACK}"/>
<path d="${SCAN}" stroke="${WHITE}" stroke-opacity=".07" stroke-width="1"/>
</svg>`

// ── Loader: three boxes type a page number, on a dark field ─────────────────
const LABELS: Record<string, string> = {
  thinking: 'THINKING', requesting: 'SENDING', responding: 'WRITING', 'tool-use': 'WORKING', 'tool-input': 'WORKING',
}
const PAGES = ['101', '127', '152', '104', '110', '109']

const buildLoader = (label: string) => {
  const P = 1.6
  const D = PAGES.length * P
  const cw = 13
  const gap = 3
  const bw = 3 * (cw + gap) + gap + 2
  const w = bw + 14 + pixelWidth(label, 2)
  let off = ''
  for (let i = 0; i < 3; i++) {
    off += `<rect x="${4 + i * (cw + gap)}" y="4" width="${cw}" height="14" fill="${OFF}"/>`
  }
  let css = ''
  let on = ''
  PAGES.forEach((page, j) => {
    ;[...page].forEach((digit, i) => {
      const k = `d${j}${i}`
      const t0 = ((j * P + i * 0.25) / D) * 100
      const t1 = ((j * P + P * 0.85) / D) * 100
      css += `.${k}{animation-name:${k}}@keyframes ${k}{0%{opacity:0}${t0.toFixed(2)}%{opacity:1}${t1.toFixed(2)}%{opacity:0}}`
      const x = 4 + i * (cw + gap)
      on += `<g class="d ${k}"><rect x="${x}" y="4" width="${cw}" height="14" fill="${BLUE}"/><path fill="${WHITE}" d="${pixelPath(digit, x + 3.5, 6, 2)}"/></g>`
    })
  })
  // Under Reduce Motion the page number stands still
  let still = ''
  ;[...'100'].forEach((digit, i) => {
    const x = 4 + i * (cw + gap)
    still += `<rect x="${x}" y="4" width="${cw}" height="14" fill="${BLUE}"/><path fill="${WHITE}" d="${pixelPath(digit, x + 3.5, 6, 2)}"/>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="24" viewBox="0 0 ${w} 24">
<style>
.d{opacity:0;animation-duration:${D}s;animation-timing-function:steps(1,end);animation-iteration-count:infinite}
.s{display:none}
${css}
@media (prefers-reduced-motion: reduce){.d{display:none}.s{display:inline}}
</style>
<rect x="0" y="0" width="${bw + 2}" height="22" fill="${FIELD}"/>
${off}
${on}
<g class="s">${still}</g>
<path fill="${YELLOW}" d="${pixelPath(label, bw + 14, 6, 2)}"/>
</svg>`
}

// Each label's loader is built once and kept
const loaders: Record<string, string> = {}
const loader = (label: string) => (loaders[label] ??= buildLoader(label))

// ── Clock ──────────────────────────────────────────────────────────────────
const two = (n: number) => String(n).padStart(2, '0')
const DAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']
const timeOf = (ms: number) => {
  const d = new Date(ms)
  return `${two(d.getHours())}:${two(d.getMinutes())}`
}
const dayOf = (ms: number) => {
  const d = new Date(ms)
  return `${DAYS[d.getDay()]} ${two(d.getDate())}.${two(d.getMonth() + 1)}.`
}
// The time last drawn; a redraw happens only when the minute moves on
let drawnTime = ''

// ── Header line ────────────────────────────────────────────────────────────
// The session's folder and a counter that moves on with each prompt,
// shown together in the blue block
let page = 0
let folder = ''
const folderOf = (cwd: string) => (cwd.split('/').filter(Boolean).pop() ?? '').toUpperCase()
// When the session began, and what changed in its Git copy since the last commit
let startedAt = 0
let cwd = ''
let changes: { files: number; added: number; removed: number } | null = null
const durationOf = (ms: number) => {
  const minutes = Math.max(0, Math.floor(ms / 60000))
  const hours = Math.floor(minutes / 60)
  return hours > 0 ? `${hours}H ${two(minutes % 60)}M` : `${minutes}M`
}

// Counts the changed files and lines; none where the folder is no Git copy
const readChanges = async ($: EngineInterface) => {
  try {
    const copy = await $.vcs.detect({ path: cwd })
    if (copy === null) {
      changes = null
      return
    }
    const diff = await $.vcs.diff({ path: copy.root, vcs: copy.vcs, base: 'head', isStatOnly: true })
    if (diff.files === undefined) {
      changes = null
      return
    }
    changes = {
      files: diff.files.length,
      added: diff.files.reduce((n, f) => n + f.added, 0),
      removed: diff.files.reduce((n, f) => n + f.removed, 0),
    }
  } catch {
    changes = null
  }
  $.ui.invalidate('ui.render')
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    let set
    try {
      set = await $.theme.set(LOOK)
    } catch (error) {
      // Older versions do not know style
      $.ui.log(String(error))
      set = await $.theme.set(BASE)
    }
    // Often no window is attached yet at start; the look still draws once one is.
    // Only the debug log hears why, not the status line.
    if (!set.isDrawn) {
      $.ui.log(set.reason)
    }
    folder = folderOf(e.cwd)
    cwd = e.cwd
    startedAt = await $.clock.now()
    void readChanges($)
    // Look at the system clock every 5 seconds; redraw once the minute moves on
    $.clock.every(5000, async () => {
      if (timeOf(await $.clock.now()) !== drawnTime) {
        $.ui.invalidate('ui.render')
      }
    })
    return next(e)
  })

  // After each answer, count the changes again
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    void readChanges($)
    return result
  })

  // Each prompt turns to the next number
  on('prompt.submit', ($, e, next) => {
    page = page >= 999 ? 0 : page + 1
    $.ui.invalidate('ui.render')
    return next(e)
  })

  // Backdrop: black with scan lines
  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    // Only this theme's scene, so another active theme keeps its own
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.scene !== 'teletext') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    return <Svg source={SCENE} alt="Black teletext screen with faint scan lines" />
  })

  // Page-search loader while Claude works
  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    if (e.surface !== 'desktop') {
      return next(e)
    }
    const { Box, Svg, Text } = $.ui.resolve(e)
    const label = LABELS[e.props.mode] ?? 'THINKING'
    return (
      <Box flexDirection="row" gap="sm" alignItems="center">
        <Svg source={loader(label)} alt={`Loading: ${label.toLowerCase()}`} isInteractive />
        {e.props.message !== null && <Text dimColor>{e.props.message}</Text>}
      </Box>
    )
  })

  // Header line above the message box, in teletext color blocks:
  // [ THEMES 004 ] KONTEXT 42% 3 DATEIEN +120 -14 ……… ▶ Do 03.12. [21:55] 25M
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || e.props.hasSurvey) {
      return next(e)
    }
    const [now, usage] = await Promise.all([$.clock.now(), $.session.usage().catch(() => null)])
    const time = timeOf(now)
    drawnTime = time
    const working = e.props.isWorking
    const shown = changes !== null && changes.files > 0 ? changes : null
    // The status line's figures: free to ask, nothing goes to the model
    const context = usage?.context.percent ?? null
    const since = usage?.startedAt ?? startedAt
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="row" justifyContent="space-between">
        <Box flexDirection="row" gap="sm">
          <Text mono color={WHITE} backgroundColor="#0A22C8">{` ${folder !== '' ? folder : 'CLAUDE'} ${String(page).padStart(3, '0')} `}</Text>
          {context !== null && <Text mono color="#00E5FF">{`KONTEXT ${context}%`}</Text>}
          {shown !== null && <Text mono color={WHITE}>{`${shown.files} ${shown.files === 1 ? 'DATEI' : 'DATEIEN'}`}</Text>}
          {shown !== null && <Text mono color="#2BE82B">{`+${shown.added}`}</Text>}
          {shown !== null && <Text mono color="#FF4A3D">{`-${shown.removed}`}</Text>}
        </Box>
        <Box flexDirection="row" gap="sm">
          {/* Red pause while Claude works, green play when it is your turn to write */}
          {working ? (
            <Text mono color="#FF2A1F">{'\u275A\u275A'}</Text>
          ) : (
            <Text mono color="#2BE82B">{'\u25B6\uFE0E'}</Text>
          )}
          <Text mono color={WHITE}>{dayOf(now)}</Text>
          <Text mono color={BLACK} backgroundColor={YELLOW}>{` ${time} `}</Text>
          <Text mono color={YELLOW}>{durationOf(now - since)}</Text>
        </Box>
      </Box>
    )
  })
}
