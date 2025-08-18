import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { MessagingService } from '@/lib/services/messaging'
import { z } from 'zod'
import { formatZodError } from '@/lib/utils/validation'

// Schema for creating a conversation
const createConversationSchema = z.object({
  participantIds: z.array(z.string()).min(1),
  toolId: z.string().optional(),
  title: z.string().optional(),
  initialMessage: z
    .object({
      content: z.string().min(1),
      messageType: z
        .enum([
          'TEXT',
          'BORROWING_REQUEST',
          'APPROVAL',
          'DECLINE',
          'PHOTO',
          'TEMPLATE',
          'SYSTEM_MESSAGE',
        ])
        .optional(),
      images: z.array(z.string()).optional(),
    })
    .optional(),
})

// Schema for getting conversations
const getConversationsSchema = z.object({
  limit: z.string().transform(Number).optional(),
  offset: z.string().transform(Number).optional(),
  includeArchived: z.string().transform(Boolean).optional(),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = createConversationSchema.parse(body)

    // Add the current user to participants if not already included
    const participantIds = [
      ...new Set([session.user.id, ...validatedData.participantIds]),
    ]

    const conversation = await MessagingService.createConversation({
      participantIds,
      toolId: validatedData.toolId,
      title: validatedData.title,
      initialMessage: validatedData.initialMessage,
    })

    return NextResponse.json(conversation)
  } catch (error) {
    console.error('Error creating conversation:', error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(formatZodError(error), { status: 400 })
    }

    return NextResponse.json(
      { error: 'Failed to create conversation' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const queryParams = Object.fromEntries(searchParams.entries())
    const validatedParams = getConversationsSchema.parse(queryParams)

    const conversations = await MessagingService.getConversations({
      userId: session.user.id,
      limit: validatedParams.limit,
      offset: validatedParams.offset,
      includeArchived: validatedParams.includeArchived,
    })

    return NextResponse.json(conversations)
  } catch (error) {
    console.error('Error fetching conversations:', error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(formatZodError(error), { status: 400 })
    }

    return NextResponse.json(
      { error: 'Failed to fetch conversations' },
      { status: 500 }
    )
  }
}
