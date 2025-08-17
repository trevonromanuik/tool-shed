'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

interface Conversation {
  id: string
  title?: string
  toolId?: string
  isArchived: boolean
  createdAt: string
  updatedAt: string
  participants: Array<{
    id: string
    userId: string
    user: {
      id: string
      name: string
      profileImage?: string
    }
  }>
  messages: Array<{
    id: string
    content: string
    senderId: string
    messageType: string
    createdAt: string
    sender: {
      id: string
      name: string
    }
  }>
  tool?: {
    id: string
    name: string
    images: string[]
  }
  _count: {
    messages: number
  }
}

interface ConversationListProps {
  currentUserId: string
  selectedConversationId?: string
  onConversationSelect: (conversationId: string) => void
}

export default function ConversationList({
  currentUserId,
  selectedConversationId,
  onConversationSelect,
}: ConversationListProps) {
  const router = useRouter()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchConversations()
  }, [])

  const fetchConversations = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/conversations')
      
      if (!response.ok) {
        throw new Error('Failed to fetch conversations')
      }

      const data = await response.json()
      setConversations(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load conversations')
    } finally {
      setLoading(false)
    }
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60)

    if (diffInHours < 24) {
      return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      })
    } else if (diffInHours < 168) { // 7 days
      return date.toLocaleDateString('en-US', { weekday: 'short' })
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    }
  }

  const getOtherParticipants = (conversation: Conversation) => {
    return conversation.participants.filter(p => p.userId !== currentUserId)
  }

  const getConversationTitle = (conversation: Conversation) => {
    if (conversation.title) {
      return conversation.title
    }

    if (conversation.tool) {
      return `${conversation.tool.name}`
    }

    const otherParticipants = getOtherParticipants(conversation)
    if (otherParticipants.length === 1) {
      return otherParticipants[0].user.name
    } else if (otherParticipants.length > 1) {
      return `${otherParticipants[0].user.name} and ${otherParticipants.length - 1} others`
    }

    return 'Conversation'
  }

  const getLastMessage = (conversation: Conversation) => {
    if (conversation.messages.length === 0) {
      return 'No messages yet'
    }

    const lastMessage = conversation.messages[0]
    const isCurrentUser = lastMessage.senderId === currentUserId
    const senderName = isCurrentUser ? 'You' : lastMessage.sender.name

    let content = lastMessage.content
    if (content.length > 50) {
      content = content.substring(0, 50) + '...'
    }

    // Add message type indicators
    if (lastMessage.messageType === 'BORROWING_REQUEST') {
      content = '📋 Borrowing request: ' + content
    } else if (lastMessage.messageType === 'APPROVAL') {
      content = '✅ Approved: ' + content
    } else if (lastMessage.messageType === 'DECLINE') {
      content = '❌ Declined: ' + content
    }

    return `${senderName}: ${content}`
  }

  const getUnreadCount = (conversation: Conversation) => {
    // This would be calculated based on the user's last read timestamp
    // For now, we'll use the _count.messages as a placeholder
    return conversation._count.messages > 0 ? Math.min(conversation._count.messages, 99) : 0
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-gray-500">Loading conversations...</div>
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

  if (conversations.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center">
        <div className="text-gray-400 mb-4">
          <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">No conversations yet</h3>
        <p className="text-gray-500 mb-4">Start borrowing tools to begin conversations with other users.</p>
        <button
          onClick={() => router.push('/tools')}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Browse Tools
        </button>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Messages</h2>
      </div>

      <div className="divide-y divide-gray-200">
        {conversations.map((conversation) => {
          const otherParticipants = getOtherParticipants(conversation)
          const isSelected = conversation.id === selectedConversationId
          const unreadCount = getUnreadCount(conversation)

          return (
            <div
              key={conversation.id}
              onClick={() => onConversationSelect(conversation.id)}
              className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                isSelected ? 'bg-blue-50 border-r-2 border-blue-500' : ''
              }`}
            >
              <div className="flex items-start space-x-3">
                {/* Avatar */}
                <div className="flex-shrink-0">
                  {otherParticipants.length === 1 && otherParticipants[0].user.profileImage ? (
                    <Image
                      src={otherParticipants[0].user.profileImage}
                      alt={otherParticipants[0].user.name}
                      width={40}
                      height={40}
                      className="rounded-full"
                    />
                  ) : (
                    <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                      <span className="text-gray-600 font-medium text-sm">
                        {getConversationTitle(conversation).charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium text-gray-900 truncate">
                      {getConversationTitle(conversation)}
                    </h3>
                    <div className="flex items-center space-x-2">
                      {unreadCount > 0 && (
                        <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-red-500 rounded-full">
                          {unreadCount}
                        </span>
                      )}
                      <span className="text-xs text-gray-500">
                        {formatTime(conversation.updatedAt)}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-gray-500 truncate mt-1">
                    {getLastMessage(conversation)}
                  </p>

                  {/* Tool indicator */}
                  {conversation.tool && (
                    <div className="flex items-center mt-2 text-xs text-blue-600">
                      <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                      </svg>
                      About {conversation.tool.name}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
