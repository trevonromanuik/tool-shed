// Consolidated type definitions for the Tool Shed application
// This file contains all shared interfaces used across components and pages

// ============================================================================
// USER TYPES
// ============================================================================

export interface User {
  id: string
  name: string
  email: string
  bio?: string
  location?: string
  profileImage?: string
  createdAt: string
  isEmailVerified?: boolean
  privacySettings?: {
    showEmail?: boolean
    showLocation?: boolean
    allowMessages?: boolean
  }
}

export interface ToolOwner {
  id: string
  name: string
  email: string
  bio?: string
  location?: string
  createdAt: string
}

// ============================================================================
// TOOL TYPES
// ============================================================================

export interface ToolCategory {
  id: string
  name: string
  description: string
}

export interface Category {
  id: string
  name: string
  description: string
  _count?: {
    tools: number
  }
}

export interface Tool {
  id: string
  name: string
  description: string
  images: string[]
  tags: string[]
  isAvailable: boolean
  createdAt: string
  updatedAt: string
  owner: ToolOwner
  category: ToolCategory
  borrowedTools?: BorrowedTool[]
  _count?: {
    reviews: number
    borrowedTools: number
  }
}

// ============================================================================
// TOOL REQUEST TYPES
// ============================================================================

export type RequestStatus = 'ACTIVE' | 'FULFILLED' | 'EXPIRED' | 'CANCELLED'

export interface ToolRequest {
  id: string
  title: string
  description: string
  category?: ToolCategory | null
  categoryId?: string | null
  images: string[]
  neededFrom: string
  neededUntil: string
  status: RequestStatus
  expiresAt: string
  requester: ToolOwner
  requesterId: string
  responses?: ToolRequestResponse[]
  createdAt: string
  updatedAt: string
  _count?: {
    responses: number
  }
}

export interface ToolRequestResponse {
  id: string
  requestId: string
  toolId: string
  message: string
  proposedTerms?: string | null
  createdAt: string
  tool: Tool
}

export interface BorrowedTool {
  id: string
  borrowedAt: string
  expectedReturnAt: string
  actualReturnAt?: string
  status: string
  notes?: string
  tool?: {
    id: string
    name: string
    images: string[]
  }
  borrower: {
    id: string
    name: string
  }
}

// ============================================================================
// MESSAGING TYPES
// ============================================================================

export interface Message {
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

export interface Conversation {
  id: string
  title?: string
  toolId?: string
  isArchived: boolean
  createdAt: string
  updatedAt: string
  participants: Array<{
    id: string
    userId: string
    user: {
      id: string
      name: string
      profileImage?: string
    }
  }>
  messages: Array<{
    id: string
    content: string
    senderId: string
    messageType: string
    createdAt: string
    sender: {
      id: string
      name: string
    }
  }>
  tool?: {
    id: string
    name: string
    images: string[]
  }
  _count: {
    messages: number
  }
}

// ============================================================================
// NOTIFICATION TYPES
// ============================================================================

export interface Notification {
  id: string
  title: string
  message: string
  type: string
  isRead: boolean
  actionUrl?: string
  createdAt: string
  metadata?: Record<string, unknown>
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

export interface Pagination {
  page: number
  limit: number
  totalCount: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

export interface FilterState {
  search: string
  categoryId: string
  isAvailable: boolean | null
  tags: string[]
  location: string
}

// ============================================================================
// API RESPONSE TYPES
// ============================================================================

export interface ApiResponse<T> {
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: Pagination
}

// ============================================================================
// COMPONENT PROP TYPES
// ============================================================================

export interface ChatInterfaceProps {
  conversationId: string
  onBack?: () => void
}

export interface ConversationListProps {
  currentUserId: string
  selectedConversationId?: string
  onConversationSelect: (conversationId: string) => void
}

export interface ToolFiltersProps {
  categories: Category[]
  filters: FilterState
  onFiltersChange: (filters: FilterState) => void
  popularTags?: string[]
  className?: string
}

export interface ToolGridProps {
  tools: Tool[]
  loading?: boolean
  pagination?: Pagination
  onPageChange?: (page: number) => void
  className?: string
}

// ============================================================================
// FORM TYPES
// ============================================================================

export interface BorrowRequestFormData {
  toolId: string
  message: string
  proposedStartDate?: string
  proposedEndDate?: string
  additionalNotes?: string
}

export interface ResponseFormData {
  response: 'approve' | 'decline'
  message: string
  proposedTerms?: {
    startDate?: string
    endDate?: string
    conditions?: string
    pickupLocation?: string
    returnLocation?: string
  }
}
