'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { soundEffects } from '@/lib/sound/soundEffects'
import { Radio, Wifi, Bell, CheckCircle2, UserCheck } from 'lucide-react'

export interface RealtimeEventPayload {
  studentId?: string
  studentName?: string
  tutorId?: string
  tutorName?: string
  attendanceId?: string
  taskInstructions?: string
  status?: string
  timeSlot?: string
}

const CHANNEL_NAME = 'emonk-mentoring-live'

/**
 * Global helper to broadcast mentoring and session events across all connected users
 */
export async function broadcastSessionEvent(
  eventType: 'TASK_ASSIGNED' | 'TASK_SUBMITTED' | 'ATTENDANCE_GRANTED' | 'TUTOR_AVAILABILITY' | 'STUDENT_PRESENCE',
  payload: RealtimeEventPayload
) {
  if (typeof window === 'undefined') return
  try {
    const supabase = createClient()
    const channel = supabase.channel(CHANNEL_NAME)
    await channel.send({
      type: 'broadcast',
      event: eventType,
      payload
    })
  } catch (err) {
    console.warn('Realtime broadcast error:', err)
  }
}

interface LiveSessionProtocolProps {
  currentUserId?: string
  currentUserRole?: string
}

export function LiveSessionProtocol({ currentUserId, currentUserRole }: LiveSessionProtocolProps) {
  const router = useRouter()
  const [notification, setNotification] = useState<{ title: string; message: string; type: string } | null>(null)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase.channel(CHANNEL_NAME, {
      config: { broadcast: { self: false } }
    })

    // 1. Listen for peer-to-peer broadcast events
    channel
      .on('broadcast', { event: 'TASK_ASSIGNED' }, (event) => {
        const data = event.payload as RealtimeEventPayload
        if (currentUserId && data.studentId === currentUserId) {
          soundEffects.playChime()
          setNotification({
            title: 'New Task Assigned!',
            message: `${data.tutorName || 'Your Mentor'} assigned you study topics & task instructions.`,
            type: 'assigned'
          })
        }
        // Always refresh server components to update roster/dashboard
        router.refresh()
      })
      .on('broadcast', { event: 'TASK_SUBMITTED' }, (event) => {
        const data = event.payload as RealtimeEventPayload
        if (currentUserRole === 'tutor' || currentUserRole === 'admin' || currentUserRole === 'super_admin') {
          soundEffects.playTap()
          setNotification({
            title: 'Task Submission Received',
            message: `${data.studentName || 'A student'} submitted their work for review.`,
            type: 'submitted'
          })
        }
        router.refresh()
      })
      .on('broadcast', { event: 'ATTENDANCE_GRANTED' }, (event) => {
        const data = event.payload as RealtimeEventPayload
        if (currentUserId && data.studentId === currentUserId) {
          soundEffects.playSuccess()
          setNotification({
            title: 'Attendance Granted! 🎉',
            message: 'Your mentor verified your work and granted your attendance credit.',
            type: 'granted'
          })
        }
        router.refresh()
      })
      .on('broadcast', { event: 'TUTOR_AVAILABILITY' }, (event) => {
        const data = event.payload as RealtimeEventPayload
        if (currentUserRole === 'admin' || currentUserRole === 'super_admin' || currentUserRole === 'tutor') {
          setNotification({
            title: 'Tutor Check-In',
            message: `${data.tutorName || 'Tutor'} is available today: ${data.timeSlot || '4-8 PM'}`,
            type: 'tutor'
          })
        }
        router.refresh()
      })
      .on('broadcast', { event: 'STUDENT_PRESENCE' }, () => {
        // Subtle refresh for online roster
        router.refresh()
      })

    // 2. Listen for Postgres changes on attendance & profiles tables
    channel
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, () => {
        router.refresh()
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, () => {
        router.refresh()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tutor_attendance' }, () => {
        router.refresh()
      })

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        setIsConnected(true)
      } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
        setIsConnected(false)
      }
    })

    // 3. Fallback active tab polling pulse (every 8 seconds when document is visible)
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        router.refresh()
      }
    }, 8000)

    return () => {
      clearInterval(interval)
      supabase.removeChannel(channel)
    }
  }, [currentUserId, currentUserRole, router])

  // Auto-dismiss in-app notification after 6 seconds
  useEffect(() => {
    if (!notification) return
    const timer = setTimeout(() => {
      setNotification(null)
    }, 6000)
    return () => clearTimeout(timer)
  }, [notification])

  return (
    <>
      {/* Real-time floating banner notification */}
      {notification && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full bg-[#111215] text-white p-4 rounded-2xl shadow-2xl border border-white/10 animate-in slide-in-from-bottom-3 duration-200">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#EBFD78] text-[#111215] flex items-center justify-center shrink-0">
              {notification.type === 'granted' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-800" />
              ) : notification.type === 'assigned' ? (
                <UserCheck className="w-4 h-4 text-[#111215]" />
              ) : (
                <Bell className="w-4 h-4 text-[#111215]" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-bold text-white tracking-wide">
                {notification.title}
              </h4>
              <p className="text-[11px] text-gray-300 mt-0.5 leading-relaxed">
                {notification.message}
              </p>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-gray-400 hover:text-white text-xs px-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  )
}
