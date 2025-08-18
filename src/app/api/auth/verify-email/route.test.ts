/**
 * @jest-environment node
 */
import {
  setupTestEnvironment,
  getMockPrisma,
  createRequest,
} from '@/test/api-test-utils'

// Mock crypto
jest.mock('crypto', () => ({
  randomBytes: jest.fn(),
}))

// Get typed mocks
const mockPrisma = getMockPrisma()
// eslint-disable-next-line @typescript-eslint/no-require-imports
const crypto = require('crypto')
const mockRandomBytes = crypto.randomBytes as jest.MockedFunction<
  typeof crypto.randomBytes
>

// Import route after mocks are set up
import { POST, GET } from './route'

describe('/api/auth/verify-email', () => {
  setupTestEnvironment()

  beforeEach(() => {
    mockRandomBytes.mockReturnValue({
      toString: () => 'mock-token-hex',
    })
  })

  describe('POST', () => {
    it('should send verification email successfully', async () => {
      const requestBody = {
        email: 'john@example.com',
      }

      const mockUser = {
        id: 'user1',
        email: 'john@example.com',
        isEmailVerified: false,
      }

      mockPrisma.user.findUnique.mockResolvedValue(mockUser)
      mockPrisma.verificationToken.create.mockResolvedValue({
        identifier: 'john@example.com',
        token: 'mock-token-hex',
        expires: new Date(),
      })

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/verify-email',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.message).toBe('Verification email sent successfully')
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'john@example.com' },
      })
      expect(mockPrisma.verificationToken.create).toHaveBeenCalled()
    })

    it('should return error if email is missing', async () => {
      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/verify-email',
        body: {},
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Email is required')
    })

    it('should return error if user not found', async () => {
      const requestBody = {
        email: 'nonexistent@example.com',
      }

      mockPrisma.user.findUnique.mockResolvedValue(null)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/verify-email',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('User not found')
    })

    it('should return message if email already verified', async () => {
      const requestBody = {
        email: 'john@example.com',
      }

      const mockUser = {
        id: 'user1',
        email: 'john@example.com',
        isEmailVerified: true,
      }

      mockPrisma.user.findUnique.mockResolvedValue(mockUser)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/verify-email',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.message).toBe('Email is already verified')
    })
  })

  describe('GET', () => {
    it('should verify email successfully', async () => {
      const mockToken = {
        token: 'valid-token',
        identifier: 'john@example.com',
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // Future date
      }

      mockPrisma.verificationToken.findUnique.mockResolvedValue(mockToken)
      mockPrisma.user.update.mockResolvedValue({})
      mockPrisma.verificationToken.delete.mockResolvedValue({})

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/auth/verify-email?token=valid-token&email=john@example.com',
      })

      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.message).toBe('Email verified successfully')
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { email: 'john@example.com' },
        data: { isEmailVerified: true },
      })
      expect(mockPrisma.verificationToken.delete).toHaveBeenCalledWith({
        where: { token: 'valid-token' },
      })
    })

    it('should return error if token or email missing', async () => {
      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/auth/verify-email?token=valid-token',
      })

      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Token and email are required')
    })

    it('should return error if token invalid', async () => {
      mockPrisma.verificationToken.findUnique.mockResolvedValue(null)

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/auth/verify-email?token=invalid-token&email=john@example.com',
      })

      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Invalid verification token')
    })

    it('should return error if token expired', async () => {
      const expiredToken = {
        token: 'expired-token',
        identifier: 'john@example.com',
        expires: new Date(Date.now() - 24 * 60 * 60 * 1000), // Past date
      }

      mockPrisma.verificationToken.findUnique.mockResolvedValue(expiredToken)
      mockPrisma.verificationToken.delete.mockResolvedValue({})

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/auth/verify-email?token=expired-token&email=john@example.com',
      })

      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Verification token has expired')
      expect(mockPrisma.verificationToken.delete).toHaveBeenCalledWith({
        where: { token: 'expired-token' },
      })
    })

    it('should return error if token does not match email', async () => {
      const mockToken = {
        token: 'valid-token',
        identifier: 'different@example.com',
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      }

      mockPrisma.verificationToken.findUnique.mockResolvedValue(mockToken)

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/auth/verify-email?token=valid-token&email=john@example.com',
      })

      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Token does not match email')
    })
  })
})
