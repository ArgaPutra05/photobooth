import { useCallback, useMemo, useState } from 'react'
import { Aperture } from 'lucide-react'
import { CameraStudio } from './components/CameraStudio'
import { ExportPanel } from './components/ExportPanel'
import { FrameSelector } from './components/FrameSelector'
import { StepIndicator } from './components/StepIndicator'
import { ALL_FRAMES } from './data/frames'
import type { CapturedPhoto, FrameConfig, StudioStep } from './types/photobooth'

export function App() {
  const [step, setStep] = useState<StudioStep>('frame')
  const [customFrames, setCustomFrames] = useState<FrameConfig[]>([])
  const [selectedFrame, setSelectedFrame] = useState<FrameConfig>(ALL_FRAMES[0])
  const [photos, setPhotos] = useState<(CapturedPhoto | null)[]>(() =>
    Array(ALL_FRAMES[0].slotCount).fill(null),
  )

  const frames = useMemo(
    () => [...ALL_FRAMES, ...customFrames],
    [customFrames],
  )

  const handleSelectFrame = useCallback((frame: FrameConfig) => {
    setSelectedFrame(frame)
    setPhotos((prev) =>
      Array.from({ length: frame.slotCount }, (_, i) => prev[i] ?? null),
    )
    setStep('camera')
  }, [])

  const handleAddCustomFrame = useCallback(
    (frame: FrameConfig) => {
      setCustomFrames((prev) => [...prev, frame])
      handleSelectFrame(frame)
    },
    [handleSelectFrame],
  )

  const handleDeleteCustomFrame = useCallback(
    (frameId: string) => {
      setCustomFrames((prev) => prev.filter((f) => f.id !== frameId))
      if (selectedFrame.id === frameId) {
        setSelectedFrame(ALL_FRAMES[0])
        setPhotos(Array(ALL_FRAMES[0].slotCount).fill(null))
      }
    },
    [selectedFrame.id],
  )

  const handleUpdatePhoto = useCallback(
    (slotIndex: number, photo: CapturedPhoto | null) => {
      setPhotos((prev) => {
        const next = [...prev]
        next[slotIndex] = photo
        return next
      })
    },
    [],
  )

  const handleClearAll = useCallback(() => {
    setPhotos(Array(selectedFrame.slotCount).fill(null))
  }, [selectedFrame.slotCount])

  const hasAnyPhoto = photos.some(Boolean)

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-stone-900">
      {/* Sticky Minimal Studio Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF9F6]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setStep('frame')}
            className="inline-flex items-center gap-2 text-left cursor-pointer"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-stone-900 text-white shadow-2xs">
              <Aperture className="h-4 w-4" />
            </span>
            <span className="text-base font-semibold tracking-tight text-stone-900">
              FrameBooth
            </span>
          </button>

          <StepIndicator
            currentStep={step}
            canAccessCamera={Boolean(selectedFrame)}
            canAccessExport={hasAnyPhoto}
            onStepChange={setStep}
          />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {step === 'frame' && (
          <FrameSelector
            frames={frames}
            selectedFrameId={selectedFrame.id}
            onSelectFrame={handleSelectFrame}
            onAddCustomFrame={handleAddCustomFrame}
            onDeleteCustomFrame={handleDeleteCustomFrame}
          />
        )}

        {step === 'camera' && (
          <CameraStudio
            frame={selectedFrame}
            photos={photos}
            onUpdatePhoto={handleUpdatePhoto}
            onClearAll={handleClearAll}
            onBackToFrames={() => setStep('frame')}
            onProceedToExport={() => setStep('export')}
          />
        )}

        {step === 'export' && (
          <ExportPanel
            frame={selectedFrame}
            photos={photos}
            onBackToCamera={() => setStep('camera')}
            onStartOver={() => setStep('frame')}
          />
        )}
      </main>
    </div>
  )
}

export default App
