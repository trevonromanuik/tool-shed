'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import { useSession } from 'next-auth/react'
import type { 
  ServerToClientEvents, 
  ClientToServerEvents 
} from '@/lib/socket'

type SocketInstance = Socket<ServerToClientEvents, ClientToServerEvents>

interface SocketContextType {
  socket: SocketInstance | null
  isConnected: boolean
  transport: string
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
  transport: 'N/A',
})

export const useSocketContext = () => {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocketContext must be used within a SocketProvider')
  }
  return context
}

interface SocketProviderProps {
  children: React.ReactNode
}

export const SocketProvider = ({ children }: SocketProviderProps) => {
  const { data: session, status } = useSession()
  const [socket, setSocket] = useState<SocketInstance | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [transport, setTransport] = useState('N/A')

  useEffect(() => {
    if (status === 'loading') return
    if (!session?.user) {
      // Clean up socket if user is not authenticated
      if (socket) {
        socket.disconnect()
        setSocket(null)
        setIsConnected(false)
        setTransport('N/A')
      }
      return
    }

    // Initialize socket connection only if user is authenticated
    const socketInstance: SocketInstance = io({
      path: '/api/socket/io',
      addTrailingSlash: false,
      autoConnect: true,
    })

    const onConnect = () => {
      console.log('Socket connected')
      setIsConnected(true)
      setTransport(socketInstance.io.engine.transport.name)

      socketInstance.io.engine.on('upgrade', (transport) => {
        setTransport(transport.name)
      })
    }

    const onDisconnect = (reason: string) => {
      console.log('Socket disconnected:', reason)
      setIsConnected(false)
      setTransport('N/A')
    }

    const onConnectError = (error: Error) => {
      console.error('Socket connection error:', error)
      setIsConnected(false)
    }

    socketInstance.on('connect', onConnect)
    socketInstance.on('disconnect', onDisconnect)
    socketInstance.on('connect_error', onConnectError)

    setSocket(socketInstance)

    return () => {
      socketInstance.off('connect', onConnect)
      socketInstance.off('disconnect', onDisconnect)
      socketInstance.off('connect_error', onConnectError)
      socketInstance.disconnect()
      setSocket(null)
      setIsConnected(false)
      setTransport('N/A')
    }
  }, [session, status, socket])

  return (
    <SocketContext.Provider value={{ socket, isConnected, transport }}>
      {children}
    </SocketContext.Provider>
  )
}
