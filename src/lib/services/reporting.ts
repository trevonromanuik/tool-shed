import { prisma } from '@/lib/prisma'
import { ReportType, ReportStatus } from '@/generated/prisma'

export interface CreateReportParams {
  reporterId: string
  reportedId?: string
  toolId?: string
  messageId?: string
  type: ReportType
  reason: string
  description?: string
}

export interface UpdateReportParams {
  reportId: string
  status: ReportStatus
  reviewedBy: string
  resolution?: string
}

export class ReportingService {
  /**
   * Create a new report
   */
  static async createReport({
    reporterId,
    reportedId,
    toolId,
    messageId,
    type,
    reason,
    description,
  }: CreateReportParams) {
    // Validate that at least one target is specified
    if (!reportedId && !toolId && !messageId) {
      throw new Error(
        'Must specify at least one target (user, tool, or message) to report'
      )
    }

    // Check if user is trying to report themselves
    if (reportedId === reporterId) {
      throw new Error('Cannot report yourself')
    }

    // Check for duplicate reports (same reporter, same target, same type, within 24 hours)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const existingReport = await prisma.report.findFirst({
      where: {
        reporterId,
        type,
        createdAt: { gte: oneDayAgo },
        ...(reportedId && { reportedId }),
        ...(toolId && { toolId }),
        ...(messageId && { messageId }),
      },
    })

    if (existingReport) {
      throw new Error('You have already reported this within the last 24 hours')
    }

    return await prisma.report.create({
      data: {
        reporterId,
        reportedId,
        toolId,
        messageId,
        type,
        reason,
        description,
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
  }

  /**
   * Get reports for admin review
   */
  static async getReports({
    status,
    type,
    limit = 50,
    offset = 0,
  }: {
    status?: ReportStatus
    type?: ReportType
    limit?: number
    offset?: number
  } = {}) {
    return await prisma.report.findMany({
      where: {
        ...(status && { status }),
        ...(type && { type }),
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
            conversationId: true,
          },
        },
        reviewer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip: offset,
      take: limit,
    })
  }

  /**
   * Update report status (admin action)
   */
  static async updateReport({
    reportId,
    status,
    reviewedBy,
    resolution,
  }: UpdateReportParams) {
    const report = await prisma.report.findUnique({
      where: { id: reportId },
    })

    if (!report) {
      throw new Error('Report not found')
    }

    return await prisma.report.update({
      where: { id: reportId },
      data: {
        status,
        reviewedBy,
        reviewedAt: new Date(),
        resolution,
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
        reviewer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })
  }

  /**
   * Get reports made by a specific user
   */
  static async getReportsByUser(userId: string) {
    return await prisma.report.findMany({
      where: {
        reporterId: userId,
      },
      include: {
        reported: {
          select: {
            id: true,
            name: true,
          },
        },
        tool: {
          select: {
            id: true,
            name: true,
          },
        },
        message: {
          select: {
            id: true,
            content: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })
  }

  /**
   * Get reports against a specific user
   */
  static async getReportsAgainstUser(userId: string) {
    return await prisma.report.findMany({
      where: {
        reportedId: userId,
      },
      include: {
        reporter: {
          select: {
            id: true,
            name: true,
          },
        },
        reviewer: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })
  }

  /**
   * Get report statistics
   */
  static async getReportStats() {
    const [
      totalReports,
      pendingReports,
      resolvedReports,
      dismissedReports,
      reportsByType,
    ] = await Promise.all([
      prisma.report.count(),
      prisma.report.count({ where: { status: 'PENDING' } }),
      prisma.report.count({ where: { status: 'RESOLVED' } }),
      prisma.report.count({ where: { status: 'DISMISSED' } }),
      prisma.report.groupBy({
        by: ['type'],
        _count: {
          id: true,
        },
      }),
    ])

    return {
      total: totalReports,
      pending: pendingReports,
      resolved: resolvedReports,
      dismissed: dismissedReports,
      byType: reportsByType.reduce(
        (acc, item) => {
          acc[item.type] = item._count.id
          return acc
        },
        {} as Record<ReportType, number>
      ),
    }
  }

  /**
   * Delete a report (admin action)
   */
  static async deleteReport(reportId: string) {
    const report = await prisma.report.findUnique({
      where: { id: reportId },
    })

    if (!report) {
      throw new Error('Report not found')
    }

    await prisma.report.delete({
      where: { id: reportId },
    })

    return { success: true }
  }
}
