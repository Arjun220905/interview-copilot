import { ArrowLeft } from 'lucide-react'
import AnalyticsDashboard from '../components/dashboard/AnalyticsDashboard'
import Navbar from '../components/shared/Navbar'

export default function AnalyticsPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />
      
      {/* Header */}
      <div className="border-b border-white/10 bg-neutral-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div>
            <h1 className="text-3xl font-bold">Performance Analytics</h1>
            <p className="text-neutral-400 mt-1">Track your interview performance and progress</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnalyticsDashboard />
      </div>
    </div>
  )
}
