'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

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

  const [formData, setFormData] = useState({
    message: `Hi ${toolOwnerName}, I would like to borrow your ${toolName}. `,
    proposedStartDate: '',
    proposedEndDate: '',
    additionalNotes: '',
  })

  // Set default dates (tomorrow and day after)
  useEffect(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const dayAfter = new Date()
    dayAfter.setDate(dayAfter.getDate() + 2)

    setFormData(prev => ({
      ...prev,
      proposedStartDate: tomorrow.toISOString().split('T')[0],
      proposedEndDate: dayAfter.toISOString().split('T')[0],
    }))
  }, [])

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

  return (
    <div className="max-w-md mx-auto rounded-lg">
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1">
            <Label htmlFor="message" className="block text-sm font-medium">
              Message *
            </Label>
          </div>
          <Textarea
            id="message"
            name="message"
            value={formData.message}
            onChange={handleInputChange}
            required
            rows={4}
            placeholder="Explain why you need the tool and how you'll take care of it..."
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label
              htmlFor="proposedStartDate"
              className="block text-sm font-medium mb-1"
            >
              Start Date *
            </Label>
            <Input
              type="date"
              id="proposedStartDate"
              name="proposedStartDate"
              value={formData.proposedStartDate}
              onChange={handleInputChange}
              required
              min={new Date().toISOString().split('T')[0]}
            />
          </div>

          <div>
            <Label
              htmlFor="proposedEndDate"
              className="block text-sm font-medium mb-1"
            >
              End Date *
            </Label>
            <Input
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
            />
          </div>
        </div>

        <div>
          <Label
            htmlFor="additionalNotes"
            className="block text-sm font-medium mb-1"
          >
            Additional Notes
          </Label>
          <Textarea
            id="additionalNotes"
            name="additionalNotes"
            value={formData.additionalNotes}
            onChange={handleInputChange}
            rows={3}
            placeholder="Any additional information or special requests..."
          />
        </div>

        <div className="flex gap-3 pt-4">
          <Button type="submit" disabled={isSubmitting} className="flex-1">
            {isSubmitting ? 'Sending...' : 'Send Request'}
          </Button>

          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="flex-1"
            >
              Cancel
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}
