'use client'

import Image from 'next/image'
import BorrowRequestMessage from './BorrowRequestMessage'
import ResponseMessage from './ResponseMessage'
import UserActionsDropdown from '@/components/moderation/UserActionsDropdown'

interface MessageBubbleProps {
  message: {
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
  currentUserId: string
  conversationId: string
  isLastMessage?: boolean
  onResponse?: (
    messageId: string,
    response: 'approve' | 'decline',
    message?: string
  ) => void
}

export default function MessageBubble({
  message,
  currentUserId,
  conversationId,
  isLastMessage = false,
  onResponse,
}: MessageBubbleProps) {
  const isCurrentUser = message.senderId === currentUserId
  const images = message.images ? JSON.parse(message.images) : []

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // Special message types
  if (message.messageType === 'BORROWING_REQUEST') {
    return (
      <div
        className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} mb-4`}
      >
        <div
          className={`max-w-xs lg:max-w-md ${isCurrentUser ? 'order-2' : 'order-1'}`}
        >
          <BorrowRequestMessage
            message={{
              id: message.id,
              content: message.content,
              senderId: message.senderId,
              senderName: message.sender.name,
              createdAt: message.createdAt,
              metadata: message.metadata as {
                toolId?: string
                toolName?: string
                proposedStartDate?: string
                proposedEndDate?: string
                additionalNotes?: string
                status?: 'pending' | 'approved' | 'declined'
              },
            }}
            conversationId={conversationId}
            onResponse={onResponse}
          />
        </div>
      </div>
    )
  }

  if (message.messageType === 'APPROVAL' || message.messageType === 'DECLINE') {
    return (
      <div
        className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} mb-4`}
      >
        <div
          className={`max-w-xs lg:max-w-md ${isCurrentUser ? 'order-2' : 'order-1'}`}
        >
          <ResponseMessage
            message={{
              id: message.id,
              content: message.content,
              senderId: message.senderId,
              senderName: message.sender.name,
              messageType: message.messageType as 'APPROVAL' | 'DECLINE',
              createdAt: message.createdAt,
              metadata: message.metadata as {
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
              },
              replyTo: message.replyTo,
            }}
          />
        </div>
      </div>
    )
  }

  // Regular text message
  return (
    <div
      className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} mb-4`}
    >
      {/* Avatar for other users */}
      {!isCurrentUser && (
        <div className="flex-shrink-0 mr-3">
          {message.sender.profileImage ? (
            <Image
              src={message.sender.profileImage}
              alt={message.sender.name}
              width={32}
              height={32}
              className="rounded-full"
            />
          ) : (
            <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
              <span className="text-gray-600 font-medium text-xs">
                {message.sender.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Message content */}
      <div
        className={`max-w-xs lg:max-w-md ${isCurrentUser ? 'order-2' : 'order-1'}`}
      >
        {/* Reply indicator */}
        {message.replyTo && (
          <div className="mb-2 p-2 bg-gray-100 rounded border-l-4 border-gray-300">
            <div className="text-xs text-gray-600 font-medium">
              Replying to {message.replyTo.sender.name}
            </div>
            <div className="text-sm text-gray-700 truncate">
              {message.replyTo.content.substring(0, 100)}
              {message.replyTo.content.length > 100 && '...'}
            </div>
          </div>
        )}

        {/* Message bubble */}
        <div
          className={`group px-4 py-2 rounded-lg ${
            isCurrentUser
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200 text-gray-900'
          }`}
        >
          {/* Sender name for group conversations */}
          {!isCurrentUser && (
            <div className="flex items-center justify-between mb-1">
              <div className="text-xs font-medium text-gray-600">
                {message.sender.name}
              </div>
              <UserActionsDropdown
                userId={message.senderId}
                userName={message.sender.name}
                className="opacity-0 group-hover:opacity-100 transition-opacity"
              />
            </div>
          )}

          {/* Message content */}
          <div className="text-sm whitespace-pre-wrap break-words">
            {message.content}
          </div>

          {/* Images */}
          {images.length > 0 && (
            <div className="mt-2 space-y-2">
              {images.map((imageUrl: string, index: number) => (
                <div key={index} className="relative">
                  <Image
                    src={imageUrl}
                    alt={`Shared image ${index + 1}`}
                    width={200}
                    height={150}
                    className="rounded object-cover cursor-pointer hover:opacity-90"
                    onClick={() => {
                      // TODO: Open image in modal/lightbox
                      window.open(imageUrl, '_blank')
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Edited indicator */}
          {message.isEdited && (
            <div className="text-xs opacity-75 mt-1">
              Edited {message.editedAt && formatTime(message.editedAt)}
            </div>
          )}
        </div>

        {/* Timestamp and read receipts */}
        <div
          className={`flex items-center mt-1 space-x-2 ${
            isCurrentUser ? 'justify-end' : 'justify-start'
          }`}
        >
          <span className="text-xs text-gray-500">
            {formatTime(message.createdAt)}
          </span>

          {/* Read receipts for current user's messages */}
          {isCurrentUser &&
            message.readReceipts &&
            message.readReceipts.length > 0 && (
              <div className="flex items-center space-x-1">
                <svg
                  className="w-3 h-3 text-blue-500"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
                <span className="text-xs text-blue-500">
                  Read by {message.readReceipts.length}
                </span>
              </div>
            )}
        </div>

        {/* Show detailed read receipts for last message */}
        {isCurrentUser &&
          isLastMessage &&
          message.readReceipts &&
          message.readReceipts.length > 0 && (
            <div className="mt-2 text-xs text-gray-500">
              Read by:{' '}
              {message.readReceipts
                .map(receipt => receipt.user.name)
                .join(', ')}
            </div>
          )}
      </div>

      {/* Avatar for current user */}
      {isCurrentUser && (
        <div className="flex-shrink-0 ml-3">
          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
            <span className="text-white font-medium text-xs">You</span>
          </div>
        </div>
      )}
    </div>
  )
}
