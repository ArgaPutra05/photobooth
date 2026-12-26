import type { SlotRect } from '../types/photobooth'

/**
 * Generates clean fallback slot rectangles for a given frame size and slot count.
 */
export function buildPresetSlots(
  frameWidth: number,
  frameHeight: number,
  count: 1 | 2 | 3 | 4,
): SlotRect[] {
  const padX = Math.round(frameWidth * 0.08)
  const padY = Math.round(frameHeight * 0.07)
  const gap = Math.round(Math.min(frameWidth, frameHeight) * 0.03)
  const innerW = frameWidth - padX * 2
  const innerH = frameHeight - padY * 2

  if (count === 1) {
    return [{ x: padX, y: padY, width: innerW, height: innerH, radius: 8 }]
  }

  if (count === 2) {
    const slotH = Math.round((innerH - gap) / 2)
    return [
      { x: padX, y: padY, width: innerW, height: slotH, radius: 8 },
      { x: padX, y: padY + slotH + gap, width: innerW, height: slotH, radius: 8 },
    ]
  }

  if (count === 3) {
    const slotH = Math.round((innerH - gap * 2) / 3)
    return [
      { x: padX, y: padY, width: innerW, height: slotH, radius: 8 },
      { x: padX, y: padY + slotH + gap, width: innerW, height: slotH, radius: 8 },
      { x: padX, y: padY + (slotH + gap) * 2, width: innerW, height: slotH, radius: 8 },
    ]
  }

  // 4-grid (2x2)
  const slotW = Math.round((innerW - gap) / 2)
  const slotH = Math.round((innerH - gap) / 2)
  return [
    { x: padX, y: padY, width: slotW, height: slotH, radius: 8 },
    { x: padX + slotW + gap, y: padY, width: slotW, height: slotH, radius: 8 },
    { x: padX, y: padY + slotH + gap, width: slotW, height: slotH, radius: 8 },
    { x: padX + slotW + gap, y: padY + slotH + gap, width: slotW, height: slotH, radius: 8 },
  ]
}

/**
 * Scans a transparent PNG image on a downscaled canvas to auto-detect
 * transparent photo cutout rectangles (alpha < 32).
 */
export function detectTransparentSlots(img: HTMLImageElement): SlotRect[] {
  const srcW = img.naturalWidth
  const srcH = img.naturalHeight
  if (srcW <= 0 || srcH <= 0) return []

  const maxDim = 320
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH))
  const w = Math.max(1, Math.round(srcW * scale))
  const h = Math.max(1, Math.round(srcH * scale))

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return []

  ctx.drawImage(img, 0, 0, w, h)
  const { data } = ctx.getImageData(0, 0, w, h)

  const visited = new Uint8Array(w * h)
  const totalPixels = w * h
  const minRegionPixels = Math.max(25, Math.floor(totalPixels * 0.015))

  interface RawBox {
    minX: number
    minY: number
    maxX: number
    maxY: number
    area: number
  }

  const boxes: RawBox[] = []
  const queue = new Int32Array(w * h)

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const startIdx = y * w + x
      if (visited[startIdx]) continue

      const alpha = data[startIdx * 4 + 3]
      if (alpha >= 32) {
        visited[startIdx] = 1
        continue
      }

      // BFS flood-fill connected transparent region
      let head = 0
      let tail = 0
      queue[tail++] = startIdx
      visited[startIdx] = 1

      let minX = x
      let maxX = x
      let minY = y
      let maxY = y
      let area = 0
      let touchesBorder = false

      while (head < tail) {
        const idx = queue[head++]
        const cx = idx % w
        const cy = (idx - cx) / w
        area++

        if (cx < minX) minX = cx
        if (cx > maxX) maxX = cx
        if (cy < minY) minY = cy
        if (cy > maxY) maxY = cy
        if (cx === 0 || cy === 0 || cx === w - 1 || cy === h - 1) {
          touchesBorder = true
        }

        // 4-neighbors
        if (cx > 0) {
          const n = idx - 1
          if (!visited[n] && data[n * 4 + 3] < 32) {
            visited[n] = 1
            queue[tail++] = n
          }
        }
        if (cx < w - 1) {
          const n = idx + 1
          if (!visited[n] && data[n * 4 + 3] < 32) {
            visited[n] = 1
            queue[tail++] = n
          }
        }
        if (cy > 0) {
          const n = idx - w
          if (!visited[n] && data[n * 4 + 3] < 32) {
            visited[n] = 1
            queue[tail++] = n
          }
        }
        if (cy < h - 1) {
          const n = idx + w
          if (!visited[n] && data[n * 4 + 3] < 32) {
            visited[n] = 1
            queue[tail++] = n
          }
        }
      }

      // Ignore outer transparent backgrounds/margins (touching image edges) and tiny specks
      if (area >= minRegionPixels && !touchesBorder) {
        boxes.push({ minX, minY, maxX, maxY, area })
      }
    }
  }

  // Sort top-to-bottom, then left-to-right
  boxes.sort((a, b) => {
    const rowDiff = Math.abs(a.minY - b.minY)
    if (rowDiff > h * 0.08) return a.minY - b.minY
    return a.minX - b.minX
  })

  const invScaleX = srcW / w
  const invScaleY = srcH / h

  return boxes.slice(0, 8).map((box) => ({
    x: Math.round(box.minX * invScaleX),
    y: Math.round(box.minY * invScaleY),
    width: Math.max(1, Math.round((box.maxX - box.minX + 1) * invScaleX)),
    height: Math.max(1, Math.round((box.maxY - box.minY + 1) * invScaleY)),
    radius: 0,
  }))
}

export function formatAspectRatioLabel(width: number, height: number): string {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
  const d = gcd(width, height)
  const rw = width / d
  const rh = height / d
  if (rw <= 20 && rh <= 20) {
    return `${rw}:${rh}`
  }
  const ratio = width / height
  if (ratio >= 1) {
    return `${ratio.toFixed(1)}:1`
  }
  return `1:${(height / width).toFixed(1)}`
}
