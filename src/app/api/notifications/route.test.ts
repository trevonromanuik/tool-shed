/**
 * @jest-environment node
 */
import {
  setupTestEnvironment,
  getMockGetServerSession,
  getMockPrisma,
  createRequest,
  createMockSession,
  createMockNotification,
} from '@/test/api-test-utils'

// Get typed mocks
const mockGetServerSession = getMockGetServerSession()
const mockPrisma = getMockPrisma()

// Import route after mocks are set up
import { GET, POST } from './route'
describe('/api/notifications', () => {
  setupTestEnvironment()

  describe('GET', () => {
    it('should return notifications for authenticated user', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockNotifications = [
        createMockNotification({
          id: 'notif1',
          title: 'New Message',
          message: 'You have a new message',
          type: 'MESSAGE',
          isRead: false,
          actionUrl: '/messages/conv1',
        }),
        createMockNotification({
          id: 'notif2',
          title: 'Borrow Request',
          message: 'Someone wants to borrow your tool',
          type: 'BORROWING_REQUEST',
          isRead: true,
          actionUrl: '/tools/tool1',
        }),
      ]

      mockPrisma.notification.findMany.mockResolvedValue(mockNotifications)

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/notifications',
      })
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockNotifications)
      expect(mockPrisma.notification.findMany).toHaveBeenCalledWith({
        where: { userId: 'user1' },
        orderBy: { createdAt: 'desc' },
        take: 20,
        skip: 0,
      })
    })

    it('should handle query parameters', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      mockPrisma.notification.findMany.mockResolvedValue([])

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/notifications?limit=10&offset=20&unreadOnly=true',
      })
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.notification.findMany).toHaveBeenCalledWith({
        where: {
          userId: 'user1',
          isRead: false,
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
        skip: 20,
      })
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/notifications',
      })
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Unauthorized' })
    })

    it('should handle database errors', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      mockPrisma.notification.findMany.mockRejectedValue(
        new Error('Database error')
      )

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/notifications',
      })
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data).toEqual({ error: 'Failed to fetch notifications' })
    })
  })

  describe('POST', () => {
    it('should create a new notification', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockNotification = {
        id: 'notif1',
        userId: 'user1',
        title: 'Test Notification',
        message: 'This is a test notification',
        type: 'GENERAL',
        isRead: false,
        actionUrl: '/test',
        metadata: { test: true },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      mockPrisma.notification.create.mockResolvedValue(mockNotification)

      const requestBody = {
        title: 'Test Notification',
        message: 'This is a test notification',
        type: 'GENERAL',
        actionUrl: '/test',
        metadata: { test: true },
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/notifications',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockNotification)
      expect(mockPrisma.notification.create).toHaveBeenCalledWith({
        data: {
          userId: 'user1',
          title: 'Test Notification',
          message: 'This is a test notification',
          type: 'GENERAL',
          actionUrl: '/test',
          metadata: { test: true },
        },
      })
    })

    it('should create notification with minimal data', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockNotification = {
        id: 'notif1',
        userId: 'user1',
        title: 'Simple Notification',
        message: 'Simple message',
        type: 'GENERAL',
        isRead: false,
        actionUrl: null,
        metadata: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      mockPrisma.notification.create.mockResolvedValue(mockNotification)

      const requestBody = {
        title: 'Simple Notification',
        message: 'Simple message',
        type: 'GENERAL',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/notifications',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockNotification)
      expect(mockPrisma.notification.create).toHaveBeenCalledWith({
        data: {
          userId: 'user1',
          title: 'Simple Notification',
          message: 'Simple message',
          type: 'GENERAL',
          actionUrl: undefined,
          metadata: undefined,
        },
      })
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/notifications',
        body: {},
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Unauthorized' })
    })

    it('should handle database errors', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      mockPrisma.notification.create.mockRejectedValue(
        new Error('Database error')
      )

      const requestBody = {
        title: 'Test Notification',
        message: 'This is a test notification',
        type: 'GENERAL',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/notifications',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data).toEqual({ error: 'Failed to create notification' })
    })
  })
})
