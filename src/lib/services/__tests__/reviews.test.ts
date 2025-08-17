import { ReviewService } from '../reviews'
import { mockReset, DeepMockProxy } from 'jest-mock-extended'
import { PrismaClient } from '@prisma/client'

// Mock Prisma
jest.mock('@/lib/prisma')

import { prisma } from '@/lib/prisma'
const mockPrisma = prisma as DeepMockProxy<PrismaClient>

describe('ReviewService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockReset(mockPrisma)
  })

  describe('createReview', () => {
    it('should create a review successfully', async () => {
      const mockTool = {
        id: 'tool-1',
        ownerId: 'owner-1',
      }

      const mockBorrowedTool = {
        id: 'borrowed-1',
        toolId: 'tool-1',
        borrowerId: 'user-1',
        status: 'RETURNED',
      }

      const mockReview = {
        id: 'review-1',
        toolId: 'tool-1',
        userId: 'user-1',
        rating: 5,
        comment: 'Great tool!',
        createdAt: new Date(),
        user: {
          id: 'user-1',
          name: 'John Doe',
          profileImage: null,
        },
      }

      mockPrisma.tool.findUnique.mockResolvedValue(mockTool)
      mockPrisma.borrowedTool.findFirst.mockResolvedValue(mockBorrowedTool)
      mockPrisma.toolReview.findFirst.mockResolvedValue(null)
      mockPrisma.toolReview.create.mockResolvedValue(mockReview)

      const result = await ReviewService.createReview({
        toolId: 'tool-1',
        reviewerId: 'user-1',
        rating: 5,
        comment: 'Great tool!',
      })

      expect(mockPrisma.toolReview.create).toHaveBeenCalledWith({
        data: {
          toolId: 'tool-1',
          userId: 'user-1',
          rating: 5,
          comment: 'Great tool!',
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

      expect(result).toEqual(mockReview)
    })

    it('should throw error if tool not found', async () => {
      mockPrisma.tool.findUnique.mockResolvedValue(null)

      await expect(
        ReviewService.createReview({
          toolId: 'non-existent',
          reviewerId: 'user-1',
          rating: 5,
          comment: 'Great tool!',
        })
      ).rejects.toThrow('Tool not found')
    })

    it('should throw error if user tries to review their own tool', async () => {
      const mockTool = {
        id: 'tool-1',
        ownerId: 'user-1',
      }

      mockPrisma.tool.findUnique.mockResolvedValue(mockTool)

      await expect(
        ReviewService.createReview({
          toolId: 'tool-1',
          reviewerId: 'user-1',
          rating: 5,
          comment: 'Great tool!',
        })
      ).rejects.toThrow('Cannot review your own tool')
    })

    it('should throw error if user has not borrowed the tool', async () => {
      const mockTool = {
        id: 'tool-1',
        ownerId: 'owner-1',
      }

      mockPrisma.tool.findUnique.mockResolvedValue(mockTool)
      mockPrisma.borrowedTool.findFirst.mockResolvedValue(null)

      await expect(
        ReviewService.createReview({
          toolId: 'tool-1',
          reviewerId: 'user-1',
          rating: 5,
          comment: 'Great tool!',
        })
      ).rejects.toThrow('You can only review tools you have borrowed')
    })

    it('should throw error if user has already reviewed the tool', async () => {
      const mockTool = {
        id: 'tool-1',
        ownerId: 'owner-1',
      }

      const mockBorrowedTool = {
        id: 'borrowed-1',
        toolId: 'tool-1',
        borrowerId: 'user-1',
        status: 'RETURNED',
      }

      const mockExistingReview = {
        id: 'review-1',
        toolId: 'tool-1',
        userId: 'user-1',
      }

      mockPrisma.tool.findUnique.mockResolvedValue(mockTool)
      mockPrisma.borrowedTool.findFirst.mockResolvedValue(mockBorrowedTool)
      mockPrisma.toolReview.findFirst.mockResolvedValue(mockExistingReview)

      await expect(
        ReviewService.createReview({
          toolId: 'tool-1',
          reviewerId: 'user-1',
          rating: 5,
          comment: 'Great tool!',
        })
      ).rejects.toThrow('You have already reviewed this tool')
    })

    it('should throw error for invalid rating', async () => {
      await expect(
        ReviewService.createReview({
          toolId: 'tool-1',
          reviewerId: 'user-1',
          rating: 6, // Invalid rating
          comment: 'Great tool!',
        })
      ).rejects.toThrow('Rating must be between 1 and 5')
    })
  })

  describe('getReviewsByTool', () => {
    it('should return reviews for a tool', async () => {
      const mockReviews = [
        {
          id: 'review-1',
          toolId: 'tool-1',
          rating: 5,
          comment: 'Great tool!',
          createdAt: new Date(),
          user: {
            id: 'user-1',
            name: 'John Doe',
            profileImage: null,
          },
        },
        {
          id: 'review-2',
          toolId: 'tool-1',
          rating: 4,
          comment: 'Good tool',
          createdAt: new Date(),
          user: {
            id: 'user-2',
            name: 'Jane Smith',
            profileImage: null,
          },
        },
      ]

      mockPrisma.toolReview.findMany.mockResolvedValue(mockReviews)

      const result = await ReviewService.getReviewsByTool('tool-1')

      expect(mockPrisma.toolReview.findMany).toHaveBeenCalledWith({
        where: { toolId: 'tool-1' },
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
        take: 50,
        skip: 0,
      })

      expect(result).toEqual(mockReviews)
    })

    it('should support pagination', async () => {
      mockPrisma.toolReview.findMany.mockResolvedValue([])

      await ReviewService.getReviewsByTool('tool-1', 10, 20)

      expect(mockPrisma.toolReview.findMany).toHaveBeenCalledWith({
        where: { toolId: 'tool-1' },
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
        take: 10,
        skip: 20,
      })
    })
  })

  describe('getReviewsByUser', () => {
    it('should return reviews made by a user', async () => {
      const mockReviews = [
        {
          id: 'review-1',
          userId: 'user-1',
          rating: 5,
          comment: 'Great tool!',
          tool: {
            id: 'tool-1',
            name: 'Electric Drill',
          },
        },
      ]

      mockPrisma.toolReview.findMany.mockResolvedValue(mockReviews)

      const result = await ReviewService.getReviewsByUser('user-1')

      expect(mockPrisma.toolReview.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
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

      expect(result).toEqual(mockReviews)
    })
  })

  describe('updateReview', () => {
    it('should update a review successfully', async () => {
      const mockReview = {
        id: 'review-1',
        userId: 'user-1',
        rating: 4,
        comment: 'Updated comment',
      }

      mockPrisma.toolReview.findUnique.mockResolvedValue({
        id: 'review-1',
        userId: 'user-1',
      })
      mockPrisma.toolReview.update.mockResolvedValue(mockReview)

      const result = await ReviewService.updateReview('review-1', 'user-1', {
        rating: 4,
        comment: 'Updated comment',
      })

      expect(mockPrisma.toolReview.update).toHaveBeenCalledWith({
        where: { id: 'review-1' },
        data: {
          rating: 4,
          comment: 'Updated comment',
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

      expect(result).toEqual(mockReview)
    })

    it('should throw error if review not found', async () => {
      mockPrisma.toolReview.findUnique.mockResolvedValue(null)

      await expect(
        ReviewService.updateReview('non-existent', 'user-1', {
          rating: 4,
        })
      ).rejects.toThrow('Review not found')
    })

    it('should throw error if user is not the reviewer', async () => {
      mockPrisma.toolReview.findUnique.mockResolvedValue({
        id: 'review-1',
        userId: 'other-user',
      })

      await expect(
        ReviewService.updateReview('review-1', 'user-1', {
          rating: 4,
        })
      ).rejects.toThrow('Not authorized to update this review')
    })
  })

  describe('deleteReview', () => {
    it('should delete a review successfully', async () => {
      const mockReview = {
        id: 'review-1',
        userId: 'user-1',
      }

      mockPrisma.toolReview.findUnique.mockResolvedValue(mockReview)
      mockPrisma.toolReview.delete.mockResolvedValue(mockReview)

      const result = await ReviewService.deleteReview('review-1', 'user-1')

      expect(mockPrisma.toolReview.delete).toHaveBeenCalledWith({
        where: { id: 'review-1' },
      })

      expect(result).toEqual({ success: true })
    })

    it('should throw error if review not found', async () => {
      mockPrisma.toolReview.findUnique.mockResolvedValue(null)

      await expect(
        ReviewService.deleteReview('non-existent', 'user-1')
      ).rejects.toThrow('Review not found')
    })

    it('should throw error if user is not the reviewer', async () => {
      mockPrisma.toolReview.findUnique.mockResolvedValue({
        id: 'review-1',
        userId: 'other-user',
      })

      await expect(
        ReviewService.deleteReview('review-1', 'user-1')
      ).rejects.toThrow('Not authorized to delete this review')
    })
  })

  describe('getAverageRating', () => {
    it('should calculate average rating for a tool', async () => {
      const mockReviews = [
        { rating: 5 },
        { rating: 4 },
        { rating: 3 },
      ]

      mockPrisma.toolReview.findMany.mockResolvedValue(mockReviews)

      const result = await ReviewService.getAverageRating('tool-1')

      expect(result).toEqual({
        average: 4,
        count: 3,
      })
    })

    it('should return 0 average for tool with no reviews', async () => {
      mockPrisma.toolReview.findMany.mockResolvedValue([])

      const result = await ReviewService.getAverageRating('tool-1')

      expect(result).toEqual({
        average: 0,
        count: 0,
      })
    })
  })
})
