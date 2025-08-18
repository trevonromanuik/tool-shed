import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const updateSchema = z.object({
  title: z.string().min(5).max(100).optional(),
  description: z.string().min(10).max(2000).optional(),
  categoryId: z.string().optional().nullable(),
  images: z.array(z.string().url()).optional(),
  neededFrom: z
    .string()
    .transform(v => new Date(v))
    .optional(),
  neededUntil: z
    .string()
    .transform(v => new Date(v))
    .optional(),
  status: z.enum(['ACTIVE', 'FULFILLED', 'EXPIRED', 'CANCELLED']).optional(),
})

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const requestData = await prisma.toolRequest.findUnique({
      where: { id },
      include: {
        requester: { select: { id: true, name: true, email: true } },
        category: { select: { id: true, name: true, description: true } },
        responses: {
          include: {
            tool: {
              include: {
                owner: { select: { id: true, name: true, email: true } },
                category: { select: { id: true, name: true } },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { responses: true } },
      },
    })

    if (!requestData)
      return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const withParsed = {
      ...requestData,
      images: JSON.parse(requestData.images || '[]'),
    }
    return NextResponse.json({ request: withParsed })
  } catch (error) {
    console.error('Error fetching tool request:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tool request' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user?.id)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const existing = await prisma.toolRequest.findUnique({
      where: { id },
      select: { requesterId: true },
    })
    if (!existing)
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (existing.requesterId !== session.user.id)
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const json = await request.json()
    const validated = updateSchema.parse(json)

    const updated = await prisma.toolRequest.update({
      where: { id },
      data: {
        ...('title' in validated ? { title: validated.title } : {}),
        ...('description' in validated
          ? { description: validated.description }
          : {}),
        ...('categoryId' in validated
          ? { categoryId: validated.categoryId || null }
          : {}),
        ...('images' in validated
          ? { images: JSON.stringify(validated.images) }
          : {}),
        ...('neededFrom' in validated
          ? { neededFrom: validated.neededFrom }
          : {}),
        ...('neededUntil' in validated
          ? { neededUntil: validated.neededUntil }
          : {}),
        ...('status' in validated ? { status: validated.status } : {}),
      },
      include: {
        requester: { select: { id: true, name: true, email: true } },
        category: { select: { id: true, name: true, description: true } },
        _count: { select: { responses: true } },
      },
    })

    const withParsed = {
      ...updated,
      images: JSON.parse(updated.images || '[]'),
    }
    return NextResponse.json({ request: withParsed })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }
    console.error('Error updating tool request:', error)
    return NextResponse.json(
      { error: 'Failed to update tool request' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user?.id)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const existing = await prisma.toolRequest.findUnique({
      where: { id },
      select: { requesterId: true },
    })
    if (!existing)
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (existing.requesterId !== session.user.id)
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    await prisma.toolRequest.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting tool request:', error)
    return NextResponse.json(
      { error: 'Failed to delete tool request' },
      { status: 500 }
    )
  }
}
