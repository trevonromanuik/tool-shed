/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { mockDeep, mockReset, DeepMockProxy } from 'jest-mock-extended'
import { PrismaClient } from '@prisma/client'

// Mock NextAuth
jest.mock('next-auth', () => ({
  getServerSession: jest.fn(),
}))

// Mock auth options
jest.mock('@/lib/auth', () => ({
  authOptions: {},
}))

// Mock Prisma
jest.mock('@/lib/prisma', () => ({
  prisma: mockDeep<PrismaClient>(),
}))

// Now import the route and get typed mocks
import { POST } from './route'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'

const mockPrisma = prisma as DeepMockProxy<PrismaClient>
const mockGetServerSession = getServerSession as jest.MockedFunction<
  typeof getServerSession
>

describe('/api/notifications/[id]/read', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockReset(mockPrisma)
  })

  describe('POST', () => {
    it('should mark notification as read successfully', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockNotification = {
        id: 'notif1',
        userId: 'user1',
        title: 'Test Notification',
        message: 'This is a test notification',
        type: 'GENERAL',
        isRead: false,
        actionUrl: '/test',
        metadata: {},
        createdAt: '2025-08-17T19:52:36.164Z',
        updatedAt: '2025-08-17T19:52:36.164Z',
      }

      const mockUpdatedNotification = {
        ...mockNotification,
        isRead: true,
        updatedAt: '2025-08-17T19:52:36.200Z',
      }

      mockPrisma.notification.findFirst.mockResolvedValue(mockNotification)
      mockPrisma.notification.update.mockResolvedValue(mockUpdatedNotification)

      const request = new NextRequest(
        'http://localhost:3000/api/notifications/notif1/read',
        {
          method: 'POST',
        }
      )

      const params = Promise.resolve({ id: 'notif1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockUpdatedNotification)
      expect(mockPrisma.notification.findFirst).toHaveBeenCalledWith({
        where: {
          id: 'notif1',
          userId: 'user1',
        },
      })
      expect(mockPrisma.notification.update).toHaveBeenCalledWith({
        where: { id: 'notif1' },
        data: { isRead: true },
      })
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = new NextRequest(
        'http://localhost:3000/api/notifications/notif1/read',
        {
          method: 'POST',
        }
      )

      const params = Promise.resolve({ id: 'notif1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Unauthorized' })
    })

    it('should return 404 when notification not found', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      mockPrisma.notification.findFirst.mockResolvedValue(null)

      const request = new NextRequest(
        'http://localhost:3000/api/notifications/notif1/read',
        {
          method: 'POST',
        }
      )

      const params = Promise.resolve({ id: 'notif1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data).toEqual({ error: 'Notification not found' })
    })

    it('should return 404 when notification belongs to different user', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      // Mock findFirst to return null (as if notification doesn't exist for this user)
      mockPrisma.notification.findFirst.mockResolvedValue(null)

      const request = new NextRequest(
        'http://localhost:3000/api/notifications/notif1/read',
        {
          method: 'POST',
        }
      )

      const params = Promise.resolve({ id: 'notif1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data).toEqual({ error: 'Notification not found' })
      expect(mockPrisma.notification.findFirst).toHaveBeenCalledWith({
        where: {
          id: 'notif1',
          userId: 'user1',
        },
      })
    })

    it('should handle database errors', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      mockPrisma.notification.findFirst.mockRejectedValue(
        new Error('Database error')
      )

      const request = new NextRequest(
        'http://localhost:3000/api/notifications/notif1/read',
        {
          method: 'POST',
        }
      )

      const params = Promise.resolve({ id: 'notif1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data).toEqual({ error: 'Failed to mark notification as read' })
    })

    it('should handle update errors', async () => {
      const mockSession = {
        user: { id: 'user1', name: 'John', email: 'john@example.com' },
      }
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockNotification = {
        id: 'notif1',
        userId: 'user1',
        title: 'Test Notification',
        message: 'This is a test notification',
        type: 'GENERAL',
        isRead: false,
        actionUrl: '/test',
        metadata: {},
        createdAt: '2025-08-17T19:52:36.164Z',
        updatedAt: '2025-08-17T19:52:36.164Z',
      }

      mockPrisma.notification.findFirst.mockResolvedValue(mockNotification)
      mockPrisma.notification.update.mockRejectedValue(
        new Error('Update error')
      )

      const request = new NextRequest(
        'http://localhost:3000/api/notifications/notif1/read',
        {
          method: 'POST',
        }
      )

      const params = Promise.resolve({ id: 'notif1' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data).toEqual({ error: 'Failed to mark notification as read' })
    })
  })
})
