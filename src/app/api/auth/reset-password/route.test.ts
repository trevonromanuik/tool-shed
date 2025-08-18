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

// Mock crypto
jest.mock('crypto', () => ({
  randomBytes: jest.fn(),
}))

// Get typed mocks
const mockPrisma = getMockPrisma()
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { hashPassword } = require('@/lib/password')
// eslint-disable-next-line @typescript-eslint/no-require-imports
const crypto = require('crypto')
const mockHashPassword = hashPassword as jest.MockedFunction<
  typeof hashPassword
>
const mockRandomBytes = crypto.randomBytes as jest.MockedFunction<
  typeof crypto.randomBytes
>

// Import route after mocks are set up
import { POST } from './route'

describe('/api/auth/reset-password', () => {
  setupTestEnvironment()

  beforeEach(() => {
    mockHashPassword.mockResolvedValue('hashed-new-password')
    mockRandomBytes.mockReturnValue({
      toString: () => 'mock-reset-token',
    })
  })

  describe('POST - Request Reset', () => {
    it('should send password reset email successfully', async () => {
      const requestBody = {
        email: 'john@example.com',
      }

      const mockUser = {
        id: 'user1',
        email: 'john@example.com',
      }

      mockPrisma.user.findUnique.mockResolvedValue(mockUser)
      mockPrisma.verificationToken.deleteMany.mockResolvedValue({ count: 0 })
      mockPrisma.verificationToken.create.mockResolvedValue({
        identifier: 'john@example.com',
        token: 'mock-reset-token',
        expires: new Date(),
      })

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/reset-password',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.message).toBe(
        'If an account with that email exists, a password reset link has been sent.'
      )
      expect(mockPrisma.verificationToken.deleteMany).toHaveBeenCalledWith({
        where: { identifier: 'john@example.com' },
      })
      expect(mockPrisma.verificationToken.create).toHaveBeenCalled()
    })

    it('should return same message for non-existent user', async () => {
      const requestBody = {
        email: 'nonexistent@example.com',
      }

      mockPrisma.user.findUnique.mockResolvedValue(null)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/reset-password',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.message).toBe(
        'If an account with that email exists, a password reset link has been sent.'
      )
    })

    it('should return validation error for invalid email', async () => {
      const requestBody = {
        email: 'invalid-email',
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/reset-password',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expectValidationError(response, data)
    })
  })

  describe('POST - Reset Password', () => {
    it('should reset password successfully', async () => {
      const requestBody = {
        token: 'valid-token',
        email: 'john@example.com',
        password: 'newpassword123',
      }

      const mockToken = {
        token: 'valid-token',
        identifier: 'john@example.com',
        expires: new Date(Date.now() + 60 * 60 * 1000), // Future date
      }

      const mockUser = {
        id: 'user1',
        email: 'john@example.com',
      }

      mockPrisma.verificationToken.findUnique.mockResolvedValue(mockToken)
      mockPrisma.user.findUnique.mockResolvedValue(mockUser)
      mockPrisma.user.update.mockResolvedValue({})
      mockPrisma.verificationToken.delete.mockResolvedValue({})

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/reset-password',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.message).toBe('Password reset successfully')
      expect(mockHashPassword).toHaveBeenCalledWith('newpassword123')
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { email: 'john@example.com' },
        data: { hashedPassword: 'hashed-new-password' },
      })
      expect(mockPrisma.verificationToken.delete).toHaveBeenCalledWith({
        where: { token: 'valid-token' },
      })
    })

    it('should return error for invalid token', async () => {
      const requestBody = {
        token: 'invalid-token',
        email: 'john@example.com',
        password: 'newpassword123',
      }

      mockPrisma.verificationToken.findUnique.mockResolvedValue(null)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/reset-password',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Invalid or expired reset token')
    })

    it('should return error for expired token', async () => {
      const requestBody = {
        token: 'expired-token',
        email: 'john@example.com',
        password: 'newpassword123',
      }

      const expiredToken = {
        token: 'expired-token',
        identifier: 'john@example.com',
        expires: new Date(Date.now() - 60 * 60 * 1000), // Past date
      }

      mockPrisma.verificationToken.findUnique.mockResolvedValue(expiredToken)
      mockPrisma.verificationToken.delete.mockResolvedValue({})

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/reset-password',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Reset token has expired')
      expect(mockPrisma.verificationToken.delete).toHaveBeenCalledWith({
        where: { token: 'expired-token' },
      })
    })

    it('should return error if token does not match email', async () => {
      const requestBody = {
        token: 'valid-token',
        email: 'john@example.com',
        password: 'newpassword123',
      }

      const mockToken = {
        token: 'valid-token',
        identifier: 'different@example.com',
        expires: new Date(Date.now() + 60 * 60 * 1000),
      }

      mockPrisma.verificationToken.findUnique.mockResolvedValue(mockToken)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/reset-password',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Token does not match email')
    })

    it('should return error if user not found', async () => {
      const requestBody = {
        token: 'valid-token',
        email: 'john@example.com',
        password: 'newpassword123',
      }

      const mockToken = {
        token: 'valid-token',
        identifier: 'john@example.com',
        expires: new Date(Date.now() + 60 * 60 * 1000),
      }

      mockPrisma.verificationToken.findUnique.mockResolvedValue(mockToken)
      mockPrisma.user.findUnique.mockResolvedValue(null)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/auth/reset-password',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('User not found')
    })
  })
})
