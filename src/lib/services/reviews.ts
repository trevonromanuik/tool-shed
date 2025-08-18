import { prisma } from '@/lib/prisma'

export interface CreateReviewParams {
  toolId: string
  reviewerId: string
  rating: number
  comment?: string
}

export interface UpdateReviewParams {
  rating?: number
  comment?: string
}

export class ReviewService {
  /**
   * Create a new review for a tool
   */
  static async createReview({
    toolId,
    reviewerId,
    rating,
    comment,
  }: CreateReviewParams) {
    // Validate rating
    if (rating < 1 || rating > 5) {
      throw new Error('Rating must be between 1 and 5')
    }

    // Check if tool exists
    const tool = await prisma.tool.findUnique({
      where: { id: toolId },
      select: { id: true, ownerId: true },
    })

    if (!tool) {
      throw new Error('Tool not found')
    }

    // Check if user is trying to review their own tool
    if (tool.ownerId === reviewerId) {
      throw new Error('Cannot review your own tool')
    }

    // Check if user has borrowed this tool
    const borrowedTool = await prisma.borrowedTool.findFirst({
      where: {
        toolId,
        borrowerId: reviewerId,
        status: 'RETURNED',
      },
    })

    if (!borrowedTool) {
      throw new Error('You can only review tools you have borrowed')
    }

    // Check if user has already reviewed this tool
    const existingReview = await prisma.toolReview.findFirst({
      where: {
        toolId,
        userId: reviewerId,
      },
    })

    if (existingReview) {
      throw new Error('You have already reviewed this tool')
    }

    return await prisma.toolReview.create({
      data: {
        toolId,
        userId: reviewerId,
        rating,
        comment,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true,
          },
        },
      },
    })
  }

  /**
   * Get reviews for a specific tool
   */
  static async getReviewsByTool(
    toolId: string,
    limit: number = 50,
    offset: number = 0
  ) {
    return await prisma.toolReview.findMany({
      where: { toolId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    })
  }

  /**
   * Get reviews made by a specific user
   */
  static async getReviewsByUser(reviewerId: string) {
    return await prisma.toolReview.findMany({
      where: { userId: reviewerId },
      include: {
        tool: {
          select: {
            id: true,
            name: true,
            images: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  /**
   * Update a review (only by the reviewer)
   */
  static async updateReview(
    reviewId: string,
    userId: string,
    params: UpdateReviewParams
  ) {
    // Check if review exists and user is the reviewer
    const existingReview = await prisma.toolReview.findUnique({
      where: { id: reviewId },
      select: { userId: true },
    })

    if (!existingReview) {
      throw new Error('Review not found')
    }

    if (existingReview.userId !== userId) {
      throw new Error('Not authorized to update this review')
    }

    // Validate rating if provided
    if (params.rating && (params.rating < 1 || params.rating > 5)) {
      throw new Error('Rating must be between 1 and 5')
    }

    return await prisma.toolReview.update({
      where: { id: reviewId },
      data: params,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true,
          },
        },
      },
    })
  }

  /**
   * Delete a review (only by the reviewer)
   */
  static async deleteReview(reviewId: string, userId: string) {
    // Check if review exists and user is the reviewer
    const existingReview = await prisma.toolReview.findUnique({
      where: { id: reviewId },
      select: { userId: true },
    })

    if (!existingReview) {
      throw new Error('Review not found')
    }

    if (existingReview.userId !== userId) {
      throw new Error('Not authorized to delete this review')
    }

    await prisma.toolReview.delete({
      where: { id: reviewId },
    })

    return { success: true }
  }

  /**
   * Get average rating for a tool
   */
  static async getAverageRating(toolId: string) {
    const reviews = await prisma.toolReview.findMany({
      where: { toolId },
      select: { rating: true },
    })

    if (reviews.length === 0) {
      return {
        average: 0,
        count: 0,
      }
    }

    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0)
    const average = Math.round((totalRating / reviews.length) * 10) / 10 // Round to 1 decimal

    return {
      average,
      count: reviews.length,
    }
  }

  /**
   * Get review statistics for a tool
   */
  static async getReviewStats(toolId: string) {
    const reviews = await prisma.toolReview.findMany({
      where: { toolId },
      select: { rating: true },
    })

    if (reviews.length === 0) {
      return {
        average: 0,
        count: 0,
        distribution: {
          1: 0,
          2: 0,
          3: 0,
          4: 0,
          5: 0,
        },
      }
    }

    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0)
    const average = Math.round((totalRating / reviews.length) * 10) / 10

    // Calculate rating distribution
    const distribution = reviews.reduce(
      (dist, review) => {
        dist[review.rating as keyof typeof dist]++
        return dist
      },
      { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    )

    return {
      average,
      count: reviews.length,
      distribution,
    }
  }

  /**
   * Check if a user can review a tool
   */
  static async canUserReviewTool(
    toolId: string,
    userId: string
  ): Promise<{
    canReview: boolean
    reason?: string
  }> {
    // Check if tool exists
    const tool = await prisma.tool.findUnique({
      where: { id: toolId },
      select: { ownerId: true },
    })

    if (!tool) {
      return { canReview: false, reason: 'Tool not found' }
    }

    // Check if user is the owner
    if (tool.ownerId === userId) {
      return { canReview: false, reason: 'Cannot review your own tool' }
    }

    // Check if user has borrowed the tool
    const borrowedTool = await prisma.borrowedTool.findFirst({
      where: {
        toolId,
        borrowerId: userId,
        status: 'RETURNED',
      },
    })

    if (!borrowedTool) {
      return {
        canReview: false,
        reason: 'You can only review tools you have borrowed',
      }
    }

    // Check if user has already reviewed
    const existingReview = await prisma.toolReview.findFirst({
      where: {
        toolId,
        userId,
      },
    })

    if (existingReview) {
      return { canReview: false, reason: 'You have already reviewed this tool' }
    }

    return { canReview: true }
  }
}
