const ConnectionBadge = ({ state }) => {
  const stateConfig = {
    disconnected: {
      text: 'Disconnected',
      className: 'bg-gray-500 text-white',
    },
    connecting: {
      text: 'Connecting...',
      className: 'bg-yellow-500 text-white animate-pulse',
    },
    connected: {
      text: 'Connected',
      className: 'bg-green-500 text-white',
    },
    reconnecting: {
      text: 'Reconnecting...',
      className: 'bg-orange-500 text-white animate-pulse',
    },
    failed: {
      text: 'Connection Failed',
      className: 'bg-red-500 text-white',
    },
  }

  const config = stateConfig[state] || stateConfig.disconnected

  return (
    <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${config.className}`}>
      <div className="w-2 h-2 rounded-full bg-white mr-2"></div>
      {config.text}
    </div>
  )
}

export default ConnectionBadge
