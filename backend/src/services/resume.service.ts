/*
========================================
RESUME SERVICE
Extracts text from PDF buffer, detects skills/tech,
generates contextual interview questions.
No external NLP libraries — pure TypeScript.
========================================
*/

export interface ResumeMetadata {
  fileName: string
  uploadedAt: Date
  detectedSkills: string[]
  detectedFrameworks: string[]
  detectedTechnologies: string[]
  projects: string[]
  experienceLevel: 'junior' | 'mid' | 'senior'
  rawTextLength: number
}

export interface GeneratedQuestion {
  question: string
  category: 'technical' | 'behavioral' | 'project' | 'system-design'
  skill: string
  difficulty: 'easy' | 'medium' | 'hard'
}

// ─── Skill taxonomy ───────────────────────────────────────────────────────────

const SKILL_MAP: Record<string, { category: 'framework' | 'language' | 'tool' | 'db'; questions: GeneratedQuestion[] }> = {
  react: {
    category: 'framework',
    questions: [
      { question: 'Explain the difference between useMemo and useCallback, and when you would use each.', category: 'technical', skill: 'React', difficulty: 'medium' },
      { question: 'How do you prevent unnecessary re-renders in a large React application?', category: 'technical', skill: 'React', difficulty: 'medium' },
      { question: 'Walk me through how React reconciliation works under the hood.', category: 'technical', skill: 'React', difficulty: 'hard' },
      { question: 'Describe a performance bottleneck you encountered in a React app and how you resolved it.', category: 'behavioral', skill: 'React', difficulty: 'medium' },
    ]
  },
  'next.js': {
    category: 'framework',
    questions: [
      { question: 'What is the difference between getServerSideProps, getStaticProps, and ISR in Next.js?', category: 'technical', skill: 'Next.js', difficulty: 'medium' },
      { question: 'How does the Next.js App Router differ from the Pages Router?', category: 'technical', skill: 'Next.js', difficulty: 'medium' },
    ]
  },
  vue: {
    category: 'framework',
    questions: [
      { question: 'Explain the Vue 3 Composition API and how it improves on the Options API.', category: 'technical', skill: 'Vue', difficulty: 'medium' },
      { question: 'How does Vue\'s reactivity system work internally?', category: 'technical', skill: 'Vue', difficulty: 'hard' },
    ]
  },
  angular: {
    category: 'framework',
    questions: [
      { question: 'Explain Angular\'s change detection strategy and when you would use OnPush.', category: 'technical', skill: 'Angular', difficulty: 'hard' },
      { question: 'How do Angular services and dependency injection work?', category: 'technical', skill: 'Angular', difficulty: 'medium' },
    ]
  },
  'node.js': {
    category: 'framework',
    questions: [
      { question: 'How does the Node.js event loop work, and what are its phases?', category: 'technical', skill: 'Node.js', difficulty: 'hard' },
      { question: 'Explain the difference between process.nextTick and setImmediate.', category: 'technical', skill: 'Node.js', difficulty: 'hard' },
      { question: 'How would you handle backpressure in a Node.js stream?', category: 'technical', skill: 'Node.js', difficulty: 'hard' },
    ]
  },
  express: {
    category: 'framework',
    questions: [
      { question: 'How does Express middleware work, and how would you write custom error-handling middleware?', category: 'technical', skill: 'Express', difficulty: 'medium' },
      { question: 'How would you structure a large Express application for scalability?', category: 'technical', skill: 'Express', difficulty: 'medium' },
    ]
  },
  'spring boot': {
    category: 'framework',
    questions: [
      { question: 'How does Spring Boot auto-configuration work?', category: 'technical', skill: 'Spring Boot', difficulty: 'medium' },
      { question: 'Explain Spring Security and how you would implement JWT authentication.', category: 'technical', skill: 'Spring Boot', difficulty: 'hard' },
      { question: 'What is the difference between @RestController and @Controller in Spring?', category: 'technical', skill: 'Spring Boot', difficulty: 'easy' },
    ]
  },
  django: {
    category: 'framework',
    questions: [
      { question: 'Explain Django\'s ORM and how you would optimize a slow query.', category: 'technical', skill: 'Django', difficulty: 'medium' },
      { question: 'How does Django\'s middleware pipeline work?', category: 'technical', skill: 'Django', difficulty: 'medium' },
    ]
  },
  typescript: {
    category: 'language',
    questions: [
      { question: 'What is the difference between interface and type in TypeScript?', category: 'technical', skill: 'TypeScript', difficulty: 'easy' },
      { question: 'Explain TypeScript generics and give a real-world use case.', category: 'technical', skill: 'TypeScript', difficulty: 'medium' },
      { question: 'How do conditional types and mapped types work in TypeScript?', category: 'technical', skill: 'TypeScript', difficulty: 'hard' },
    ]
  },
  python: {
    category: 'language',
    questions: [
      { question: 'Explain Python\'s GIL and how it affects multithreading.', category: 'technical', skill: 'Python', difficulty: 'hard' },
      { question: 'What are Python decorators and how do you implement one?', category: 'technical', skill: 'Python', difficulty: 'medium' },
    ]
  },
  java: {
    category: 'language',
    questions: [
      { question: 'Explain the difference between HashMap and ConcurrentHashMap in Java.', category: 'technical', skill: 'Java', difficulty: 'medium' },
      { question: 'How does Java garbage collection work, and what are the different GC algorithms?', category: 'technical', skill: 'Java', difficulty: 'hard' },
    ]
  },
  golang: {
    category: 'language',
    questions: [
      { question: 'How do goroutines and channels work in Go?', category: 'technical', skill: 'Go', difficulty: 'medium' },
      { question: 'Explain Go\'s memory model and how it handles concurrency.', category: 'technical', skill: 'Go', difficulty: 'hard' },
    ]
  },
  mongodb: {
    category: 'db',
    questions: [
      { question: 'When would you embed a document vs. use a reference in MongoDB?', category: 'technical', skill: 'MongoDB', difficulty: 'medium' },
      { question: 'How do MongoDB indexes work, and how would you diagnose a slow query?', category: 'technical', skill: 'MongoDB', difficulty: 'hard' },
    ]
  },
  postgresql: {
    category: 'db',
    questions: [
      { question: 'Explain ACID properties and how PostgreSQL enforces them.', category: 'technical', skill: 'PostgreSQL', difficulty: 'medium' },
      { question: 'How would you design a database schema for a high-traffic e-commerce platform?', category: 'system-design', skill: 'PostgreSQL', difficulty: 'hard' },
    ]
  },
  redis: {
    category: 'db',
    questions: [
      { question: 'What are the different Redis data structures and when would you use each?', category: 'technical', skill: 'Redis', difficulty: 'medium' },
      { question: 'How would you implement a distributed rate limiter using Redis?', category: 'system-design', skill: 'Redis', difficulty: 'hard' },
    ]
  },
  docker: {
    category: 'tool',
    questions: [
      { question: 'Explain the difference between a Docker image and a container.', category: 'technical', skill: 'Docker', difficulty: 'easy' },
      { question: 'How would you optimize a Dockerfile to reduce image size?', category: 'technical', skill: 'Docker', difficulty: 'medium' },
    ]
  },
  kubernetes: {
    category: 'tool',
    questions: [
      { question: 'Explain the difference between a Deployment and a StatefulSet in Kubernetes.', category: 'technical', skill: 'Kubernetes', difficulty: 'medium' },
      { question: 'How does Kubernetes handle service discovery and load balancing?', category: 'technical', skill: 'Kubernetes', difficulty: 'hard' },
    ]
  },
  aws: {
    category: 'tool',
    questions: [
      { question: 'Explain the difference between EC2, ECS, and Lambda — when would you choose each?', category: 'technical', skill: 'AWS', difficulty: 'medium' },
      { question: 'How would you design a highly available architecture on AWS?', category: 'system-design', skill: 'AWS', difficulty: 'hard' },
    ]
  },
  graphql: {
    category: 'tool',
    questions: [
      { question: 'What is the N+1 problem in GraphQL and how do you solve it?', category: 'technical', skill: 'GraphQL', difficulty: 'hard' },
      { question: 'When would you choose GraphQL over REST?', category: 'technical', skill: 'GraphQL', difficulty: 'medium' },
    ]
  },
}

// Keywords that indicate seniority
const SENIOR_KEYWORDS = ['lead', 'architect', 'principal', 'staff', 'senior', 'manager', 'director', '5+ years', '6+ years', '7+ years', '8+ years']
const MID_KEYWORDS = ['mid', 'intermediate', '3+ years', '4+ years', '2+ years']

// Project section markers
const PROJECT_MARKERS = ['project', 'built', 'developed', 'created', 'implemented', 'designed', 'launched']

/*
========================================
EXTRACT TEXT FROM PDF BUFFER
Uses raw byte scanning — no external PDF library needed.
Extracts readable ASCII text from PDF content streams.
========================================
*/

export function extractTextFromPDF(buffer: Buffer): string {
  const raw = buffer.toString('latin1')
  const chunks: string[] = []

  // Extract text from BT...ET blocks (PDF text objects)
  const btEtRegex = /BT([\s\S]*?)ET/g
  let match: RegExpExecArray | null

  while ((match = btEtRegex.exec(raw)) !== null) {
    const block = match[1]
    // Extract string literals: (text) and <hex>
    const strRegex = /\(([^)\\]*(?:\\.[^)\\]*)*)\)|<([0-9A-Fa-f]+)>/g
    let strMatch: RegExpExecArray | null

    while ((strMatch = strRegex.exec(block)) !== null) {
      if (strMatch[1] !== undefined) {
        // Literal string — unescape PDF escape sequences
        const text = strMatch[1]
          .replace(/\\n/g, ' ')
          .replace(/\\r/g, ' ')
          .replace(/\\t/g, ' ')
          .replace(/\\\(/g, '(')
          .replace(/\\\)/g, ')')
          .replace(/\\\\/g, '\\')
          .replace(/[^\x20-\x7E]/g, ' ')
          .trim()
        if (text.length > 1) chunks.push(text)
      } else if (strMatch[2] !== undefined) {
        // Hex string
        const hex = strMatch[2]
        let text = ''
        for (let i = 0; i < hex.length - 1; i += 2) {
          const code = parseInt(hex.slice(i, i + 2), 16)
          if (code >= 32 && code <= 126) text += String.fromCharCode(code)
        }
        if (text.length > 1) chunks.push(text)
      }
    }
  }

  // Fallback: extract any readable ASCII sequences from the raw buffer
  if (chunks.length < 10) {
    const asciiRegex = /[\x20-\x7E]{4,}/g
    const fallbackMatches = raw.match(asciiRegex) ?? []
    // Filter out PDF syntax noise
    const filtered = fallbackMatches.filter(
      (s) => !/^(obj|endobj|stream|endstream|xref|trailer|startxref|<<|>>|\d+ \d+ R)$/.test(s.trim())
    )
    return filtered.join(' ')
  }

  return chunks.join(' ')
}

/*
========================================
DETECT SKILLS FROM RESUME TEXT
========================================
*/

export function detectSkills(text: string): Pick<ResumeMetadata, 'detectedSkills' | 'detectedFrameworks' | 'detectedTechnologies' | 'projects' | 'experienceLevel'> {
  const lower = text.toLowerCase()

  const detectedSkills: string[] = []
  const detectedFrameworks: string[] = []
  const detectedTechnologies: string[] = []

  for (const [key, meta] of Object.entries(SKILL_MAP)) {
    if (lower.includes(key)) {
      const display = key.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
      if (meta.category === 'framework') detectedFrameworks.push(display)
      else if (meta.category === 'language') detectedSkills.push(display)
      else detectedTechnologies.push(display)
    }
  }

  // Additional language detection not in SKILL_MAP questions
  const extraLanguages = ['javascript', 'rust', 'c++', 'c#', 'ruby', 'swift', 'kotlin', 'scala', 'php']
  for (const lang of extraLanguages) {
    if (lower.includes(lang) && !detectedSkills.includes(lang)) {
      detectedSkills.push(lang.charAt(0).toUpperCase() + lang.slice(1))
    }
  }

  // Extract project names (lines containing project markers)
  const lines = text.split(/[\n\r]+/)
  const projects: string[] = []
  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed.length > 10 && trimmed.length < 120) {
      const lowerLine = trimmed.toLowerCase()
      if (PROJECT_MARKERS.some(m => lowerLine.includes(m))) {
        projects.push(trimmed.slice(0, 80))
        if (projects.length >= 5) break
      }
    }
  }

  // Determine experience level
  let experienceLevel: 'junior' | 'mid' | 'senior' = 'junior'
  if (SENIOR_KEYWORDS.some(k => lower.includes(k))) experienceLevel = 'senior'
  else if (MID_KEYWORDS.some(k => lower.includes(k))) experienceLevel = 'mid'

  return { detectedSkills, detectedFrameworks, detectedTechnologies, projects, experienceLevel }
}

/*
========================================
GENERATE CONTEXTUAL QUESTIONS FROM DETECTED SKILLS
Returns up to maxQuestions, prioritising harder questions for senior candidates.
========================================
*/

export function generateQuestionsFromResume(
  metadata: Pick<ResumeMetadata, 'detectedSkills' | 'detectedFrameworks' | 'detectedTechnologies' | 'experienceLevel'>,
  maxQuestions = 8
): GeneratedQuestion[] {
  const allSkills = [
    ...metadata.detectedFrameworks,
    ...metadata.detectedSkills,
    ...metadata.detectedTechnologies,
  ]

  const pool: GeneratedQuestion[] = []

  for (const skill of allSkills) {
    const key = skill.toLowerCase()
    const entry = SKILL_MAP[key]
    if (entry) {
      pool.push(...entry.questions)
    }
  }

  // Add universal behavioral questions
  pool.push(
    { question: 'Tell me about a time you had to debug a critical production issue under pressure.', category: 'behavioral', skill: 'General', difficulty: 'medium' },
    { question: 'Describe a project where you had to make a significant architectural decision. What was your reasoning?', category: 'behavioral', skill: 'General', difficulty: 'medium' },
    { question: 'How do you approach learning a new technology or framework?', category: 'behavioral', skill: 'General', difficulty: 'easy' },
  )

  // For senior candidates, prefer hard questions
  const sorted = pool.sort((a, b) => {
    if (metadata.experienceLevel === 'senior') {
      const diffOrder = { hard: 0, medium: 1, easy: 2 }
      return diffOrder[a.difficulty] - diffOrder[b.difficulty]
    }
    const diffOrder = { easy: 0, medium: 1, hard: 2 }
    return diffOrder[a.difficulty] - diffOrder[b.difficulty]
  })

  // Deduplicate by question text
  const seen = new Set<string>()
  const unique = sorted.filter(q => {
    if (seen.has(q.question)) return false
    seen.add(q.question)
    return true
  })

  return unique.slice(0, maxQuestions)
}
