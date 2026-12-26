import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  FlipHorizontal2,
  RefreshCw,
  RotateCcw,
  SwitchCamera,
  Timer,
  Trash2,
  Upload,
} from 'lucide-react'
import { useCamera } from '../hooks/useCamera'
import type {
  CapturedPhoto,
  CountdownOption,
  FrameConfig,
} from '../types/photobooth'

interface CameraStudioProps {
  frame: FrameConfig
  photos: (CapturedPhoto | null)[]
  onUpdatePhoto: (slotIndex: number, photo: CapturedPhoto | null) => void
  onClearAll: () => void
  onBackToFrames: () => void
  onProceedToExport: () => void
}

const COUNTDOWN_OPTIONS: CountdownOption[] = [0, 3, 5]

function readFileAsPhoto(file: File): Promise<CapturedPhoto> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      const img = new Image()
      img.onload = () => {
        resolve({
          dataUrl,
          width: img.naturalWidth,
          height: img.naturalHeight,
        })
      }
      img.onerror = () => reject(new Error('Invalid image file'))
      img.src = dataUrl
    }
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsDataURL(file)
  })
}

export function CameraStudio({
  frame,
  photos,
  onUpdatePhoto,
  onClearAll,
  onBackToFrames,
  onProceedToExport,
}: CameraStudioProps) {
  const {
    videoRef,
    facingMode,
    isMirrored,
    status,
    errorMessage,
    startCamera,
    switchCamera,
    toggleMirror,
    capturePhoto,
  } = useCamera({ enabled: true })

  const [activeSlot, setActiveSlot] = useState<number>(() => {
    const firstEmpty = photos.findIndex((p) => p === null)
    return firstEmpty >= 0 ? firstEmpty : 0
  })
  const [countdownSetting, setCountdownSetting] = useState<CountdownOption>(3)
  const [countdownRemaining, setCountdownRemaining] = useState<number | null>(null)
  const [flashKey, setFlashKey] = useState<number>(0)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const countdownTimerRef = useRef<number | null>(null)

  const filledCount = photos.filter(Boolean).length
  const allFilled = filledCount === frame.slotCount
  const currentSlotRect = frame.slots[activeSlot] ?? frame.slots[0]
  const slotAspect = currentSlotRect.width / currentSlotRect.height

  // Keep activeSlot within bounds if frame changes
  useEffect(() => {
    if (activeSlot >= frame.slotCount) {
      setActiveSlot(0)
    }
  }, [activeSlot, frame.slotCount])

  // Clear countdown timer on unmount
  useEffect(() => {
    return () => {
      if (countdownTimerRef.current !== null) {
        window.clearInterval(countdownTimerRef.current)
      }
    }
  }, [])

  const advanceToNextEmptySlot = useCallback(
    (justFilledIndex: number, updatedPhotos: (CapturedPhoto | null)[]) => {
      // Search forward from justFilledIndex, then wrap around
      for (let offset = 1; offset <= frame.slotCount; offset++) {
        const candidate = (justFilledIndex + offset) % frame.slotCount
        if (!updatedPhotos[candidate]) {
          setActiveSlot(candidate)
          return
        }
      }
      // All slots filled: stay on last or move to next sequentially
      setActiveSlot((justFilledIndex + 1) % frame.slotCount)
    },
    [frame.slotCount],
  )

  const executeCapture = useCallback(() => {
    const captured = capturePhoto()
    if (!captured) return

    setFlashKey((k) => k + 1)
    onUpdatePhoto(activeSlot, captured)

    const nextSnapshot = [...photos]
    nextSnapshot[activeSlot] = captured
    advanceToNextEmptySlot(activeSlot, nextSnapshot)
  }, [activeSlot, advanceToNextEmptySlot, capturePhoto, onUpdatePhoto, photos])

  const triggerCapture = useCallback(() => {
    if (status !== 'ready' || countdownRemaining !== null) return

    if (countdownSetting === 0) {
      executeCapture()
      return
    }

    let remaining = countdownSetting
    setCountdownRemaining(remaining)

    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1
      if (remaining <= 0) {
        if (countdownTimerRef.current !== null) {
          window.clearInterval(countdownTimerRef.current)
          countdownTimerRef.current = null
        }
        setCountdownRemaining(null)
        executeCapture()
      } else {
        setCountdownRemaining(remaining)
      }
    }, 1000)
  }, [countdownRemaining, countdownSetting, executeCapture, status])

  // Spacebar shortcut for capture
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      e.preventDefault()
      triggerCapture()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [triggerCapture])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (files.length === 0) return

    const nextSnapshot = [...photos]
    let targetSlot = activeSlot

    for (const file of files) {
      try {
        const photo = await readFileAsPhoto(file)
        onUpdatePhoto(targetSlot, photo)
        nextSnapshot[targetSlot] = photo

        // Find next empty slot or increment
        const nextEmpty = nextSnapshot.findIndex((p, idx) => idx > targetSlot && p === null)
        if (nextEmpty !== -1) {
          targetSlot = nextEmpty
        } else {
          const anyEmpty = nextSnapshot.findIndex((p) => p === null)
          targetSlot = anyEmpty !== -1 ? anyEmpty : (targetSlot + 1) % frame.slotCount
        }
      } catch {
        // Ignore unreadable files
      }
    }

    setActiveSlot(targetSlot)
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Studio Sub-header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToFrames}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Frames</span>
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-semibold text-stone-900">
              {frame.name}
            </h1>
            <p className="text-xs text-stone-500">
              Slot {activeSlot + 1} of {frame.slotCount} active • {filledCount}/{frame.slotCount} captured
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {filledCount > 0 && (
            <button
              type="button"
              onClick={() => {
                onClearAll()
                setActiveSlot(0)
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All</span>
            </button>
          )}

          <button
            type="button"
            disabled={filledCount === 0}
            onClick={onProceedToExport}
            className={[
              'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-all',
              filledCount > 0
                ? 'bg-stone-900 text-white shadow-sm hover:bg-stone-800 cursor-pointer'
                : 'bg-stone-200 text-stone-400 cursor-not-allowed',
            ].join(' ')}
          >
            <span>{allFilled ? 'Preview & Export' : `Continue (${filledCount}/${frame.slotCount})`}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left/Center: Live Viewfinder + Controls */}
        <div className="lg:col-span-8 flex flex-col items-center rounded-3xl border border-stone-200/90 bg-white p-4 sm:p-6 shadow-xs">
          {/* Viewfinder matched to active slot aspect ratio */}
          <div className="relative flex w-full items-center justify-center overflow-hidden rounded-2xl bg-stone-950 min-h-[280px] sm:min-h-[380px] max-h-[60vh]">
            <div
              className="relative w-full max-h-[60vh] overflow-hidden bg-stone-900"
              style={{
                aspectRatio: `${slotAspect}`,
                maxWidth: slotAspect < 1 ? `calc(60vh * ${slotAspect})` : '100%',
              }}
            >
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className={[
                  'h-full w-full object-cover transition-transform duration-200',
                  isMirrored ? '-scale-x-100' : 'scale-x-100',
                  status === 'ready' ? 'opacity-100' : 'opacity-0',
                ].join(' ')}
              />

              {/* Subtle framing guide */}
              {status === 'ready' && (
                <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/15">
                  <div className="absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                    Slot {activeSlot + 1} • {facingMode === 'user' ? 'Front' : 'Back'}
                    {isMirrored ? ' • Mirrored' : ''}
                  </div>
                </div>
              )}

              {/* Countdown overlay */}
              {countdownRemaining !== null && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/25 backdrop-blur-[1px]">
                  <span className="text-7xl sm:text-8xl font-bold tracking-tight text-white drop-shadow-lg tabular-nums">
                    {countdownRemaining}
                  </span>
                </div>
              )}

              {/* Screen flash feedback */}
              {flashKey > 0 && (
                <div
                  key={flashKey}
                  className="pointer-events-none absolute inset-0 bg-white animate-camera-flash"
                />
              )}

              {/* Starting state */}
              {status === 'starting' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-stone-300">
                  <RefreshCw className="h-6 w-6 animate-spin" />
                  <p className="text-sm font-medium">Starting camera…</p>
                </div>
              )}

              {/* Error / Fallback state */}
              {status === 'error' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-stone-900/95 p-6 text-center text-white">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/20 text-amber-300">
                    <AlertCircle className="h-5 w-5" />
                  </div>
                  <div className="max-w-sm space-y-1.5">
                    <h2 className="text-base font-semibold">Camera unavailable</h2>
                    <p className="text-xs leading-relaxed text-stone-300">
                      {errorMessage}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void startCamera(facingMode)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-medium text-white hover:bg-white/25 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Retry Camera</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Photo(s)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Camera Controls Bar */}
          <div className="mt-5 flex w-full flex-wrap items-center justify-between gap-3">
            {/* Left controls: Timer + Camera Switch + Mirror */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-full border border-stone-200 bg-stone-50 p-0.5">
                <span className="inline-flex items-center gap-1 pl-2.5 pr-1.5 text-xs font-medium text-stone-500">
                  <Timer className="h-3.5 w-3.5" />
                </span>
                {COUNTDOWN_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setCountdownSetting(opt)}
                    className={[
                      'rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                      countdownSetting === opt
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900',
                    ].join(' ')}
                  >
                    {opt === 0 ? 'Off' : `${opt}s`}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={switchCamera}
                title="Switch front/back camera"
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <SwitchCamera className="h-3.5 w-3.5" />
                <span>{facingMode === 'user' ? 'Front' : 'Back'}</span>
              </button>

              <button
                type="button"
                onClick={toggleMirror}
                title="Toggle mirror preview"
                className={[
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  isMirrored
                    ? 'border-stone-900 bg-stone-900 text-white'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100',
                ].join(' ')}
              >
                <FlipHorizontal2 className="h-3.5 w-3.5" />
                <span>Mirror</span>
              </button>
            </div>

            {/* Center/Right: Shutter + Upload Fallback */}
            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload</span>
              </button>

              <button
                type="button"
                disabled={status !== 'ready' || countdownRemaining !== null}
                onClick={triggerCapture}
                aria-label="Capture photo (Space)"
                className={[
                  'inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold shadow-sm transition-all',
                  status === 'ready' && countdownRemaining === null
                    ? 'bg-rose-600 text-white hover:bg-rose-700 active:scale-95 cursor-pointer'
                    : 'bg-stone-200 text-stone-400 cursor-not-allowed',
                ].join(' ')}
              >
                <Camera className="h-4 w-4" />
                <span>
                  {countdownRemaining !== null
                    ? `Capturing (${countdownRemaining})`
                    : 'Capture'}
                </span>
                <kbd className="hidden sm:inline-block rounded bg-white/20 px-1.5 py-0.5 font-mono text-[10px] font-medium">
                  Space
                </kbd>
              </button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple={frame.slotCount > 1}
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>

        {/* Right: Captured Slots Tray */}
        <aside className="lg:col-span-4 rounded-3xl border border-stone-200/90 bg-white p-4 sm:p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-stone-900">
              Frame Slots ({filledCount}/{frame.slotCount})
            </h2>
            <span className="text-[11px] font-medium text-stone-500">
              Tap slot to target
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
            {frame.slots.map((slot, idx) => {
              const photo = photos[idx]
              const isTargeted = idx === activeSlot

              return (
                <div
                  key={idx}
                  onClick={() => setActiveSlot(idx)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setActiveSlot(idx)
                    }
                  }}
                  className={[
                    'group relative flex flex-col overflow-hidden rounded-xl border p-1.5 transition-all cursor-pointer',
                    isTargeted
                      ? 'border-stone-900 ring-2 ring-stone-900/15 bg-stone-50'
                      : 'border-stone-200 hover:border-stone-400 bg-white',
                  ].join(' ')}
                >
                  <div
                    className="relative w-full overflow-hidden rounded-lg bg-stone-100"
                    style={{ aspectRatio: `${slot.width / slot.height}` }}
                  >
                    {photo ? (
                      <img
                        src={photo.dataUrl}
                        alt={`Slot ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-stone-400">
                        <span className="text-xs font-semibold">#{idx + 1}</span>
                        <span className="text-[10px]">
                          {isTargeted ? 'Ready' : 'Empty'}
                        </span>
                      </div>
                    )}

                    <span
                      className={[
                        'absolute left-1.5 top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-semibold',
                        isTargeted
                          ? 'bg-stone-900 text-white'
                          : 'bg-black/50 text-white',
                      ].join(' ')}
                    >
                      {idx + 1}
                    </span>
                  </div>

                  {photo && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onUpdatePhoto(idx, null)
                        setActiveSlot(idx)
                      }}
                      className="mt-1.5 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-stone-100 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-200 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Retake</span>
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </aside>
      </div>
    </section>
  )
}
