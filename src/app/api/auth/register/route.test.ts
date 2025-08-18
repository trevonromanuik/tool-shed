/**
 * @jest-environment node
 */
import {
  setupTestEnvironment,
  getMockPrisma,
  createRequest,
  expectValidationError,
} from '@/test/api-test-utils'

// Mock password hashing
jest.mock('@/lib/password', () => ({
  hashPassword: jest.fn(),
}))

// Mock fetch for verification email
global.fetch = jest.fn()

// Get typed mocks
const mockPrisma = getMockPrisma()
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { hashPassword } = require('@/lib/password')
const mockHashPassword = hashPassword as jest.MockedFunction<
  typeof hashPassword
>
const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>

// Import route after mocks are set up
import { POST } from './route'

describe('/api/auth/register', () => {
  setupTestEnvironment()

  beforeEach(() => {
    mockHashPassword.mockResolvedValue('hashed-password')
    mockFetch.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({ verificationUrl: 'http://example.com/verify' }),
    } as Response)
  })

  describe('POST', () => {
    it('should register a new user successfully', async () => {
      const requestBody = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        bio: 'Software developer',
        location: 'New York',
      }

      const mockUser = {
        id: 'user1',
        name: 'John Doe',
        email: 'john@example.com',
        bio: 'Software developer',
        location: 'New York',
        createdAt: '2025-08-17T22:25:49.757Z',
      }

      mockPrisma.user.findUnique.mockResolvedValue(null)
      mockPrisma.user.create.mockResolvedValue(mockUser)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/register',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data.message).toBe(
        'User created successfully. Please check your email to verify your account.'
      )
      expect(data.user).toEqual(mockUser)
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'john@example.com' },
      })
      expect(mockHashPassword).toHaveBeenCalledWith('password123')
      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: {
          name: 'John Doe',
          email: 'john@example.com',
          hashedPassword: 'hashed-password',
          bio: 'Software developer',
          location: 'New York',
          isEmailVerified: false,
        },
        select: {
          id: true,
          name: true,
          email: true,
          bio: true,
          location: true,
          createdAt: true,
        },
      })
    })

    it('should return error if user already exists', async () => {
      const requestBody = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
      }

      const existingUser = {
        id: 'user1',
        email: 'john@example.com',
      }

      mockPrisma.user.findUnique.mockResolvedValue(existingUser)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/register',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('User with this email already exists')
    })

    it('should return validation error for invalid input', async () => {
      const requestBody = {
        name: 'J', // Too short
        email: 'invalid-email',
        password: '123', // Too short
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/register',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expectValidationError(response, data)
    })

    it('should handle verification email failure gracefully', async () => {
      const requestBody = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
      }

      const mockUser = {
        id: 'user1',
        name: 'John Doe',
        email: 'john@example.com',
        bio: null,
        location: null,
        createdAt: '2025-08-17T22:25:49.772Z',
      }

      mockPrisma.user.findUnique.mockResolvedValue(null)
      mockPrisma.user.create.mockResolvedValue(mockUser)
      mockFetch.mockResolvedValue({
        ok: false,
      } as Response)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/register',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data.message).toBe(
        'User created successfully, but verification email could not be sent. You can request a new verification email later.'
      )
      expect(data.user).toEqual(mockUser)
    })

    it('should handle database errors', async () => {
      const requestBody = {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
      }

      mockPrisma.user.findUnique.mockRejectedValue(new Error('Database error'))

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/register',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Internal server error')
    })
  })
})
