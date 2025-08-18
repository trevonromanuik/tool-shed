import { prisma } from '@/lib/prisma'

export interface BlockUserParams {
  blockerId: string
  blockedId: string
  reason?: string
}

export interface UnblockUserParams {
  blockerId: string
  blockedId: string
}

export class BlockingService {
  /**
   * Block a user
   */
  static async blockUser({ blockerId, blockedId, reason }: BlockUserParams) {
    if (blockerId === blockedId) {
      throw new Error('Cannot block yourself')
    }

    // Check if already blocked
    const existingBlock = await prisma.blockedUser.findUnique({
      where: {
        blockerId_blockedId: {
          blockerId,
          blockedId,
        },
      },
    })

    if (existingBlock) {
      throw new Error('User is already blocked')
    }

    return await prisma.blockedUser.create({
      data: {
        blockerId,
        blockedId,
        reason,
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
  }

  /**
   * Unblock a user
   */
  static async unblockUser({ blockerId, blockedId }: UnblockUserParams) {
    const blockedUser = await prisma.blockedUser.findUnique({
      where: {
        blockerId_blockedId: {
          blockerId,
          blockedId,
        },
      },
    })

    if (!blockedUser) {
      throw new Error('User is not blocked')
    }

    await prisma.blockedUser.delete({
      where: {
        id: blockedUser.id,
      },
    })

    return { success: true }
  }

  /**
   * Get list of blocked users for a user
   */
  static async getBlockedUsers(userId: string) {
    return await prisma.blockedUser.findMany({
      where: {
        blockerId: userId,
      },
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
      orderBy: {
        createdAt: 'desc',
      },
    })
  }

  /**
   * Check if a user is blocked by another user
   */
  static async isUserBlocked(
    blockerId: string,
    blockedId: string
  ): Promise<boolean> {
    const block = await prisma.blockedUser.findUnique({
      where: {
        blockerId_blockedId: {
          blockerId,
          blockedId,
        },
      },
    })

    return !!block
  }

  /**
   * Check if two users have blocked each other (mutual block)
   */
  static async areUsersBlocked(
    userId1: string,
    userId2: string
  ): Promise<{
    user1BlockedUser2: boolean
    user2BlockedUser1: boolean
    anyBlocked: boolean
  }> {
    const [block1, block2] = await Promise.all([
      this.isUserBlocked(userId1, userId2),
      this.isUserBlocked(userId2, userId1),
    ])

    return {
      user1BlockedUser2: block1,
      user2BlockedUser1: block2,
      anyBlocked: block1 || block2,
    }
  }

  /**
   * Get users who have blocked a specific user
   */
  static async getUsersWhoBlockedUser(userId: string) {
    return await prisma.blockedUser.findMany({
      where: {
        blockedId: userId,
      },
      include: {
        blocker: {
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
    })
  }

  /**
   * Filter out blocked users from a list of users
   */
  static async filterBlockedUsers(
    currentUserId: string,
    userIds: string[]
  ): Promise<string[]> {
    const blockedUsers = await prisma.blockedUser.findMany({
      where: {
        OR: [
          {
            blockerId: currentUserId,
            blockedId: { in: userIds },
          },
          {
            blockedId: currentUserId,
            blockerId: { in: userIds },
          },
        ],
      },
      select: {
        blockerId: true,
        blockedId: true,
      },
    })

    const blockedUserIds = new Set<string>()
    blockedUsers.forEach(block => {
      if (block.blockerId === currentUserId) {
        blockedUserIds.add(block.blockedId)
      } else {
        blockedUserIds.add(block.blockerId)
      }
    })

    return userIds.filter(userId => !blockedUserIds.has(userId))
  }
}
