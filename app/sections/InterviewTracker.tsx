'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { callAIAgent } from '@/lib/aiAgent'
import { Calendar, Clock, User, Mail, Loader2, CheckCircle2, AlertCircle, CalendarCheck, CalendarClock, Filter } from 'lucide-react'

const SCHEDULING_AGENT_ID = '69a2fa9402d22f6533d62ddd'

interface ProposedSlot {
  date: string
  start_time: string
  end_time: string
  duration_minutes: number
}

interface ScheduledInterview {
  candidate_name: string
  candidate_email: string
  status: string
  proposed_slots: ProposedSlot[]
  confirmed_slot: string
  calendar_event_id: string
  notes: string
}

interface SchedulingResult {
  scheduled_interviews: ScheduledInterview[]
  hiring_manager_email: string
  total_scheduled: number
  scheduling_summary: string
}

interface InterviewTrackerProps {
  schedulingData: SchedulingResult | null
  onSchedulingUpdate: (data: SchedulingResult) => void
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}

function statusStyle(status: string): string {
  const s = (status ?? '').toLowerCase()
  if (s.includes('confirm')) return 'bg-emerald-100 text-emerald-800 border-emerald-200'
  if (s.includes('propos')) return 'bg-blue-100 text-blue-800 border-blue-200'
  return 'bg-amber-100 text-amber-800 border-amber-200'
}

function statusIcon(status: string) {
  const s = (status ?? '').toLowerCase()
  if (s.includes('confirm')) return <CalendarCheck className="h-3.5 w-3.5" />
  if (s.includes('propos')) return <CalendarClock className="h-3.5 w-3.5" />
  return <Clock className="h-3.5 w-3.5" />
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{line.slice(2)}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{line}</p>
      })}
    </div>
  )
}

export default function InterviewTracker({ schedulingData, onSchedulingUpdate, activeAgentId, setActiveAgentId }: InterviewTrackerProps) {
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [confirmingSlot, setConfirmingSlot] = useState<{ candidateEmail: string; slotIndex: number } | null>(null)
  const [confirmLoading, setConfirmLoading] = useState(false)
  const [inlineMsg, setInlineMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const interviews = Array.isArray(schedulingData?.scheduled_interviews)
    ? schedulingData.scheduled_interviews
    : []

  const filteredInterviews = statusFilter === 'all'
    ? interviews
    : interviews.filter(iv => {
        const s = (iv?.status ?? '').toLowerCase()
        if (statusFilter === 'confirmed') return s.includes('confirm')
        if (statusFilter === 'proposed') return s.includes('propos')
        if (statusFilter === 'pending') return !s.includes('confirm') && !s.includes('propos')
        return true
      })

  const countByStatus = (filter: string) => {
    if (filter === 'all') return interviews.length
    return interviews.filter(iv => {
      const s = (iv?.status ?? '').toLowerCase()
      if (filter === 'confirmed') return s.includes('confirm')
      if (filter === 'proposed') return s.includes('propos')
      return !s.includes('confirm') && !s.includes('propos')
    }).length
  }

  const handleConfirmSlot = async (interview: ScheduledInterview, slot: ProposedSlot) => {
    setConfirmLoading(true)
    setInlineMsg(null)
    setActiveAgentId(SCHEDULING_AGENT_ID)

    try {
      const message = `Please confirm the interview for ${interview?.candidate_name ?? 'the candidate'} (${interview?.candidate_email ?? ''}) on ${slot?.date ?? ''} from ${slot?.start_time ?? ''} to ${slot?.end_time ?? ''}. Create a Google Calendar event for this interview.\n\nHiring Manager Email: ${schedulingData?.hiring_manager_email ?? ''}`

      const result = await callAIAgent(message, SCHEDULING_AGENT_ID)

      if (result?.success) {
        const agentData = result?.response?.result
        if (agentData) {
          const updatedResult: SchedulingResult = {
            scheduled_interviews: Array.isArray(agentData?.scheduled_interviews)
              ? agentData.scheduled_interviews
              : interviews,
            hiring_manager_email: agentData?.hiring_manager_email ?? schedulingData?.hiring_manager_email ?? '',
            total_scheduled: agentData?.total_scheduled ?? schedulingData?.total_scheduled ?? 0,
            scheduling_summary: agentData?.scheduling_summary ?? schedulingData?.scheduling_summary ?? '',
          }
          onSchedulingUpdate(updatedResult)
        }
        setInlineMsg({ type: 'success', text: `Interview confirmed for ${interview?.candidate_name ?? 'candidate'}` })
      } else {
        setInlineMsg({ type: 'error', text: 'Failed to confirm slot. Please try again.' })
      }
    } catch (err) {
      setInlineMsg({ type: 'error', text: 'An unexpected error occurred.' })
    } finally {
      setConfirmLoading(false)
      setConfirmingSlot(null)
      setActiveAgentId(null)
    }
  }

  if (!schedulingData || interviews.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center space-y-4">
        <Calendar className="h-16 w-16 text-muted-foreground/30" />
        <div>
          <h3 className="text-lg font-semibold text-foreground">No Interviews Scheduled Yet</h3>
          <p className="text-sm text-muted-foreground mt-1">Shortlist candidates in Candidate Review and schedule interviews</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Interview Tracker</h2>
        <p className="text-sm text-muted-foreground mt-1">
          {schedulingData?.hiring_manager_email ? `Hiring Manager: ${schedulingData.hiring_manager_email}` : 'Track and confirm interview schedules'}
        </p>
      </div>

      {schedulingData?.scheduling_summary && (
        <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-md rounded-xl">
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">{renderMarkdown(schedulingData.scheduling_summary)}</div>
          </CardContent>
        </Card>
      )}

      {inlineMsg && (
        <div className={`flex items-center gap-2 p-3 rounded-xl text-sm ${inlineMsg.type === 'success' ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
          {inlineMsg.type === 'success' ? <CheckCircle2 className="h-4 w-4 flex-shrink-0" /> : <AlertCircle className="h-4 w-4 flex-shrink-0" />}
          {inlineMsg.text}
        </div>
      )}

      {/* Status filter tabs */}
      <div className="flex items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        {['all', 'pending', 'proposed', 'confirmed'].map(f => (
          <Button
            key={f}
            variant={statusFilter === f ? 'default' : 'outline'}
            size="sm"
            className="text-xs rounded-lg capitalize"
            onClick={() => setStatusFilter(f)}
          >
            {f} ({countByStatus(f)})
          </Button>
        ))}
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-sm rounded-xl">
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-foreground">{interviews.length}</p>
            <p className="text-xs text-muted-foreground">Total</p>
          </CardContent>
        </Card>
        <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-sm rounded-xl">
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-amber-600">{countByStatus('pending')}</p>
            <p className="text-xs text-muted-foreground">Pending</p>
          </CardContent>
        </Card>
        <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-sm rounded-xl">
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-blue-600">{countByStatus('proposed')}</p>
            <p className="text-xs text-muted-foreground">Proposed</p>
          </CardContent>
        </Card>
        <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-sm rounded-xl">
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-emerald-600">{countByStatus('confirmed')}</p>
            <p className="text-xs text-muted-foreground">Confirmed</p>
          </CardContent>
        </Card>
      </div>

      {/* Interview cards */}
      <ScrollArea className="max-h-[500px]">
        <div className="space-y-4 pr-2">
          {filteredInterviews.map((interview, idx) => {
            const candidateName = interview?.candidate_name ?? 'Unknown'
            const candidateEmail = interview?.candidate_email ?? ''
            const status = interview?.status ?? 'Pending'
            const slots = Array.isArray(interview?.proposed_slots) ? interview.proposed_slots : []
            const confirmedSlot = interview?.confirmed_slot ?? ''
            const notes = interview?.notes ?? ''
            const calendarEventId = interview?.calendar_event_id ?? ''

            return (
              <Card key={candidateEmail || idx} className="bg-white/75 backdrop-blur-md border border-white/20 shadow-md rounded-xl">
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-foreground truncate">{candidateName}</h3>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Mail className="h-3 w-3" />
                          <span className="truncate">{candidateEmail}</span>
                        </div>
                      </div>
                    </div>
                    <Badge variant="outline" className={`text-xs font-medium flex items-center gap-1 ${statusStyle(status)}`}>
                      {statusIcon(status)}
                      {status}
                    </Badge>
                  </div>

                  {confirmedSlot && (
                    <div className="flex items-center gap-2 p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800">
                      <CalendarCheck className="h-4 w-4 flex-shrink-0" />
                      <span className="font-medium">Confirmed: {confirmedSlot}</span>
                    </div>
                  )}

                  {calendarEventId && (
                    <p className="text-xs text-muted-foreground">Calendar Event: {calendarEventId}</p>
                  )}

                  {slots.length > 0 && !confirmedSlot && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Proposed Time Slots</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {slots.map((slot, si) => {
                          const isConfirming = confirmingSlot?.candidateEmail === candidateEmail && confirmingSlot?.slotIndex === si
                          return (
                            <button
                              key={si}
                              onClick={() => {
                                setConfirmingSlot({ candidateEmail, slotIndex: si })
                                handleConfirmSlot(interview, slot)
                              }}
                              disabled={confirmLoading}
                              className={`p-3 rounded-lg border text-left transition-all duration-200 hover:border-primary/40 hover:shadow-sm ${isConfirming ? 'border-primary bg-primary/5' : 'border-border bg-secondary/30'} ${confirmLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                            >
                              <div className="flex items-center gap-1.5 mb-1">
                                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                                <span className="text-sm font-medium text-foreground">{slot?.date ?? 'TBD'}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">
                                  {slot?.start_time ?? ''} - {slot?.end_time ?? ''}
                                </span>
                              </div>
                              {(slot?.duration_minutes ?? 0) > 0 && (
                                <span className="text-xs text-muted-foreground mt-1 block">{slot.duration_minutes} min</span>
                              )}
                              {isConfirming && confirmLoading && (
                                <div className="flex items-center gap-1 mt-1.5 text-xs text-primary">
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                  Confirming...
                                </div>
                              )}
                            </button>
                          )
                        })}
                      </div>
                      <p className="text-xs text-muted-foreground">Click a time slot to confirm and create a calendar event</p>
                    </div>
                  )}

                  {notes && (
                    <div className="text-sm text-muted-foreground border-t border-border/50 pt-3">
                      {renderMarkdown(notes)}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      </ScrollArea>
    </div>
  )
}
