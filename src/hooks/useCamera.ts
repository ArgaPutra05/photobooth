import { useCallback, useEffect, useRef, useState } from 'react'
import type { CapturedPhoto, FacingMode } from '../types/photobooth'

export type CameraStatus = 'idle' | 'starting' | 'ready' | 'error'

export type CameraErrorKind = 'permission' | 'not-found' | 'insecure' | 'unknown' | null

interface UseCameraOptions {
  enabled: boolean
}

export function useCamera({ enabled }: UseCameraOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [facingMode, setFacingMode] = useState<FacingMode>('user')
  const [isMirrored, setIsMirrored] = useState<boolean>(true)
  const [status, setStatus] = useState<CameraStatus>('idle')
  const [errorKind, setErrorKind] = useState<CameraErrorKind>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  const startCamera = useCallback(
    async (requestedFacing: FacingMode = facingMode) => {
      stopCamera()
      setErrorKind(null)
      setErrorMessage(null)

      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setStatus('error')
        setErrorKind('insecure')
        setErrorMessage(
          'Camera access requires HTTPS or localhost. You can still upload photos from your device below.',
        )
        return
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('error')
        setErrorKind('not-found')
        setErrorMessage(
          'Your browser does not support live camera access. Use Upload Photo(s) instead.',
        )
        return
      }

      setStatus('starting')

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: requestedFacing },
            width: { ideal: 1920 },
            height: { ideal: 1440 },
          },
          audio: false,
        })

        streamRef.current = stream

        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }

        setStatus('ready')
      } catch (err) {
        const name = err instanceof DOMException ? err.name : ''
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorKind('permission')
          setErrorMessage(
            'Camera permission was denied. Allow camera access in your browser settings or upload photos below.',
          )
        } else if (
          name === 'NotFoundError' ||
          name === 'DevicesNotFoundError' ||
          name === 'OverconstrainedError'
        ) {
          setErrorKind('not-found')
          setErrorMessage(
            'No camera was detected on this device. You can upload photos from your library instead.',
          )
        } else {
          setErrorKind('unknown')
          setErrorMessage(
            'Could not start the camera (it may be in use by another app). Try again or upload photos.',
          )
        }
        setStatus('error')
      }
    },
    [facingMode, stopCamera],
  )

  useEffect(() => {
    if (enabled) {
      void startCamera(facingMode)
    } else {
      stopCamera()
      setStatus('idle')
    }

    return () => {
      stopCamera()
    }
  }, [enabled, facingMode, startCamera, stopCamera])

  const switchCamera = useCallback(() => {
    setFacingMode((prev) => {
      const next: FacingMode = prev === 'user' ? 'environment' : 'user'
      setIsMirrored(next === 'user')
      return next
    })
  }, [])

  const toggleMirror = useCallback(() => {
    setIsMirrored((prev) => !prev)
  }, [])

  const capturePhoto = useCallback((): CapturedPhoto | null => {
    const video = videoRef.current
    if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      return null
    }

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    if (isMirrored) {
      ctx.translate(canvas.width, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    return {
      dataUrl: canvas.toDataURL('image/png'),
      width: canvas.width,
      height: canvas.height,
    }
  }, [isMirrored])

  return {
    videoRef,
    facingMode,
    isMirrored,
    status,
    errorKind,
    errorMessage,
    startCamera,
    stopCamera,
    switchCamera,
    toggleMirror,
    capturePhoto,
  }
}
