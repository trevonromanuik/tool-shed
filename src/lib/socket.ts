import { Server as NetServer } from 'http'
import { NextApiRequest, NextApiResponse } from 'next'
import { Server as ServerIO } from 'socket.io'
import { getServerSession } from 'next-auth'
import { authOptions } from './auth'
import { prisma } from './prisma'

export type NextApiResponseServerIO = NextApiResponse & {
  socket: {
    server: NetServer & {
      io: ServerIO
    }
  }
}

// Socket.io event types
export interface ServerToClientEvents {
  'message:new': (message: {
    id: string
    conversationId: string
    senderId: string
    senderName: string
    content: string
    messageType: string
    createdAt: string
  }) => void
  'conversation:updated': (conversation: {
    id: string
    updatedAt: string
  }) => void
  'user:typing': (data: {
    conversationId: string
    userId: string
    userName: string
  }) => void
  'user:stop-typing': (data: {
    conversationId: string
    userId: string
  }) => void
  'notification:new': (notification: {
    id: string
    title: string
    message: string
    type: string
    createdAt: string
  }) => void
  'error': (message: string) => void
}

export interface ClientToServerEvents {
  'conversation:join': (conversationId: string) => void
  'conversation:leave': (conversationId: string) => void
  'message:send': (data: {
    conversationId: string
    content: string
    messageType?: string
    images?: string[]
  }) => void
  'typing:start': (conversationId: string) => void
  'typing:stop': (conversationId: string) => void
}

export interface InterServerEvents {
  ping: () => void
}

export interface SocketData {
  userId: string
  userName: string
}

export const initializeSocket = (
  req: NextApiRequest,
  res: NextApiResponseServerIO
) => {
  if (!res.socket.server.io) {
    console.log('Initializing Socket.io server...')
    
    const io = new ServerIO<
      ClientToServerEvents,
      ServerToClientEvents,
      InterServerEvents,
      SocketData
    >(res.socket.server, {
      path: '/api/socket/io',
      addTrailingSlash: false,
      cors: {
        origin: process.env.NEXTAUTH_URL || 'http://localhost:3000',
        methods: ['GET', 'POST'],
        credentials: true,
      },
    })

    // Authentication middleware
    io.use(async (socket, next) => {
      try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.id) {
          return next(new Error('Authentication error'))
        }
        
        socket.data.userId = session.user.id
        socket.data.userName = session.user.name || 'Unknown User'
        next()
      } catch (error) {
        console.error('Socket authentication error:', error)
        next(new Error('Authentication error'))
      }
    })

    io.on('connection', (socket) => {
      console.log(`User ${socket.data.userName} connected (${socket.data.userId})`)

      // Join user to their personal room for notifications
      socket.join(`user:${socket.data.userId}`)

      // Handle joining conversations
      socket.on('conversation:join', async (conversationId) => {
        try {
          // Verify user is participant in this conversation
          const participant = await prisma.conversationParticipant.findFirst({
            where: {
              conversationId,
              userId: socket.data.userId,
            },
          })

          if (participant) {
            socket.join(`conversation:${conversationId}`)
            console.log(`User ${socket.data.userName} joined conversation ${conversationId}`)
          } else {
            socket.emit('error', 'Not authorized to join this conversation')
          }
        } catch (error) {
          console.error('Error joining conversation:', error)
          socket.emit('error', 'Failed to join conversation')
        }
      })

      // Handle leaving conversations
      socket.on('conversation:leave', (conversationId) => {
        socket.leave(`conversation:${conversationId}`)
        console.log(`User ${socket.data.userName} left conversation ${conversationId}`)
      })

      // Handle sending messages
      socket.on('message:send', async (data) => {
        try {
          const { conversationId, content, messageType = 'TEXT', images = [] } = data

          // Verify user is participant in this conversation
          const participant = await prisma.conversationParticipant.findFirst({
            where: {
              conversationId,
              userId: socket.data.userId,
            },
          })

          if (!participant) {
            socket.emit('error', 'Not authorized to send messages in this conversation')
            return
          }

          // Create the message
          const message = await prisma.message.create({
            data: {
              conversationId,
              senderId: socket.data.userId,
              content,
              messageType: messageType as 'TEXT' | 'BORROWING_REQUEST' | 'APPROVAL' | 'DECLINE' | 'PHOTO' | 'TEMPLATE',
              images: JSON.stringify(images),
            },
            include: {
              sender: {
                select: {
                  id: true,
                  name: true,
                  profileImage: true,
                },
              },
            },
          })

          // Update conversation timestamp
          await prisma.conversation.update({
            where: { id: conversationId },
            data: { updatedAt: new Date() },
          })

          // Emit the message to all participants in the conversation
          io.to(`conversation:${conversationId}`).emit('message:new', {
            id: message.id,
            conversationId: message.conversationId,
            senderId: message.senderId,
            senderName: message.sender.name || 'Unknown User',
            content: message.content,
            messageType: message.messageType,
            createdAt: message.createdAt.toISOString(),
          })

          // Update conversation for all participants
          io.to(`conversation:${conversationId}`).emit('conversation:updated', {
            id: conversationId,
            updatedAt: new Date().toISOString(),
          })

          // Send notifications to other participants
          const otherParticipants = await prisma.conversationParticipant.findMany({
            where: {
              conversationId,
              userId: { not: socket.data.userId },
            },
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          })

          for (const participant of otherParticipants) {
            // Create notification
            const notification = await prisma.notification.create({
              data: {
                userId: participant.userId,
                title: 'New Message',
                message: `${socket.data.userName} sent you a message`,
                type: 'NEW_MESSAGE',
                actionUrl: `/messages/${conversationId}`,
                metadata: {
                  conversationId,
                  senderId: socket.data.userId,
                  messageId: message.id,
                },
              },
            })

            // Send real-time notification
            io.to(`user:${participant.userId}`).emit('notification:new', {
              id: notification.id,
              title: notification.title,
              message: notification.message,
              type: notification.type,
              createdAt: notification.createdAt.toISOString(),
            })
          }
        } catch (error) {
          console.error('Error sending message:', error)
          socket.emit('error', 'Failed to send message')
        }
      })

      // Handle typing indicators
      socket.on('typing:start', (conversationId) => {
        socket.to(`conversation:${conversationId}`).emit('user:typing', {
          conversationId,
          userId: socket.data.userId,
          userName: socket.data.userName,
        })
      })

      socket.on('typing:stop', (conversationId) => {
        socket.to(`conversation:${conversationId}`).emit('user:stop-typing', {
          conversationId,
          userId: socket.data.userId,
        })
      })

      socket.on('disconnect', () => {
        console.log(`User ${socket.data.userName} disconnected`)
      })
    })

    res.socket.server.io = io
  }

  return res.socket.server.io
}
