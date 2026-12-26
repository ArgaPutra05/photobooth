import { Camera, Check, Download, LayoutGrid } from 'lucide-react'
import type { StudioStep } from '../types/photobooth'

interface StepIndicatorProps {
  currentStep: StudioStep
  canAccessCamera: boolean
  canAccessExport: boolean
  onStepChange: (step: StudioStep) => void
}

const STEPS: { id: StudioStep; number: string; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'frame', number: '1', label: 'Frame', icon: LayoutGrid },
  { id: 'camera', number: '2', label: 'Camera', icon: Camera },
  { id: 'export', number: '3', label: 'Export', icon: Download },
]

export function StepIndicator({
  currentStep,
  canAccessCamera,
  canAccessExport,
  onStepChange,
}: StepIndicatorProps) {
  const currentIndex = STEPS.findIndex((s) => s.id === currentStep)

  return (
    <nav aria-label="Photobooth steps" className="flex items-center gap-1 sm:gap-2">
      {STEPS.map((step, index) => {
        const Icon = step.icon
        const isActive = step.id === currentStep
        const isCompleted = index < currentIndex
        const isDisabled =
          (step.id === 'camera' && !canAccessCamera) ||
          (step.id === 'export' && !canAccessExport)

        return (
          <div key={step.id} className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              disabled={isDisabled}
              onClick={() => onStepChange(step.id)}
              className={[
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs sm:text-sm font-medium transition-all',
                isActive
                  ? 'bg-stone-900 text-white shadow-sm'
                  : isCompleted
                    ? 'bg-stone-200/80 text-stone-800 hover:bg-stone-200'
                    : 'text-stone-500 hover:bg-stone-100 hover:text-stone-800',
                isDisabled ? 'opacity-40 cursor-not-allowed hover:bg-transparent' : 'cursor-pointer',
              ].join(' ')}
            >
              <span
                className={[
                  'inline-flex h-4 w-4 items-center justify-center rounded-full text-[11px] font-semibold',
                  isActive
                    ? 'bg-white/20 text-white'
                    : isCompleted
                      ? 'bg-stone-800 text-white'
                      : 'bg-stone-200 text-stone-700',
                ].join(' ')}
              >
                {isCompleted ? <Check className="h-2.5 w-2.5" /> : step.number}
              </span>
              <Icon className="hidden sm:block h-3.5 w-3.5 opacity-80" />
              <span>{step.label}</span>
            </button>

            {index < STEPS.length - 1 && (
              <span className="text-stone-300 select-none text-xs" aria-hidden="true">
                →
              </span>
            )}
          </div>
        )
      })}
    </nav>
  )
}
