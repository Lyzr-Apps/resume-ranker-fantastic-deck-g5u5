'use client'

import React, { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { callAIAgent } from '@/lib/aiAgent'
import { Users, ArrowUpDown, Filter, Calendar, Loader2, Mail, Clock, CheckCircle2, AlertCircle, Star, Briefcase } from 'lucide-react'

const SCHEDULING_AGENT_ID = '69a2fa9402d22f6533d62ddd'

interface Candidate {
  name: string
  email: string
  overall_score: number
  skills_match: number
  experience_level: number
  education: number
  cultural_fit: number
  deal_breakers: number
  summary: string
  years_of_experience: string
  key_skills: string[]
}

interface ScheduledInterview {
  candidate_name: string
  candidate_email: string
  status: string
  proposed_slots: { date: string; start_time: string; end_time: string; duration_minutes: number }[]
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

interface CandidateReviewProps {
  candidates: Candidate[]
  jobTitle: string
  screeningSummary: string
  onScheduleComplete: (data: SchedulingResult) => void
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}

function scoreColor(score: number): string {
  if (score >= 80) return 'bg-emerald-100 text-emerald-800 border-emerald-200'
  if (score >= 60) return 'bg-amber-100 text-amber-800 border-amber-200'
  return 'bg-red-100 text-red-800 border-red-200'
}

function scoreBgLarge(score: number): string {
  if (score >= 80) return 'bg-emerald-500'
  if (score >= 60) return 'bg-amber-500'
  return 'bg-red-500'
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

export default function CandidateReview({ candidates, jobTitle, screeningSummary, onScheduleComplete, activeAgentId, setActiveAgentId }: CandidateReviewProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [sortBy, setSortBy] = useState<string>('overall_score')
  const [minScore, setMinScore] = useState<number>(0)
  const [hiringManagerEmail, setHiringManagerEmail] = useState('')
  const [interviewDuration, setInterviewDuration] = useState('60')
  const [isScheduling, setIsScheduling] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const safeCandidates = Array.isArray(candidates) ? candidates : []

  const sortedCandidates = useMemo(() => {
    return [...safeCandidates]
      .filter(c => (c?.overall_score ?? 0) >= minScore)
      .sort((a, b) => {
        const key = sortBy as keyof Candidate
        const aVal = typeof a?.[key] === 'number' ? (a[key] as number) : 0
        const bVal = typeof b?.[key] === 'number' ? (b[key] as number) : 0
        return bVal - aVal
      })
  }, [safeCandidates, sortBy, minScore])

  const toggleCandidate = (email: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(email)) next.delete(email)
      else next.add(email)
      return next
    })
  }

  const toggleAll = () => {
    if (selected.size === sortedCandidates.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(sortedCandidates.map(c => c?.email ?? '')))
    }
  }

  const selectedCandidates = safeCandidates.filter(c => selected.has(c?.email ?? ''))

  const handleScheduleInterviews = async () => {
    if (selectedCandidates.length === 0 || !hiringManagerEmail.trim()) return
    setIsScheduling(true)
    setError(null)
    setSuccessMsg(null)
    setActiveAgentId(SCHEDULING_AGENT_ID)

    try {
      const candidateList = selectedCandidates.map(c => ({
        name: c?.name ?? '',
        email: c?.email ?? '',
        overall_score: c?.overall_score ?? 0,
      }))

      const message = `Schedule interviews for the following shortlisted candidates:\n${JSON.stringify(candidateList, null, 2)}\n\nHiring Manager Email: ${hiringManagerEmail}\nInterview Duration: ${interviewDuration} minutes\n\nPlease check the hiring manager's Google Calendar for available slots and propose 3-5 interview time slots for each candidate.`

      const result = await callAIAgent(message, SCHEDULING_AGENT_ID)

      if (result?.success) {
        const agentData = result?.response?.result
        const schedulingResult: SchedulingResult = {
          scheduled_interviews: Array.isArray(agentData?.scheduled_interviews) ? agentData.scheduled_interviews : [],
          hiring_manager_email: agentData?.hiring_manager_email ?? hiringManagerEmail,
          total_scheduled: agentData?.total_scheduled ?? 0,
          scheduling_summary: agentData?.scheduling_summary ?? '',
        }
        setSuccessMsg(`Interview scheduling initiated for ${schedulingResult.scheduled_interviews.length} candidate(s)`)
        onScheduleComplete(schedulingResult)
      } else {
        setError('Scheduling failed. Please try again.')
      }
    } catch (err) {
      setError('An unexpected error occurred during scheduling.')
    } finally {
      setIsScheduling(false)
      setActiveAgentId(null)
    }
  }

  if (safeCandidates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center space-y-4">
        <Users className="h-16 w-16 text-muted-foreground/30" />
        <div>
          <h3 className="text-lg font-semibold text-foreground">No Candidates Screened Yet</h3>
          <p className="text-sm text-muted-foreground mt-1">Go to the Screening Dashboard to upload resumes and start screening</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Candidate Review</h2>
        <p className="text-sm text-muted-foreground mt-1">
          {jobTitle ? `Candidates for: ${jobTitle}` : 'Review and shortlist candidates for interviews'}
        </p>
      </div>

      {screeningSummary && (
        <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-md rounded-xl">
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">{renderMarkdown(screeningSummary)}</div>
          </CardContent>
        </Card>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          {error}
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm">
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
          {successMsg}
        </div>
      )}

      {/* Controls bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[160px] h-9 text-sm rounded-lg">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="overall_score">Overall Score</SelectItem>
              <SelectItem value="skills_match">Skills Match</SelectItem>
              <SelectItem value="experience_level">Experience</SelectItem>
              <SelectItem value="education">Education</SelectItem>
              <SelectItem value="cultural_fit">Cultural Fit</SelectItem>
              <SelectItem value="deal_breakers">Deal-breakers</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={String(minScore)} onValueChange={(v) => setMinScore(Number(v))}>
            <SelectTrigger className="w-[140px] h-9 text-sm rounded-lg">
              <SelectValue placeholder="Min score" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">All Scores</SelectItem>
              <SelectItem value="40">40+</SelectItem>
              <SelectItem value="60">60+</SelectItem>
              <SelectItem value="70">70+</SelectItem>
              <SelectItem value="80">80+</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="ml-auto">
          <Button variant="outline" size="sm" className="text-xs rounded-lg" onClick={toggleAll}>
            {selected.size === sortedCandidates.length ? 'Deselect All' : 'Select All'}
          </Button>
        </div>
      </div>

      {/* Candidate Cards */}
      <ScrollArea className="max-h-[500px]">
        <div className="space-y-4 pr-2">
          {sortedCandidates.map((candidate, idx) => {
            const name = candidate?.name ?? 'Unknown'
            const email = candidate?.email ?? ''
            const overallScore = candidate?.overall_score ?? 0
            const isSelected = selected.has(email)

            return (
              <Card key={email || idx} className={`bg-white/75 backdrop-blur-md border shadow-md rounded-xl transition-all duration-200 ${isSelected ? 'border-primary/40 ring-1 ring-primary/20' : 'border-white/20'}`}>
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleCandidate(email)}
                      className="mt-1"
                    />
                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-foreground truncate">{name}</h3>
                          <p className="text-xs text-muted-foreground truncate">{email}</p>
                          {candidate?.years_of_experience && (
                            <div className="flex items-center gap-1 mt-1">
                              <Briefcase className="h-3 w-3 text-muted-foreground" />
                              <span className="text-xs text-muted-foreground">{candidate.years_of_experience} experience</span>
                            </div>
                          )}
                        </div>
                        <div className={`flex items-center justify-center h-12 w-12 rounded-xl text-white font-bold text-lg flex-shrink-0 ${scoreBgLarge(overallScore)}`}>
                          {overallScore}
                        </div>
                      </div>

                      {/* Score badges */}
                      <div className="flex flex-wrap gap-2">
                        {[
                          { label: 'Skills', value: candidate?.skills_match ?? 0 },
                          { label: 'Experience', value: candidate?.experience_level ?? 0 },
                          { label: 'Education', value: candidate?.education ?? 0 },
                          { label: 'Culture', value: candidate?.cultural_fit ?? 0 },
                          { label: 'Deal-breakers', value: candidate?.deal_breakers ?? 0 },
                        ].map(({ label, value }) => (
                          <Badge key={label} variant="outline" className={`text-xs font-medium ${scoreColor(value)}`}>
                            {label}: {value}
                          </Badge>
                        ))}
                      </div>

                      {/* Summary */}
                      {candidate?.summary && (
                        <div className="text-sm text-muted-foreground leading-relaxed">
                          {renderMarkdown(candidate.summary)}
                        </div>
                      )}

                      {/* Key skills */}
                      {Array.isArray(candidate?.key_skills) && candidate.key_skills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {candidate.key_skills.map((skill, si) => (
                            <Badge key={si} variant="secondary" className="text-xs font-normal rounded-md">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </ScrollArea>

      {/* Shortlist action bar */}
      {selected.size > 0 && (
        <Card className="bg-white/90 backdrop-blur-md border border-primary/20 shadow-lg rounded-xl sticky bottom-4">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium text-foreground">{selected.size} candidate{selected.size !== 1 ? 's' : ''} selected</span>
              </div>
              <div className="flex-1 flex flex-wrap items-end gap-3 min-w-[300px]">
                <div className="flex-1 min-w-[180px]">
                  <Label htmlFor="hm-email" className="text-xs text-muted-foreground mb-1 block">Hiring Manager Email *</Label>
                  <Input
                    id="hm-email"
                    type="email"
                    placeholder="manager@company.com"
                    value={hiringManagerEmail}
                    onChange={(e) => setHiringManagerEmail(e.target.value)}
                    className="h-9 text-sm rounded-lg"
                    disabled={isScheduling}
                  />
                </div>
                <div className="w-[130px]">
                  <Label className="text-xs text-muted-foreground mb-1 block">Duration</Label>
                  <Select value={interviewDuration} onValueChange={setInterviewDuration}>
                    <SelectTrigger className="h-9 text-sm rounded-lg">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 min</SelectItem>
                      <SelectItem value="45">45 min</SelectItem>
                      <SelectItem value="60">60 min</SelectItem>
                      <SelectItem value="90">90 min</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  onClick={handleScheduleInterviews}
                  disabled={isScheduling || !hiringManagerEmail.trim()}
                  className="h-9 px-6 text-sm font-medium rounded-lg"
                >
                  {isScheduling ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Scheduling...
                    </>
                  ) : (
                    <>
                      <Calendar className="mr-2 h-4 w-4" />
                      Schedule Interviews
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
