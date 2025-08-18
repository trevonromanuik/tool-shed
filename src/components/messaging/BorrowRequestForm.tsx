'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import MessageTemplateSelector from './MessageTemplateSelector'

interface BorrowRequestFormProps {
  toolId: string
  toolName: string
  toolOwnerName: string
  onSuccess?: () => void
  onCancel?: () => void
}

export default function BorrowRequestForm({
  toolId,
  toolName,
  toolOwnerName,
  onSuccess,
  onCancel,
}: BorrowRequestFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showTemplates, setShowTemplates] = useState(false)

  const [formData, setFormData] = useState({
    message: `Hi ${toolOwnerName}, I would like to borrow your ${toolName}. `,
    proposedStartDate: '',
    proposedEndDate: '',
    additionalNotes: '',
  })

  // Set default dates (tomorrow and day after)
  useState(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const dayAfter = new Date()
    dayAfter.setDate(dayAfter.getDate() + 2)

    setFormData(prev => ({
      ...prev,
      proposedStartDate: tomorrow.toISOString().split('T')[0],
      proposedEndDate: dayAfter.toISOString().split('T')[0],
    }))
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      // Convert dates to ISO strings
      const startDateTime = new Date(
        formData.proposedStartDate + 'T09:00:00'
      ).toISOString()
      const endDateTime = new Date(
        formData.proposedEndDate + 'T18:00:00'
      ).toISOString()

      const response = await fetch(`/api/tools/${toolId}/borrow-request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: formData.message,
          proposedStartDate: startDateTime,
          proposedEndDate: endDateTime,
          additionalNotes: formData.additionalNotes,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to send borrow request')
      }

      const result = await response.json()

      if (onSuccess) {
        onSuccess()
      } else {
        // Navigate to the conversation
        router.push(`/messages/${result.conversation.id}`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleTemplateSelect = (content: string) => {
    setFormData(prev => ({ ...prev, message: content }))
    setShowTemplates(false)
  }

  const getTemplateVariables = () => {
    return {
      ownerName: toolOwnerName,
      toolName: toolName,
      startDate: formData.proposedStartDate,
      endDate: formData.proposedEndDate,
    }
  }

  return (
    <div className="max-w-md mx-auto bg-white rounded-lg shadow-md p-6">
      <h2 className="text-xl font-semibold mb-4">Request to Borrow</h2>
      <p className="text-gray-600 mb-6">
        Send a borrowing request to {toolOwnerName} for their {toolName}.
      </p>

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="message"
              className="block text-sm font-medium text-gray-700"
            >
              Message *
            </label>
            <button
              type="button"
              onClick={() => setShowTemplates(true)}
              className="text-xs text-blue-600 hover:text-blue-800 focus:outline-none"
            >
              📋 Use Template
            </button>
          </div>
          <textarea
            id="message"
            name="message"
            value={formData.message}
            onChange={handleInputChange}
            required
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Explain why you need the tool and how you'll take care of it..."
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="proposedStartDate"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Start Date *
            </label>
            <input
              type="date"
              id="proposedStartDate"
              name="proposedStartDate"
              value={formData.proposedStartDate}
              onChange={handleInputChange}
              required
              min={new Date().toISOString().split('T')[0]}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label
              htmlFor="proposedEndDate"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              End Date *
            </label>
            <input
              type="date"
              id="proposedEndDate"
              name="proposedEndDate"
              value={formData.proposedEndDate}
              onChange={handleInputChange}
              required
              min={
                formData.proposedStartDate ||
                new Date().toISOString().split('T')[0]
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="additionalNotes"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Additional Notes
          </label>
          <textarea
            id="additionalNotes"
            name="additionalNotes"
            value={formData.additionalNotes}
            onChange={handleInputChange}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Any additional information or special requests..."
          />
        </div>

        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Sending...' : 'Send Request'}
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Message Template Selector */}
      {showTemplates && (
        <MessageTemplateSelector
          onSelectTemplate={handleTemplateSelect}
          onClose={() => setShowTemplates(false)}
          defaultVariables={getTemplateVariables()}
        />
      )}
    </div>
  )
}
