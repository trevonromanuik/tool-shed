'use client'

import BorrowRequestForm from './BorrowRequestForm'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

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
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request to Borrow</DialogTitle>
          <DialogDescription>
            Send a message to {toolOwnerName} to request borrowing &ldquo;
            {toolName}&rdquo;
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4">
          <BorrowRequestForm
            toolId={toolId}
            toolName={toolName}
            toolOwnerName={toolOwnerName}
            onSuccess={onClose}
            onCancel={onClose}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
