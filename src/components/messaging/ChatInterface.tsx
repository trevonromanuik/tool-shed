'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import MessageBubble from './MessageBubble'
import MessageInput from './MessageInput'
import { useConversation } from '@/lib/hooks/useSocket'

interface ChatInterfaceProps {
  conversationId: string
  onBack?: () => void
}

interface Message {
  id: string
  content: string
  senderId: string
  messageType: string
  images?: string
  isEdited?: boolean
  editedAt?: string
  createdAt: string
  metadata?: Record<string, unknown>
  sender: {
    id: string
    name: string
    profileImage?: string
  }
  replyTo?: {
    id: string
    content: string
    sender: {
      name: string
    }
  }
  readReceipts?: Array<{
    id: string
    userId: string
    readAt: string
    user: {
      id: string
      name: string
    }
  }>
}

export default function ChatInterface({ conversationId, onBack }: ChatInterfaceProps) {
  const { data: session } = useSession()
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [conversationInfo, setConversationInfo] = useState<{
    id: string
    title?: string
    tool?: { id: string; name: string }
    participants?: Array<{ userId: string; user: { id: string; name: string } }>
  } | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)

  // Use Socket.io hooks for real-time messaging
  const {
    messages: socketMessages,
    typingUsers,
    sendMessage,
    startTyping,
    stopTyping,
    isConnected,
  } = useConversation(conversationId)

  const fetchMessages = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/conversations/${conversationId}`)

      if (!response.ok) {
        throw new Error('Failed to fetch messages')
      }

      const data = await response.json()
      setMessages(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load messages')
    } finally {
      setLoading(false)
    }
  }, [conversationId])

  const fetchConversationInfo = useCallback(async () => {
    try {
      const response = await fetch(`/api/conversations?limit=1`)
      if (response.ok) {
        const conversations = await response.json()
        const conversation = conversations.find((c: { id: string }) => c.id === conversationId)
        setConversationInfo(conversation)
      }
    } catch (err) {
      console.error('Failed to fetch conversation info:', err)
    }
  }, [conversationId])

  const markMessagesAsRead = useCallback(async () => {
    try {
      await fetch(`/api/conversations/${conversationId}/read`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      })
    } catch (err) {
      console.error('Failed to mark messages as read:', err)
    }
  }, [conversationId])

  useEffect(() => {
    if (conversationId) {
      fetchMessages()
      fetchConversationInfo()
    }
  }, [conversationId, fetchMessages, fetchConversationInfo])

  // Merge socket messages with fetched messages
  useEffect(() => {
    if (socketMessages.length > 0) {
      setMessages(prev => {
        const existingIds = new Set(prev.map(m => m.id))
        const newMessages = socketMessages
          .filter(m => !existingIds.has(m.id))
          .map(m => ({
            ...m,
            sender: {
              id: m.senderId,
              name: m.senderName,
              profileImage: undefined,
            },
          }))
        return [...prev, ...newMessages]
      })
    }
  }, [socketMessages])

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Mark messages as read when conversation is viewed
  useEffect(() => {
    if (conversationId && messages.length > 0) {
      markMessagesAsRead()
    }
  }, [conversationId, messages, markMessagesAsRead])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSendMessage = async (content: string, images?: string[]) => {
    if (!session?.user?.id) return

    try {
      // Send via Socket.io for real-time delivery
      sendMessage(content, 'TEXT', images)

      // Also send via API for persistence (Socket.io handler will save it)
      // The socket handler in our setup already saves messages to the database
    } catch (err) {
      console.error('Failed to send message:', err)
      // Fallback to API if socket fails
      try {
        await fetch(`/api/conversations/${conversationId}/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            content,
            messageType: 'TEXT',
            images,
          }),
        })
      } catch (apiErr) {
        console.error('Failed to send message via API:', apiErr)
      }
    }
  }

  const handleResponse = async (messageId: string, response: 'approve' | 'decline', message?: string) => {
    try {
      const res = await fetch(`/api/messages/${messageId}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          response,
          message: message || '',
        }),
      })

      if (!res.ok) {
        throw new Error('Failed to respond to request')
      }

      // Refresh messages to show the response
      await fetchMessages()
    } catch (err) {
      console.error('Failed to respond to request:', err)
      throw err
    }
  }

  const getConversationTitle = () => {
    if (!conversationInfo) return 'Loading...'
    
    if (conversationInfo.title) {
      return conversationInfo.title
    }

    if (conversationInfo.tool) {
      return conversationInfo.tool.name
    }

    const otherParticipants = conversationInfo.participants?.filter(
      (p) => p.userId !== session?.user?.id
    )
    
    if (otherParticipants?.length === 1) {
      return otherParticipants[0].user.name
    } else if (otherParticipants && otherParticipants.length > 1) {
      return `${otherParticipants[0].user.name} and ${otherParticipants.length - 1} others`
    }

    return 'Conversation'
  }

  const getTypingIndicator = () => {
    const typingUsersList = Array.from(typingUsers)
    if (typingUsersList.length === 0) return null

    if (typingUsersList.length === 1) {
      return 'Someone is typing...'
    } else {
      return `${typingUsersList.length} people are typing...`
    }
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-gray-500">Loading messages...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-red-500">{error}</div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center space-x-3">
          {onBack && (
            <button
              onClick={onBack}
              className="p-1 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-md lg:hidden"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {getConversationTitle()}
            </h2>
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <span className={`inline-block w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
              <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
            </div>
          </div>
        </div>

        {/* Conversation actions */}
        <div className="flex items-center space-x-2">
          <button className="p-2 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-md">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Messages */}
      <div 
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-8">
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((message, index) => (
            <MessageBubble
              key={message.id}
              message={message}
              currentUserId={session?.user?.id || ''}
              conversationId={conversationId}
              isLastMessage={index === messages.length - 1}
              onResponse={handleResponse}
            />
          ))
        )}

        {/* Typing indicator */}
        {getTypingIndicator() && (
          <div className="flex justify-start">
            <div className="bg-gray-200 rounded-lg px-4 py-2">
              <div className="flex items-center space-x-1">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-sm text-gray-600 ml-2">
                  {getTypingIndicator()}
                </span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <MessageInput
        onSendMessage={handleSendMessage}
        onTypingStart={startTyping}
        onTypingStop={stopTyping}
        disabled={!isConnected}
        placeholder={isConnected ? 'Type a message...' : 'Connecting...'}
      />
    </div>
  )
}
