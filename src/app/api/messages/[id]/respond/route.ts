import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { MessagingService } from '@/lib/services/messaging'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { formatZodError } from '@/lib/utils/validation'

const respondToRequestSchema = z.object({
  response: z.enum(['approve', 'decline']),
  message: z.string().min(1),
  proposedTerms: z
    .object({
      startDate: z.string().datetime().optional(),
      endDate: z.string().datetime().optional(),
      conditions: z.string().optional(),
      pickupLocation: z.string().optional(),
      returnLocation: z.string().optional(),
    })
    .optional(),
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
    const validatedData = respondToRequestSchema.parse(body)

    // Get the original borrowing request message
    const originalMessage = await prisma.message.findUnique({
      where: { id },
      include: {
        conversation: {
          include: {
            participants: true,
            tool: {
              include: {
                owner: true,
              },
            },
          },
        },
        sender: true,
      },
    })

    if (!originalMessage) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 })
    }

    // Verify the current user is the tool owner
    if (originalMessage.conversation.tool?.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: 'Only the tool owner can respond to this request' },
        { status: 403 }
      )
    }

    // Verify this is a borrowing request
    if (originalMessage.messageType !== 'BORROWING_REQUEST') {
      return NextResponse.json(
        { error: 'This is not a borrowing request' },
        { status: 400 }
      )
    }

    // Check if already responded
    const existingResponse = await prisma.message.findFirst({
      where: {
        conversationId: originalMessage.conversationId,
        senderId: session.user.id,
        messageType: { in: ['APPROVAL', 'DECLINE'] },
        replyToId: originalMessage.id,
      },
    })

    if (existingResponse) {
      return NextResponse.json(
        { error: 'You have already responded to this request' },
        { status: 400 }
      )
    }

    const responseType =
      validatedData.response === 'approve' ? 'APPROVAL' : 'DECLINE'

    // Create response metadata
    const responseMetadata: Record<string, unknown> = {
      originalRequestId: originalMessage.id,
      responseType: validatedData.response,
      toolId: originalMessage.conversation.tool?.id,
      toolName: originalMessage.conversation.tool?.name,
    }

    // Add proposed terms if provided
    if (validatedData.proposedTerms) {
      responseMetadata.proposedTerms = validatedData.proposedTerms
    }

    // Send the response message
    const responseMessage = await MessagingService.sendMessage({
      conversationId: originalMessage.conversationId,
      senderId: session.user.id,
      content: validatedData.message,
      messageType: responseType,
      replyToId: originalMessage.id,
      metadata: responseMetadata,
    })

    // Update the original message metadata to mark it as responded
    await prisma.message.update({
      where: { id: originalMessage.id },
      data: {
        metadata: {
          ...((originalMessage.metadata as Record<string, unknown>) || {}),
          status:
            validatedData.response === 'approve' ? 'approved' : 'declined',
          respondedAt: new Date().toISOString(),
          responseMessageId: responseMessage.id,
        },
      },
    })

    // Create notification for the requester
    await prisma.notification.create({
      data: {
        userId: originalMessage.senderId,
        title: `Borrowing Request ${validatedData.response === 'approve' ? 'Approved' : 'Declined'}`,
        message: `Your request to borrow ${originalMessage.conversation.tool?.name} has been ${validatedData.response === 'approve' ? 'approved' : 'declined'}`,
        type: 'BORROWING_REQUEST',
        actionUrl: `/messages/${originalMessage.conversationId}`,
        metadata: {
          toolId: originalMessage.conversation.tool?.id,
          ownerId: session.user.id,
          conversationId: originalMessage.conversationId,
          responseMessageId: responseMessage.id,
          responseType: validatedData.response,
        },
      },
    })

    // If approved, create a borrowed tool record
    if (
      validatedData.response === 'approve' &&
      originalMessage.conversation.tool
    ) {
      const originalMetadata =
        (originalMessage.metadata as Record<string, unknown>) || {}
      const proposedStartDate = originalMetadata.proposedStartDate as string
      const proposedEndDate = originalMetadata.proposedEndDate as string

      if (proposedStartDate && proposedEndDate) {
        await prisma.borrowedTool.create({
          data: {
            toolId: originalMessage.conversation.tool.id,
            borrowerId: originalMessage.senderId,
            borrowedAt: new Date(),
            expectedReturnAt: new Date(proposedEndDate),
            status: 'BORROWED',
            notes: `Approved via message: ${validatedData.message}`,
          },
        })

        // Mark tool as unavailable
        await prisma.tool.update({
          where: { id: originalMessage.conversation.tool.id },
          data: { isAvailable: false },
        })
      }
    }

    return NextResponse.json({
      success: true,
      message: responseMessage,
      response: validatedData.response,
    })
  } catch (error) {
    console.error('Error responding to borrow request:', error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(formatZodError(error), { status: 400 })
    }

    return NextResponse.json(
      { error: 'Failed to respond to borrow request' },
      { status: 500 }
    )
  }
}
