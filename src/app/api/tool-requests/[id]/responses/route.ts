import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const createResponseSchema = z.object({
  toolId: z.string().min(1),
  message: z.string().min(1).max(2000),
  proposedTerms: z.string().optional().nullable(),
})

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user?.id)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const json = await request.json()
    const validated = createResponseSchema.parse(json)

    // Validate tool ownership (only owners can offer their tools)
    const tool = await prisma.tool.findUnique({
      where: { id: validated.toolId },
      select: { ownerId: true },
    })
    if (!tool)
      return NextResponse.json({ error: 'Tool not found' }, { status: 404 })
    if (tool.ownerId !== session.user.id)
      return NextResponse.json(
        { error: 'You can only offer your own tool' },
        { status: 403 }
      )

    // Ensure request exists and is active
    const requestData = await prisma.toolRequest.findUnique({
      where: { id },
      select: { status: true },
    })
    if (!requestData)
      return NextResponse.json({ error: 'Request not found' }, { status: 404 })
    if (requestData.status !== 'ACTIVE')
      return NextResponse.json(
        { error: 'Request is not active' },
        { status: 400 }
      )

    const created = await prisma.toolRequestResponse.create({
      data: {
        requestId: id,
        toolId: validated.toolId,
        message: validated.message,
        proposedTerms: validated.proposedTerms || undefined,
      },
      include: {
        tool: {
          include: {
            owner: { select: { id: true, name: true, email: true } },
            category: { select: { id: true, name: true } },
          },
        },
      },
    })

    return NextResponse.json({ response: created }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }
    console.error('Error creating request response:', error)
    return NextResponse.json(
      { error: 'Failed to create request response' },
      { status: 500 }
    )
  }
}
