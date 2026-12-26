import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Layers, Plus, Trash2, Upload } from 'lucide-react'
import type { FrameConfig } from '../types/photobooth'
import { compositeFrame, loadImage } from '../utils/compositor'
import { detectTransparentSlots } from '../utils/customFrame'
import { CustomFrameModal, type PendingCustomFrame } from './CustomFrameModal'

interface FramePreviewCanvasProps {
  frame: FrameConfig
}

function FramePreviewCanvas({ frame }: FramePreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let cancelled = false

    void compositeFrame({
      frame,
      photos: [],
      showEmptyPlaceholders: true,
      showDateStamp: false,
      targetCanvas: canvas,
    }).then(() => {
      if (cancelled) return
    })

    return () => {
      cancelled = true
    }
  }, [frame])

  return (
    <canvas
      ref={canvasRef}
      aria-label={`${frame.name} preview`}
      className="max-h-52 w-auto max-w-full rounded-md shadow-sm ring-1 ring-stone-900/10 object-contain"
    />
  )
}

interface FrameSelectorProps {
  frames: FrameConfig[]
  selectedFrameId: string
  onSelectFrame: (frame: FrameConfig) => void
  onAddCustomFrame: (frame: FrameConfig) => void
  onDeleteCustomFrame: (frameId: string) => void
}

export function FrameSelector({
  frames,
  selectedFrameId,
  onSelectFrame,
  onAddCustomFrame,
  onDeleteCustomFrame,
}: FrameSelectorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [pendingFrame, setPendingFrame] = useState<PendingCustomFrame | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setUploadError(null)
    if (!file.type.includes('png')) {
      setUploadError('Please upload a transparent PNG (.png) file for custom frames.')
      return
    }

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = () => reject(new Error('Could not read file'))
        reader.readAsDataURL(file)
      })

      const img = await loadImage(dataUrl)
      const detectedSlots = detectTransparentSlots(img)
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ')

      setPendingFrame({
        name: baseName || 'Custom Frame',
        dataUrl,
        width: img.naturalWidth,
        height: img.naturalHeight,
        detectedSlots,
      })
    } catch {
      setUploadError('Could not load that PNG file. Please try another image.')
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">
            Step 1 of 3
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900">
            Choose your photobooth frame
          </h1>
          <p className="mt-1.5 text-sm text-stone-600">
            Pick a studio layout or upload your own transparent PNG frame.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 shadow-2xs">
            <Layers className="h-3.5 w-3.5 text-stone-500" />
            <span>{frames.length} Frames</span>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload PNG Frame</span>
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
          {uploadError}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {frames.map((frame) => {
          const isSelected = frame.id === selectedFrameId
          const isUserCustom = frame.id.startsWith('custom-')

          return (
            <div
              key={frame.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectFrame(frame)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelectFrame(frame)
                }
              }}
              className={[
                'group relative flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition-all duration-200 cursor-pointer',
                isSelected
                  ? 'border-stone-900 ring-2 ring-stone-900/15 shadow-md'
                  : 'border-stone-200/90 hover:border-stone-400 hover:shadow-md',
              ].join(' ')}
            >
              <div className="relative flex h-64 w-full items-center justify-center bg-stone-100/80 p-5">
                <FramePreviewCanvas frame={frame} />

                {isSelected && (
                  <span className="absolute right-3 top-3 inline-flex h-6 w-6 items-center justify-center rounded-full bg-stone-900 text-white shadow-sm">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                )}

                {isUserCustom && (
                  <button
                    type="button"
                    aria-label={`Remove ${frame.name}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeleteCustomFrame(frame.id)
                    }}
                    className="absolute left-3 top-3 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-stone-500 shadow-xs hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-stone-900 truncate">
                      {frame.name}
                    </h2>
                    <ArrowRight className="h-4 w-4 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-stone-900" />
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-stone-500">
                    {frame.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700">
                    {frame.slotCount} {frame.slotCount === 1 ? 'shot' : 'shots'}
                  </span>
                  <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[11px] font-medium text-stone-600">
                    {frame.aspectRatioLabel}
                  </span>
                  {isUserCustom && (
                    <span className="inline-flex items-center rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                      Custom
                    </span>
                  )}
                </div>
              </div>
            </div>
          )
        })}

        {/* Upload Custom Frame Card */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="group flex min-h-[340px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-stone-300 bg-white/60 p-6 text-center transition-all hover:border-stone-900 hover:bg-white cursor-pointer"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-stone-700 transition-colors group-hover:bg-stone-900 group-hover:text-white">
            <Plus className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-stone-900">
              Upload Custom Frame
            </p>
            <p className="mt-1 max-w-[200px] text-xs text-stone-500">
              Import a transparent PNG frame; cutouts are detected automatically.
            </p>
          </div>
        </button>
      </div>

      {pendingFrame && (
        <CustomFrameModal
          pending={pendingFrame}
          onCancel={() => setPendingFrame(null)}
          onConfirm={(frame) => {
            setPendingFrame(null)
            onAddCustomFrame(frame)
          }}
        />
      )}
    </section>
  )
}
