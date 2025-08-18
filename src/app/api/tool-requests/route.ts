import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import {
  Prisma,
  RequestStatus as PrismaRequestStatus,
} from '@/generated/prisma'

// Create tool request schema
const createToolRequestSchema = z.object({
  title: z.string().min(5).max(100),
  description: z.string().min(10).max(2000),
  categoryId: z.string().optional().nullable(),
  images: z.array(z.string().url()).optional().default([]),
  neededFrom: z.string().transform(v => new Date(v)),
  neededUntil: z.string().transform(v => new Date(v)),
  expiresAt: z.string().transform(v => new Date(v)),
})

// GET /api/tool-requests - list requests with filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '12')
    const search = searchParams.get('search') || ''
    const categoryId = searchParams.get('categoryId') || ''
    const status = searchParams.get('status') || ''

    const skip = (page - 1) * limit

    const where: Prisma.ToolRequestWhereInput = {}
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
      ]
    }
    if (categoryId) where.categoryId = categoryId
    if (status) {
      if (PrismaRequestStatus[status as keyof typeof PrismaRequestStatus]) {
        where.status = status as PrismaRequestStatus
      }
    }

    const [requests, totalCount] = await Promise.all([
      prisma.toolRequest.findMany({
        where,
        include: {
          requester: { select: { id: true, name: true, email: true } },
          category: { select: { id: true, name: true, description: true } },
          _count: { select: { responses: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.toolRequest.count({ where }),
    ])

    const requestsWithParsed = requests.map(r => ({
      ...r,
      images: JSON.parse(r.images || '[]'),
    }))

    return NextResponse.json({
      requests: requestsWithParsed,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasNext: page < Math.ceil(totalCount / limit),
        hasPrev: page > 1,
      },
    })
  } catch (error) {
    console.error('Error fetching tool requests:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tool requests' },
      { status: 500 }
    )
  }
}

// POST /api/tool-requests - create a request
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const json = await request.json()
    const validated = createToolRequestSchema.parse(json)

    const created = await prisma.toolRequest.create({
      data: {
        title: validated.title,
        description: validated.description,
        categoryId: validated.categoryId || undefined,
        requesterId: session.user.id,
        images: JSON.stringify(validated.images),
        neededFrom: validated.neededFrom,
        neededUntil: validated.neededUntil,
        expiresAt: validated.expiresAt,
        status: 'ACTIVE',
      },
      include: {
        requester: { select: { id: true, name: true, email: true } },
        category: { select: { id: true, name: true, description: true } },
        _count: { select: { responses: true } },
      },
    })

    const withParsed = {
      ...created,
      images: JSON.parse(created.images || '[]'),
    }

    return NextResponse.json({ request: withParsed }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }
    console.error('Error creating tool request:', error)
    return NextResponse.json(
      { error: 'Failed to create tool request' },
      { status: 500 }
    )
  }
}
