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
    createConversation: jest.fn(),
    sendMessage: jest.fn(),
  },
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

describe('/api/tools/[id]/borrow-request', () => {
  setupTestEnvironment()

  describe('POST', () => {
    it('should create a borrow request successfully', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockTool = {
        id: 'tool1',
        name: 'Hammer',
        ownerId: 'user2',
        isAvailable: true,
        owner: {
          id: 'user2',
          name: 'Jane',
          email: 'jane@example.com',
        },
      }

      const mockConversation = {
        id: 'conv1',
        title: 'Borrowing Request for Hammer',
        toolId: 'tool1',
        participants: [],
      }

      const mockMessage = {
        id: 'msg1',
        content: 'I would like to borrow your hammer',
        senderId: 'user1',
        conversationId: 'conv1',
        messageType: 'BORROWING_REQUEST',
      }

      mockPrisma.tool.findUnique.mockResolvedValue(mockTool)
      mockMessagingService.createConversation.mockResolvedValue(
        mockConversation
      )
      mockMessagingService.sendMessage.mockResolvedValue(mockMessage)
      mockPrisma.notification.create.mockResolvedValue({
        id: 'notif1',
        userId: 'user2',
        title: 'New Borrowing Request',
        message: 'John wants to borrow your Hammer',
        type: 'BORROWING_REQUEST',
        isRead: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        actionUrl: '/messages/conv1',
        metadata: {},
      })

      const requestBody = {
        message: 'I would like to borrow your hammer',
        proposedStartDate: '2025-08-20T10:00:00.000Z',
        proposedEndDate: '2025-08-27T10:00:00.000Z',
        additionalNotes: 'I need it for a small project',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/tools/tool1/borrow-request',
        body: requestBody,
      })

      const params = createAsyncParams({ id: 'tool1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.conversation).toEqual(mockConversation)
      expect(data.message).toEqual(mockMessage)

      expect(mockMessagingService.createConversation).toHaveBeenCalledWith({
        participantIds: ['user1', 'user2'],
        toolId: 'tool1',
        title: 'Borrowing Request: Hammer',
        initialMessage: {
          content: 'I would like to borrow your hammer',
          messageType: 'BORROWING_REQUEST',
        },
      })

      expect(mockMessagingService.sendMessage).toHaveBeenCalledWith({
        conversationId: 'conv1',
        senderId: 'user1',
        content: 'I would like to borrow your hammer',
        messageType: 'BORROWING_REQUEST',
        metadata: {
          proposedStartDate: '2025-08-20T10:00:00.000Z',
          proposedEndDate: '2025-08-27T10:00:00.000Z',
          requestType: 'borrow',
          status: 'pending',
          toolId: 'tool1',
          toolName: 'Hammer',
          additionalNotes: 'I need it for a small project',
        },
      })
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/tools/tool1/borrow-request',
        body: {},
      })

      const params = createAsyncParams({ id: 'tool1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Unauthorized' })
    })

    it('should return 404 when tool not found', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)
      mockPrisma.tool.findUnique.mockResolvedValue(null)

      const requestBody = {
        message: 'I would like to borrow your tool',
        proposedStartDate: '2024-01-01T00:00:00.000Z',
        proposedEndDate: '2024-01-07T00:00:00.000Z',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/tools/tool1/borrow-request',
        body: requestBody,
      })

      const params = createAsyncParams({ id: 'tool1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data).toEqual({ error: 'Tool not found' })
    })

    it('should return 400 when trying to borrow own tool', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockTool = {
        id: 'tool1',
        name: 'Hammer',
        ownerId: 'user1', // Same as session user
        owner: {
          id: 'user1',
          name: 'John',
          email: 'john@example.com',
        },
      }

      mockPrisma.tool.findUnique.mockResolvedValue(mockTool)

      const requestBody = {
        message: 'I would like to borrow my own tool',
        proposedStartDate: '2024-01-01T00:00:00.000Z',
        proposedEndDate: '2024-01-07T00:00:00.000Z',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/tools/tool1/borrow-request',
        body: requestBody,
      })

      const params = createAsyncParams({ id: 'tool1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data).toEqual({ error: 'You cannot borrow your own tool' })
    })

    it('should return 400 for invalid request data', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const requestBody = {
        message: '', // Invalid: empty message
        proposedStartDate: 'invalid-date', // Invalid: not a valid datetime
        proposedEndDate: '2024-01-07T00:00:00.000Z',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/tools/tool1/borrow-request',
        body: requestBody,
      })

      const params = createAsyncParams({ id: 'tool1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Validation failed')
      expect(data.details).toBeDefined()
    })

    it('should handle service errors', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockTool = {
        id: 'tool1',
        name: 'Hammer',
        ownerId: 'user2',
        owner: {
          id: 'user2',
          name: 'Jane',
          email: 'jane@example.com',
        },
        isAvailable: true,
      }

      mockPrisma.tool.findUnique.mockResolvedValue(mockTool)
      mockMessagingService.createConversation.mockRejectedValue(
        new Error('Service error')
      )

      const requestBody = {
        message: 'I would like to borrow your hammer',
        proposedStartDate: '2025-08-20T10:00:00.000Z',
        proposedEndDate: '2025-08-27T10:00:00.000Z',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/tools/tool1/borrow-request',
        body: requestBody,
      })

      const params = createAsyncParams({ id: 'tool1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data).toEqual({ error: 'Failed to create borrow request' })
    })
  })
})
