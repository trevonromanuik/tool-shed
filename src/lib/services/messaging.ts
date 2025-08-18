import { prisma } from '@/lib/prisma'
import { MessageType } from '@/generated/prisma'

export interface CreateConversationParams {
  participantIds: string[]
  toolId?: string
  title?: string
  initialMessage?: {
    content: string
    messageType?: MessageType
    images?: string[]
  }
}

export interface SendMessageParams {
  conversationId: string
  senderId: string
  content: string
  messageType?: MessageType
  images?: string[]
  replyToId?: string
  metadata?: Record<string, unknown>
}

export interface GetConversationsParams {
  userId: string
  limit?: number
  offset?: number
  includeArchived?: boolean
}

export interface GetMessagesParams {
  conversationId: string
  userId: string
  limit?: number
  offset?: number
  beforeMessageId?: string
}

export class MessagingService {
  /**
   * Create a new conversation between users
   */
  static async createConversation({
    participantIds,
    toolId,
    title,
    initialMessage,
  }: CreateConversationParams) {
    // Remove duplicates and ensure at least 2 participants
    const uniqueParticipantIds = [...new Set(participantIds)]
    if (uniqueParticipantIds.length < 2) {
      throw new Error('A conversation must have at least 2 participants')
    }

    // Check if conversation already exists for these participants and tool
    if (toolId) {
      const existingConversation = await prisma.conversation.findFirst({
        where: {
          toolId,
          participants: {
            every: {
              userId: { in: uniqueParticipantIds },
            },
          },
        },
        include: {
          participants: true,
        },
      })

      if (
        existingConversation &&
        existingConversation.participants.length === uniqueParticipantIds.length
      ) {
        return existingConversation
      }
    }

    return await prisma.$transaction(async tx => {
      // Create the conversation
      const conversation = await tx.conversation.create({
        data: {
          toolId,
          title,
          participants: {
            create: uniqueParticipantIds.map(userId => ({
              userId,
            })),
          },
        },
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  profileImage: true,
                },
              },
            },
          },
          tool: {
            select: {
              id: true,
              name: true,
              images: true,
            },
          },
        },
      })

      // Send initial message if provided
      if (initialMessage) {
        await tx.message.create({
          data: {
            conversationId: conversation.id,
            senderId: uniqueParticipantIds[0], // First participant sends the initial message
            content: initialMessage.content,
            messageType: initialMessage.messageType || 'TEXT',
            images: JSON.stringify(initialMessage.images || []),
          },
        })
      }

      return conversation
    })
  }

  /**
   * Send a message in a conversation
   */
  static async sendMessage({
    conversationId,
    senderId,
    content,
    messageType = 'TEXT',
    images = [],
    replyToId,
    metadata,
  }: SendMessageParams) {
    // Verify sender is a participant
    const participant = await prisma.conversationParticipant.findFirst({
      where: {
        conversationId,
        userId: senderId,
        leftAt: null, // User hasn't left the conversation
      },
    })

    if (!participant) {
      throw new Error('User is not a participant in this conversation')
    }

    return await prisma.$transaction(async tx => {
      // Create the message
      const message = await tx.message.create({
        data: {
          conversationId,
          senderId,
          content,
          messageType,
          images: JSON.stringify(images),
          replyToId,
          metadata: metadata ? JSON.stringify(metadata) : '{}',
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              profileImage: true,
            },
          },
          replyTo: {
            select: {
              id: true,
              content: true,
              sender: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      })

      // Update conversation timestamp
      await tx.conversation.update({
        where: { id: conversationId },
        data: {
          updatedAt: new Date(),
          lastMessageId: message.id,
        },
      })

      return message
    })
  }

  /**
   * Get conversations for a user
   */
  static async getConversations({
    userId,
    limit = 20,
    offset = 0,
    includeArchived = false,
  }: GetConversationsParams) {
    const conversations = await prisma.conversation.findMany({
      where: {
        participants: {
          some: {
            userId,
            leftAt: null,
          },
        },
        isArchived: includeArchived ? undefined : false,
      },
      include: {
        participants: {
          where: {
            leftAt: null,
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
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            sender: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        tool: {
          select: {
            id: true,
            name: true,
            images: true,
          },
        },
        _count: {
          select: {
            messages: {
              where: {
                createdAt: {
                  gt: new Date(0), // Use epoch as fallback for now
                },
              },
            },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
      skip: offset,
      take: limit,
    })

    return conversations
  }

  /**
   * Get messages in a conversation
   */
  static async getMessages({
    conversationId,
    userId,
    limit = 50,
    offset = 0,
    beforeMessageId,
  }: GetMessagesParams) {
    // Verify user is a participant
    const participant = await prisma.conversationParticipant.findFirst({
      where: {
        conversationId,
        userId,
        leftAt: null,
      },
    })

    if (!participant) {
      throw new Error('User is not a participant in this conversation')
    }

    const whereClause: {
      conversationId: string
      createdAt?: {
        lt: Date
      }
    } = {
      conversationId,
    }

    if (beforeMessageId) {
      const beforeMessage = await prisma.message.findUnique({
        where: { id: beforeMessageId },
        select: { createdAt: true },
      })

      if (beforeMessage) {
        whereClause.createdAt = {
          lt: beforeMessage.createdAt,
        }
      }
    }

    const messages = await prisma.message.findMany({
      where: whereClause,
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            profileImage: true,
          },
        },
        replyTo: {
          select: {
            id: true,
            content: true,
            sender: {
              select: {
                name: true,
              },
            },
          },
        },
        readReceipts: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: offset,
      take: limit,
    })

    return messages.reverse() // Return in chronological order
  }

  /**
   * Mark messages as read
   */
  static async markMessagesAsRead(
    conversationId: string,
    userId: string,
    messageIds?: string[]
  ) {
    const participant = await prisma.conversationParticipant.findFirst({
      where: {
        conversationId,
        userId,
        leftAt: null,
      },
    })

    if (!participant) {
      throw new Error('User is not a participant in this conversation')
    }

    return await prisma.$transaction(async tx => {
      // Update participant's last read timestamp
      await tx.conversationParticipant.update({
        where: {
          id: participant.id,
        },
        data: {
          lastReadAt: new Date(),
        },
      })

      // Create read receipts for specific messages if provided
      if (messageIds && messageIds.length > 0) {
        await tx.messageReadReceipt.createMany({
          data: messageIds.map(messageId => ({
            messageId,
            userId,
          })),
          // skipDuplicates: true, // Removed as it's not supported in this context
        })
      }
    })
  }

  /**
   * Archive/unarchive a conversation
   */
  static async archiveConversation(
    conversationId: string,
    userId: string,
    archive = true
  ) {
    // Verify user is a participant
    const participant = await prisma.conversationParticipant.findFirst({
      where: {
        conversationId,
        userId,
        leftAt: null,
      },
    })

    if (!participant) {
      throw new Error('User is not a participant in this conversation')
    }

    return await prisma.conversation.update({
      where: { id: conversationId },
      data: { isArchived: archive },
    })
  }

  /**
   * Leave a conversation
   */
  static async leaveConversation(conversationId: string, userId: string) {
    const participant = await prisma.conversationParticipant.findFirst({
      where: {
        conversationId,
        userId,
        leftAt: null,
      },
    })

    if (!participant) {
      throw new Error('User is not a participant in this conversation')
    }

    return await prisma.conversationParticipant.update({
      where: { id: participant.id },
      data: { leftAt: new Date() },
    })
  }
}
