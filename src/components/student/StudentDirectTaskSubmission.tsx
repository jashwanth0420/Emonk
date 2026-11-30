'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { UserCheck, Sparkles, Send, CheckCircle2, Clock, BookOpen, AlertCircle } from 'lucide-react'
import { submitAnswerAction } from '@/app/(protected)/student/actions'
import { broadcastSessionEvent } from '@/components/realtime/LiveSessionProtocol'
import { soundEffects } from '@/lib/sound/soundEffects'

interface StudentDirectTaskSubmissionProps {
  attendanceId: string
  questionId?: string | null
  mentorName?: string | null
  taskInstructions?: string | null
  assignedTopics?: Array<{ id: string; name: string }>
  studentName?: string
  status: string
  feedback?: string | null
}

export function StudentDirectTaskSubmission({
  attendanceId,
  questionId,
  mentorName,
  taskInstructions,
  assignedTopics = [],
  studentName,
  status,
  feedback
}: StudentDirectTaskSubmissionProps) {
  const router = useRouter()
  const [answer, setAnswer] = useState('')
  const [isPending, startTransition] = useTransition()
  const [submittedOptimistic, setSubmittedOptimistic] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const isApproved = status === 'approved'
  const isUnderReview = status === 'pending_review' || status === 'task_submitted' || submittedOptimistic

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!answer.trim()) {
      setErrorMsg('Please write your solution, code, or explanation before submitting.')
      return
    }

    soundEffects.playTap()
    setSubmittedOptimistic(true)
    setErrorMsg('')

    const formData = new FormData()
    formData.append('attendance_id', attendanceId)
    formData.append('question_id', questionId || '')
    formData.append('answer', answer)
    formData.append('redirect_to', '/student/dashboard')

    startTransition(async () => {
      try {
        await submitAnswerAction(formData)
        // Broadcast task submission to tutor in real time!
        await broadcastSessionEvent('TASK_SUBMITTED', {
          attendanceId,
          studentName: studentName || 'Student'
        })
        router.refresh()
      } catch (err) {
        console.warn('Submission error:', err)
      }
    })
  }

  // 1. STATE: Attendance Approved
  if (isApproved) {
    return (
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-emerald-200 shadow-xs space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#EBFD78] text-[#111315]">
              Attendance Verified & Granted
            </span>
            <h4 className="font-bold text-base text-[#111315] mt-1">
              Work Approved by {mentorName || 'Your Mentor'}
            </h4>
          </div>
        </div>
        {feedback && (
          <div className="p-3 bg-[#F9FAFB] rounded-xl text-xs text-[#737780] border border-black/[0.04]">
            <strong>Mentor Feedback:</strong> {feedback}
          </div>
        )}
      </div>
    )
  }

  // 2. STATE: Submitted & Pending Tutor Review
  if (isUnderReview) {
    return (
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-amber-200 shadow-xs space-y-3 text-center">
        <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto animate-pulse">
          <Clock className="w-6 h-6" />
        </div>
        <div>
          <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 inline-block mb-1">
            Submitted & Awaiting Mentor Verification
          </span>
          <h4 className="font-bold text-base text-[#111315]">
            Your Work is Under Review
          </h4>
          <p className="text-xs text-[#737780] max-w-sm mx-auto mt-1">
            Your task was submitted to <strong>{mentorName || 'your mentor'}</strong>. Once they verify your code and explanation, attendance will be granted automatically.
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full max-w-fit mx-auto border border-emerald-200">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Live Connection Active — You will be notified instantly!
        </div>
      </div>
    )
  }

  // 3. STATE: Task Assigned by Mentor -> Ready to Work & Submit
  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-white border border-black/[0.08] shadow-sm space-y-4">
      {/* Mentor Header */}
      <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#111215] text-[#EBFD78] flex items-center justify-center font-bold text-sm">
            ✦
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#737780] block">
              Assigned Mentor
            </span>
            <span className="font-bold text-sm text-[#111315]">
              {mentorName || 'Lab Mentor'}
            </span>
          </div>
        </div>

        <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#EBFD78] text-[#111315]">
          Active Mentorship Task
        </span>
      </div>

      {/* Assigned Topics */}
      {assignedTopics.length > 0 && (
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#737780]">
            Target Topics to Study & Implement:
          </span>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {assignedTopics.map(t => (
              <span
                key={t.id}
                className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F3F4F6] text-[#111315] border border-black/[0.04]"
              >
                {t.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Instructions Box */}
      <div className="p-4 rounded-xl bg-[#F9FAFB] border border-black/[0.06] space-y-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#737780] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          Mentor&apos;s Task Instructions:
        </span>
        <p className="text-xs sm:text-sm font-semibold text-[#111315] whitespace-pre-wrap leading-relaxed">
          {taskInstructions || 'Review the assigned topics, implement your code solutions, and explain your algorithmic complexity.'}
        </p>
      </div>

      {/* Interactive Submission Form */}
      <form onSubmit={handleSubmit} className="space-y-3 pt-1">
        <div className="space-y-1">
          <label htmlFor="dashboard-answer" className="text-xs font-bold text-[#111315] flex items-center justify-between">
            <span>Your Solution / Implementation / Conceptual Explanation:</span>
            <span className="text-[10px] text-[#737780] font-normal">Markdown & Code supported</span>
          </label>
          <textarea
            id="dashboard-answer"
            value={answer}
            onChange={e => setAnswer(e.target.value)}
            placeholder="Type your explanation, paste your code implementation, and detail time/space complexities..."
            rows={5}
            className="w-full text-xs p-3.5 rounded-xl border border-black/[0.08] bg-white text-[#111315] font-mono focus:outline-none focus:ring-2 focus:ring-black placeholder:text-gray-400"
            required
          />
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="w-full py-3 rounded-full bg-[#111215] text-[#EBFD78] hover:bg-black font-bold text-xs transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          {isPending ? 'Submitting to Mentor...' : 'Submit Task for Mentor Verification'}
        </button>
      </form>
    </div>
  )
}
