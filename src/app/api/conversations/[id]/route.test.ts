/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { MessageType } from '@/generated/prisma'

// Mock NextAuth
jest.mock('next-auth', () => ({
  getServerSession: jest.fn(),
}))

// Mock auth options to avoid importing the problematic adapter
jest.mock('@/lib/auth', () => ({
  authOptions: {},
}))

// Mock MessagingService
jest.mock('@/lib/services/messaging', () => ({
  MessagingService: {
    getMessages: jest.fn(),
    archiveConversation: jest.fn(),
    leaveConversation: jest.fn(),
  },
}))

// Now import the route and get typed mocks
import { GET, PATCH, DELETE } from './route'
import { getServerSession } from 'next-auth'
import { MessagingService } from '@/lib/services/messaging'

const mockGetServerSession = getServerSession as jest.MockedFunction<
  typeof getServerSession
>
const mockMessagingService = MessagingService as jest.Mocked<
  typeof MessagingService
>

describe('/api/conversations/[id]', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('GET', () => {
    it('should return messages for a conversation', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockMessages = [
        {
          id: 'msg1',
          content: 'Hello!',
          senderId: 'user1',
          conversationId: 'conv1',
          messageType: MessageType.TEXT,
          images: '[]',
          replyToId: null,
          metadata: {},
          isEdited: false,
          createdAt: new Date('2025-08-17T22:16:26.762Z'),
          updatedAt: new Date('2025-08-17T22:16:26.762Z'),
          editedAt: null,
          sender: {
            id: 'user1',
            name: 'John',
            profileImage: null,
          },
          replyTo: null,
          readReceipts: [],
        },
        {
          id: 'msg2',
          content: 'Hi there!',
          senderId: 'user2',
          conversationId: 'conv1',
          messageType: MessageType.TEXT,
          images: '[]',
          replyToId: null,
          metadata: {},
          isEdited: false,
          createdAt: new Date('2025-08-17T22:16:26.762Z'),
          updatedAt: new Date('2025-08-17T22:16:26.762Z'),
          editedAt: null,
          sender: {
            id: 'user2',
            name: 'Jane',
            profileImage: null,
          },
          replyTo: null,
          readReceipts: [],
        },
      ]

      mockMessagingService.getMessages.mockResolvedValue(mockMessages)

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1'
      )
      const params = Promise.resolve({ id: 'conv1' })
      const response = await GET(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(
        mockMessages.map(msg => ({
          ...msg,
          createdAt: msg.createdAt.toISOString(),
          updatedAt: msg.updatedAt.toISOString(),
        }))
      )
      expect(mockMessagingService.getMessages).toHaveBeenCalledWith({
        conversationId: 'conv1',
        userId: 'user1',
        limit: 50,
        offset: 0,
        beforeMessageId: undefined,
      })
    })

    it('should handle query parameters', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      mockMessagingService.getMessages.mockResolvedValue([])

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1?limit=10&offset=20&beforeMessageId=msg5'
      )
      const params = Promise.resolve({ id: 'conv1' })
      const response = await GET(request, { params })

      expect(response.status).toBe(200)
      expect(mockMessagingService.getMessages).toHaveBeenCalledWith({
        conversationId: 'conv1',
        userId: 'user1',
        limit: 10,
        offset: 20,
        beforeMessageId: 'msg5',
      })
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1'
      )
      const params = Promise.resolve({ id: 'conv1' })
      const response = await GET(request, { params })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Unauthorized' })
    })

    it('should handle service errors', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      mockMessagingService.getMessages.mockRejectedValue(
        new Error('Service error')
      )

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1'
      )
      const params = Promise.resolve({ id: 'conv1' })
      const response = await GET(request, { params })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data).toEqual({ error: 'Failed to fetch messages' })
    })
  })

  describe('PATCH', () => {
    it('should archive a conversation', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockConversation = {
        id: 'conv1',
        title: 'Conversation 1',
        toolId: null,
        lastMessageId: null,
        isArchived: true,
        createdAt: new Date('2025-08-17T22:16:26.771Z'),
        updatedAt: new Date('2025-08-17T22:16:26.771Z'),
      }

      mockMessagingService.archiveConversation.mockResolvedValue(
        mockConversation
      )

      const requestBody = {
        archive: true,
      }

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1',
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await PATCH(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual({
        ...mockConversation,
        createdAt: mockConversation.createdAt.toISOString(),
        updatedAt: mockConversation.updatedAt.toISOString(),
      })
      expect(mockMessagingService.archiveConversation).toHaveBeenCalledWith(
        'conv1',
        'user1',
        true
      )
    })

    it('should unarchive a conversation', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockConversation = {
        id: 'conv1',
        title: 'Conversation 1',
        toolId: null,
        lastMessageId: null,
        isArchived: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      mockMessagingService.archiveConversation.mockResolvedValue(
        mockConversation
      )

      const requestBody = {
        archive: false,
      }

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1',
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await PATCH(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual({
        ...mockConversation,
        createdAt: mockConversation.createdAt.toISOString(),
        updatedAt: mockConversation.updatedAt.toISOString(),
      })
      expect(mockMessagingService.archiveConversation).toHaveBeenCalledWith(
        'conv1',
        'user1',
        false
      )
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1',
        {
          method: 'PATCH',
          body: JSON.stringify({ archive: true }),
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await PATCH(request, { params })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Unauthorized' })
    })

    it('should return 400 for invalid data', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      const requestBody = {
        archive: 'invalid', // Should be boolean
      }

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1',
        {
          method: 'PATCH',
          body: JSON.stringify(requestBody),
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await PATCH(request, { params })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Validation failed')
      expect(data.details).toBeDefined()
    })
  })

  describe('DELETE', () => {
    it('should leave a conversation', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockParticipant = {
        id: 'participant1',
        conversationId: 'conv1',
        userId: 'user1',
        joinedAt: new Date(),
        lastReadAt: new Date(),
        isMuted: false,
        leftAt: new Date(),
      }
      mockMessagingService.leaveConversation.mockResolvedValue(mockParticipant)

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1',
        {
          method: 'DELETE',
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await DELETE(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual({ success: true })
      expect(mockMessagingService.leaveConversation).toHaveBeenCalledWith(
        'conv1',
        'user1'
      )
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1',
        {
          method: 'DELETE',
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await DELETE(request, { params })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Unauthorized' })
    })

    it('should handle service errors', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      mockMessagingService.leaveConversation.mockRejectedValue(
        new Error('Service error')
      )

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1',
        {
          method: 'DELETE',
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await DELETE(request, { params })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data).toEqual({ error: 'Failed to leave conversation' })
    })
  })
})
