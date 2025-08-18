'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import AdvancedResponseForm from './AdvancedResponseForm'

interface BorrowRequestMessageProps {
  message: {
    id: string
    content: string
    senderId: string
    senderName: string
    createdAt: string
    metadata?: {
      toolId?: string
      toolName?: string
      proposedStartDate?: string
      proposedEndDate?: string
      additionalNotes?: string
      status?: 'pending' | 'approved' | 'declined'
    }
  }
  conversationId: string
  onResponse?: (
    messageId: string,
    response: 'approve' | 'decline',
    message?: string
  ) => void
}

export default function BorrowRequestMessage({
  message,
  onResponse,
}: BorrowRequestMessageProps) {
  const { data: session } = useSession()
  const [showResponseForm, setShowResponseForm] = useState(false)
  const [pendingResponse, setPendingResponse] = useState<
    'approve' | 'decline' | null
  >(null)

  const isOwner = session?.user?.id !== message.senderId
  const canRespond = isOwner && message.metadata?.status === 'pending'

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const handleResponseClick = (response: 'approve' | 'decline') => {
    setPendingResponse(response)
    setShowResponseForm(true)
  }

  const handleSubmitResponse = async (data: {
    response: 'approve' | 'decline'
    message: string
    proposedTerms?: {
      startDate?: string
      endDate?: string
      conditions?: string
      pickupLocation?: string
      returnLocation?: string
    }
  }) => {
    try {
      const response = await fetch(`/api/messages/${message.id}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to respond to request')
      }

      // Call the onResponse callback if provided
      if (onResponse) {
        await onResponse(message.id, data.response, data.message)
      }

      setShowResponseForm(false)
      setPendingResponse(null)

      // Refresh the page or update the UI to show the response
      window.location.reload()
    } catch (error) {
      console.error('Error submitting response:', error)
      alert(
        error instanceof Error ? error.message : 'Failed to respond to request'
      )
    }
  }

  const handleCancelResponse = () => {
    setShowResponseForm(false)
    setPendingResponse(null)
  }

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'declined':
        return 'bg-red-100 text-red-800 border-red-200'
      default:
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
    }
  }

  const getStatusText = (status?: string) => {
    switch (status) {
      case 'approved':
        return 'Approved'
      case 'declined':
        return 'Declined'
      default:
        return 'Pending Response'
    }
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 my-2">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <svg
            className="w-5 h-5 text-blue-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <span className="font-medium text-blue-900">Borrowing Request</span>
        </div>

        <span
          className={`px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(message.metadata?.status)}`}
        >
          {getStatusText(message.metadata?.status)}
        </span>
      </div>

      {/* Tool Info */}
      {message.metadata?.toolName && (
        <div className="mb-3">
          <h4 className="font-medium text-gray-900">
            {message.metadata.toolName}
          </h4>
        </div>
      )}

      {/* Dates */}
      {message.metadata?.proposedStartDate &&
        message.metadata?.proposedEndDate && (
          <div className="mb-3 p-3 bg-white rounded border">
            <div className="text-sm text-gray-600 mb-1">Proposed Dates:</div>
            <div className="flex items-center gap-4 text-sm">
              <div>
                <span className="font-medium">From:</span>{' '}
                {formatDate(message.metadata.proposedStartDate)}
              </div>
              <div>
                <span className="font-medium">To:</span>{' '}
                {formatDate(message.metadata.proposedEndDate)}
              </div>
            </div>
          </div>
        )}

      {/* Message Content */}
      <div className="mb-3">
        <div className="text-sm text-gray-600 mb-1">Message:</div>
        <p className="text-gray-900">{message.content}</p>
      </div>

      {/* Additional Notes */}
      {message.metadata?.additionalNotes && (
        <div className="mb-3">
          <div className="text-sm text-gray-600 mb-1">Additional Notes:</div>
          <p className="text-gray-900 text-sm">
            {message.metadata.additionalNotes}
          </p>
        </div>
      )}

      {/* Response Buttons */}
      {canRespond && !showResponseForm && (
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => handleResponseClick('approve')}
            className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            Approve Request
          </button>
          <button
            onClick={() => handleResponseClick('decline')}
            className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            Decline Request
          </button>
        </div>
      )}

      {/* Response Form */}
      {showResponseForm && pendingResponse && (
        <div className="mt-4">
          <AdvancedResponseForm
            originalRequest={{
              proposedStartDate: message.metadata?.proposedStartDate,
              proposedEndDate: message.metadata?.proposedEndDate,
              toolName: message.metadata?.toolName,
            }}
            responseType={pendingResponse}
            onSubmit={handleSubmitResponse}
            onCancel={handleCancelResponse}
          />
        </div>
      )}

      {/* Timestamp */}
      <div className="text-xs text-gray-500 mt-3">
        {new Date(message.createdAt).toLocaleString()}
      </div>
    </div>
  )
}
