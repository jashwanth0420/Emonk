// src/lib/sound/soundEffects.ts
// Minimalist, organic procedural audio synthesis for touch/interaction responses using Web Audio API

class SoundManager {
  private ctx: AudioContext | null = null
  private enabled: boolean = true
  private lastPlayTime: number = 0

  constructor() {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('emonk_sound_effects')
      // Default to enabled (minimal & subtle)
      this.enabled = stored !== null ? stored === 'true' : true
    }
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (AudioCtx) {
        this.ctx = new AudioCtx()
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  public isEnabled(): boolean {
    return this.enabled
  }

  public toggle(): boolean {
    this.enabled = !this.enabled
    if (typeof window !== 'undefined') {
      localStorage.setItem('emonk_sound_effects', String(this.enabled))
    }
    if (this.enabled) {
      this.playTap()
    }
    return this.enabled
  }

  public setEnabled(val: boolean) {
    this.enabled = val
    if (typeof window !== 'undefined') {
      localStorage.setItem('emonk_sound_effects', String(this.enabled))
    }
  }

  /**
   * Minimal, warm tactile micro-tap (satisfying acoustic click)
   * Frequency: 580Hz drops to 120Hz over 22ms with smooth lowpass filter
   */
  public playTap() {
    if (!this.enabled) return
    const nowMs = Date.now()
    if (nowMs - this.lastPlayTime < 35) return // Throttle
    this.lastPlayTime = nowMs

    try {
      const ctx = this.getAudioContext()
      if (!ctx) return

      const t = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const filter = ctx.createBiquadFilter()

      // Warm low-pass filter to eliminate harsh click transients
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(1200, t)
      filter.frequency.exponentialRampToValueAtTime(280, t + 0.025)

      // Pitch glide for tactile punch
      osc.type = 'sine'
      osc.frequency.setValueAtTime(580, t)
      osc.frequency.exponentialRampToValueAtTime(130, t + 0.02)

      // Smooth, ultra-short envelope (28ms total)
      gain.gain.setValueAtTime(0.055, t)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.028)

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)

      osc.start(t)
      osc.stop(t + 0.03)
    } catch {
      // Audio playback fails gracefully if browser policy blocks
    }
  }

  /**
   * Subtle soft toggle click for checkboxes, switches, and radio buttons
   */
  public playToggle(checked?: boolean) {
    if (!this.enabled) return
    const nowMs = Date.now()
    if (nowMs - this.lastPlayTime < 35) return
    this.lastPlayTime = nowMs

    try {
      const ctx = this.getAudioContext()
      if (!ctx) return

      const t = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      const startFreq = checked ? 380 : 520
      const endFreq = checked ? 660 : 340
      osc.frequency.setValueAtTime(startFreq, t)
      osc.frequency.exponentialRampToValueAtTime(endFreq, t + 0.03)

      gain.gain.setValueAtTime(0.04, t)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(t)
      osc.stop(t + 0.04)
    } catch {}
  }

  /**
   * Gentle two-tone harmonic chime for successful actions (e.g. approve, submit, grant attendance)
   */
  public playSuccess() {
    if (!this.enabled) return
    try {
      const ctx = this.getAudioContext()
      if (!ctx) return

      const t = ctx.currentTime
      // Soft ascending notes: D5 (587Hz) -> A5 (880Hz)
      const notes = [587.33, 880]
      notes.forEach((freq, idx) => {
        const noteTime = t + idx * 0.055
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()

        osc.type = 'triangle'
        osc.frequency.setValueAtTime(freq, noteTime)

        gain.gain.setValueAtTime(0.04, noteTime)
        gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 0.08)

        osc.connect(gain)
        gain.connect(ctx.destination)

        osc.start(noteTime)
        osc.stop(noteTime + 0.09)
      })
    } catch {}
  }

  /**
   * Gentle notification chime
   */
  public playChime() {
    this.playSuccess()
  }

  /**
   * Subtle low double-tap for error/warning
   */
  public playError() {
    if (!this.enabled) return
    try {
      const ctx = this.getAudioContext()
      if (!ctx) return
      const t = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(220, t)
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.05)
      gain.gain.setValueAtTime(0.04, t)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.07)
    } catch {}
  }
}

export const soundManager = new SoundManager()
export const soundEffects = soundManager
