import { MessagingService } from '../messaging'
import { mockReset, DeepMockProxy } from 'jest-mock-extended'
import { PrismaClient } from '@prisma/client'

// Mock Prisma
jest.mock('@/lib/prisma')

import { prisma } from '@/lib/prisma'
const mockPrisma = prisma as DeepMockProxy<PrismaClient>

describe('MessagingService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockReset(mockPrisma)
  })

  describe('createConversation', () => {
    it('should create a new conversation with participants', async () => {
      const mockConversation = {
        id: 'conv-1',
        participants: [
          { userId: 'user-1', user: { id: 'user-1', name: 'User 1' } },
          { userId: 'user-2', user: { id: 'user-2', name: 'User 2' } },
        ],
        tool: null,
      }

      mockPrisma.conversation.findFirst.mockResolvedValue(null)
      mockPrisma.$transaction.mockImplementation(
        async (callback: (tx: PrismaClient) => Promise<unknown>) => {
          return await callback(mockPrisma)
        }
      )
      mockPrisma.conversation.create.mockResolvedValue(mockConversation)

      const result = await MessagingService.createConversation({
        participantIds: ['user-1', 'user-2'],
      })

      expect(mockPrisma.conversation.create).toHaveBeenCalledWith({
        data: {
          toolId: undefined,
          title: undefined,
          participants: {
            create: [{ userId: 'user-1' }, { userId: 'user-2' }],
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

      expect(result).toEqual(mockConversation)
    })

    it('should throw error if less than 2 participants', async () => {
      await expect(
        MessagingService.createConversation({
          participantIds: ['user-1'],
        })
      ).rejects.toThrow('A conversation must have at least 2 participants')
    })

    it('should return existing conversation if found', async () => {
      const existingConversation = {
        id: 'conv-1',
        participants: [{ userId: 'user-1' }, { userId: 'user-2' }],
      }

      mockPrisma.conversation.findFirst.mockResolvedValue(existingConversation)

      const result = await MessagingService.createConversation({
        participantIds: ['user-1', 'user-2'],
        toolId: 'tool-1',
      })

      expect(result).toEqual(existingConversation)
      expect(mockPrisma.conversation.create).not.toHaveBeenCalled()
    })
  })

  describe('sendMessage', () => {
    it('should send a message successfully', async () => {
      const mockParticipant = { id: 'participant-1', userId: 'user-1' }
      const mockMessage = {
        id: 'message-1',
        content: 'Hello',
        senderId: 'user-1',
        conversationId: 'conv-1',
      }

      mockPrisma.conversationParticipant.findFirst.mockResolvedValue(
        mockParticipant
      )
      mockPrisma.$transaction.mockImplementation(
        async (callback: (tx: PrismaClient) => Promise<unknown>) => {
          return await callback(mockPrisma)
        }
      )
      mockPrisma.message.create.mockResolvedValue(mockMessage)
      mockPrisma.conversation.update.mockResolvedValue({
        id: 'conv-1',
        title: null,
        toolId: null,
        isArchived: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      const result = await MessagingService.sendMessage({
        conversationId: 'conv-1',
        senderId: 'user-1',
        content: 'Hello',
      })

      expect(mockPrisma.message.create).toHaveBeenCalledWith({
        data: {
          conversationId: 'conv-1',
          senderId: 'user-1',
          content: 'Hello',
          messageType: 'TEXT',
          images: '[]',
          replyToId: undefined,
          metadata: '{}',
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

      expect(result).toEqual(mockMessage)
    })

    it('should throw error if user is not a participant', async () => {
      mockPrisma.conversationParticipant.findFirst.mockResolvedValue(null)

      await expect(
        MessagingService.sendMessage({
          conversationId: 'conv-1',
          senderId: 'user-1',
          content: 'Hello',
        })
      ).rejects.toThrow('User is not a participant in this conversation')
    })
  })

  describe('getConversations', () => {
    it('should return conversations for a user', async () => {
      const mockConversations = [
        {
          id: 'conv-1',
          participants: [{ userId: 'user-1' }],
          messages: [{ id: 'msg-1', content: 'Hello' }],
        },
      ]

      mockPrisma.conversation.findMany.mockResolvedValue(mockConversations)

      const result = await MessagingService.getConversations({
        userId: 'user-1',
      })

      expect(mockPrisma.conversation.findMany).toHaveBeenCalledWith({
        where: {
          participants: {
            some: {
              userId: 'user-1',
              leftAt: null,
            },
          },
          isArchived: false,
        },
        include: expect.any(Object),
        orderBy: { updatedAt: 'desc' },
        skip: 0,
        take: 20,
      })

      expect(result).toEqual(mockConversations)
    })
  })

  describe('getMessages', () => {
    it('should return messages for a conversation', async () => {
      const mockParticipant = { id: 'participant-1' }
      const mockMessages = [
        { id: 'msg-1', content: 'Hello', createdAt: new Date() },
        { id: 'msg-2', content: 'Hi', createdAt: new Date() },
      ]

      mockPrisma.conversationParticipant.findFirst.mockResolvedValue(
        mockParticipant
      )
      mockPrisma.message.findMany.mockResolvedValue(mockMessages)

      const result = await MessagingService.getMessages({
        conversationId: 'conv-1',
        userId: 'user-1',
      })

      expect(result).toEqual(mockMessages.reverse())
    })

    it('should throw error if user is not a participant', async () => {
      mockPrisma.conversationParticipant.findFirst.mockResolvedValue(null)

      await expect(
        MessagingService.getMessages({
          conversationId: 'conv-1',
          userId: 'user-1',
        })
      ).rejects.toThrow('User is not a participant in this conversation')
    })
  })

  describe('markMessagesAsRead', () => {
    it('should mark messages as read', async () => {
      const mockParticipant = { id: 'participant-1' }

      mockPrisma.conversationParticipant.findFirst.mockResolvedValue(
        mockParticipant
      )
      mockPrisma.$transaction.mockImplementation(
        async (callback: (tx: PrismaClient) => Promise<unknown>) => {
          return await callback(mockPrisma)
        }
      )
      mockPrisma.conversationParticipant.update.mockResolvedValue({
        id: 'participant-1',
        conversationId: 'conv-1',
        userId: 'user-1',
        joinedAt: new Date(),
        leftAt: null,
        lastReadAt: new Date(),
        isMuted: false,
      })
      mockPrisma.messageReadReceipt.createMany.mockResolvedValue({ count: 2 })

      await MessagingService.markMessagesAsRead('conv-1', 'user-1', [
        'msg-1',
        'msg-2',
      ])

      expect(mockPrisma.conversationParticipant.update).toHaveBeenCalledWith({
        where: { id: 'participant-1' },
        data: { lastReadAt: expect.any(Date) },
      })

      expect(mockPrisma.messageReadReceipt.createMany).toHaveBeenCalledWith({
        data: [
          { messageId: 'msg-1', userId: 'user-1' },
          { messageId: 'msg-2', userId: 'user-1' },
        ],
        // skipDuplicates: true, // Removed as it's not supported in this context
      })
    })
  })

  describe('archiveConversation', () => {
    it('should archive a conversation', async () => {
      const mockParticipant = { id: 'participant-1' }
      const mockConversation = { id: 'conv-1', isArchived: true }

      mockPrisma.conversationParticipant.findFirst.mockResolvedValue(
        mockParticipant
      )
      mockPrisma.conversation.update.mockResolvedValue(mockConversation)

      const result = await MessagingService.archiveConversation(
        'conv-1',
        'user-1',
        true
      )

      expect(mockPrisma.conversation.update).toHaveBeenCalledWith({
        where: { id: 'conv-1' },
        data: { isArchived: true },
      })

      expect(result).toEqual(mockConversation)
    })
  })

  describe('leaveConversation', () => {
    it('should mark participant as left', async () => {
      const mockParticipant = { id: 'participant-1' }
      const mockUpdatedParticipant = { id: 'participant-1', leftAt: new Date() }

      mockPrisma.conversationParticipant.findFirst.mockResolvedValue(
        mockParticipant
      )
      mockPrisma.conversationParticipant.update.mockResolvedValue(
        mockUpdatedParticipant
      )

      const result = await MessagingService.leaveConversation(
        'conv-1',
        'user-1'
      )

      expect(mockPrisma.conversationParticipant.update).toHaveBeenCalledWith({
        where: { id: 'participant-1' },
        data: { leftAt: expect.any(Date) },
      })

      expect(result).toEqual(mockUpdatedParticipant)
    })
  })
})
