import { useState } from 'react'
import { Link } from 'react-router-dom'
import AnalyticsDashboard from '../components/dashboard/AnalyticsDashboard'
import Navbar from '../components/shared/Navbar'
import StartInterviewModal from '../components/shared/StartInterviewModal'
import { useAuth } from '../context/AuthContext'

export default function DashboardPage() {
  const { user } = useAuth()
  const [isModalOpen, setIsModalOpen] = useState(false)

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Welcome, {user?.name}</h1>
            <p className="mt-1 text-muted">Practise with live feedback, then replay what you said.</p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm font-semibold">
            <Link to="/reports" className="rounded-md border border-line bg-surface px-4 py-2.5 hover:bg-wash">Open sessions</Link>
            <button type="button" onClick={() => setIsModalOpen(true)} className="rounded-md bg-accent px-4 py-2.5 text-white hover:bg-accent-strong">
              Start interview
            </button>
          </div>
        </div>
        <section id="analytics-coach" aria-labelledby="progress-title" className="mt-12 scroll-mt-24">
          <h2 id="progress-title" className="mb-5 text-xl font-semibold">Your progress</h2>
          <AnalyticsDashboard />
        </section>
      </main>
      <StartInterviewModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  )
}
