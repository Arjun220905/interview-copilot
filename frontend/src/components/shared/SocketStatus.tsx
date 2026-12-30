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
    <p role="status" title={lastEvent || undefined} className={`flex items-center gap-2 text-sm ${isConnected ? 'text-muted' : 'text-bad'}`}>
      <span className={`h-2 w-2 rounded-full ${isConnected ? 'bg-accent' : 'bg-bad'}`} aria-hidden="true" />
      {isConnected ? 'Connected' : 'Not connected'}
    </p>
  )
}
