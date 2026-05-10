export async function generateSuggestion(
  transcript: string
) {
  const text = transcript.toLowerCase()

  /*
  =========================================
  REACT
  =========================================
  */

  if (text.includes('react')) {
    return `
Mention hooks, reusable components,
state management, and performance optimization.
`
  }

  /*
  =========================================
  NODE
  =========================================
  */

  if (
    text.includes('node') ||
    text.includes('backend')
  ) {
    return `
Explain REST APIs, async operations,
and scalability improvements.
`
  }

  /*
  =========================================
  SOCKET.IO
  =========================================
  */

  if (
    text.includes('socket') ||
    text.includes('realtime')
  ) {
    return `
Talk about websocket events,
low latency updates, and room architecture.
`
  }

  /*
  =========================================
  DATABASE
  =========================================
  */

  if (
    text.includes('mongodb') ||
    text.includes('sql') ||
    text.includes('database')
  ) {
    return `
Explain schema design,
query optimization, and indexing.
`
  }

  /*
  =========================================
  PROJECTS
  =========================================
  */

  if (
    text.includes('project') ||
    text.includes('built')
  ) {
    return `
Describe the problem,
your solution,
tech stack,
and measurable impact.
`
  }

  /*
  =========================================
  DEFAULT
  =========================================
  */

  return `
Keep answers concise,
confident,
and structured using STAR format.
`
}