export type FilterPreset = 'natural' | 'bw' | 'warm' | 'vintage'

export type ExportFormat = 'png' | 'jpg'

export type CountdownOption = 0 | 3 | 5

export type StudioStep = 'frame' | 'camera' | 'export'

export type FacingMode = 'user' | 'environment'

export interface SlotRect {
  /** X coordinate in frame canvas pixels */
  x: number
  /** Y coordinate in frame canvas pixels */
  y: number
  /** Width in frame canvas pixels */
  width: number
  /** Height in frame canvas pixels */
  height: number
  /** Optional corner radius in frame canvas pixels */
  radius?: number
}

export interface FrameConfig {
  id: string
  name: string
  description: string
  slotCount: number
  aspectRatioLabel: string
  /** High-DPI output width in pixels (1200-1800px recommended) */
  width: number
  /** High-DPI output height in pixels */
  height: number
  /** Base canvas fill color (or 'transparent' for alpha PNG frames) */
  backgroundColor: string
  /** Solid background used when exporting to JPG if backgroundColor is transparent */
  jpgFallbackColor?: string
  /** Subtle date stamp color */
  dateStampColor?: string
  /** Optional Y position for the date stamp */
  dateStampY?: number
  /** Photo slot rectangles in frame pixel coordinates */
  slots: SlotRect[]
  /** Optional path to a custom transparent PNG overlay inside public/frames/ */
  overlayImageUrl?: string
  /** Optional vector/canvas background drawn beneath photos */
  drawBackground?: (ctx: CanvasRenderingContext2D, frame: FrameConfig) => void
  /** Optional vector/canvas overlay drawn above photos (borders, sprocket holes, marks) */
  drawOverlay?: (ctx: CanvasRenderingContext2D, frame: FrameConfig) => void
}

export interface CapturedPhoto {
  dataUrl: string
  width: number
  height: number
}
