import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Calendar,
  Check,
  Download,
  FlipHorizontal2,
  Loader2,
  Sparkles,
} from 'lucide-react'
import type {
  CapturedPhoto,
  ExportFormat,
  FilterPreset,
  FrameConfig,
} from '../types/photobooth'
import {
  FILTER_PRESETS,
  compositeFrame,
  downloadFramedPhoto,
} from '../utils/compositor'

interface ExportPanelProps {
  frame: FrameConfig
  photos: (CapturedPhoto | null)[]
  onBackToCamera: () => void
  onStartOver: () => void
}

export function ExportPanel({
  frame,
  photos,
  onBackToCamera,
  onStartOver,
}: ExportPanelProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null)

  const [filter, setFilter] = useState<FilterPreset>('natural')
  const [flipHorizontal, setFlipHorizontal] = useState<boolean>(false)
  const [showDateStamp, setShowDateStamp] = useState<boolean>(true)
  const [isRendering, setIsRendering] = useState<boolean>(true)
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null)
  const [lastDownloaded, setLastDownloaded] = useState<string | null>(null)

  useEffect(() => {
    const canvas = previewCanvasRef.current
    if (!canvas) return

    let cancelled = false
    setIsRendering(true)

    void compositeFrame({
      frame,
      photos,
      filter,
      flipHorizontal,
      showDateStamp,
      showEmptyPlaceholders: true,
      targetCanvas: canvas,
    })
      .then(() => {
        if (!cancelled) {
          setIsRendering(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsRendering(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [frame, photos, filter, flipHorizontal, showDateStamp])

  const handleDownload = async (format: ExportFormat) => {
    if (exportingFormat) return
    setExportingFormat(format)
    setLastDownloaded(null)

    try {
      const filename = await downloadFramedPhoto(
        {
          frame,
          photos,
          filter,
          flipHorizontal,
          showDateStamp,
          showEmptyPlaceholders: false,
        },
        format,
      )
      setLastDownloaded(filename)
    } finally {
      setExportingFormat(null)
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Sub-header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToCamera}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Camera</span>
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-semibold text-stone-900">
              Preview & Export
            </h1>
            <p className="text-xs text-stone-500">
              {frame.name} • {frame.width}×{frame.height}px high-res output
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartOver}
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
        >
          <span>Change Frame</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Live Framed Preview */}
        <div className="lg:col-span-8 flex items-center justify-center rounded-3xl border border-stone-200/90 bg-stone-100/70 p-6 sm:p-10 min-h-[380px]">
          <div className="relative flex items-center justify-center">
            <canvas
              ref={previewCanvasRef}
              aria-label="Final framed photobooth preview"
              className="max-h-[70vh] w-auto max-w-full rounded-lg shadow-xl ring-1 ring-stone-900/10"
            />
            {isRendering && (
              <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-white/40 backdrop-blur-[1px]">
                <Loader2 className="h-6 w-6 animate-spin text-stone-700" />
              </div>
            )}
          </div>
        </div>

        {/* Edit & Export Controls */}
        <aside className="lg:col-span-4 flex flex-col gap-5 rounded-3xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-xs">
          {/* Quick Filters */}
          <div>
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Quick Filter</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {FILTER_PRESETS.map((preset) => {
                const isSelected = filter === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setFilter(preset.id)}
                    className={[
                      'rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer',
                      isSelected
                        ? 'border-stone-900 bg-stone-900 text-white shadow-xs'
                        : 'border-stone-200 bg-stone-50/70 text-stone-700 hover:border-stone-300 hover:bg-stone-100',
                    ].join(' ')}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>
          </div>

          <hr className="border-stone-100" />

          {/* Toggles */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setFlipHorizontal((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-xl border border-stone-200 px-3.5 py-2.5 text-left text-xs font-medium text-stone-800 hover:bg-stone-50 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <FlipHorizontal2 className="h-4 w-4 text-stone-500" />
                <span>Flip Photos Horizontally</span>
              </span>
              <span
                className={[
                  'inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors',
                  flipHorizontal ? 'bg-stone-900 justify-end' : 'bg-stone-200 justify-start',
                ].join(' ')}
              >
                <span className="h-4 w-4 rounded-full bg-white shadow-2xs" />
              </span>
            </button>

            {frame.dateStampY && (
              <button
                type="button"
                onClick={() => setShowDateStamp((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-xl border border-stone-200 px-3.5 py-2.5 text-left text-xs font-medium text-stone-800 hover:bg-stone-50 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-stone-500" />
                  <span>Show Date Stamp</span>
                </span>
                <span
                  className={[
                    'inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors',
                    showDateStamp ? 'bg-stone-900 justify-end' : 'bg-stone-200 justify-start',
                  ].join(' ')}
                >
                  <span className="h-4 w-4 rounded-full bg-white shadow-2xs" />
                </span>
              </button>
            )}
          </div>

          <hr className="border-stone-100" />

          {/* Export Actions */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Download High-Res
            </p>

            <button
              type="button"
              disabled={exportingFormat !== null}
              onClick={() => void handleDownload('png')}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-stone-800 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
            >
              {exportingFormat === 'png' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>Download PNG</span>
            </button>

            <button
              type="button"
              disabled={exportingFormat !== null}
              onClick={() => void handleDownload('jpg')}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-900 hover:bg-stone-50 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
            >
              {exportingFormat === 'jpg' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>Download JPG</span>
            </button>

            {lastDownloaded && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="truncate">Saved {lastDownloaded}</span>
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  )
}
