/**
 * @jest-environment node
 */
import {
  setupTestEnvironment,
  getMockGetServerSession,
  getMockPrisma,
  createRequest,
  createMockSession,
  createAsyncParams,
} from '@/test/api-test-utils'

// Mock MessagingService
jest.mock('@/lib/services/messaging', () => ({
  MessagingService: {
    sendMessage: jest.fn(),
  },
}))

// Mock validation utils
jest.mock('@/lib/utils/validation', () => ({
  formatZodError: jest.fn(error => ({
    error: 'Validation failed',
    details: error.issues,
  })),
}))

// Get typed mocks
const mockGetServerSession = getMockGetServerSession()
const mockPrisma = getMockPrisma()
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { MessagingService } = require('@/lib/services/messaging')
const mockMessagingService = MessagingService as jest.Mocked<
  typeof MessagingService
>

// Import route after mocks are set up
import { POST } from './route'

describe('/api/messages/[id]/respond', () => {
  setupTestEnvironment()

  describe('POST', () => {
    it('should approve a borrow request successfully', async () => {
      const mockSession = createMockSession({
        id: 'user2',
        name: 'Jane',
        email: 'jane@example.com',
      })
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockOriginalMessage = {
        id: 'msg1',
        senderId: 'user1',
        conversationId: 'conv1',
        messageType: 'BORROWING_REQUEST',
        metadata: {
          proposedStartDate: '2024-01-01T00:00:00.000Z',
          proposedEndDate: '2024-01-07T00:00:00.000Z',
        },
        conversation: {
          id: 'conv1',
          participants: [],
          tool: {
            id: 'tool1',
            name: 'Hammer',
            ownerId: 'user2',
            owner: { id: 'user2', name: 'Jane' },
          },
        },
        sender: { id: 'user1', name: 'John' },
      }

      const mockResponseMessage = {
        id: 'msg2',
        content: 'Approved! You can pick it up tomorrow.',
        senderId: 'user2',
        conversationId: 'conv1',
        messageType: 'APPROVAL',
      }

      mockPrisma.message.findUnique.mockResolvedValue(mockOriginalMessage)
      mockPrisma.message.findFirst.mockResolvedValue(null) // No existing response
      mockPrisma.message.update.mockResolvedValue(mockOriginalMessage)
      mockMessagingService.sendMessage.mockResolvedValue(mockResponseMessage)
      mockPrisma.borrowedTool.create.mockResolvedValue({
        id: 'borrow1',
        toolId: 'tool1',
        borrowerId: 'user1',
        borrowedAt: new Date(),
        expectedReturnAt: new Date(),
        status: 'BORROWED',
        notes: 'Approved via message: Approved! You can pick it up tomorrow.',
      })
      mockPrisma.tool.update.mockResolvedValue({
        id: 'tool1',
        name: 'Hammer',
        isAvailable: false,
      })
      mockPrisma.notification.create.mockResolvedValue({
        id: 'notif1',
        userId: 'user1',
        title: 'Borrow Request Approved',
        message: 'Your request to borrow Hammer has been approved',
        type: 'BORROWING_REQUEST',
        isRead: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        actionUrl: '/messages/conv1',
        metadata: {},
      })

      const requestBody = {
        response: 'approve',
        message: 'Approved! You can pick it up tomorrow.',
        proposedTerms: {
          startDate: '2024-01-01T00:00:00.000Z',
          endDate: '2024-01-07T00:00:00.000Z',
          conditions: 'Handle with care',
          pickupLocation: 'My garage',
          returnLocation: 'Same place',
        },
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/messages/msg1/respond',
        body: requestBody,
      })

      const params = createAsyncParams({ id: 'msg1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.response).toBe('approve')
      expect(data.message).toEqual(mockResponseMessage)

      expect(mockMessagingService.sendMessage).toHaveBeenCalledWith({
        conversationId: 'conv1',
        senderId: 'user2',
        content: 'Approved! You can pick it up tomorrow.',
        messageType: 'APPROVAL',
        replyToId: 'msg1',
        metadata: {
          originalRequestId: 'msg1',
          responseType: 'approve',
          toolId: 'tool1',
          toolName: 'Hammer',
          proposedTerms: {
            startDate: '2024-01-01T00:00:00.000Z',
            endDate: '2024-01-07T00:00:00.000Z',
            conditions: 'Handle with care',
            pickupLocation: 'My garage',
            returnLocation: 'Same place',
          },
        },
      })

      expect(mockPrisma.borrowedTool.create).toHaveBeenCalled()
      expect(mockPrisma.tool.update).toHaveBeenCalledWith({
        where: { id: 'tool1' },
        data: { isAvailable: false },
      })
    })

    it('should decline a borrow request successfully', async () => {
      const mockSession = createMockSession({
        id: 'user2',
        name: 'Jane',
        email: 'jane@example.com',
      })
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockOriginalMessage = {
        id: 'msg1',
        senderId: 'user1',
        conversationId: 'conv1',
        messageType: 'BORROWING_REQUEST',
        metadata: {},
        conversation: {
          id: 'conv1',
          participants: [],
          tool: {
            id: 'tool1',
            name: 'Hammer',
            ownerId: 'user2',
            owner: { id: 'user2', name: 'Jane' },
          },
        },
        sender: { id: 'user1', name: 'John' },
      }

      const mockResponseMessage = {
        id: 'msg2',
        content: 'Sorry, not available at that time.',
        senderId: 'user2',
        conversationId: 'conv1',
        messageType: 'DECLINE',
      }

      mockPrisma.message.findUnique.mockResolvedValue(mockOriginalMessage)
      mockPrisma.message.findFirst.mockResolvedValue(null) // No existing response
      mockPrisma.message.update.mockResolvedValue(mockOriginalMessage)
      mockMessagingService.sendMessage.mockResolvedValue(mockResponseMessage)
      mockPrisma.notification.create.mockResolvedValue({
        id: 'notif1',
        userId: 'user1',
        title: 'Borrow Request Declined',
        message: 'Your request to borrow Hammer has been declined',
        type: 'BORROWING_REQUEST',
        isRead: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        actionUrl: '/messages/conv1',
        metadata: {},
      })

      const requestBody = {
        response: 'decline',
        message: 'Sorry, not available at that time.',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/messages/msg1/respond',
        body: requestBody,
      })

      const params = createAsyncParams({ id: 'msg1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.response).toBe('decline')
      expect(data.message).toEqual(mockResponseMessage)

      expect(mockMessagingService.sendMessage).toHaveBeenCalledWith({
        conversationId: 'conv1',
        senderId: 'user2',
        content: 'Sorry, not available at that time.',
        messageType: 'DECLINE',
        replyToId: 'msg1',
        metadata: {
          originalRequestId: 'msg1',
          responseType: 'decline',
          toolId: 'tool1',
          toolName: 'Hammer',
        },
      })

      // Should not create borrowed tool or update tool availability for decline
      expect(mockPrisma.borrowedTool.create).not.toHaveBeenCalled()
      expect(mockPrisma.tool.update).not.toHaveBeenCalled()
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/messages/msg1/respond',
        body: {},
      })

      const params = createAsyncParams({ id: 'msg1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Unauthorized' })
    })

    it('should return 404 when message not found', async () => {
      const mockSession = createMockSession({
        id: 'user2',
        name: 'Jane',
        email: 'jane@example.com',
      })
      mockGetServerSession.mockResolvedValue(mockSession)

      mockPrisma.message.findUnique.mockResolvedValue(null)

      const requestBody = {
        response: 'approve',
        message: 'Approved!',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/messages/msg1/respond',
        body: requestBody,
      })

      const params = createAsyncParams({ id: 'msg1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data).toEqual({ error: 'Message not found' })
    })

    it('should return 403 when user is not the tool owner', async () => {
      const mockSession = createMockSession({
        id: 'user3',
        name: 'Bob',
        email: 'bob@example.com',
      })
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockOriginalMessage = {
        id: 'msg1',
        senderId: 'user1',
        conversationId: 'conv1',
        messageType: 'BORROWING_REQUEST',
        metadata: {},
        conversation: {
          id: 'conv1',
          participants: [],
          tool: {
            id: 'tool1',
            name: 'Hammer',
            ownerId: 'user2', // Different from session user
            owner: { id: 'user2', name: 'Jane' },
          },
        },
        sender: { id: 'user1', name: 'John' },
      }

      mockPrisma.message.findUnique.mockResolvedValue(mockOriginalMessage)

      const requestBody = {
        response: 'approve',
        message: 'Approved!',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/messages/msg1/respond',
        body: requestBody,
      })

      const params = createAsyncParams({ id: 'msg1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(403)
      expect(data).toEqual({
        error: 'Only the tool owner can respond to this request',
      })
    })

    it('should return 400 for invalid data', async () => {
      const mockSession = createMockSession({
        id: 'user2',
        name: 'Jane',
        email: 'jane@example.com',
      })
      mockGetServerSession.mockResolvedValue(mockSession)

      const requestBody = {
        response: 'invalid', // Should be 'approve' or 'decline'
        message: '', // Should not be empty
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/messages/msg1/respond',
        body: requestBody,
      })

      const params = createAsyncParams({ id: 'msg1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Validation failed')
      expect(data.details).toBeDefined()
    })
  })
})
