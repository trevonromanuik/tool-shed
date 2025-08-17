'use client'

import { useEffect } from 'react'
import BorrowRequestForm from './BorrowRequestForm'

interface BorrowRequestModalProps {
  isOpen: boolean
  onClose: () => void
  toolId: string
  toolName: string
  toolOwnerName: string
}

export default function BorrowRequestModal({
  isOpen,
  onClose,
  toolId,
  toolName,
  toolOwnerName,
}: BorrowRequestModalProps) {
  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity cursor-pointer"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500 rounded-full p-1 cursor-pointer"
            aria-label="Close modal"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Form */}
          <div className="p-6">
            <BorrowRequestForm
              toolId={toolId}
              toolName={toolName}
              toolOwnerName={toolOwnerName}
              onSuccess={onClose}
              onCancel={onClose}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
