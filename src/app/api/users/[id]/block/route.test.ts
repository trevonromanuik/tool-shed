/**
 * @jest-environment node
 */
import {
  setupTestEnvironment,
  getMockGetServerSession,
  createRequest,
  createMockSession,
  createAsyncParams,
} from '@/test/api-test-utils'

// Mock BlockingService
jest.mock('@/lib/services/blocking', () => ({
  BlockingService: {
    blockUser: jest.fn(),
    unblockUser: jest.fn(),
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
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { BlockingService } = require('@/lib/services/blocking')
const mockBlockingService = BlockingService as jest.Mocked<
  typeof BlockingService
>

// Import route after mocks are set up
import { POST, DELETE } from './route'

describe('/api/users/[id]/block', () => {
  setupTestEnvironment()

  describe('POST', () => {
    it('should block a user successfully', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockBlockedUser = {
        id: 'block1',
        blockerId: 'user1',
        blockedId: 'user2',
        reason: 'Inappropriate behavior',
        createdAt: '2025-08-17T19:52:36.164Z',
      }

      mockBlockingService.blockUser.mockResolvedValue(mockBlockedUser)

      const requestBody = {
        reason: 'Inappropriate behavior',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/users/user2/block',
        body: requestBody,
      })

      const params = createAsyncParams({ id: 'user2' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockBlockedUser)
      expect(mockBlockingService.blockUser).toHaveBeenCalledWith({
        blockerId: 'user1',
        blockedId: 'user2',
        reason: 'Inappropriate behavior',
      })
    })

    it('should block a user without reason', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockBlockedUser = {
        id: 'block1',
        blockerId: 'user1',
        blockedId: 'user2',
        reason: null,
        createdAt: '2025-08-17T19:52:36.198Z',
      }

      mockBlockingService.blockUser.mockResolvedValue(mockBlockedUser)

      const requestBody = {}

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/users/user2/block',
        body: requestBody,
      })

      const params = createAsyncParams({ id: 'user2' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockBlockedUser)
      expect(mockBlockingService.blockUser).toHaveBeenCalledWith({
        blockerId: 'user1',
        blockedId: 'user2',
        reason: undefined,
      })
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/users/user2/block',
        body: {},
      })

      const params = createAsyncParams({ id: 'user2' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Unauthorized' })
    })

    it('should handle service errors', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      mockBlockingService.blockUser.mockRejectedValue(
        new Error('Service error')
      )

      const requestBody = {
        reason: 'Test reason',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/users/user2/block',
        body: requestBody,
      })

      const params = createAsyncParams({ id: 'user2' })
      const response = await POST(request, { params })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data).toEqual({ error: 'Service error' })
    })
  })

  describe('DELETE', () => {
    it('should unblock a user successfully', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockResult = {
        success: true,
        message: 'User unblocked successfully',
      }

      mockBlockingService.unblockUser.mockResolvedValue(mockResult)

      const request = createRequest({
        method: 'DELETE',
        url: 'http://localhost:3000/api/users/user2/block',
      })

      const params = createAsyncParams({ id: 'user2' })
      const response = await DELETE(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockResult)
      expect(mockBlockingService.unblockUser).toHaveBeenCalledWith({
        blockerId: 'user1',
        blockedId: 'user2',
      })
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = createRequest({
        method: 'DELETE',
        url: 'http://localhost:3000/api/users/user2/block',
      })

      const params = createAsyncParams({ id: 'user2' })
      const response = await DELETE(request, { params })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Unauthorized' })
    })

    it('should handle service errors', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      mockBlockingService.unblockUser.mockRejectedValue(
        new Error('Service error')
      )

      const request = createRequest({
        method: 'DELETE',
        url: 'http://localhost:3000/api/users/user2/block',
      })

      const params = createAsyncParams({ id: 'user2' })
      const response = await DELETE(request, { params })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data).toEqual({ error: 'Service error' })
    })
  })
})
