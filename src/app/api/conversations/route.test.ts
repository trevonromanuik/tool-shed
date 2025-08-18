/**
 * @jest-environment node
 */
import {
  setupTestEnvironment,
  getMockGetServerSession,
  createRequest,
  createMockSession,
  createMockConversation,
  createMockMessage,
} from '@/test/api-test-utils'

// Mock MessagingService
jest.mock('@/lib/services/messaging', () => ({
  MessagingService: {
    getConversations: jest.fn(),
    createConversation: jest.fn(),
    sendMessage: jest.fn(),
  },
}))

// Get typed mocks
const mockGetServerSession = getMockGetServerSession()
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { MessagingService } = require('@/lib/services/messaging')
const mockMessagingService = MessagingService as jest.Mocked<
  typeof MessagingService
>

// Import route after mocks are set up
import { GET, POST } from './route'

describe('/api/conversations', () => {
  setupTestEnvironment()

  describe('GET', () => {
    it('should return conversations for authenticated user', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockConversations = [
        createMockConversation({
          id: 'conv1',
          title: 'Conversation 1',
          toolId: 'tool1',
        }),
        createMockConversation({
          id: 'conv2',
          title: 'Conversation 2',
          toolId: 'tool2',
        }),
      ]

      mockMessagingService.getConversations.mockResolvedValue(mockConversations)

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/conversations',
      })
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockConversations)
      expect(mockMessagingService.getConversations).toHaveBeenCalledWith({
        userId: 'user1',
        limit: undefined,
        offset: undefined,
        includeArchived: undefined,
      })
    })

    it('should handle query parameters', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      mockMessagingService.getConversations.mockResolvedValue([])

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/conversations?limit=10&offset=20&includeArchived=true',
      })
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockMessagingService.getConversations).toHaveBeenCalledWith({
        userId: 'user1',
        limit: 10,
        offset: 20,
        includeArchived: true,
      })
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/conversations',
      })
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Unauthorized' })
    })

    it('should handle service errors', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      mockMessagingService.getConversations.mockRejectedValue(
        new Error('Service error')
      )

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/conversations',
      })
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data).toEqual({ error: 'Failed to fetch conversations' })
    })
  })

  describe('POST', () => {
    it('should create a new conversation', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockConversation = createMockConversation({
        id: 'conv1',
        title: 'New Conversation',
        toolId: 'tool1',
      })

      const mockMessage = createMockMessage({
        id: 'msg1',
        content: 'Hello!',
        senderId: 'user1',
        conversationId: 'conv1',
        messageType: 'TEXT',
      })

      mockMessagingService.createConversation.mockResolvedValue({
        conversation: mockConversation,
        initialMessage: mockMessage,
      })

      const requestBody = {
        participantIds: ['user2'],
        toolId: 'tool1',
        title: 'New Conversation',
        initialMessage: {
          content: 'Hello!',
          messageType: 'TEXT',
        },
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/conversations',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.conversation).toEqual(mockConversation)
      expect(data.initialMessage).toEqual(mockMessage)

      expect(mockMessagingService.createConversation).toHaveBeenCalledWith({
        participantIds: ['user1', 'user2'],
        toolId: 'tool1',
        title: 'New Conversation',
        initialMessage: {
          content: 'Hello!',
          messageType: 'TEXT',
        },
      })

      // The createConversation service method handles both conversation creation and initial message
    })

    it('should create conversation without initial message', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockConversation = createMockConversation({
        id: 'conv1',
        title: 'New Conversation',
        toolId: null,
      })

      mockMessagingService.createConversation.mockResolvedValue({
        conversation: mockConversation,
        initialMessage: undefined,
      })

      const requestBody = {
        participantIds: ['user2'],
        title: 'New Conversation',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/conversations',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.conversation).toEqual(mockConversation)
      expect(data.initialMessage).toBeUndefined()

      expect(mockMessagingService.createConversation).toHaveBeenCalledWith({
        participantIds: ['user1', 'user2'],
        toolId: undefined,
        title: 'New Conversation',
      })

      expect(mockMessagingService.sendMessage).not.toHaveBeenCalled()
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/conversations',
        body: {},
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Unauthorized' })
    })

    it('should return 400 for invalid data', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const requestBody = {
        participantIds: [], // Invalid: empty array
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/conversations',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Validation failed')
      expect(data.details).toBeDefined()
    })

    it('should handle service errors', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      mockMessagingService.createConversation.mockRejectedValue(
        new Error('Service error')
      )

      const requestBody = {
        participantIds: ['user2'],
        title: 'New Conversation',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/conversations',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data).toEqual({ error: 'Failed to create conversation' })
    })
  })
})
