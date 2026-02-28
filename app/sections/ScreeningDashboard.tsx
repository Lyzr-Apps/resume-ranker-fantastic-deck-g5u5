'use client'

import React, { useState, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { uploadFiles, callAIAgent } from '@/lib/aiAgent'
import { FileText, Upload, X, Loader2, Search, CheckCircle2, AlertCircle } from 'lucide-react'

const SCREENING_AGENT_ID = '69a2fa8048ec00882c2a195f'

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

interface ScreeningDashboardProps {
  onScreeningComplete: (data: ScreeningResult) => void
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}

export default function ScreeningDashboard({ onScreeningComplete, activeAgentId, setActiveAgentId }: ScreeningDashboardProps) {
  const [jobDescription, setJobDescription] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const canSubmit = jobDescription.trim().length > 0 && files.length > 0 && !isProcessing

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true)
    else if (e.type === 'dragleave') setDragActive(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    const droppedFiles = Array.from(e.dataTransfer.files)
    if (droppedFiles.length > 0) {
      setFiles(prev => [...prev, ...droppedFiles])
    }
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : []
    if (selected.length > 0) {
      setFiles(prev => [...prev, ...selected])
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleScreenAndRank = async () => {
    if (!canSubmit) return
    setIsProcessing(true)
    setError(null)
    setSuccessMsg(null)
    setActiveAgentId(SCREENING_AGENT_ID)

    try {
      const uploadResult = await uploadFiles(files)
      if (!uploadResult?.success) {
        setError('Failed to upload resumes. Please try again.')
        setIsProcessing(false)
        setActiveAgentId(null)
        return
      }

      const message = `Job Description:\n${jobDescription}\n\nPlease analyze the uploaded resumes against this job description and score each candidate on skills match, experience level, education, cultural fit, and deal-breakers. Return a ranked list.`

      const result = await callAIAgent(message, SCREENING_AGENT_ID, {
        assets: uploadResult.asset_ids,
      })

      if (result?.success) {
        const agentData = result?.response?.result
        const screeningResult: ScreeningResult = {
          candidates: Array.isArray(agentData?.candidates) ? agentData.candidates : [],
          job_title: agentData?.job_title ?? 'Unknown Position',
          total_candidates: agentData?.total_candidates ?? 0,
          screening_summary: agentData?.screening_summary ?? '',
        }
        setSuccessMsg(`Successfully screened ${screeningResult.candidates.length} candidate(s)`)
        onScreeningComplete(screeningResult)
      } else {
        setError('Screening failed. Please check inputs and try again.')
      }
    } catch (err) {
      setError('An unexpected error occurred during screening.')
    } finally {
      setIsProcessing(false)
      setActiveAgentId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Screening Dashboard</h2>
        <p className="text-sm text-muted-foreground mt-1">Upload resumes and a job description to screen and rank candidates</p>
      </div>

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

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Column: Job Description */}
        <div className="lg:col-span-2">
          <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-md rounded-xl h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                Job Description
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Paste job description here..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                className="min-h-[320px] resize-none text-sm leading-relaxed bg-white/50 border-border rounded-xl focus:ring-1 focus:ring-primary/20"
                disabled={isProcessing}
              />
              <p className="text-xs text-muted-foreground mt-2">
                {jobDescription.length > 0 ? `${jobDescription.split(/\s+/).filter(Boolean).length} words` : 'Include role requirements, qualifications, and nice-to-haves'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Resume Upload */}
        <div className="lg:col-span-3">
          <Card className="bg-white/75 backdrop-blur-md border border-white/20 shadow-md rounded-xl h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Upload className="h-4 w-4 text-muted-foreground" />
                Resume Upload
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex flex-col items-center justify-center min-h-[200px] border-2 border-dashed rounded-xl p-8 cursor-pointer transition-all duration-200 ${dragActive ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-border hover:border-primary/40 hover:bg-secondary/30'}`}
              >
                <Upload className={`h-10 w-10 mb-3 ${dragActive ? 'text-primary' : 'text-muted-foreground'}`} />
                <p className="text-sm font-medium text-foreground">
                  {dragActive ? 'Drop files here' : 'Drag and drop resumes here'}
                </p>
                <p className="text-xs text-muted-foreground mt-1">or click to browse files</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleFileInput}
                  className="hidden"
                />
              </div>

              {files.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {files.length} file{files.length !== 1 ? 's' : ''} selected
                  </p>
                  <div className="max-h-[140px] overflow-y-auto space-y-1.5">
                    {files.map((file, idx) => (
                      <div key={idx} className="flex items-center gap-2 p-2 bg-secondary/50 rounded-lg text-sm group">
                        <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <span className="truncate flex-1 text-foreground">{file.name}</span>
                        <span className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(0)}KB</span>
                        <button
                          onClick={(e) => { e.stopPropagation(); removeFile(idx) }}
                          className="p-0.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100"
                          disabled={isProcessing}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Screen & Rank CTA */}
      <div className="flex justify-end">
        <Button
          onClick={handleScreenAndRank}
          disabled={!canSubmit}
          className="px-8 py-2.5 text-sm font-medium rounded-xl shadow-md"
          size="lg"
        >
          {isProcessing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Screening Candidates...
            </>
          ) : (
            <>
              <Search className="mr-2 h-4 w-4" />
              Screen & Rank
            </>
          )}
        </Button>
      </div>

      {/* Processing skeleton */}
      {isProcessing && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Analyzing resumes against job requirements...</p>
          {[1, 2, 3].map((i) => (
            <Card key={i} className="bg-white/75 backdrop-blur-md border border-white/20 shadow-md rounded-xl">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full bg-muted animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-1/3 bg-muted animate-pulse rounded" />
                    <div className="h-3 w-1/4 bg-muted animate-pulse rounded" />
                  </div>
                  <div className="h-8 w-16 bg-muted animate-pulse rounded-lg" />
                </div>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((j) => (
                    <div key={j} className="h-6 w-20 bg-muted animate-pulse rounded-full" />
                  ))}
                </div>
                <div className="h-3 w-full bg-muted animate-pulse rounded" />
                <div className="h-3 w-2/3 bg-muted animate-pulse rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
