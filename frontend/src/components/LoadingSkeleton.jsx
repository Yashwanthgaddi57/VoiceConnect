const LoadingSkeleton = ({ type = 'room' }) => {
  if (type === 'room') {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 animate-pulse">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="h-6 bg-gray-200 rounded w-3/4 mb-3"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
          <div className="w-3 h-3 bg-gray-200 rounded-full"></div>
        </div>
        <div className="mb-4">
          <div className="w-full bg-gray-200 rounded-full h-2"></div>
        </div>
        <div className="h-12 bg-gray-200 rounded-lg"></div>
      </div>
    )
  }

  if (type === 'participant') {
    return (
      <div className="bg-white rounded-lg shadow-md p-4 animate-pulse">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
          <div className="flex-1">
            <div className="h-5 bg-gray-200 rounded w-32 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-24"></div>
          </div>
          <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
        </div>
      </div>
    )
  }

  return null
}

export default LoadingSkeleton
