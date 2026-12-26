import type {
  CapturedPhoto,
  ExportFormat,
  FilterPreset,
  FrameConfig,
} from '../types/photobooth'

export interface FilterDefinition {
  id: FilterPreset
  label: string
  canvasFilter: string
}

export const FILTER_PRESETS: FilterDefinition[] = [
  {
    id: 'natural',
    label: 'Natural',
    canvasFilter: 'none',
  },
  {
    id: 'bw',
    label: 'B&W',
    canvasFilter: 'grayscale(100%) contrast(1.08)',
  },
  {
    id: 'warm',
    label: 'Warm',
    canvasFilter: 'sepia(18%) saturate(1.18) brightness(1.03)',
  },
  {
    id: 'vintage',
    label: 'Vintage',
    canvasFilter: 'sepia(34%) contrast(0.94) brightness(0.97) saturate(0.86)',
  },
]

export function getCanvasFilter(preset: FilterPreset): string {
  return FILTER_PRESETS.find((f) => f.id === preset)?.canvasFilter ?? 'none'
}

export interface CoverCropRect {
  sx: number
  sy: number
  sWidth: number
  sHeight: number
}

/**
 * Computes exact `object-fit: cover` center-crop source rectangle
 * so photos fill the target slot without stretching or distortion.
 */
export function computeCoverCrop(
  srcWidth: number,
  srcHeight: number,
  dstWidth: number,
  dstHeight: number,
): CoverCropRect {
  if (srcWidth <= 0 || srcHeight <= 0 || dstWidth <= 0 || dstHeight <= 0) {
    return { sx: 0, sy: 0, sWidth: srcWidth, sHeight: srcHeight }
  }

  const srcAspect = srcWidth / srcHeight
  const dstAspect = dstWidth / dstHeight

  if (srcAspect > dstAspect) {
    // Source is wider than target: crop left & right
    const sHeight = srcHeight
    const sWidth = srcHeight * dstAspect
    const sx = (srcWidth - sWidth) / 2
    return { sx, sy: 0, sWidth, sHeight }
  } else {
    // Source is taller than target: crop top & bottom
    const sWidth = srcWidth
    const sHeight = srcWidth / dstAspect
    const sy = (srcHeight - sHeight) / 2
    return { sx: 0, sy, sWidth, sHeight }
  }
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Failed to load image: ${src.slice(0, 64)}`))
    img.src = src
  })
}

export interface CompositeOptions {
  frame: FrameConfig
  photos: (CapturedPhoto | null)[]
  filter?: FilterPreset
  flipHorizontal?: boolean
  showDateStamp?: boolean
  opaqueBackground?: boolean
  showEmptyPlaceholders?: boolean
  targetCanvas?: HTMLCanvasElement
}

function formatDateStamp(date: Date): string {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}.${mm}.${dd}`
}

/**
 * Renders the full high-DPI framed composition onto an offscreen (or provided) canvas.
 */
export async function compositeFrame({
  frame,
  photos,
  filter = 'natural',
  flipHorizontal = false,
  showDateStamp = true,
  opaqueBackground = false,
  showEmptyPlaceholders = false,
  targetCanvas,
}: CompositeOptions): Promise<HTMLCanvasElement> {
  const canvas = targetCanvas ?? document.createElement('canvas')
  canvas.width = frame.width
  canvas.height = frame.height

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context')
  }

  ctx.clearRect(0, 0, frame.width, frame.height)

  // Base background fill (ensures JPG exports never have black alpha regions)
  if (frame.backgroundColor !== 'transparent') {
    ctx.fillStyle = frame.backgroundColor
    ctx.fillRect(0, 0, frame.width, frame.height)
  } else if (opaqueBackground) {
    ctx.fillStyle = frame.jpgFallbackColor ?? '#FFFFFF'
    ctx.fillRect(0, 0, frame.width, frame.height)
  }

  // Optional custom vector background
  frame.drawBackground?.(ctx, frame)

  // Load all available slot photos in parallel
  const loadedImages = await Promise.all(
    frame.slots.map(async (_, idx) => {
      const photo = photos[idx]
      if (!photo) return null
      try {
        return await loadImage(photo.dataUrl)
      } catch {
        return null
      }
    }),
  )

  const cssFilter = getCanvasFilter(filter)

  // Render each photo slot with exact cover crop + optional rounded clipping
  frame.slots.forEach((slot, idx) => {
    const img = loadedImages[idx]
    ctx.save()
    ctx.beginPath()
    if (slot.radius && slot.radius > 0) {
      ctx.roundRect(slot.x, slot.y, slot.width, slot.height, Math.min(slot.radius, slot.width / 2, slot.height / 2))
    } else {
      ctx.rect(slot.x, slot.y, slot.width, slot.height)
    }
    ctx.clip()

    if (img) {
      const { sx, sy, sWidth, sHeight } = computeCoverCrop(
        img.naturalWidth,
        img.naturalHeight,
        slot.width,
        slot.height,
      )

      ctx.filter = cssFilter

      if (flipHorizontal) {
        ctx.translate(slot.x + slot.width, slot.y)
        ctx.scale(-1, 1)
        ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, slot.width, slot.height)
      } else {
        ctx.drawImage(img, sx, sy, sWidth, sHeight, slot.x, slot.y, slot.width, slot.height)
      }
    } else if (showEmptyPlaceholders) {
      ctx.fillStyle = frame.backgroundColor === '#121214' || frame.backgroundColor === '#161618'
        ? '#27272A'
        : '#E7E5E4'
      ctx.fillRect(slot.x, slot.y, slot.width, slot.height)
    }

    ctx.restore()
  })

  // Draw vector overlay (borders, film sprockets, studio marks)
  frame.drawOverlay?.(ctx, frame)

  // Draw optional custom transparent PNG overlay from public/frames/
  if (frame.overlayImageUrl) {
    try {
      const overlayImg = await loadImage(frame.overlayImageUrl)
      ctx.drawImage(overlayImg, 0, 0, frame.width, frame.height)
    } catch {
      // Gracefully skip missing optional overlay
    }
  }

  // Optional subtle date stamp
  if (showDateStamp && frame.dateStampY) {
    ctx.save()
    ctx.fillStyle = frame.dateStampColor ?? '#78716C'
    ctx.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(formatDateStamp(new Date()), frame.width / 2, frame.dateStampY)
    ctx.restore()
  }

  return canvas
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
): Promise<Blob> {
  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg'
  const quality = format === 'jpg' ? 0.92 : undefined

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error(`Failed to encode ${format.toUpperCase()} image`))
        }
      },
      mimeType,
      quality,
    )
  })
}

export function buildExportFilename(frameId: string, format: ExportFormat): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const timestamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  return `photobooth-${frameId}-${timestamp}.${format}`
}

export async function downloadFramedPhoto(
  options: Omit<CompositeOptions, 'opaqueBackground' | 'targetCanvas'>,
  format: ExportFormat,
): Promise<string> {
  const canvas = await compositeFrame({
    ...options,
    opaqueBackground: format === 'jpg',
  })
  const blob = await canvasToBlob(canvas, format)
  const filename = buildExportFilename(options.frame.id, format)

  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  setTimeout(() => URL.revokeObjectURL(url), 1000)

  return filename
}
