'use client'

import { useState } from 'react'
import { Users, Search, Wifi, Sparkles, CheckCircle2, Clock, Check } from 'lucide-react'
import { TakeStudentModal } from './TakeStudentModal'

interface Topic {
  id: string
  name: string
  category?: string | null
}

export interface StudentWithStatus {
  id: string
  full_name: string
  email?: string
  register_number?: string | null
  department?: string | null
  year?: number | null
  last_seen_at?: string | null
  current_session_status?: string | null
  is_online?: boolean
  today_status?: string
  is_claimed_by_me?: boolean
  assigned_tutor_name?: string | null
  assigned_tutor_id?: string | null
  is_approved?: boolean
}

interface StudentsOnlineListProps {
  students: StudentWithStatus[]
  topics: Topic[]
}

export function StudentsOnlineList({ students, topics }: StudentsOnlineListProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [filterTab, setFilterTab] = useState<'all' | 'online' | 'unassigned'>('all')

  const onlineCount = students.filter(s => s.is_online).length
  const unassignedCount = students.filter(s => !s.assigned_tutor_id && !s.is_approved).length

  // Filter students based on active tab and search query
  const filteredStudents = students.filter(student => {
    // Tab filter
    if (filterTab === 'online' && !student.is_online) return false
    if (filterTab === 'unassigned' && (student.assigned_tutor_id || student.is_approved)) return false

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      const matchesName = student.full_name.toLowerCase().includes(q)
      const matchesReg = student.register_number ? student.register_number.toLowerCase().includes(q) : false
      const matchesDept = student.department ? student.department.toLowerCase().includes(q) : false
      if (!matchesName && !matchesReg && !matchesDept) return false
    }

    return true
  })

  return (
    <div className="bg-white rounded-[28px] p-5 sm:p-7 border border-black/[0.06] shadow-sm space-y-5">
      {/* Header & Subheading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="font-bold text-lg text-[#111315]">Students Online & Session Pool</h3>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EBFD78] text-[#111315]">
              {students.length} Total Enrolled
            </span>
            {onlineCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {onlineCount} Online Now
              </span>
            )}
          </div>
          <p className="text-xs text-[#737780] mt-0.5">
            Students in today&apos;s lab pool (4:00 PM – 8:00 PM). Filter or search to pick up any student and assign topics.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#737780] bg-[#F9FAFB] px-3.5 py-1.5 rounded-full border border-black/[0.04] self-start sm:self-auto">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-semibold text-[#111315]">Live Session Roster</span>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-[#F3F4F6] rounded-full self-start">
          <button
            type="button"
            onClick={() => setFilterTab('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              filterTab === 'all'
                ? 'bg-[#111215] text-[#EBFD78] shadow-sm'
                : 'text-[#737780] hover:text-[#111315]'
            }`}
          >
            All Students ({students.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('online')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              filterTab === 'online'
                ? 'bg-[#111215] text-[#EBFD78] shadow-sm'
                : 'text-[#737780] hover:text-[#111315]'
            }`}
          >
            Online Now ({onlineCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('unassigned')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              filterTab === 'unassigned'
                ? 'bg-[#111215] text-[#EBFD78] shadow-sm'
                : 'text-[#737780] hover:text-[#111315]'
            }`}
          >
            Ready to Take ({unassignedCount})
          </button>
        </div>

        {/* Search Input */}
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#737780]" />
          <input
            type="text"
            placeholder="Search student or register no..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-9 pr-3.5 py-2 rounded-full bg-[#F9FAFB] border border-black/[0.08] focus:outline-none focus:ring-2 focus:ring-[#111215]"
          />
        </div>
      </div>

      {/* Student List */}
      <div className="divide-y divide-black/[0.04] max-h-[520px] overflow-y-auto pr-1">
        {filteredStudents.map((student) => {
          const initials = student.full_name
            ? student.full_name
                .split(' ')
                .map(n => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()
            : 'ST'

          const isClaimedByMe = student.is_claimed_by_me
          const isClaimedByOther = student.assigned_tutor_name && !isClaimedByMe
          const isApproved = student.is_approved
          const canTake = !isClaimedByMe && !isClaimedByOther && !isApproved

          return (
            <div
              key={student.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F9FAFB]/70 rounded-2xl px-3 transition-colors -mx-1"
            >
              {/* Student Identity */}
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-[#111215] text-[#EBFD78] font-bold text-xs flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                  {/* Presence Light */}
                  {student.is_online ? (
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full" />
                  ) : (
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-gray-300 border-2 border-white rounded-full" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#111315] truncate">
                      {student.full_name}
                    </span>

                    {student.is_online ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                        Online
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-600 shrink-0">
                        In Pool
                      </span>
                    )}

                    {isApproved && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EBFD78] text-[#111315] shrink-0">
                        Approved
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#737780] mt-0.5">
                    {student.register_number && (
                      <span className="font-mono text-[11px] font-semibold text-[#111315]">
                        {student.register_number}
                      </span>
                    )}
                    {student.department && <span>&bull; {student.department}</span>}
                    {student.year && <span>&bull; Year {student.year}</span>}
                    {student.assigned_tutor_name && (
                      <span className="text-[11px] font-medium text-amber-800 bg-amber-50 px-2 py-0.2 rounded-full">
                        Mentor: {student.assigned_tutor_name}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Area */}
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                {canTake && (
                  <TakeStudentModal student={student} topics={topics} />
                )}

                {isClaimedByMe && !isApproved && (
                  <span className="px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                    Mentored by You
                  </span>
                )}

                {isClaimedByOther && (
                  <span className="px-3.5 py-1.5 rounded-full bg-gray-100 text-gray-700 text-xs font-semibold">
                    Taken by {student.assigned_tutor_name}
                  </span>
                )}

                {isApproved && (
                  <span className="px-3.5 py-1.5 rounded-full bg-[#EBFD78] text-[#111315] text-xs font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    Verified
                  </span>
                )}
              </div>
            </div>
          )
        })}

        {filteredStudents.length === 0 && (
          <div className="text-center py-10 space-y-2">
            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto text-[#737780]">
              <Users className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-[#111315]">No Students Match Current Filter</h4>
            <p className="text-xs text-[#737780] max-w-sm mx-auto">
              {searchQuery
                ? `No students found matching "${searchQuery}". Clear your search to see all enrolled students.`
                : 'Switch tabs to "All Students" to view and select any of the 81 registered students.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
