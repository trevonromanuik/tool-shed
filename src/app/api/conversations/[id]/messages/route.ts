import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { MessagingService } from '@/lib/services/messaging'
import { z } from 'zod'
import { formatZodError } from '@/lib/utils/validation'

const sendMessageSchema = z.object({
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
  replyToId: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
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
    const validatedData = sendMessageSchema.parse(body)

    const message = await MessagingService.sendMessage({
      conversationId: id,
      senderId: session.user.id,
      content: validatedData.content,
      messageType: validatedData.messageType,
      images: validatedData.images,
      replyToId: validatedData.replyToId,
      metadata: validatedData.metadata,
    })

    return NextResponse.json(message)
  } catch (error) {
    console.error('Error sending message:', error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(formatZodError(error), { status: 400 })
    }

    if (error instanceof Error && error.message.includes('not a participant')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    return NextResponse.json(
      { error: 'Failed to send message' },
      { status: 500 }
    )
  }
}
