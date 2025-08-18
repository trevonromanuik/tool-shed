/**
 * @jest-environment node
 */
import {
  setupTestEnvironment,
  getMockGetServerSession,
  getMockPrisma,
  createMockSession,
} from '@/test/api-test-utils'

// Get typed mocks
const mockGetServerSession = getMockGetServerSession()
const mockPrisma = getMockPrisma()

// Import route after mocks are set up
import { POST } from './route'

describe('/api/notifications/mark-all-read', () => {
  setupTestEnvironment()

  describe('POST', () => {
    it('should mark all notifications as read successfully', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      mockPrisma.notification.updateMany.mockResolvedValue({ count: 5 })

      const response = await POST()
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockPrisma.notification.updateMany).toHaveBeenCalledWith({
        where: {
          userId: 'user1',
          isRead: false,
        },
        data: {
          isRead: true,
        },
      })
    })

    it('should return unauthorized if no session', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const response = await POST()
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    it('should handle database errors', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      mockPrisma.notification.updateMany.mockRejectedValue(
        new Error('Database error')
      )

      const response = await POST()
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to mark all notifications as read')
    })

    it('should work even when no unread notifications exist', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      mockPrisma.notification.updateMany.mockResolvedValue({ count: 0 })

      const response = await POST()
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockPrisma.notification.updateMany).toHaveBeenCalledWith({
        where: {
          userId: 'user1',
          isRead: false,
        },
        data: {
          isRead: true,
        },
      })
    })
  })
})
