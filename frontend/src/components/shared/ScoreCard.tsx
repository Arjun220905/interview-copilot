import { useEffect, useState } from 'react'

interface ScoreCardProps {
  title: string
  score: number | null
  color: string
  delay?: number
}

export default function ScoreCard({ title, score, color, delay = 0 }: ScoreCardProps) {
  const [animatedScore, setAnimatedScore] = useState(0)

  useEffect(() => {
    if (score === null) return
    const timeout = setTimeout(() => {
      let current = 0
      const increment = score / 50
      const timer = setInterval(() => {
        current += increment
        if (current >= score) {
          setAnimatedScore(score)
          clearInterval(timer)
        } else {
          setAnimatedScore(Math.floor(current))
        }
      }, 20)
      return () => clearInterval(timer)
    }, delay)
    return () => clearTimeout(timeout)
  }, [score, delay])

  const circumference = 2 * Math.PI * 45
  const offset = circumference - (animatedScore / 100) * circumference

  return (
    <div className="bg-surface border border-line rounded-lg p-6 flex flex-col items-center justify-center hover:border-line transition-all">
      <div className="relative w-32 h-32">
        <svg className="transform -rotate-90 w-32 h-32">
          <circle
            cx="64"
            cy="64"
            r="45"
            stroke="currentColor"
            strokeWidth="8"
            fill="transparent"
            className="text-wash"
          />
          <circle
            cx="64"
            cy="64"
            r="45"
            stroke={color}
            strokeWidth="8"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-1000 ease-out"
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-3xl font-bold">{score === null ? '–' : animatedScore}</span>
        </div>
      </div>
      <h3 className="mt-4 text-lg font-semibold text-center">{title}</h3>
    </div>
  )
}
