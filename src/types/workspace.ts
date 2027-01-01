export interface Site {
  _id: string
  name: string
  url: string
  status: 'active' | 'paused'
  lastAuditAt: string | null
  nextAuditAt: string
}
export interface Page {
  url?: string
  statusCode?: number
  performance?: { responseTimeMs?: number; pageSizeBytes?: number }
  security?: { https?: boolean }
  seo?: {
    title?: string
    description?: string
    h1Count?: number
    headingCount?: number
    hasCanonical?: boolean
    hasStructuredData?: boolean
  }
  accessibility?: {
    totalImages?: number
    imagesWithoutAlt?: number
    unlabeledInputs?: number
    hasLanguage?: boolean
  }
}
interface FileCheck {
  available?: boolean
  statusCode?: number | null
}
export interface Report {
  score?: number
  categoryScores?: Record<string, number>
  issues?: {
    code: string
    message: string
    url: string | null
    category: string
  }[]
  websiteUrl?: string
  pages?: Page[]
  robots?: FileCheck
  sitemap?: FileCheck
  failedLinks?: { url?: string; reason?: string }[]
}
export interface Advice {
  summary: string
  recommendations: {
    category: string
    priority: 'high' | 'medium' | 'low'
    issue: string
    evidence: string
    suggestion: string
  }[]
}
export interface Audit {
  _id: string
  websiteId: string
  scheduledAt: string
  completedAt: string | null
  status: 'pending' | 'running' | 'completed' | 'failed'
  score: number | null
  error?: string
  report?: Report | null
  aiStatus?: 'pending' | 'completed' | 'failed' | 'skipped'
  aiRecommendations?: Advice | null
}
export type Action =
  | { kind: 'edit'; site: Site; changes: Partial<Pick<Site, 'name' | 'url'>> }
  | { kind: 'add'; name: string; url: string }
  | { kind: 'pause' | 'resume' | 'delete' | 'audit'; site: Site }
