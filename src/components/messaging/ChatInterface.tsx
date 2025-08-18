'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import MessageBubble from './MessageBubble'
import MessageInput from './MessageInput'
import type { Message, ChatInterfaceProps } from '@/app/types'

export default function ChatInterface({
  conversationId,
  onBack,
}: ChatInterfaceProps) {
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
        const conversation = conversations.find(
          (c: { id: string }) => c.id === conversationId
        )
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
      const response = await fetch(
        `/api/conversations/${conversationId}/messages`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            content,
            messageType: 'TEXT',
            images,
          }),
        }
      )

      if (!response.ok) {
        throw new Error('Failed to send message')
      }

      const newMessage = await response.json()

      // Add the new message to the local state immediately
      setMessages(prev => [...prev, newMessage])
    } catch (err) {
      console.error('Failed to send message:', err)
    }
  }

  const handleResponse = async (
    messageId: string,
    response: 'approve' | 'decline',
    message?: string
  ) => {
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
      p => p.userId !== session?.user?.id
    )

    if (otherParticipants?.length === 1) {
      return otherParticipants[0].user.name
    } else if (otherParticipants && otherParticipants.length > 1) {
      return `${otherParticipants[0].user.name} and ${otherParticipants.length - 1} others`
    }

    return 'Conversation'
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
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
          )}
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {getConversationTitle()}
            </h2>
          </div>
        </div>

        {/* Conversation actions */}
        <div className="flex items-center space-x-2">
          <button className="p-2 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-md">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
              />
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

        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <MessageInput
        onSendMessage={handleSendMessage}
        placeholder="Type a message..."
      />
    </div>
  )
}
