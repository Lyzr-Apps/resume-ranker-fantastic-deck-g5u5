'use client'

import React, { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { FileSearch, Users, CalendarDays, Activity, Zap } from 'lucide-react'
import ScreeningDashboard from './sections/ScreeningDashboard'
import CandidateReview from './sections/CandidateReview'
import InterviewTracker from './sections/InterviewTracker'

// --- ErrorBoundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Theme ---
const THEME_VARS = {
  '--background': '0 0% 100%',
  '--foreground': '222 47% 11%',
  '--card': '0 0% 98%',
  '--card-foreground': '222 47% 11%',
  '--primary': '222 47% 11%',
  '--primary-foreground': '210 40% 98%',
  '--secondary': '210 40% 96%',
  '--secondary-foreground': '222 47% 11%',
  '--muted': '210 40% 94%',
  '--muted-foreground': '215 16% 47%',
  '--accent': '210 40% 96%',
  '--accent-foreground': '222 47% 11%',
  '--destructive': '0 84% 60%',
  '--destructive-foreground': '210 40% 98%',
  '--border': '214 32% 91%',
  '--input': '214 32% 91%',
  '--ring': '222 47% 11%',
  '--radius': '0.875rem',
  '--sidebar-background': '210 40% 97%',
} as React.CSSProperties

// --- Types ---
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

interface ScreeningResult {
  candidates: Candidate[]
  job_title: string
  total_candidates: number
  screening_summary: string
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

type ViewType = 'screening' | 'candidates' | 'tracker'

const AGENTS = [
  { id: '69a2fa8048ec00882c2a195f', name: 'Resume Screening Agent', purpose: 'Analyzes resumes against job descriptions' },
  { id: '69a2fa9402d22f6533d62ddd', name: 'Interview Scheduling Agent', purpose: 'Schedules interviews via Google Calendar' },
]

const NAV_ITEMS: { key: ViewType; label: string; icon: React.ReactNode }[] = [
  { key: 'screening', label: 'Screening', icon: <FileSearch className="h-4 w-4" /> },
  { key: 'candidates', label: 'Candidates', icon: <Users className="h-4 w-4" /> },
  { key: 'tracker', label: 'Interviews', icon: <CalendarDays className="h-4 w-4" /> },
]

// --- Sample Data ---
const SAMPLE_CANDIDATES: Candidate[] = [
  {
    name: 'Sarah Chen', email: 'sarah.chen@email.com', overall_score: 92, skills_match: 95,
    experience_level: 90, education: 88, cultural_fit: 94, deal_breakers: 92,
    summary: 'Exceptional full-stack developer with 7 years of experience in React, Node.js, and cloud architecture. Led a team of 5 engineers at her previous role. Strong cultural alignment with emphasis on collaborative problem-solving.',
    years_of_experience: '7 years', key_skills: ['React', 'TypeScript', 'Node.js', 'AWS', 'System Design'],
  },
  {
    name: 'James Rivera', email: 'james.r@email.com', overall_score: 78, skills_match: 82,
    experience_level: 75, education: 80, cultural_fit: 76, deal_breakers: 72,
    summary: 'Solid backend engineer with 4 years of experience. Strong Python and Django skills but limited frontend experience. Good communication and team player.',
    years_of_experience: '4 years', key_skills: ['Python', 'Django', 'PostgreSQL', 'Docker', 'REST APIs'],
  },
  {
    name: 'Priya Sharma', email: 'priya.s@email.com', overall_score: 85, skills_match: 88,
    experience_level: 82, education: 90, cultural_fit: 84, deal_breakers: 80,
    summary: 'Talented engineer with a Masters in CS and 5 years of experience. Strong in both frontend and backend with a focus on performance optimization. Published research in distributed systems.',
    years_of_experience: '5 years', key_skills: ['React', 'Go', 'Kubernetes', 'Performance', 'Distributed Systems'],
  },
  {
    name: 'Alex Thompson', email: 'alex.t@email.com', overall_score: 55, skills_match: 50,
    experience_level: 60, education: 65, cultural_fit: 52, deal_breakers: 48,
    summary: 'Junior developer with 1.5 years of internship experience. Basic knowledge of web technologies but lacks depth in required tech stack. Enthusiastic but would need significant mentorship.',
    years_of_experience: '1.5 years', key_skills: ['HTML', 'CSS', 'JavaScript', 'Git'],
  },
]

const SAMPLE_SCREENING: ScreeningResult = {
  candidates: SAMPLE_CANDIDATES,
  job_title: 'Senior Full-Stack Engineer',
  total_candidates: 4,
  screening_summary: 'Screened 4 candidates for the Senior Full-Stack Engineer position. **Top candidate** Sarah Chen scored 92/100 with exceptional skills match. 2 candidates scored above 80, making them strong contenders. 1 candidate falls below the recommended threshold.',
}

const SAMPLE_SCHEDULING: SchedulingResult = {
  scheduled_interviews: [
    {
      candidate_name: 'Sarah Chen', candidate_email: 'sarah.chen@email.com', status: 'Proposed',
      proposed_slots: [
        { date: '2026-03-05', start_time: '10:00 AM', end_time: '11:00 AM', duration_minutes: 60 },
        { date: '2026-03-06', start_time: '2:00 PM', end_time: '3:00 PM', duration_minutes: 60 },
        { date: '2026-03-07', start_time: '11:00 AM', end_time: '12:00 PM', duration_minutes: 60 },
      ],
      confirmed_slot: '', calendar_event_id: '', notes: 'Top-ranked candidate. Priority scheduling recommended.',
    },
    {
      candidate_name: 'Priya Sharma', candidate_email: 'priya.s@email.com', status: 'Confirmed',
      proposed_slots: [
        { date: '2026-03-06', start_time: '10:00 AM', end_time: '11:00 AM', duration_minutes: 60 },
      ],
      confirmed_slot: 'March 6, 2026 at 10:00 AM', calendar_event_id: 'evt_abc123', notes: 'Calendar event created. Confirmation email sent.',
    },
  ],
  hiring_manager_email: 'hiring.manager@company.com',
  total_scheduled: 2,
  scheduling_summary: 'Scheduled interviews for 2 shortlisted candidates. 1 confirmed, 1 with proposed slots awaiting confirmation.',
}

// --- Page ---
export default function Page() {
  const [activeView, setActiveView] = useState<ViewType>('screening')
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [jobTitle, setJobTitle] = useState('')
  const [screeningSummary, setScreeningSummary] = useState('')
  const [schedulingData, setSchedulingData] = useState<SchedulingResult | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [useSampleData, setUseSampleData] = useState(false)

  const displayCandidates = useSampleData ? SAMPLE_CANDIDATES : candidates
  const displayJobTitle = useSampleData ? SAMPLE_SCREENING.job_title : jobTitle
  const displayScreeningSummary = useSampleData ? SAMPLE_SCREENING.screening_summary : screeningSummary
  const displaySchedulingData = useSampleData ? SAMPLE_SCHEDULING : schedulingData

  const handleScreeningComplete = (data: ScreeningResult) => {
    setCandidates(Array.isArray(data?.candidates) ? data.candidates : [])
    setJobTitle(data?.job_title ?? '')
    setScreeningSummary(data?.screening_summary ?? '')
    setActiveView('candidates')
  }

  const handleScheduleComplete = (data: SchedulingResult) => {
    setSchedulingData(data)
    setActiveView('tracker')
  }

  const handleSchedulingUpdate = (data: SchedulingResult) => {
    setSchedulingData(data)
  }

  const candidateCount = displayCandidates.length
  const interviewCount = Array.isArray(displaySchedulingData?.scheduled_interviews) ? displaySchedulingData.scheduled_interviews.length : 0

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans">
        <div className="flex min-h-screen" style={{ background: 'linear-gradient(135deg, hsl(210 20% 97%) 0%, hsl(220 25% 95%) 35%, hsl(200 20% 96%) 70%, hsl(230 15% 97%) 100%)' }}>
          {/* Sidebar */}
          <aside className="w-[240px] flex-shrink-0 border-r border-border bg-[hsl(210,40%,97%)] flex flex-col">
            <div className="p-5 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
                  <Zap className="h-4 w-4 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-base font-bold tracking-tight text-foreground" style={{ letterSpacing: '-0.01em' }}>RecruitFlow</h1>
                  <p className="text-[10px] text-muted-foreground leading-none">AI-Powered Hiring</p>
                </div>
              </div>
            </div>

            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map(item => {
                const isActive = activeView === item.key
                const count = item.key === 'candidates' ? candidateCount : item.key === 'tracker' ? interviewCount : 0
                return (
                  <button
                    key={item.key}
                    onClick={() => setActiveView(item.key)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${isActive ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
                  >
                    {item.icon}
                    <span className="flex-1 text-left">{item.label}</span>
                    {count > 0 && (
                      <Badge variant={isActive ? 'secondary' : 'outline'} className="text-[10px] h-5 min-w-[20px] flex items-center justify-center">
                        {count}
                      </Badge>
                    )}
                  </button>
                )
              })}
            </nav>

            {/* Agent Status */}
            <div className="p-4 border-t border-border">
              <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-2">Agents</p>
              <div className="space-y-2">
                {AGENTS.map(agent => {
                  const isActive = activeAgentId === agent.id
                  return (
                    <div key={agent.id} className="flex items-start gap-2">
                      <div className={`h-2 w-2 rounded-full mt-1.5 flex-shrink-0 ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-border'}`} />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">{agent.name}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{agent.purpose}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </aside>

          {/* Main content */}
          <main className="flex-1 flex flex-col min-w-0">
            {/* Top bar */}
            <header className="h-14 border-b border-border bg-white/60 backdrop-blur-md flex items-center justify-between px-6 flex-shrink-0">
              <div className="flex items-center gap-2">
                {activeAgentId && (
                  <div className="flex items-center gap-1.5 text-xs text-emerald-600">
                    <Activity className="h-3.5 w-3.5 animate-pulse" />
                    Processing...
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                <Switch
                  id="sample-toggle"
                  checked={useSampleData}
                  onCheckedChange={setUseSampleData}
                />
              </div>
            </header>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 lg:p-8">
              {activeView === 'screening' && (
                <ScreeningDashboard
                  onScreeningComplete={handleScreeningComplete}
                  activeAgentId={activeAgentId}
                  setActiveAgentId={setActiveAgentId}
                />
              )}
              {activeView === 'candidates' && (
                <CandidateReview
                  candidates={displayCandidates}
                  jobTitle={displayJobTitle}
                  screeningSummary={displayScreeningSummary}
                  onScheduleComplete={handleScheduleComplete}
                  activeAgentId={activeAgentId}
                  setActiveAgentId={setActiveAgentId}
                />
              )}
              {activeView === 'tracker' && (
                <InterviewTracker
                  schedulingData={displaySchedulingData}
                  onSchedulingUpdate={handleSchedulingUpdate}
                  activeAgentId={activeAgentId}
                  setActiveAgentId={setActiveAgentId}
                />
              )}
            </div>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
