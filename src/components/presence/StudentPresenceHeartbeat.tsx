'use client'

import { useEffect } from 'react'
import { pingStudentPresenceAction } from '@/app/(protected)/student/actions'
import { broadcastSessionEvent } from '@/components/realtime/LiveSessionProtocol'

export function StudentPresenceHeartbeat() {
  useEffect(() => {
    // Ping immediately on mount & broadcast to tutors
    pingStudentPresenceAction()
    broadcastSessionEvent('STUDENT_PRESENCE', {})

    // Heartbeat every 25 seconds while tab is active
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        pingStudentPresenceAction()
      }
    }, 25000)

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        pingStudentPresenceAction()
        broadcastSessionEvent('STUDENT_PRESENCE', {})
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  return null
}
