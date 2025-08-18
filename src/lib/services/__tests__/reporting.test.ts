import { ReportingService } from '../reporting'
import { mockReset, DeepMockProxy } from 'jest-mock-extended'
import { PrismaClient } from '@prisma/client'

// Mock Prisma
jest.mock('@/lib/prisma')

import { prisma } from '@/lib/prisma'
const mockPrisma = prisma as DeepMockProxy<PrismaClient>

describe('ReportingService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockReset(mockPrisma)
  })

  describe('createReport', () => {
    it('should create a report successfully', async () => {
      const mockReport = {
        id: 'report-1',
        reporterId: 'user-1',
        reportedId: 'user-2',
        type: 'HARASSMENT',
        reason: 'Inappropriate messages',
        reporter: { id: 'user-1', name: 'User 1', email: 'user1@example.com' },
        reported: { id: 'user-2', name: 'User 2', email: 'user2@example.com' },
      }

      mockPrisma.report.findFirst.mockResolvedValue(null)
      mockPrisma.report.create.mockResolvedValue(mockReport)

      const result = await ReportingService.createReport({
        reporterId: 'user-1',
        reportedId: 'user-2',
        type: 'HARASSMENT',
        reason: 'Inappropriate messages',
      })

      expect(mockPrisma.report.create).toHaveBeenCalledWith({
        data: {
          reporterId: 'user-1',
          reportedId: 'user-2',
          toolId: undefined,
          messageId: undefined,
          type: 'HARASSMENT',
          reason: 'Inappropriate messages',
          description: undefined,
        },
        include: {
          reporter: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          reported: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          tool: {
            select: {
              id: true,
              name: true,
              ownerId: true,
            },
          },
          message: {
            select: {
              id: true,
              content: true,
              senderId: true,
            },
          },
        },
      })

      expect(result).toEqual(mockReport)
    })

    it('should throw error if no target is specified', async () => {
      await expect(
        ReportingService.createReport({
          reporterId: 'user-1',
          type: 'HARASSMENT',
          reason: 'Test reason',
        })
      ).rejects.toThrow(
        'Must specify at least one target (user, tool, or message) to report'
      )
    })

    it('should throw error when trying to report yourself', async () => {
      await expect(
        ReportingService.createReport({
          reporterId: 'user-1',
          reportedId: 'user-1',
          type: 'HARASSMENT',
          reason: 'Test reason',
        })
      ).rejects.toThrow('Cannot report yourself')
    })

    it('should throw error for duplicate reports within 24 hours', async () => {
      mockPrisma.report.findFirst.mockResolvedValue({
        id: 'existing-report',
        reporterId: 'user-1',
        reportedId: 'user-2',
        toolId: null,
        messageId: null,
        type: 'HARASSMENT',
        reason: 'Test reason',
        description: null,
        status: 'PENDING',
        reviewedBy: null,
        reviewedAt: null,
        resolution: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      await expect(
        ReportingService.createReport({
          reporterId: 'user-1',
          reportedId: 'user-2',
          type: 'HARASSMENT',
          reason: 'Test reason',
        })
      ).rejects.toThrow(
        'You have already reported this within the last 24 hours'
      )
    })
  })

  describe('getReports', () => {
    it('should return reports with filters', async () => {
      const mockReports = [
        {
          id: 'report-1',
          type: 'HARASSMENT',
          status: 'PENDING',
          reporter: { id: 'user-1', name: 'User 1' },
        },
      ]

      mockPrisma.report.findMany.mockResolvedValue(mockReports)

      const result = await ReportingService.getReports({
        status: 'PENDING',
        type: 'HARASSMENT',
        limit: 10,
        offset: 0,
      })

      expect(mockPrisma.report.findMany).toHaveBeenCalledWith({
        where: {
          status: 'PENDING',
          type: 'HARASSMENT',
        },
        include: expect.any(Object),
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
      })

      expect(result).toEqual(mockReports)
    })
  })

  describe('updateReport', () => {
    it('should update report status', async () => {
      const mockReport = { id: 'report-1', status: 'PENDING' }
      const mockUpdatedReport = { id: 'report-1', status: 'RESOLVED' }

      mockPrisma.report.findUnique.mockResolvedValue(mockReport)
      mockPrisma.report.update.mockResolvedValue(mockUpdatedReport)

      const result = await ReportingService.updateReport({
        reportId: 'report-1',
        status: 'RESOLVED',
        reviewedBy: 'admin-1',
        resolution: 'Issue resolved',
      })

      expect(mockPrisma.report.update).toHaveBeenCalledWith({
        where: { id: 'report-1' },
        data: {
          status: 'RESOLVED',
          reviewedBy: 'admin-1',
          reviewedAt: expect.any(Date),
          resolution: 'Issue resolved',
        },
        include: expect.any(Object),
      })

      expect(result).toEqual(mockUpdatedReport)
    })

    it('should throw error if report not found', async () => {
      mockPrisma.report.findUnique.mockResolvedValue(null)

      await expect(
        ReportingService.updateReport({
          reportId: 'nonexistent',
          status: 'RESOLVED',
          reviewedBy: 'admin-1',
        })
      ).rejects.toThrow('Report not found')
    })
  })

  describe('getReportsByUser', () => {
    it('should return reports made by a user', async () => {
      const mockReports = [
        {
          id: 'report-1',
          reporterId: 'user-1',
          reported: { id: 'user-2', name: 'User 2' },
        },
      ]

      mockPrisma.report.findMany.mockResolvedValue(mockReports)

      const result = await ReportingService.getReportsByUser('user-1')

      expect(mockPrisma.report.findMany).toHaveBeenCalledWith({
        where: { reporterId: 'user-1' },
        include: expect.any(Object),
        orderBy: { createdAt: 'desc' },
      })

      expect(result).toEqual(mockReports)
    })
  })

  describe('getReportStats', () => {
    it('should return report statistics', async () => {
      mockPrisma.report.count
        .mockResolvedValueOnce(100) // total
        .mockResolvedValueOnce(25) // pending
        .mockResolvedValueOnce(60) // resolved
        .mockResolvedValueOnce(15) // dismissed

      mockPrisma.report.groupBy.mockResolvedValue([
        { type: 'HARASSMENT', _count: { id: 30 } },
        { type: 'SPAM', _count: { id: 20 } },
      ])

      const result = await ReportingService.getReportStats()

      expect(result).toEqual({
        total: 100,
        pending: 25,
        resolved: 60,
        dismissed: 15,
        byType: {
          HARASSMENT: 30,
          SPAM: 20,
        },
      })
    })
  })

  describe('deleteReport', () => {
    it('should delete a report', async () => {
      const mockReport = { id: 'report-1' }

      mockPrisma.report.findUnique.mockResolvedValue(mockReport)
      mockPrisma.report.delete.mockResolvedValue(mockReport)

      const result = await ReportingService.deleteReport('report-1')

      expect(mockPrisma.report.delete).toHaveBeenCalledWith({
        where: { id: 'report-1' },
      })

      expect(result).toEqual({ success: true })
    })

    it('should throw error if report not found', async () => {
      mockPrisma.report.findUnique.mockResolvedValue(null)

      await expect(
        ReportingService.deleteReport('nonexistent')
      ).rejects.toThrow('Report not found')
    })
  })
})
