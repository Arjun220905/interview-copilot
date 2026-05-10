import { memo } from 'react'

interface LoadingSkeletonProps {
  type?: 'card' | 'chart' | 'table'
  count?: number
}

function LoadingSkeleton({ type = 'card', count = 1 }: LoadingSkeletonProps) {
  const renderCard = () => (
    <div className="bg-neutral-900 border border-white/10 rounded-2xl p-6 animate-pulse">
      <div className="h-4 bg-neutral-800 rounded w-1/2 mb-4"></div>
      <div className="h-8 bg-neutral-800 rounded w-1/3 mb-4"></div>
      <div className="h-2 bg-neutral-800 rounded w-full"></div>
    </div>
  )

  const renderChart = () => (
    <div className="bg-neutral-900 border border-white/10 rounded-2xl p-6 animate-pulse">
      <div className="h-4 bg-neutral-800 rounded w-1/3 mb-4"></div>
      <div className="h-48 bg-neutral-800 rounded"></div>
    </div>
  )

  const renderTable = () => (
    <div className="bg-neutral-900 border border-white/10 rounded-2xl p-6 animate-pulse">
      <div className="h-6 bg-neutral-800 rounded w-1/4 mb-6"></div>
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 bg-neutral-800 rounded"></div>
        ))}
      </div>
    </div>
  )

  const renderSkeleton = () => {
    switch (type) {
      case 'chart':
        return renderChart()
      case 'table':
        return renderTable()
      default:
        return renderCard()
    }
  }

  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index}>{renderSkeleton()}</div>
      ))}
    </>
  )
}

export default memo(LoadingSkeleton)
