'use client'

import { useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import ChatInterface from '@/components/messaging/ChatInterface'

export default function ConversationPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const conversationId = params?.id as string

  // Redirect to login if not authenticated
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push(
        '/auth/signin?callbackUrl=' +
          encodeURIComponent(`/messages/${conversationId}`)
      )
    }
  }, [status, router, conversationId])

  const handleBack = () => {
    router.push('/messages')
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
    <div className="h-screen bg-white">
      <ChatInterface conversationId={conversationId} onBack={handleBack} />
    </div>
  )
}
