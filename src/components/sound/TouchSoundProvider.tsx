'use client'

import React, { useEffect, useState } from 'react'
import { soundManager } from '@/lib/sound/soundEffects'
import { Volume2, VolumeX } from 'lucide-react'

export function TouchSoundProvider({ children }: { children: React.ReactNode }) {
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    setSoundEnabled(soundManager.isEnabled())

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      if (!target) return

      // Skip elements that explicitly opt out
      if (target.closest('[data-no-sound]')) return

      // Check if clicked element or parent is an interactive control
      const interactive = target.closest<HTMLElement>(
        'button, a, [role="button"], input[type="submit"], input[type="button"], input[type="checkbox"], input[type="radio"], select, .cursor-pointer, [data-sound]'
      )

      if (!interactive) return

      // Skip disabled buttons or inputs
      if (
        (interactive as HTMLButtonElement).disabled ||
        interactive.getAttribute('aria-disabled') === 'true'
      ) {
        return
      }

      // Check element type for sound variation
      if (interactive instanceof HTMLInputElement && (interactive.type === 'checkbox' || interactive.type === 'radio')) {
        soundManager.playToggle(!interactive.checked)
        return
      }

      const explicitSound = interactive.getAttribute('data-sound')
      if (explicitSound === 'success') {
        soundManager.playSuccess()
        return
      }

      // Check text or attributes for success actions (e.g. "Grant Attendance", "Check In", "Approved")
      const textContent = (interactive.textContent || '').toLowerCase()
      if (
        textContent.includes('grant attendance') ||
        textContent.includes('approve') ||
        textContent.includes('save new password')
      ) {
        soundManager.playSuccess()
      } else {
        soundManager.playTap()
      }
    }

    // Passive listener for instantaneous 0ms audio feedback without blocking event loop
    window.addEventListener('pointerdown', handlePointerDown, { passive: true, capture: true })

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, { capture: true })
    }
  }, [])

  const handleToggleSound = () => {
    const nextState = soundManager.toggle()
    setSoundEnabled(nextState)
  }

  return (
    <>
      {children}

      {/* Minimal Floating Touch Sound Toggle Pill */}
      {mounted && (
        <button
          type="button"
          onClick={handleToggleSound}
          className={`fixed bottom-4 right-4 z-40 p-2 sm:px-3 sm:py-2 rounded-full border shadow-sm backdrop-blur-md transition-all flex items-center gap-1.5 cursor-pointer group ${
            soundEnabled
              ? 'bg-white/90 text-[#111315] border-black/[0.08] hover:bg-white hover:shadow'
              : 'bg-white/70 text-gray-400 border-black/[0.05] hover:bg-white/90'
          }`}
          title={soundEnabled ? 'Touch sound active (Click to mute)' : 'Touch sound muted (Click to enable)'}
          aria-label={soundEnabled ? 'Mute touch feedback sound' : 'Enable touch feedback sound'}
          data-no-sound="true"
        >
          {soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5 text-[#111315] shrink-0" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-gray-400 shrink-0" />
          )}
          <span className="text-[10px] font-semibold hidden sm:inline text-[#737780] group-hover:text-[#111315] select-none">
            {soundEnabled ? 'Audio On' : 'Muted'}
          </span>
        </button>
      )}
    </>
  )
}
