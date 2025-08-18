import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// Validation schema for creating/updating tools
const createToolSchema = z.object({
  name: z
    .string()
    .min(1, 'Tool name is required')
    .max(100, 'Tool name too long'),
  description: z
    .string()
    .min(10, 'Description must be at least 10 characters')
    .max(1000, 'Description too long'),
  categoryId: z.string().min(1, 'Category is required'),
  images: z.array(z.string().url('Invalid image URL')).optional().default([]),
  tags: z.array(z.string()).optional().default([]),
  isAvailable: z.boolean().optional().default(true),
})

// GET /api/tools - Get all tools with optional filtering
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '12')
    const search = searchParams.get('search') || ''
    const categoryId = searchParams.get('categoryId') || ''
    const isAvailable = searchParams.get('available')
    const ownerId = searchParams.get('ownerId') || ''

    const skip = (page - 1) * limit

    // Build where clause
    const where: Record<string, unknown> = {}

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (categoryId) {
      where.categoryId = categoryId
    }

    if (isAvailable !== null) {
      where.isAvailable = isAvailable === 'true'
    }

    if (ownerId) {
      where.ownerId = ownerId
    }

    // Get tools with pagination
    const [tools, totalCount] = await Promise.all([
      prisma.tool.findMany({
        where,
        include: {
          owner: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
            },
          },
          _count: {
            select: {
              reviews: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      prisma.tool.count({ where }),
    ])

    // Parse JSON fields
    const toolsWithParsedData = tools.map(tool => ({
      ...tool,
      images: JSON.parse(tool.images || '[]'),
      tags: JSON.parse(tool.tags || '[]'),
    }))

    return NextResponse.json({
      tools: toolsWithParsedData,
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
    console.error('Error fetching tools:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tools' },
      { status: 500 }
    )
  }
}

// POST /api/tools - Create a new tool
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const validatedData = createToolSchema.parse(body)

    // Create the tool
    const tool = await prisma.tool.create({
      data: {
        name: validatedData.name,
        description: validatedData.description,
        categoryId: validatedData.categoryId,
        ownerId: session.user.id,
        images: JSON.stringify(validatedData.images),
        tags: JSON.stringify(validatedData.tags),
        isAvailable: validatedData.isAvailable,
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    // Parse JSON fields for response
    const toolWithParsedData = {
      ...tool,
      images: JSON.parse(tool.images || '[]'),
      tags: JSON.parse(tool.tags || '[]'),
    }

    return NextResponse.json(
      {
        message: 'Tool created successfully',
        tool: toolWithParsedData,
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: error.issues,
        },
        { status: 400 }
      )
    }

    console.error('Error creating tool:', error)
    return NextResponse.json(
      { error: 'Failed to create tool' },
      { status: 500 }
    )
  }
}
