'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import ConversationList from '@/components/messaging/ConversationList'
import ChatInterface from '@/components/messaging/ChatInterface'

export default function MessagesPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null)
  const [isMobileView, setIsMobileView] = useState(false)

  // Check for conversation ID in URL params
  useEffect(() => {
    const conversationId = searchParams?.get('conversation')
    if (conversationId) {
      setSelectedConversationId(conversationId)
      setIsMobileView(true) // Show chat on mobile when conversation is selected
    }
  }, [searchParams])

  // Handle responsive design
  useEffect(() => {
    const checkMobile = () => {
      setIsMobileView(window.innerWidth < 1024)
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Redirect to login if not authenticated
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin?callbackUrl=' + encodeURIComponent('/messages'))
    }
  }, [status, router])

  const handleConversationSelect = (conversationId: string) => {
    setSelectedConversationId(conversationId)

    // Update URL without page reload
    const newUrl = new URL(window.location.href)
    newUrl.searchParams.set('conversation', conversationId)
    window.history.pushState({}, '', newUrl.toString())

    // On mobile, show chat interface
    if (isMobileView) {
      setIsMobileView(true)
    }
  }

  const handleBackToList = () => {
    setSelectedConversationId(null)

    // Remove conversation from URL
    const newUrl = new URL(window.location.href)
    newUrl.searchParams.delete('conversation')
    window.history.pushState({}, '', newUrl.toString())
  }

  if (status === 'loading') {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    )
  }

  if (!session?.user) {
    return null // Will redirect to login
  }

  return (
    <div className="h-screen bg-gray-50">
      <div className="h-full max-w-7xl mx-auto bg-white shadow-sm">
        <div className="h-full flex">
          {/* Conversation List - Hidden on mobile when chat is open */}
          <div
            className={`w-full lg:w-1/3 xl:w-1/4 border-r border-gray-200 ${
              isMobileView && selectedConversationId
                ? 'hidden lg:block'
                : 'block'
            }`}
          >
            <ConversationList
              currentUserId={session.user.id}
              selectedConversationId={selectedConversationId || undefined}
              onConversationSelect={handleConversationSelect}
            />
          </div>

          {/* Chat Interface */}
          <div
            className={`flex-1 ${
              isMobileView && !selectedConversationId
                ? 'hidden lg:flex'
                : 'flex'
            } flex-col`}
          >
            {selectedConversationId ? (
              <ChatInterface
                conversationId={selectedConversationId}
                onBack={isMobileView ? handleBackToList : undefined}
              />
            ) : (
              <div className="h-full flex items-center justify-center bg-gray-50">
                <div className="text-center">
                  <div className="text-gray-400 mb-4">
                    <svg
                      className="w-16 h-16 mx-auto"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1}
                        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Select a conversation
                  </h3>
                  <p className="text-gray-500">
                    Choose a conversation from the list to start messaging.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
