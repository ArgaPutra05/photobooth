import { useEffect, useState } from 'react'
import { Check, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import type { FrameConfig, SlotRect } from '../types/photobooth'
import { buildPresetSlots, formatAspectRatioLabel } from '../utils/customFrame'

export interface PendingCustomFrame {
  name: string
  dataUrl: string
  width: number
  height: number
  detectedSlots: SlotRect[]
}

interface CustomFrameModalProps {
  pending: PendingCustomFrame
  onCancel: () => void
  onConfirm: (frame: FrameConfig) => void
}

type LayoutMode = 'auto' | '1' | '2' | '3' | '4'

export function CustomFrameModal({
  pending,
  onCancel,
  onConfirm,
}: CustomFrameModalProps) {
  const hasDetected = pending.detectedSlots.length > 0
  const [name, setName] = useState(pending.name)
  const [layoutMode, setLayoutMode] = useState<LayoutMode>(
    hasDetected ? 'auto' : '1',
  )
  const [editableSlots, setEditableSlots] = useState<SlotRect[]>(() =>
    hasDetected
      ? pending.detectedSlots
      : buildPresetSlots(pending.width, pending.height, 1),
  )
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(0)
  const [showAdjust, setShowAdjust] = useState<boolean>(false)

  useEffect(() => {
    if (layoutMode === 'auto' && hasDetected) {
      setEditableSlots(pending.detectedSlots)
    } else {
      const count = (layoutMode === 'auto' ? 1 : Number(layoutMode)) as 1 | 2 | 3 | 4
      setEditableSlots(buildPresetSlots(pending.width, pending.height, count))
    }
    setSelectedSlotIndex(0)
  }, [hasDetected, layoutMode, pending.detectedSlots, pending.height, pending.width])

  const activeSlot = editableSlots[selectedSlotIndex] ?? editableSlots[0]

  const updateSelectedSlot = (patch: Partial<SlotRect>) => {
    setEditableSlots((prev) =>
      prev.map((slot, idx) =>
        idx === selectedSlotIndex ? { ...slot, ...patch } : slot,
      ),
    )
  }

  const handleSave = () => {
    const trimmedName = name.trim() || 'Custom Frame'
    const frame: FrameConfig = {
      id: `custom-${Date.now()}`,
      name: trimmedName,
      description: `Custom PNG frame (${editableSlots.length} ${editableSlots.length === 1 ? 'shot' : 'shots'}).`,
      slotCount: editableSlots.length,
      aspectRatioLabel: formatAspectRatioLabel(pending.width, pending.height),
      width: pending.width,
      height: pending.height,
      backgroundColor: 'transparent',
      jpgFallbackColor: '#FFFFFF',
      overlayImageUrl: pending.dataUrl,
      slots: editableSlots,
    }
    onConfirm(frame)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-frame-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div>
            <h2 id="custom-frame-title" className="text-base font-semibold text-stone-900">
              Configure Custom Frame
            </h2>
            <p className="text-xs text-stone-500">
              {pending.width}×{pending.height}px •{' '}
              {hasDetected
                ? `Auto-detected ${pending.detectedSlots.length} inner cutout${pending.detectedSlots.length === 1 ? '' : 's'}`
                : 'No inner cutouts detected — choose a layout or adjust slots'}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 sm:grid-cols-12">
          {/* Preview with slot overlay */}
          <div className="sm:col-span-7 flex items-center justify-center rounded-2xl bg-stone-100 p-4">
            <div
              className="relative overflow-hidden rounded-md shadow-md ring-1 ring-stone-900/10"
              style={{
                aspectRatio: `${pending.width} / ${pending.height}`,
                maxHeight: '48vh',
                width: pending.width >= pending.height ? '100%' : 'auto',
                height: pending.width < pending.height ? '48vh' : 'auto',
                backgroundImage:
                  'linear-gradient(45deg, #e7e5e4 25%, transparent 25%), linear-gradient(-45deg, #e7e5e4 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e7e5e4 75%), linear-gradient(-45deg, transparent 75%, #e7e5e4 75%)',
                backgroundSize: '16px 16px',
                backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
              }}
            >
              {/* Slot highlight boxes (click to select for adjustment) */}
              {editableSlots.map((slot, idx) => {
                const isSelected = idx === selectedSlotIndex
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSelectedSlotIndex(idx)
                      setShowAdjust(true)
                    }}
                    style={{
                      left: `${(slot.x / pending.width) * 100}%`,
                      top: `${(slot.y / pending.height) * 100}%`,
                      width: `${(slot.width / pending.width) * 100}%`,
                      height: `${(slot.height / pending.height) * 100}%`,
                    }}
                    className={[
                      'absolute z-20 flex items-center justify-center border-2 border-dashed transition-colors cursor-pointer',
                      isSelected
                        ? 'border-rose-600 bg-rose-500/20'
                        : 'border-rose-400/80 bg-rose-500/10 hover:bg-rose-500/15',
                    ].join(' ')}
                  >
                    <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white shadow-xs">
                      #{idx + 1}
                    </span>
                  </button>
                )
              })}

              {/* Frame PNG */}
              <img
                src={pending.dataUrl}
                alt="Custom frame preview"
                className="pointer-events-none relative z-10 h-full w-full object-contain"
              />
            </div>
          </div>

          {/* Settings */}
          <div className="sm:col-span-5 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="custom-frame-name"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Frame Name
                </label>
                <input
                  id="custom-frame-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="My Custom Frame"
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-stone-700">
                  Photo Slot Layout
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {hasDetected && (
                    <button
                      type="button"
                      onClick={() => setLayoutMode('auto')}
                      className={[
                        'col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer',
                        layoutMode === 'auto'
                          ? 'border-stone-900 bg-stone-900 text-white'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100',
                      ].join(' ')}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Auto ({pending.detectedSlots.length} cutouts)</span>
                    </button>
                  )}

                  {(['1', '2', '3', '4'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setLayoutMode(mode)}
                      className={[
                        'rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer',
                        layoutMode === mode
                          ? 'border-stone-900 bg-stone-900 text-white'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100',
                      ].join(' ')}
                    >
                      {mode} {mode === '1' ? 'Slot' : 'Slots'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fine-tune slot position & size */}
              {activeSlot && (
                <div className="rounded-xl border border-stone-200 bg-stone-50/80 p-3">
                  <button
                    type="button"
                    onClick={() => setShowAdjust((v) => !v)}
                    className="flex w-full items-center justify-between text-xs font-semibold text-stone-800 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-stone-500" />
                      <span>Adjust Slot #{selectedSlotIndex + 1}</span>
                    </span>
                    <span className="text-[11px] text-stone-500">
                      {showAdjust ? 'Hide' : 'Edit'}
                    </span>
                  </button>

                  {showAdjust && (
                    <div className="mt-3 space-y-2.5 text-[11px] text-stone-600">
                      <label className="block">
                        <div className="flex justify-between">
                          <span>X Position</span>
                          <span className="font-mono">{activeSlot.x}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0, pending.width - 20)}
                          value={activeSlot.x}
                          onChange={(e) =>
                            updateSelectedSlot({ x: Number(e.target.value) })
                          }
                          className="w-full accent-stone-900"
                        />
                      </label>

                      <label className="block">
                        <div className="flex justify-between">
                          <span>Y Position</span>
                          <span className="font-mono">{activeSlot.y}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0, pending.height - 20)}
                          value={activeSlot.y}
                          onChange={(e) =>
                            updateSelectedSlot({ y: Number(e.target.value) })
                          }
                          className="w-full accent-stone-900"
                        />
                      </label>

                      <label className="block">
                        <div className="flex justify-between">
                          <span>Width</span>
                          <span className="font-mono">{activeSlot.width}px</span>
                        </div>
                        <input
                          type="range"
                          min={20}
                          max={pending.width}
                          value={activeSlot.width}
                          onChange={(e) =>
                            updateSelectedSlot({ width: Number(e.target.value) })
                          }
                          className="w-full accent-stone-900"
                        />
                      </label>

                      <label className="block">
                        <div className="flex justify-between">
                          <span>Height</span>
                          <span className="font-mono">{activeSlot.height}px</span>
                        </div>
                        <input
                          type="range"
                          min={20}
                          max={pending.height}
                          value={activeSlot.height}
                          onChange={(e) =>
                            updateSelectedSlot({ height: Number(e.target.value) })
                          }
                          className="w-full accent-stone-900"
                        />
                      </label>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 rounded-xl border border-stone-200 px-3 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2.5 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Use Frame</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
