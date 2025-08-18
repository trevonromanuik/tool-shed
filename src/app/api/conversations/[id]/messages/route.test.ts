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
    sendMessage: jest.fn(),
  },
}))

// Now import the route and get typed mocks
import { POST } from './route'
import { getServerSession } from 'next-auth'
import { MessagingService } from '@/lib/services/messaging'

const mockGetServerSession = getServerSession as jest.MockedFunction<
  typeof getServerSession
>
const mockMessagingService = MessagingService as jest.Mocked<
  typeof MessagingService
>

describe('/api/conversations/[id]/messages', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('POST', () => {
    it('should send a message successfully', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockMessage = {
        id: 'msg1',
        content: 'Hello there!',
        senderId: 'user1',
        conversationId: 'conv1',
        messageType: MessageType.TEXT,
        images: '[]',
        replyToId: null,
        metadata: {},
        isEdited: false,
        createdAt: new Date('2025-08-17T22:16:26.860Z'),
        updatedAt: new Date('2025-08-17T22:16:26.860Z'),
        editedAt: null,
        sender: {
          id: 'user1',
          name: 'John',
          profileImage: null,
        },
        replyTo: null,
      }

      mockMessagingService.sendMessage.mockResolvedValue(mockMessage)

      const requestBody = {
        content: 'Hello there!',
        messageType: 'TEXT',
        images: ['image1.jpg'],
        replyToId: 'msg0',
        metadata: { test: true },
      }

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1/messages',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual({
        ...mockMessage,
        createdAt: mockMessage.createdAt.toISOString(),
        updatedAt: mockMessage.updatedAt.toISOString(),
      })
      expect(mockMessagingService.sendMessage).toHaveBeenCalledWith({
        conversationId: 'conv1',
        senderId: 'user1',
        content: 'Hello there!',
        messageType: 'TEXT',
        images: ['image1.jpg'],
        replyToId: 'msg0',
        metadata: { test: true },
      })
    })

    it('should send a simple text message', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockMessage = {
        id: 'msg1',
        content: 'Simple message',
        senderId: 'user1',
        conversationId: 'conv1',
        messageType: MessageType.TEXT,
        images: '[]',
        replyToId: null,
        metadata: {},
        isEdited: false,
        createdAt: new Date('2025-08-17T22:16:26.863Z'),
        updatedAt: new Date('2025-08-17T22:16:26.863Z'),
        editedAt: null,
        sender: {
          id: 'user1',
          name: 'John',
          profileImage: null,
        },
        replyTo: null,
      }

      mockMessagingService.sendMessage.mockResolvedValue(mockMessage)

      const requestBody = {
        content: 'Simple message',
      }

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1/messages',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual({
        ...mockMessage,
        createdAt: mockMessage.createdAt.toISOString(),
        updatedAt: mockMessage.updatedAt.toISOString(),
      })
      expect(mockMessagingService.sendMessage).toHaveBeenCalledWith({
        conversationId: 'conv1',
        senderId: 'user1',
        content: 'Simple message',
        messageType: undefined,
        images: undefined,
        replyToId: undefined,
        metadata: undefined,
      })
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1/messages',
        {
          method: 'POST',
          body: JSON.stringify({ content: 'Hello' }),
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await POST(request, { params })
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
        content: '', // Invalid: empty content
        messageType: 'INVALID_TYPE', // Invalid: not in enum
      }

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1/messages',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Validation failed')
      expect(data.details).toBeDefined()
    })

    it('should handle service errors', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      mockMessagingService.sendMessage.mockRejectedValue(
        new Error('Service error')
      )

      const requestBody = {
        content: 'Hello there!',
      }

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1/messages',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data).toEqual({ error: 'Failed to send message' })
    })
  })
})
