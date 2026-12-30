import AnalyticsDashboard from '../components/dashboard/AnalyticsDashboard'
import Navbar from '../components/shared/Navbar'

export default function AnalyticsPage() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <Navbar />
      
      {/* Header */}
      <div className="border-b border-line bg-paper">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          <div>
            <h1 className="text-3xl font-bold">Progress</h1>
            <p className="text-muted mt-1">How your scores change between interviews</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <AnalyticsDashboard />
      </div>
    </div>
  )
}
