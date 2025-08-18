/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'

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
    markMessagesAsRead: jest.fn(),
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

describe('/api/conversations/[id]/read', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('POST', () => {
    it('should mark specific messages as read', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      mockMessagingService.markMessagesAsRead.mockResolvedValue(undefined)

      const requestBody = {
        messageIds: ['msg1', 'msg2', 'msg3'],
      }

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1/read',
        {
          method: 'POST',
          body: JSON.stringify(requestBody),
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual({ success: true })
      expect(mockMessagingService.markMessagesAsRead).toHaveBeenCalledWith(
        'conv1',
        'user1',
        ['msg1', 'msg2', 'msg3']
      )
    })

    it('should mark all messages as read when no messageIds provided', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      mockMessagingService.markMessagesAsRead.mockResolvedValue(undefined)

      const requestBody = {}

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1/read',
        {
          method: 'POST',
          body: JSON.stringify(requestBody),
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual({ success: true })
      expect(mockMessagingService.markMessagesAsRead).toHaveBeenCalledWith(
        'conv1',
        'user1',
        undefined
      )
    })

    it('should handle empty messageIds array', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      mockMessagingService.markMessagesAsRead.mockResolvedValue(undefined)

      const requestBody = {
        messageIds: [],
      }

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1/read',
        {
          method: 'POST',
          body: JSON.stringify(requestBody),
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual({ success: true })
      expect(mockMessagingService.markMessagesAsRead).toHaveBeenCalledWith(
        'conv1',
        'user1',
        []
      )
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1/read',
        {
          method: 'POST',
          body: JSON.stringify({}),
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
        messageIds: 'invalid', // Should be array
      }

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1/read',
        {
          method: 'POST',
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

      mockMessagingService.markMessagesAsRead.mockRejectedValue(
        new Error('Service error')
      )

      const requestBody = {
        messageIds: ['msg1'],
      }

      const request = new NextRequest(
        'http://localhost:3000/api/conversations/conv1/read',
        {
          method: 'POST',
          body: JSON.stringify(requestBody),
        }
      )

      const params = Promise.resolve({ id: 'conv1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data).toEqual({ error: 'Failed to mark messages as read' })
    })
  })
})
