import { BlockingService } from '../blocking'
import { mockReset, DeepMockProxy } from 'jest-mock-extended'
import { PrismaClient } from '@prisma/client'

// Mock Prisma
jest.mock('@/lib/prisma')

import { prisma } from '@/lib/prisma'
const mockPrisma = prisma as DeepMockProxy<PrismaClient>

describe('BlockingService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockReset(mockPrisma)
  })

  describe('blockUser', () => {
    it('should block a user successfully', async () => {
      const mockBlockedUser = {
        id: 'block-1',
        blockerId: 'user-1',
        blockedId: 'user-2',
        reason: 'Inappropriate behavior',
        blocked: {
          id: 'user-2',
          name: 'User 2',
          email: 'user2@example.com',
        },
      }

      mockPrisma.blockedUser.findUnique.mockResolvedValue(null)
      mockPrisma.blockedUser.create.mockResolvedValue(mockBlockedUser)

      const result = await BlockingService.blockUser({
        blockerId: 'user-1',
        blockedId: 'user-2',
        reason: 'Inappropriate behavior',
      })

      expect(mockPrisma.blockedUser.create).toHaveBeenCalledWith({
        data: {
          blockerId: 'user-1',
          blockedId: 'user-2',
          reason: 'Inappropriate behavior',
        },
        include: {
          blocked: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      })

      expect(result).toEqual(mockBlockedUser)
    })

    it('should throw error when trying to block yourself', async () => {
      await expect(
        BlockingService.blockUser({
          blockerId: 'user-1',
          blockedId: 'user-1',
        })
      ).rejects.toThrow('Cannot block yourself')
    })

    it('should throw error if user is already blocked', async () => {
      mockPrisma.blockedUser.findUnique.mockResolvedValue({
        id: 'block-1',
        blockerId: 'user-1',
        blockedId: 'user-2',
        reason: null,
        createdAt: new Date(),
      })

      await expect(
        BlockingService.blockUser({
          blockerId: 'user-1',
          blockedId: 'user-2',
        })
      ).rejects.toThrow('User is already blocked')
    })
  })

  describe('unblockUser', () => {
    it('should unblock a user successfully', async () => {
      const mockBlockedUser = {
        id: 'block-1',
        blockerId: 'user-1',
        blockedId: 'user-2',
      }

      mockPrisma.blockedUser.findUnique.mockResolvedValue(mockBlockedUser)
      mockPrisma.blockedUser.delete.mockResolvedValue(mockBlockedUser)

      const result = await BlockingService.unblockUser({
        blockerId: 'user-1',
        blockedId: 'user-2',
      })

      expect(mockPrisma.blockedUser.delete).toHaveBeenCalledWith({
        where: { id: 'block-1' },
      })

      expect(result).toEqual({ success: true })
    })

    it('should throw error if user is not blocked', async () => {
      mockPrisma.blockedUser.findUnique.mockResolvedValue(null)

      await expect(
        BlockingService.unblockUser({
          blockerId: 'user-1',
          blockedId: 'user-2',
        })
      ).rejects.toThrow('User is not blocked')
    })
  })

  describe('getBlockedUsers', () => {
    it('should return list of blocked users', async () => {
      const mockBlockedUsers = [
        {
          id: 'block-1',
          blocked: {
            id: 'user-2',
            name: 'User 2',
            email: 'user2@example.com',
            profileImage: null,
          },
        },
      ]

      mockPrisma.blockedUser.findMany.mockResolvedValue(mockBlockedUsers)

      const result = await BlockingService.getBlockedUsers('user-1')

      expect(mockPrisma.blockedUser.findMany).toHaveBeenCalledWith({
        where: { blockerId: 'user-1' },
        include: {
          blocked: {
            select: {
              id: true,
              name: true,
              email: true,
              profileImage: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      })

      expect(result).toEqual(mockBlockedUsers)
    })
  })

  describe('isUserBlocked', () => {
    it('should return true if user is blocked', async () => {
      mockPrisma.blockedUser.findUnique.mockResolvedValue({
        id: 'block-1',
        blockerId: 'user-1',
        blockedId: 'user-2',
        reason: null,
        createdAt: new Date(),
      })

      const result = await BlockingService.isUserBlocked('user-1', 'user-2')

      expect(result).toBe(true)
    })

    it('should return false if user is not blocked', async () => {
      mockPrisma.blockedUser.findUnique.mockResolvedValue(null)

      const result = await BlockingService.isUserBlocked('user-1', 'user-2')

      expect(result).toBe(false)
    })
  })

  describe('areUsersBlocked', () => {
    it('should return blocking status between two users', async () => {
      // Mock first call returns a block, second call returns null
      mockPrisma.blockedUser.findUnique
        .mockResolvedValueOnce({
          id: 'block-1',
          blockerId: 'user-1',
          blockedId: 'user-2',
          reason: null,
          createdAt: new Date(),
        })
        .mockResolvedValueOnce(null)

      const result = await BlockingService.areUsersBlocked('user-1', 'user-2')

      expect(result).toEqual({
        user1BlockedUser2: true,
        user2BlockedUser1: false,
        anyBlocked: true,
      })
    })
  })

  describe('filterBlockedUsers', () => {
    it('should filter out blocked users from a list', async () => {
      const mockBlocks = [
        { blockerId: 'user-1', blockedId: 'user-2' },
        { blockerId: 'user-3', blockedId: 'user-1' },
      ]

      mockPrisma.blockedUser.findMany.mockResolvedValue(mockBlocks)

      const result = await BlockingService.filterBlockedUsers('user-1', [
        'user-2',
        'user-3',
        'user-4',
      ])

      expect(result).toEqual(['user-4'])
    })
  })
})
