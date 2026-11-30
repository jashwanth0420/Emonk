'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Clock, CheckCircle2, UserCheck, Edit3, X, Sparkles, ChevronDown, Check } from 'lucide-react'
import { markTutorAttendanceAction } from '@/app/(protected)/tutor/actions'
import { broadcastSessionEvent } from '@/components/realtime/LiveSessionProtocol'
import { soundEffects } from '@/lib/sound/soundEffects'

interface TutorSelfAttendanceProps {
  tutorAttendance: {
    id?: string
    attendance_date?: string
    check_in_time?: string
    check_out_time?: string | null
    availability_status?: string
    total_students_taken?: number
    notes?: string | null
  } | null
  tutorName: string
}

const TIME_PRESETS = [
  { label: '4:00 PM – 8:00 PM (Full 4h Shift)', start: '16:00', end: '20:00' },
  { label: '4:00 PM – 6:00 PM (First Half)', start: '16:00', end: '18:00' },
  { label: '6:00 PM – 8:00 PM (Second Half)', start: '18:00', end: '20:00' },
  { label: 'Custom Hours', start: '16:00', end: '20:00' }
]

const TIME_OPTIONS = [
  { value: '16:00', label: '04:00 PM' },
  { value: '16:30', label: '04:30 PM' },
  { value: '17:00', label: '05:00 PM' },
  { value: '17:30', label: '05:30 PM' },
  { value: '18:00', label: '06:00 PM' },
  { value: '18:30', label: '06:30 PM' },
  { value: '19:00', label: '07:00 PM' },
  { value: '19:30', label: '07:30 PM' },
  { value: '20:00', label: '08:00 PM' }
]

export function TutorSelfAttendanceCard({ tutorAttendance, tutorName }: TutorSelfAttendanceProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isEditing, setIsEditing] = useState(false)
  const [selectedPreset, setSelectedPreset] = useState(0)
  const [startTime, setStartTime] = useState('16:00')
  const [endTime, setEndTime] = useState('20:00')
  const [customNote, setCustomNote] = useState('')
  const [optimisticConfirmed, setOptimisticConfirmed] = useState(false)

  const isCheckedIn = Boolean(tutorAttendance?.check_in_time) || optimisticConfirmed
  const isCheckedOut = Boolean(tutorAttendance?.check_out_time)
  const status = tutorAttendance?.availability_status || (isCheckedIn ? 'available' : 'not_checked_in')
  const studentsTaken = tutorAttendance?.total_students_taken || 0

  const formatDisplayTime = (isoString?: string | null) => {
    if (!isoString) return ''
    try {
      return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } catch {
      return ''
    }
  }

  const handlePresetSelect = (index: number) => {
    soundEffects.playTap()
    setSelectedPreset(index)
    setStartTime(TIME_PRESETS[index].start)
    setEndTime(TIME_PRESETS[index].end)
  }

  const handleSaveAvailability = (e: React.FormEvent) => {
    e.preventDefault()
    soundEffects.playTap()
    setOptimisticConfirmed(true)
    setIsEditing(false)

    const formData = new FormData()
    formData.append('actionType', 'set_availability')
    formData.append('startTime', startTime)
    formData.append('endTime', endTime)
    if (customNote) {
      formData.append('notes', customNote)
    }

    startTransition(async () => {
      await markTutorAttendanceAction(formData)
      await broadcastSessionEvent('TUTOR_AVAILABILITY', {
        tutorName,
        timeSlot: `${startTime} - ${endTime}`
      })
      router.refresh()
    })
  }

  const handleAction = (actionType: 'check_in' | 'check_out' | 'toggle_status', newStatus?: string) => {
    soundEffects.playTap()
    const formData = new FormData()
    formData.append('actionType', actionType)
    if (newStatus) {
      formData.append('status', newStatus)
    }
    startTransition(async () => {
      await markTutorAttendanceAction(formData)
      router.refresh()
    })
  }

  return (
    <div className="bg-white rounded-[28px] p-5 sm:p-7 border border-black/[0.06] shadow-sm space-y-5 transition-all">
      {/* Top Status & Summary Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#111215] text-[#EBFD78] inline-flex items-center gap-1.5 shadow-sm">
              <Clock className="w-3.5 h-3.5 text-[#EBFD78]" />
              Class Window: 4:00 PM – 8:00 PM
            </span>

            {isCheckedIn && !isCheckedOut && (
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 ${
                status === 'available'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                <span className={`w-2 h-2 rounded-full ${status === 'available' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                {status === 'available' ? 'On Duty & Available' : 'Busy Mentoring'}
              </span>
            )}

            {isCheckedOut && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700">
                Shift Concluded
              </span>
            )}

            {!isCheckedIn && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200">
                Select Your Available Time Below
              </span>
            )}
          </div>

          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#111315]">
              Tutor Daily Presence & Lab Availability
            </h2>
            <p className="text-xs text-[#737780] mt-0.5">
              {isCheckedIn ? (
                <>
                  Logged in as <strong className="text-[#111315]">{tutorName}</strong> &bull;{' '}
                  {tutorAttendance?.notes ? (
                    <strong className="text-[#111315]">{tutorAttendance.notes}</strong>
                  ) : (
                    <>
                      Checked in at <strong className="text-[#111315]">{formatDisplayTime(tutorAttendance?.check_in_time)}</strong>
                    </>
                  )}
                  {isCheckedOut && ` &bull; Clocked out at ${formatDisplayTime(tutorAttendance?.check_out_time)}`}
                </>
              ) : (
                'Manually select the hours you are available between 4:00 PM and 8:00 PM so students can be routed to you.'
              )}
            </p>
          </div>
        </div>

        {/* Existing Quick Controls when already checked in */}
        {isCheckedIn && !isEditing && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => setIsEditing(true)}
              className="px-3.5 py-2 rounded-full bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-[#111315] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Time Slot
            </button>

            {!isCheckedOut && (
              <>
                <button
                  onClick={() => handleAction('toggle_status', status === 'available' ? 'busy_mentoring' : 'available')}
                  disabled={isPending}
                  className={`px-4 py-2 rounded-full font-semibold text-xs transition-all border cursor-pointer ${
                    status === 'available'
                      ? 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                      : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  {status === 'available' ? 'Set as Busy' : 'Set as Available'}
                </button>

                <button
                  onClick={() => handleAction('check_out')}
                  disabled={isPending}
                  className="px-4 py-2 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 font-semibold text-xs transition-all cursor-pointer"
                >
                  Clock Out
                </button>
              </>
            )}

            {isCheckedOut && (
              <button
                onClick={() => setIsEditing(true)}
                className="px-4 py-2 rounded-full bg-[#111215] text-[#EBFD78] hover:bg-black font-semibold text-xs transition-all cursor-pointer"
              >
                Re-open Availability
              </button>
            )}
          </div>
        )}
      </div>

      {/* Manual Time Selection Panel (Shown when not checked in OR when clicking "Edit Time Slot") */}
      {(!isCheckedIn || isEditing) && (
        <form
          onSubmit={handleSaveAvailability}
          className="p-4 sm:p-5 rounded-2xl bg-[#F9FAFB] border border-black/[0.06] space-y-4 animate-in fade-in duration-150"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#111315] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              Choose Your Available Hours for Today
            </span>
            {isEditing && (
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-xs text-[#737780] hover:text-[#111315] flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
            )}
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap gap-2">
            {TIME_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handlePresetSelect(idx)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  selectedPreset === idx
                    ? 'bg-[#111215] text-[#EBFD78] shadow-sm'
                    : 'bg-white text-[#737780] border border-black/[0.06] hover:text-[#111315]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Dropdown Time Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#737780]">Available From</label>
              <select
                value={startTime}
                onChange={e => {
                  setStartTime(e.target.value)
                  setSelectedPreset(3) // switch to custom
                }}
                className="w-full text-xs p-2.5 rounded-xl bg-white border border-black/[0.08] text-[#111315] focus:outline-none focus:ring-2 focus:ring-black cursor-pointer"
              >
                {TIME_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#737780]">Available Until</label>
              <select
                value={endTime}
                onChange={e => {
                  setEndTime(e.target.value)
                  setSelectedPreset(3) // switch to custom
                }}
                className="w-full text-xs p-2.5 rounded-xl bg-white border border-black/[0.08] text-[#111315] focus:outline-none focus:ring-2 focus:ring-black cursor-pointer"
              >
                {TIME_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#737780]">Lab Room / Note (Optional)</label>
              <input
                type="text"
                value={customNote}
                onChange={e => setCustomNote(e.target.value)}
                placeholder="e.g. Lab 3 / Remote"
                className="w-full text-xs p-2.5 rounded-xl bg-white border border-black/[0.08] text-[#111315] focus:outline-none focus:ring-2 focus:ring-black"
              />
            </div>
          </div>

          {/* Submit Action */}
          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2.5 rounded-full bg-[#111215] text-[#EBFD78] hover:bg-black font-bold text-xs transition-all shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <UserCheck className="w-4 h-4 text-[#EBFD78]" />
              {isPending ? 'Saving...' : 'Confirm Availability & Mark Attendance'}
            </button>
          </div>
        </form>
      )}

      {/* Stats Counter Bar when checked in */}
      {isCheckedIn && (
        <div className="flex flex-wrap items-center gap-6 pt-1 text-xs border-t border-black/[0.04]">
          <span className="text-[#737780]">
            Students Mentored Today: <strong className="text-[#111315] text-sm">{studentsTaken}</strong>
          </span>
          <span className="text-[#737780]">
            Session Scheduled: <strong className="text-[#111315]">{tutorAttendance?.notes || '4:00 PM – 8:00 PM'}</strong>
          </span>
        </div>
      )}
    </div>
  )
}
