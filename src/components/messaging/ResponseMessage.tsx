'use client'

interface ResponseMessageProps {
  message: {
    id: string
    content: string
    senderId: string
    senderName: string
    messageType: 'APPROVAL' | 'DECLINE'
    createdAt: string
    metadata?: {
      originalRequestId?: string
      responseType?: 'approve' | 'decline'
      toolId?: string
      toolName?: string
      proposedTerms?: {
        startDate?: string
        endDate?: string
        conditions?: string
        pickupLocation?: string
        returnLocation?: string
      }
    }
    replyTo?: {
      id: string
      content: string
      sender: {
        name: string
      }
    }
  }
}

export default function ResponseMessage({ message }: ResponseMessageProps) {
  const isApproval = message.messageType === 'APPROVAL'

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getStatusColor = () => {
    return isApproval
      ? 'bg-green-50 border-green-200'
      : 'bg-red-50 border-red-200'
  }

  const getIconColor = () => {
    return isApproval ? 'text-green-600' : 'text-red-600'
  }

  const getStatusText = () => {
    return isApproval ? 'Request Approved' : 'Request Declined'
  }

  return (
    <div className={`border rounded-lg p-4 my-2 ${getStatusColor()}`}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        {isApproval ? (
          <svg
            className={`w-5 h-5 ${getIconColor()}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        ) : (
          <svg
            className={`w-5 h-5 ${getIconColor()}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        )}
        <span
          className={`font-medium ${isApproval ? 'text-green-900' : 'text-red-900'}`}
        >
          {getStatusText()}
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

      {/* Original Request Reference */}
      {message.replyTo && (
        <div className="mb-3 p-3 bg-white rounded border border-gray-200">
          <div className="text-sm text-gray-600 mb-1">In response to:</div>
          <div className="text-sm text-gray-800">
            <span className="font-medium">{message.replyTo.sender.name}:</span>{' '}
            {message.replyTo.content.substring(0, 100)}
            {message.replyTo.content.length > 100 && '...'}
          </div>
        </div>
      )}

      {/* Response Message */}
      <div className="mb-3">
        <div className="text-sm text-gray-600 mb-1">Response:</div>
        <p className="text-gray-900">{message.content}</p>
      </div>

      {/* Proposed Terms (for approvals) */}
      {isApproval && message.metadata?.proposedTerms && (
        <div className="mb-3 p-3 bg-white rounded border border-gray-200">
          <div className="text-sm font-medium text-gray-700 mb-2">
            Proposed Terms:
          </div>
          <div className="space-y-2 text-sm">
            {message.metadata.proposedTerms.startDate && (
              <div>
                <span className="font-medium">Start Date:</span>{' '}
                {formatDate(message.metadata.proposedTerms.startDate)}
              </div>
            )}
            {message.metadata.proposedTerms.endDate && (
              <div>
                <span className="font-medium">End Date:</span>{' '}
                {formatDate(message.metadata.proposedTerms.endDate)}
              </div>
            )}
            {message.metadata.proposedTerms.pickupLocation && (
              <div>
                <span className="font-medium">Pickup Location:</span>{' '}
                {message.metadata.proposedTerms.pickupLocation}
              </div>
            )}
            {message.metadata.proposedTerms.returnLocation && (
              <div>
                <span className="font-medium">Return Location:</span>{' '}
                {message.metadata.proposedTerms.returnLocation}
              </div>
            )}
            {message.metadata.proposedTerms.conditions && (
              <div>
                <span className="font-medium">Conditions:</span>{' '}
                {message.metadata.proposedTerms.conditions}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Next Steps (for approvals) */}
      {isApproval && (
        <div className="mb-3 p-3 bg-green-100 rounded border border-green-200">
          <div className="text-sm font-medium text-green-800 mb-1">
            Next Steps:
          </div>
          <div className="text-sm text-green-700">
            Your borrowing request has been approved! Please coordinate with the
            tool owner for pickup details and confirm the agreed terms.
          </div>
        </div>
      )}

      {/* Timestamp */}
      <div className="text-xs text-gray-500 mt-3">
        {new Date(message.createdAt).toLocaleString()}
      </div>
    </div>
  )
}
