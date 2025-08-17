import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { MessagingService } from '@/lib/services/messaging'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { formatZodError } from '@/lib/utils/validation'

const borrowRequestSchema = z.object({
  message: z.string().min(1),
  proposedStartDate: z.string().datetime(),
  proposedEndDate: z.string().datetime(),
  additionalNotes: z.string().optional(),
})

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = borrowRequestSchema.parse(body)

    // Get the tool and its owner
    const tool = await prisma.tool.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    if (!tool) {
      return NextResponse.json({ error: 'Tool not found' }, { status: 404 })
    }

    if (tool.ownerId === session.user.id) {
      return NextResponse.json(
        { error: 'You cannot borrow your own tool' },
        { status: 400 }
      )
    }

    if (!tool.isAvailable) {
      return NextResponse.json(
        { error: 'Tool is not available for borrowing' },
        { status: 400 }
      )
    }

    // Validate dates
    const startDate = new Date(validatedData.proposedStartDate)
    const endDate = new Date(validatedData.proposedEndDate)
    const now = new Date()

    if (startDate < now) {
      return NextResponse.json(
        { error: 'Start date cannot be in the past' },
        { status: 400 }
      )
    }

    if (endDate <= startDate) {
      return NextResponse.json(
        { error: 'End date must be after start date' },
        { status: 400 }
      )
    }

    // Create or find existing conversation between borrower and tool owner
    const conversation = await MessagingService.createConversation({
      participantIds: [session.user.id, tool.ownerId],
      toolId: tool.id,
      title: `Borrowing Request: ${tool.name}`,
      initialMessage: {
        content: validatedData.message,
        messageType: 'BORROWING_REQUEST',
      },
    })

    // Send the borrowing request message with metadata
    const borrowRequestMessage = await MessagingService.sendMessage({
      conversationId: conversation.id,
      senderId: session.user.id,
      content: validatedData.message,
      messageType: 'BORROWING_REQUEST',
      metadata: {
        toolId: tool.id,
        toolName: tool.name,
        proposedStartDate: validatedData.proposedStartDate,
        proposedEndDate: validatedData.proposedEndDate,
        additionalNotes: validatedData.additionalNotes,
        requestType: 'borrow',
        status: 'pending',
      },
    })

    // Create a notification for the tool owner
    await prisma.notification.create({
      data: {
        userId: tool.ownerId,
        title: 'New Borrowing Request',
        message: `${session.user.name || 'Someone'} wants to borrow your ${tool.name}`,
        type: 'BORROWING_REQUEST',
        actionUrl: `/messages/${conversation.id}`,
        metadata: {
          toolId: tool.id,
          requesterId: session.user.id,
          conversationId: conversation.id,
          messageId: borrowRequestMessage.id,
        },
      },
    })

    return NextResponse.json({
      success: true,
      conversation,
      message: borrowRequestMessage,
    })
  } catch (error) {
    console.error('Error creating borrow request:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        formatZodError(error),
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create borrow request' },
      { status: 500 }
    )
  }
}
