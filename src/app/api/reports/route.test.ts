/**
 * @jest-environment node
 */
import {
  setupTestEnvironment,
  getMockGetServerSession,
  createRequest,
  createMockSession,
  expectValidationError,
} from '@/test/api-test-utils'

// Mock ReportingService
jest.mock('@/lib/services/reporting', () => ({
  ReportingService: {
    createReport: jest.fn(),
    getReportsByUser: jest.fn(),
  },
}))

// Get typed mocks
const mockGetServerSession = getMockGetServerSession()
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { ReportingService } = require('@/lib/services/reporting')
const mockReportingService = ReportingService as jest.Mocked<
  typeof ReportingService
>

// Import route after mocks are set up
import { POST, GET } from './route'

describe('/api/reports', () => {
  setupTestEnvironment()

  describe('POST', () => {
    it('should create a report successfully', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const requestBody = {
        reportedId: 'user2',
        toolId: 'tool1',
        type: 'INAPPROPRIATE_BEHAVIOR',
        reason: 'User was rude and unprofessional',
        description:
          'The user was very rude when I asked about the tool condition.',
      }

      const mockReport = {
        id: 'report1',
        reporterId: 'user1',
        reportedId: 'user2',
        toolId: 'tool1',
        messageId: null,
        type: 'INAPPROPRIATE_BEHAVIOR',
        reason: 'User was rude and unprofessional',
        description:
          'The user was very rude when I asked about the tool condition.',
        status: 'PENDING',
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      mockReportingService.createReport.mockResolvedValue(mockReport)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/reports',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual({
        ...mockReport,
        createdAt: mockReport.createdAt.toISOString(),
        updatedAt: mockReport.updatedAt.toISOString(),
      })
      expect(mockReportingService.createReport).toHaveBeenCalledWith({
        reporterId: 'user1',
        reportedId: 'user2',
        toolId: 'tool1',
        messageId: undefined,
        type: 'INAPPROPRIATE_BEHAVIOR',
        reason: 'User was rude and unprofessional',
        description:
          'The user was very rude when I asked about the tool condition.',
      })
    })

    it('should create a report with minimal data', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const requestBody = {
        type: 'SPAM',
        reason: 'Spam content',
      }

      const mockReport = {
        id: 'report1',
        reporterId: 'user1',
        reportedId: null,
        toolId: null,
        messageId: null,
        type: 'SPAM',
        reason: 'Spam content',
        description: null,
        status: 'PENDING',
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      mockReportingService.createReport.mockResolvedValue(mockReport)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/reports',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual({
        ...mockReport,
        createdAt: mockReport.createdAt.toISOString(),
        updatedAt: mockReport.updatedAt.toISOString(),
      })
    })

    it('should return unauthorized if no session', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/reports',
        body: {
          type: 'SPAM',
          reason: 'Spam content',
        },
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    it('should return validation error for invalid data', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const requestBody = {
        type: 'INVALID_TYPE',
        reason: '', // Empty reason
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/reports',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expectValidationError(response, data)
    })

    it('should handle service errors', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const requestBody = {
        type: 'SPAM',
        reason: 'Spam content',
      }

      mockReportingService.createReport.mockRejectedValue(
        new Error('Service error')
      )

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/reports',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Service error')
    })
  })

  describe('GET', () => {
    it('should get user reports successfully', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockReports = [
        {
          id: 'report1',
          reporterId: 'user1',
          reportedId: 'user2',
          toolId: 'tool1',
          type: 'INAPPROPRIATE_BEHAVIOR',
          reason: 'User was rude',
          status: 'PENDING',
          createdAt: new Date(),
        },
        {
          id: 'report2',
          reporterId: 'user1',
          reportedId: null,
          toolId: 'tool2',
          type: 'FAKE_LISTING',
          reason: 'Tool does not exist',
          status: 'RESOLVED',
          createdAt: new Date(),
        },
      ]

      mockReportingService.getReportsByUser.mockResolvedValue(mockReports)

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(
        mockReports.map(mockReport => ({
          ...mockReport,
          createdAt: mockReport.createdAt.toISOString(),
        }))
      )
      expect(mockReportingService.getReportsByUser).toHaveBeenCalledWith(
        'user1'
      )
    })

    it('should return unauthorized if no session', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    it('should handle service errors', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      mockReportingService.getReportsByUser.mockRejectedValue(
        new Error('Database error')
      )

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Failed to fetch reports')
    })

    it('should return empty array when user has no reports', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      mockReportingService.getReportsByUser.mockResolvedValue([])

      const response = await GET()
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual([])
    })
  })
})
