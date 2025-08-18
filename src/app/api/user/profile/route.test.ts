/**
 * @jest-environment node
 */
import {
  setupTestEnvironment,
  getMockGetServerSession,
  getMockPrisma,
  createRequest,
  createMockSession,
  expectValidationError,
} from '@/test/api-test-utils'

// Get typed mocks
const mockGetServerSession = getMockGetServerSession()
const mockPrisma = getMockPrisma()

// Import route after mocks are set up
import { GET, PUT } from './route'

describe('/api/user/profile', () => {
  setupTestEnvironment()

  describe('GET', () => {
    it('should return user profile successfully', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockUser = {
        id: 'user1',
        name: 'John Doe',
        email: 'john@example.com',
        bio: 'Software developer',
        location: 'New York',
        profileImage: 'https://example.com/avatar.jpg',
        privacySettings: {
          showEmail: true,
          showLocation: true,
          allowMessages: true,
        },
        isEmailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      mockPrisma.user.findUnique.mockResolvedValue(mockUser)

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.user).toEqual({
        ...mockUser,
        createdAt: mockUser.createdAt.toISOString(),
        updatedAt: mockUser.updatedAt.toISOString(),
      })
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'user1' },
        select: {
          id: true,
          name: true,
          email: true,
          bio: true,
          location: true,
          profileImage: true,
          privacySettings: true,
          isEmailVerified: true,
          createdAt: true,
          updatedAt: true,
        },
      })
    })

    it('should return unauthorized if no session', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    it('should return not found if user does not exist', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)
      mockPrisma.user.findUnique.mockResolvedValue(null)

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('User not found')
    })

    it('should handle database errors', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)
      mockPrisma.user.findUnique.mockRejectedValue(new Error('Database error'))

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Internal server error')
    })
  })

  describe('PUT', () => {
    it('should update user profile successfully', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const requestBody = {
        name: 'John Smith',
        bio: 'Senior Software Developer',
        location: 'San Francisco',
        profileImage: 'https://example.com/new-avatar.jpg',
        privacySettings: {
          showEmail: false,
          showLocation: true,
          allowMessages: true,
        },
      }

      const updatedUser = {
        id: 'user1',
        name: 'John Smith',
        email: 'john@example.com',
        bio: 'Senior Software Developer',
        location: 'San Francisco',
        profileImage: 'https://example.com/new-avatar.jpg',
        privacySettings: {
          showEmail: false,
          showLocation: true,
          allowMessages: true,
        },
        isEmailVerified: true,
        updatedAt: new Date(),
      }

      mockPrisma.user.update.mockResolvedValue(updatedUser)

      const request = createRequest({
        method: 'PUT',
        url: 'http://localhost:3000/api/user/profile',
        body: requestBody,
      })

      const response = await PUT(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.message).toBe('Profile updated successfully')
      expect(data.user).toEqual({
        ...updatedUser,
        updatedAt: updatedUser.updatedAt.toISOString(),
      })
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user1' },
        data: {
          name: 'John Smith',
          bio: 'Senior Software Developer',
          location: 'San Francisco',
          profileImage: 'https://example.com/new-avatar.jpg',
          privacySettings: {
            showEmail: false,
            showLocation: true,
            allowMessages: true,
          },
        },
        select: {
          id: true,
          name: true,
          email: true,
          bio: true,
          location: true,
          profileImage: true,
          privacySettings: true,
          isEmailVerified: true,
          updatedAt: true,
        },
      })
    })

    it('should update partial profile data', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const requestBody = {
        name: 'John Smith',
      }

      const updatedUser = {
        id: 'user1',
        name: 'John Smith',
        email: 'john@example.com',
        bio: null,
        location: null,
        profileImage: null,
        privacySettings: null,
        isEmailVerified: true,
        updatedAt: new Date(),
      }

      mockPrisma.user.update.mockResolvedValue(updatedUser)

      const request = createRequest({
        method: 'PUT',
        url: 'http://localhost:3000/api/user/profile',
        body: requestBody,
      })

      const response = await PUT(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.message).toBe('Profile updated successfully')
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user1' },
        data: {
          name: 'John Smith',
        },
        select: expect.any(Object),
      })
    })

    it('should return unauthorized if no session', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = createRequest({
        method: 'PUT',
        url: 'http://localhost:3000/api/user/profile',
        body: { name: 'John Smith' },
      })

      const response = await PUT(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    it('should return validation error for invalid data', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const requestBody = {
        name: 'J', // Too short
        profileImage: 'invalid-url',
        bio: 'x'.repeat(501), // Too long
      }

      const request = createRequest({
        method: 'PUT',
        url: 'http://localhost:3000/api/user/profile',
        body: requestBody,
      })

      const response = await PUT(request)
      const data = await response.json()

      expectValidationError(response, data)
    })

    it('should handle database errors', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const requestBody = {
        name: 'John Smith',
      }

      mockPrisma.user.update.mockRejectedValue(new Error('Database error'))

      const request = createRequest({
        method: 'PUT',
        url: 'http://localhost:3000/api/user/profile',
        body: requestBody,
      })

      const response = await PUT(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Internal server error')
    })
  })
})
