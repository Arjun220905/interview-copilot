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
    <div className="min-h-screen bg-black text-white">
      <Navbar />
      
      <div className="p-6 lg:p-10">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10">
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold">
                Welcome, {user?.name}
              </h1>

              <p className="text-neutral-400 mt-2">
                Your AI Interview Dashboard
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <div className="bg-neutral-900 p-6 rounded-2xl border border-white/10 hover:border-white/20 transition-all">
              <h2 className="text-xl font-semibold">
                Start Interview
              </h2>

              <p className="text-neutral-400 mt-2">
                Begin a live AI-assisted session.
              </p>

              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="mt-5 bg-indigo-500 hover:bg-indigo-600 px-4 py-2 rounded-lg transition-colors"
              >
                Open Session
              </button>
            </div>

            <div className="bg-neutral-900 p-6 rounded-2xl border border-white/10 hover:border-white/20 transition-all">
              <h2 className="text-xl font-semibold">
                Reports & Replay
              </h2>

              <p className="text-neutral-400 mt-2">
                View analytics, transcripts, and replay past interviews.
              </p>

              <Link to="/reports">
                <button type="button" className="mt-5 bg-indigo-500 hover:bg-indigo-600 px-4 py-2 rounded-lg transition-colors">
                  Open Reports
                </button>
              </Link>
            </div>

            <div className="bg-neutral-900 p-6 rounded-2xl border border-white/10 hover:border-white/20 transition-all">
              <h2 className="text-xl font-semibold">
                AI Coach
              </h2>

              <p className="text-neutral-400 mt-2">
                Personalized performance trends and coaching insights from your interviews.
              </p>

              <Link to="/analytics">
                <button type="button" className="mt-5 bg-indigo-500 hover:bg-indigo-600 px-4 py-2 rounded-lg transition-colors">
                  Open AI Coach
                </button>
              </Link>
            </div>
          </div>

          {/* Analytics Section — mirrored on /analytics (AI Coach) */}
          <div id="analytics-coach" className="scroll-mt-24 mt-10">
            <div className="mb-6">
              <h2 className="text-2xl font-bold">Performance Analytics</h2>
              <p className="text-neutral-400 mt-1">Track your interview performance over time</p>
            </div>
            <AnalyticsDashboard />
          </div>
        </div>
      </div>

      {/* Start Interview Modal */}
      <StartInterviewModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </div>
  )
}
