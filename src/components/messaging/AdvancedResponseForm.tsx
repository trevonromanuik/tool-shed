'use client'

import { useState } from 'react'

interface AdvancedResponseFormProps {
  originalRequest: {
    proposedStartDate?: string
    proposedEndDate?: string
    toolName?: string
  }
  responseType: 'approve' | 'decline'
  onSubmit: (data: {
    response: 'approve' | 'decline'
    message: string
    proposedTerms?: {
      startDate?: string
      endDate?: string
      conditions?: string
      pickupLocation?: string
      returnLocation?: string
    }
  }) => Promise<void>
  onCancel: () => void
}

export default function AdvancedResponseForm({
  originalRequest,
  responseType,
  onSubmit,
  onCancel,
}: AdvancedResponseFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    message:
      responseType === 'approve'
        ? `Great! I approve your request to borrow my ${originalRequest.toolName}. `
        : `Sorry, I cannot approve this request at this time.`,
    startDate: originalRequest.proposedStartDate?.split('T')[0] || '',
    endDate: originalRequest.proposedEndDate?.split('T')[0] || '',
    conditions: '',
    pickupLocation: '',
    returnLocation: '',
    useProposedTerms: responseType === 'approve',
  })

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked
      setFormData(prev => ({ ...prev, [name]: checked }))
    } else {
      setFormData(prev => ({ ...prev, [name]: value }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const submitData: {
        response: 'approve' | 'decline'
        message: string
        proposedTerms?: {
          startDate?: string
          endDate?: string
          conditions?: string
          pickupLocation?: string
          returnLocation?: string
        }
      } = {
        response: responseType,
        message: formData.message,
      }

      // Only include proposed terms for approvals and if the user wants to specify them
      if (responseType === 'approve' && formData.useProposedTerms) {
        submitData.proposedTerms = {}

        if (formData.startDate) {
          submitData.proposedTerms.startDate = new Date(
            formData.startDate + 'T09:00:00'
          ).toISOString()
        }
        if (formData.endDate) {
          submitData.proposedTerms.endDate = new Date(
            formData.endDate + 'T18:00:00'
          ).toISOString()
        }
        if (formData.conditions) {
          submitData.proposedTerms.conditions = formData.conditions
        }
        if (formData.pickupLocation) {
          submitData.proposedTerms.pickupLocation = formData.pickupLocation
        }
        if (formData.returnLocation) {
          submitData.proposedTerms.returnLocation = formData.returnLocation
        }
      }

      await onSubmit(submitData)
    } catch (error) {
      console.error('Error submitting response:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="p-4 bg-white rounded border">
      <h3 className="font-medium text-gray-900 mb-4">
        {responseType === 'approve' ? 'Approve Request' : 'Decline Request'}
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Response Message */}
        <div>
          <label
            htmlFor="message"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Response Message *
          </label>
          <textarea
            id="message"
            name="message"
            value={formData.message}
            onChange={handleInputChange}
            required
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Add your response message..."
          />
        </div>

        {/* Proposed Terms (only for approvals) */}
        {responseType === 'approve' && (
          <div className="space-y-4">
            <div className="flex items-center">
              <input
                type="checkbox"
                id="useProposedTerms"
                name="useProposedTerms"
                checked={formData.useProposedTerms}
                onChange={handleInputChange}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label
                htmlFor="useProposedTerms"
                className="ml-2 block text-sm text-gray-700"
              >
                Specify terms and conditions
              </label>
            </div>

            {formData.useProposedTerms && (
              <div className="space-y-4 p-4 bg-gray-50 rounded border">
                {/* Dates */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="startDate"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Start Date
                    </label>
                    <input
                      type="date"
                      id="startDate"
                      name="startDate"
                      value={formData.startDate}
                      onChange={handleInputChange}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="endDate"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      End Date
                    </label>
                    <input
                      type="date"
                      id="endDate"
                      name="endDate"
                      value={formData.endDate}
                      onChange={handleInputChange}
                      min={
                        formData.startDate ||
                        new Date().toISOString().split('T')[0]
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Locations */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="pickupLocation"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Pickup Location
                    </label>
                    <input
                      type="text"
                      id="pickupLocation"
                      name="pickupLocation"
                      value={formData.pickupLocation}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Where to pick up the tool"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="returnLocation"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Return Location
                    </label>
                    <input
                      type="text"
                      id="returnLocation"
                      name="returnLocation"
                      value={formData.returnLocation}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Where to return the tool"
                    />
                  </div>
                </div>

                {/* Conditions */}
                <div>
                  <label
                    htmlFor="conditions"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Additional Conditions
                  </label>
                  <textarea
                    id="conditions"
                    name="conditions"
                    value={formData.conditions}
                    onChange={handleInputChange}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Any special conditions or requirements..."
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 pt-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className={`px-4 py-2 text-white text-sm font-medium rounded focus:outline-none focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed ${
              responseType === 'approve'
                ? 'bg-green-600 hover:bg-green-700 focus:ring-green-500'
                : 'bg-red-600 hover:bg-red-700 focus:ring-red-500'
            }`}
          >
            {isSubmitting
              ? 'Sending...'
              : `${responseType === 'approve' ? 'Approve' : 'Decline'} Request`}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 bg-gray-300 text-gray-700 text-sm font-medium rounded hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
