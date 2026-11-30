import { useEffect, useState, useSyncExternalStore } from 'react'
import { socket } from '../../services/socket'

function subscribeConnection(onChange: () => void) {
  socket.on('connect', onChange)
  socket.on('disconnect', onChange)
  return () => {
    socket.off('connect', onChange)
    socket.off('disconnect', onChange)
  }
}

export default function SocketStatus() {
  const isConnected = useSyncExternalStore(subscribeConnection, () => socket.connected)
  const [lastEvent, setLastEvent] = useState(socket.connected ? 'Already connected' : '')

  useEffect(() => {
    const onConnect = () => {
      console.log('✅ Socket Connected')
      setLastEvent('Connected')
    }

    const onDisconnect = () => {
      console.log('❌ Socket Disconnected')
      setLastEvent('Disconnected')
    }

    const onConnectError = (error: Error) => {
      console.error('🔴 Socket Connection Error:', error)
      setLastEvent(`Error: ${error.message}`)
    }

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    socket.on('connect_error', onConnectError)

    return () => {
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.off('connect_error', onConnectError)
    }
  }, [])

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className={`rounded-lg border px-4 py-2 text-sm backdrop-blur-xl ${
        isConnected 
          ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' 
          : 'border-red-500/20 bg-red-500/10 text-red-300'
      }`}>
        <div className="flex items-center gap-2">
          <div className={`h-2 w-2 rounded-full ${
            isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'
          }`} />
          <span className="font-medium">
            {isConnected ? 'Socket Connected' : 'Socket Disconnected'}
          </span>
        </div>
        {lastEvent && (
          <div className="mt-1 text-xs opacity-70">
            {lastEvent}
          </div>
        )}
      </div>
    </div>
  )
}
