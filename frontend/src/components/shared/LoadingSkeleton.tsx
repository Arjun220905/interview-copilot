import { memo } from 'react'

interface LoadingSkeletonProps {
  type?: 'card' | 'chart' | 'table'
  count?: number
}

function LoadingSkeleton({ type = 'card', count = 1 }: LoadingSkeletonProps) {
  const renderCard = () => (
    <div className="bg-surface border border-line rounded-lg p-6 animate-pulse">
      <div className="h-4 bg-wash rounded w-1/2 mb-4"></div>
      <div className="h-8 bg-wash rounded w-1/3 mb-4"></div>
      <div className="h-2 bg-wash rounded w-full"></div>
    </div>
  )

  const renderChart = () => (
    <div className="bg-surface border border-line rounded-lg p-6 animate-pulse">
      <div className="h-4 bg-wash rounded w-1/3 mb-4"></div>
      <div className="h-48 bg-wash rounded"></div>
    </div>
  )

  const renderTable = () => (
    <div className="bg-surface border border-line rounded-lg p-6 animate-pulse">
      <div className="h-6 bg-wash rounded w-1/4 mb-6"></div>
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 bg-wash rounded"></div>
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
