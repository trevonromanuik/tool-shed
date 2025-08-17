'use client'

import { useEffect, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import { useSession } from 'next-auth/react'
import type {
  ServerToClientEvents,
  ClientToServerEvents
} from '@/lib/socket'

// Type definitions for message and notification objects
interface MessageData {
  id: string
  conversationId: string
  senderId: string
  senderName: string
  content: string
  messageType: string
  createdAt: string
}

interface NotificationData {
  id: string
  title: string
  message: string
  type: string
  createdAt: string
  isRead?: boolean
}

type SocketInstance = Socket<ServerToClientEvents, ClientToServerEvents>

export const useSocket = () => {
  const { data: session, status } = useSession()
  const [isConnected, setIsConnected] = useState(false)
  const [transport, setTransport] = useState('N/A')
  const socketRef = useRef<SocketInstance | null>(null)

  useEffect(() => {
    if (status === 'loading') return
    if (!session?.user) return

    // Initialize socket connection
    const socketInstance: SocketInstance = io({
      path: '/api/socket/io',
      addTrailingSlash: false,
    })

    socketRef.current = socketInstance

    const onConnect = () => {
      setIsConnected(true)
      setTransport(socketInstance.io.engine.transport.name)

      socketInstance.io.engine.on('upgrade', (transport) => {
        setTransport(transport.name)
      })
    }

    const onDisconnect = () => {
      setIsConnected(false)
      setTransport('N/A')
    }

    socketInstance.on('connect', onConnect)
    socketInstance.on('disconnect', onDisconnect)

    return () => {
      socketInstance.off('connect', onConnect)
      socketInstance.off('disconnect', onDisconnect)
      socketInstance.disconnect()
      socketRef.current = null
    }
  }, [session, status])

  return {
    socket: socketRef.current,
    isConnected,
    transport,
  }
}

// Hook for managing conversation connections
export const useConversation = (conversationId: string | null) => {
  const { socket, isConnected } = useSocket()
  const [messages, setMessages] = useState<MessageData[]>([])
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!socket || !isConnected || !conversationId) return

    // Join the conversation
    socket.emit('conversation:join', conversationId)

    // Listen for new messages
    const handleNewMessage = (message: MessageData) => {
      setMessages(prev => [...prev, message])
    }

    // Listen for typing indicators
    const handleUserTyping = (data: { userId: string; userName: string }) => {
      setTypingUsers(prev => new Set([...prev, data.userId]))
    }

    const handleUserStopTyping = (data: { userId: string }) => {
      setTypingUsers(prev => {
        const newSet = new Set(prev)
        newSet.delete(data.userId)
        return newSet
      })
    }

    socket.on('message:new', handleNewMessage)
    socket.on('user:typing', handleUserTyping)
    socket.on('user:stop-typing', handleUserStopTyping)

    return () => {
      socket.off('message:new', handleNewMessage)
      socket.off('user:typing', handleUserTyping)
      socket.off('user:stop-typing', handleUserStopTyping)
      socket.emit('conversation:leave', conversationId)
    }
  }, [socket, isConnected, conversationId])

  const sendMessage = (content: string, messageType?: string, images?: string[]) => {
    if (!socket || !conversationId) return

    socket.emit('message:send', {
      conversationId,
      content,
      messageType,
      images,
    })
  }

  const startTyping = () => {
    if (!socket || !conversationId) return
    socket.emit('typing:start', conversationId)
  }

  const stopTyping = () => {
    if (!socket || !conversationId) return
    socket.emit('typing:stop', conversationId)
  }

  return {
    messages,
    typingUsers,
    sendMessage,
    startTyping,
    stopTyping,
    isConnected,
  }
}

// Hook for managing notifications
export const useNotifications = () => {
  const { socket, isConnected } = useSocket()
  const [notifications, setNotifications] = useState<NotificationData[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!socket || !isConnected) return

    const handleNewNotification = (notification: NotificationData) => {
      setNotifications(prev => [notification, ...prev])
      setUnreadCount(prev => prev + 1)
    }

    socket.on('notification:new', handleNewNotification)

    return () => {
      socket.off('notification:new', handleNewNotification)
    }
  }, [socket, isConnected])

  const markAsRead = (notificationId: string) => {
    setNotifications(prev =>
      prev.map(notif =>
        notif.id === notificationId ? { ...notif, isRead: true } : notif
      )
    )
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  const markAllAsRead = () => {
    setNotifications(prev =>
      prev.map(notif => ({ ...notif, isRead: true }))
    )
    setUnreadCount(0)
  }

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    isConnected,
  }
}
