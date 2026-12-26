import type { FrameConfig, SlotRect } from '../types/photobooth'

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 0,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  if (radius <= 0) {
    ctx.rect(x, y, w, h)
  } else {
    ctx.roundRect(x, y, w, h, radius)
  }
  ctx.closePath()
}

function drawSlotBorders(
  ctx: CanvasRenderingContext2D,
  slots: SlotRect[],
  strokeStyle: string,
  lineWidth: number,
) {
  ctx.save()
  ctx.strokeStyle = strokeStyle
  ctx.lineWidth = lineWidth
  for (const slot of slots) {
    traceRoundedRect(ctx, slot.x, slot.y, slot.width, slot.height, slot.radius ?? 0)
    ctx.stroke()
  }
  ctx.restore()
}

function drawFooterLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  font = '600 26px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
  letterSpacing = '0.18em',
) {
  ctx.save()
  ctx.fillStyle = color
  ctx.font = font
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if ('letterSpacing' in ctx) {
    ;(ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = letterSpacing
  }
  ctx.fillText(text, x, y)
  ctx.restore()
}

export const BUILT_IN_FRAMES: FrameConfig[] = [
  {
    id: '1-shot-classic',
    name: '1-Shot Classic',
    description: 'Clean gallery mat with a crisp hairline inner border.',
    slotCount: 1,
    aspectRatioLabel: '4:5',
    width: 1200,
    height: 1500,
    backgroundColor: '#FAF8F5',
    dateStampColor: '#78716C',
    dateStampY: 1418,
    slots: [{ x: 96, y: 96, width: 1008, height: 1210, radius: 8 }],
    drawOverlay: (ctx, frame) => {
      drawSlotBorders(ctx, frame.slots, 'rgba(28, 25, 23, 0.14)', 3)
      drawFooterLabel(ctx, 'FRAMEBOOTH STUDIO', frame.width / 2, 1372, '#292524')
    },
  },
  {
    id: '2-cut-strip',
    name: '2-Cut Strip',
    description: 'Minimalist vertical duo on warm ivory cardstock.',
    slotCount: 2,
    aspectRatioLabel: '2:3',
    width: 1200,
    height: 1800,
    backgroundColor: '#F5F2EB',
    dateStampColor: '#78716C',
    dateStampY: 1732,
    slots: [
      { x: 88, y: 88, width: 1024, height: 736, radius: 16 },
      { x: 88, y: 868, width: 1024, height: 736, radius: 16 },
    ],
    drawOverlay: (ctx, frame) => {
      drawSlotBorders(ctx, frame.slots, 'rgba(41, 37, 36, 0.12)', 3)
      drawFooterLabel(ctx, 'DUO EDITION', frame.width / 2, 1682, '#44403C')
    },
  },
  {
    id: '3-cut-strip',
    name: '3-Cut Vertical Strip',
    description: 'Iconic 3-cut photobooth strip with registration marks.',
    slotCount: 3,
    aspectRatioLabel: '1:2.6',
    width: 1200,
    height: 3120,
    backgroundColor: '#FFFFFF',
    dateStampColor: '#71717A',
    dateStampY: 3022,
    slots: [
      { x: 96, y: 120, width: 1008, height: 860, radius: 6 },
      { x: 96, y: 1032, width: 1008, height: 860, radius: 6 },
      { x: 96, y: 1944, width: 1008, height: 860, radius: 6 },
    ],
    drawOverlay: (ctx, frame) => {
      drawSlotBorders(ctx, frame.slots, '#E4E4E7', 3)
      // Subtle top & bottom registration ticks
      ctx.save()
      ctx.strokeStyle = '#D4D4D8'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(frame.width / 2 - 24, 60)
      ctx.lineTo(frame.width / 2 + 24, 60)
      ctx.moveTo(frame.width / 2, 36)
      ctx.lineTo(frame.width / 2, 84)
      ctx.stroke()
      ctx.restore()
      drawFooterLabel(ctx, 'FRAMEBOOTH  03', frame.width / 2, 2948, '#18181B', '700 30px "Plus Jakarta Sans", system-ui, sans-serif')
    },
  },
  {
    id: '4-grid-collage',
    name: '4-Grid Collage',
    description: 'Balanced 2×2 editorial grid with generous clean margins.',
    slotCount: 4,
    aspectRatioLabel: '4:5',
    width: 1400,
    height: 1750,
    backgroundColor: '#F8F9FA',
    dateStampColor: '#64748B',
    dateStampY: 1676,
    slots: [
      { x: 84, y: 96, width: 596, height: 700, radius: 14 },
      { x: 720, y: 96, width: 596, height: 700, radius: 14 },
      { x: 84, y: 836, width: 596, height: 700, radius: 14 },
      { x: 720, y: 836, width: 596, height: 700, radius: 14 },
    ],
    drawOverlay: (ctx, frame) => {
      drawSlotBorders(ctx, frame.slots, 'rgba(15, 23, 42, 0.1)', 3)
      drawFooterLabel(ctx, 'FOUR CUTS  •  SERIES', frame.width / 2, 1622, '#1E293B')
    },
  },
  {
    id: 'pastel-polaroid',
    name: 'Pastel Polaroid',
    description: 'Soft sage-blush instant frame with a signature wide chin.',
    slotCount: 1,
    aspectRatioLabel: '4:5',
    width: 1200,
    height: 1500,
    backgroundColor: '#F3EDE6',
    dateStampColor: '#6B705C',
    dateStampY: 1408,
    slots: [{ x: 100, y: 104, width: 1000, height: 1060, radius: 4 }],
    drawBackground: (ctx, frame) => {
      const grad = ctx.createLinearGradient(0, 0, frame.width, frame.height)
      grad.addColorStop(0, '#F5EBE0')
      grad.addColorStop(0.55, '#EDE8E2')
      grad.addColorStop(1, '#E3EAE2')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, frame.width, frame.height)
    },
    drawOverlay: (ctx, frame) => {
      // Subtle inner instant-film shadow border
      drawSlotBorders(ctx, frame.slots, 'rgba(107, 112, 92, 0.22)', 4)
      drawFooterLabel(
        ctx,
        'INSTANT MEMORY',
        frame.width / 2,
        1334,
        '#4A4E3D',
        '600 28px Georgia, "Times New Roman", serif',
        '0.14em',
      )
    },
  },
  {
    id: 'retro-film-strip',
    name: 'Retro Film Strip',
    description: '35mm charcoal film stock with sprocket holes & frame numbers.',
    slotCount: 3,
    aspectRatioLabel: '1:2.7',
    width: 1200,
    height: 3240,
    backgroundColor: '#161618',
    dateStampColor: '#D4A373',
    dateStampY: 3156,
    slots: [
      { x: 156, y: 132, width: 888, height: 860, radius: 6 },
      { x: 156, y: 1084, width: 888, height: 860, radius: 6 },
      { x: 156, y: 2036, width: 888, height: 860, radius: 6 },
    ],
    drawOverlay: (ctx, frame) => {
      // Film sprocket holes along left and right edges
      ctx.save()
      ctx.fillStyle = '#FAF9F6'
      const holeW = 46
      const holeH = 68
      const holeRadius = 10
      const stepY = 128
      for (let y = 76; y < frame.height - 96; y += stepY) {
        traceRoundedRect(ctx, 48, y, holeW, holeH, holeRadius)
        ctx.fill()
        traceRoundedRect(ctx, frame.width - 48 - holeW, y, holeW, holeH, holeRadius)
        ctx.fill()
      }

      // Frame numbers above each slot
      ctx.fillStyle = '#E9C46A'
      ctx.font = '600 24px ui-monospace, SFMono-Regular, Menlo, monospace'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      frame.slots.forEach((slot, idx) => {
        ctx.fillText(`0${idx + 1}A  ISO 400`, slot.x, slot.y - 34)
      })

      ctx.textAlign = 'right'
      frame.slots.forEach((slot) => {
        ctx.fillText('KODAK 400TX', slot.x + slot.width, slot.y + slot.height + 32)
      })
      ctx.restore()

      drawSlotBorders(ctx, frame.slots, 'rgba(255, 255, 255, 0.16)', 2)
      drawFooterLabel(
        ctx,
        '35MM  •  FRAMEBOOTH LAB',
        frame.width / 2,
        3084,
        '#F4F4F5',
        '600 26px ui-monospace, SFMono-Regular, Menlo, monospace',
      )
    },
  },
  {
    id: 'dark-studio',
    name: 'Dark Studio',
    description: 'Matte obsidian 4-cut with champagne hairline framing.',
    slotCount: 4,
    aspectRatioLabel: '4:5',
    width: 1400,
    height: 1750,
    backgroundColor: '#121214',
    dateStampColor: '#A1A1AA',
    dateStampY: 1680,
    slots: [
      { x: 92, y: 100, width: 588, height: 696, radius: 4 },
      { x: 720, y: 100, width: 588, height: 696, radius: 4 },
      { x: 92, y: 836, width: 588, height: 696, radius: 4 },
      { x: 720, y: 836, width: 588, height: 696, radius: 4 },
    ],
    drawOverlay: (ctx, frame) => {
      // Outer hairline champagne border
      ctx.save()
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)'
      ctx.lineWidth = 2
      ctx.strokeRect(36, 36, frame.width - 72, frame.height - 72)
      ctx.restore()

      drawSlotBorders(ctx, frame.slots, 'rgba(255, 255, 255, 0.18)', 2)
      drawFooterLabel(ctx, 'NOIR STUDIO', frame.width / 2, 1624, '#E4E4E7')
    },
  },
]

/**
 * Optional custom transparent PNG frames placed inside `public/frames/`.
 * Drop a transparent PNG in `public/frames/your-frame.png` and register its
 * dimensions and slot coordinates here.
 */
export const CUSTOM_PNG_FRAMES: FrameConfig[] = []

export const ALL_FRAMES: FrameConfig[] = [...BUILT_IN_FRAMES, ...CUSTOM_PNG_FRAMES]

export function getFrameById(id: string): FrameConfig {
  return ALL_FRAMES.find((f) => f.id === id) ?? ALL_FRAMES[0]
}
