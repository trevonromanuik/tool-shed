import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// Validation schema for updating tools
const updateToolSchema = z.object({
  name: z
    .string()
    .min(1, 'Tool name is required')
    .max(100, 'Tool name too long')
    .optional(),
  description: z
    .string()
    .min(10, 'Description must be at least 10 characters')
    .max(1000, 'Description too long')
    .optional(),
  categoryId: z.string().min(1, 'Category is required').optional(),
  images: z.array(z.string().url('Invalid image URL')).optional(),
  tags: z.array(z.string()).optional(),
  isAvailable: z.boolean().optional(),
})

// GET /api/tools/[id] - Get a specific tool
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const tool = await prisma.tool.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            bio: true,
            location: true,
            createdAt: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
        reviews: {
          include: {
            tool: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
        borrowedTools: {
          where: {
            status: 'BORROWED',
          },
          include: {
            borrower: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            reviews: true,
            borrowedTools: true,
          },
        },
      },
    })

    if (!tool) {
      return NextResponse.json({ error: 'Tool not found' }, { status: 404 })
    }

    // Parse JSON fields
    const toolWithParsedData = {
      ...tool,
      images: JSON.parse(tool.images || '[]'),
      tags: JSON.parse(tool.tags || '[]'),
    }

    return NextResponse.json({ tool: toolWithParsedData })
  } catch (error) {
    console.error('Error fetching tool:', error)
    return NextResponse.json({ error: 'Failed to fetch tool' }, { status: 500 })
  }
}

// PUT /api/tools/[id] - Update a specific tool
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Check if tool exists and user owns it
    const existingTool = await prisma.tool.findUnique({
      where: { id },
      select: { ownerId: true },
    })

    if (!existingTool) {
      return NextResponse.json({ error: 'Tool not found' }, { status: 404 })
    }

    if (existingTool.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: 'You can only edit your own tools' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validatedData = updateToolSchema.parse(body)

    // Prepare update data
    const updateData: Record<string, unknown> = {}

    if (validatedData.name !== undefined) updateData.name = validatedData.name
    if (validatedData.description !== undefined)
      updateData.description = validatedData.description
    if (validatedData.categoryId !== undefined)
      updateData.categoryId = validatedData.categoryId
    if (validatedData.isAvailable !== undefined)
      updateData.isAvailable = validatedData.isAvailable
    if (validatedData.images !== undefined)
      updateData.images = JSON.stringify(validatedData.images)
    if (validatedData.tags !== undefined)
      updateData.tags = JSON.stringify(validatedData.tags)

    // Update the tool
    const tool = await prisma.tool.update({
      where: { id },
      data: updateData,
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            bio: true,
            location: true,
            createdAt: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
        _count: {
          select: {
            reviews: true,
            borrowedTools: true,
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

    return NextResponse.json({
      message: 'Tool updated successfully',
      tool: toolWithParsedData,
    })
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

    console.error('Error updating tool:', error)
    return NextResponse.json(
      { error: 'Failed to update tool' },
      { status: 500 }
    )
  }
}

// DELETE /api/tools/[id] - Delete a specific tool
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Check if tool exists and user owns it
    const existingTool = await prisma.tool.findUnique({
      where: { id },
      select: {
        ownerId: true,
        borrowedTools: {
          where: {
            status: 'BORROWED',
          },
        },
      },
    })

    if (!existingTool) {
      return NextResponse.json({ error: 'Tool not found' }, { status: 404 })
    }

    if (existingTool.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: 'You can only delete your own tools' },
        { status: 403 }
      )
    }

    // Check if tool is currently borrowed
    if (existingTool.borrowedTools.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete tool that is currently borrowed' },
        { status: 400 }
      )
    }

    // Delete the tool
    await prisma.tool.delete({
      where: { id },
    })

    return NextResponse.json({
      message: 'Tool deleted successfully',
    })
  } catch (error) {
    console.error('Error deleting tool:', error)
    return NextResponse.json(
      { error: 'Failed to delete tool' },
      { status: 500 }
    )
  }
}
