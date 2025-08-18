import { prisma } from '@/lib/prisma'
import { ToolCondition } from '@/generated/prisma'

export interface CreateToolParams {
  name: string
  description: string
  categoryId: string
  ownerId: string
  condition: ToolCondition
  images: string[]
  location: string
  isAvailable?: boolean
}

export interface UpdateToolParams {
  name?: string
  description?: string
  categoryId?: string
  condition?: ToolCondition
  images?: string[]
  location?: string
  isAvailable?: boolean
}

export interface GetToolsParams {
  search?: string
  categoryId?: string
  isAvailable?: boolean
  condition?: ToolCondition
  location?: string
  ownerId?: string
  limit?: number
  offset?: number
}

export interface SearchToolsParams {
  query?: string
  categoryIds?: string[]
  conditions?: ToolCondition[]
  isAvailable?: boolean
  location?: string
  sortBy?: 'name' | 'createdAt' | 'updatedAt'
  sortOrder?: 'asc' | 'desc'
  limit?: number
  offset?: number
}

export class ToolService {
  /**
   * Create a new tool
   */
  static async createTool(params: CreateToolParams) {
    const validConditions: ToolCondition[] = [
      'EXCELLENT',
      'GOOD',
      'FAIR',
      'POOR',
    ]

    if (!validConditions.includes(params.condition)) {
      throw new Error('Invalid tool condition')
    }

    return await prisma.tool.create({
      data: {
        name: params.name,
        description: params.description,
        categoryId: params.categoryId,
        ownerId: params.ownerId,
        condition: params.condition,
        images: JSON.stringify(params.images),
        location: params.location,
        isAvailable: params.isAvailable ?? true,
      },
      include: {
        category: true,
        owner: {
          select: {
            id: true,
            name: true,
            profileImage: true,
          },
        },
        _count: {
          select: {
            reviews: true,
          },
        },
      },
    })
  }

  /**
   * Get tools with filtering and pagination
   */
  static async getTools({
    search,
    categoryId,
    isAvailable,
    condition,
    location,
    ownerId,
    limit = 20,
    offset = 0,
  }: GetToolsParams) {
    const where: Record<string, unknown> = {
      isAvailable,
      categoryId,
      location,
      condition,
      ownerId,
    }

    // Remove undefined values
    Object.keys(where).forEach(key => {
      if (where[key] === undefined) {
        delete where[key]
      }
    })

    // Add search functionality
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ]
    }

    // Add location search
    if (location) {
      where.location = { contains: location, mode: 'insensitive' }
    }

    return await prisma.tool.findMany({
      where,
      include: {
        category: true,
        owner: {
          select: {
            id: true,
            name: true,
            profileImage: true,
          },
        },
        _count: {
          select: {
            reviews: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: offset,
      take: limit,
    })
  }

  /**
   * Get a tool by ID with full details
   */
  static async getToolById(id: string) {
    return await prisma.tool.findUnique({
      where: { id },
      include: {
        category: true,
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImage: true,
            createdAt: true,
          },
        },
        reviews: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                profileImage: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            reviews: true,
          },
        },
      },
    })
  }

  /**
   * Update a tool (only by owner)
   */
  static async updateTool(
    id: string,
    userId: string,
    params: UpdateToolParams
  ) {
    // Check if tool exists and user is owner
    const existingTool = await prisma.tool.findUnique({
      where: { id },
      select: { ownerId: true },
    })

    if (!existingTool) {
      throw new Error('Tool not found')
    }

    if (existingTool.ownerId !== userId) {
      throw new Error('Not authorized to update this tool')
    }

    return await prisma.tool.update({
      where: { id },
      data: {
        ...(params.name && { name: params.name }),
        ...(params.description && { description: params.description }),
        ...(params.categoryId && { categoryId: params.categoryId }),
        ...(params.condition && { condition: params.condition }),
        ...(params.location && { location: params.location }),
        ...(params.isAvailable !== undefined && {
          isAvailable: params.isAvailable,
        }),
        ...(params.images && { images: JSON.stringify(params.images) }),
      },
      include: {
        category: true,
        owner: {
          select: {
            id: true,
            name: true,
            profileImage: true,
          },
        },
        _count: {
          select: {
            reviews: true,
          },
        },
      },
    })
  }

  /**
   * Delete a tool (only by owner)
   */
  static async deleteTool(id: string, userId: string) {
    // Check if tool exists and user is owner
    const existingTool = await prisma.tool.findUnique({
      where: { id },
      select: { ownerId: true },
    })

    if (!existingTool) {
      throw new Error('Tool not found')
    }

    if (existingTool.ownerId !== userId) {
      throw new Error('Not authorized to delete this tool')
    }

    await prisma.tool.delete({
      where: { id },
    })

    return { success: true }
  }

  /**
   * Get tools by owner
   */
  static async getToolsByOwner(ownerId: string) {
    return await prisma.tool.findMany({
      where: { ownerId },
      include: {
        category: true,
        _count: {
          select: {
            reviews: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  /**
   * Get all categories
   */
  static async getCategories() {
    return await prisma.category.findMany({
      orderBy: { name: 'asc' },
    })
  }

  /**
   * Advanced search with multiple filters
   */
  static async searchTools({
    query,
    categoryIds,
    conditions,
    isAvailable,
    location,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    limit = 20,
    offset = 0,
  }: SearchToolsParams) {
    const whereConditions: Record<string, unknown>[] = []

    // Text search
    if (query) {
      whereConditions.push({
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      })
    }

    // Category filter
    if (categoryIds && categoryIds.length > 0) {
      whereConditions.push({
        categoryId: { in: categoryIds },
      })
    }

    // Condition filter
    if (conditions && conditions.length > 0) {
      whereConditions.push({
        condition: { in: conditions },
      })
    }

    // Availability filter
    if (isAvailable !== undefined) {
      whereConditions.push({
        isAvailable,
      })
    }

    // Location filter
    if (location) {
      whereConditions.push({
        location: { contains: location, mode: 'insensitive' },
      })
    }

    return await prisma.tool.findMany({
      where: {
        AND: whereConditions,
      },
      include: {
        category: true,
        owner: {
          select: {
            id: true,
            name: true,
            profileImage: true,
          },
        },
        _count: {
          select: {
            reviews: true,
          },
        },
      },
      orderBy: { [sortBy]: sortOrder },
      skip: offset,
      take: limit,
    })
  }

  /**
   * Get tool count for pagination
   */
  static async getToolCount(params: GetToolsParams) {
    const where: Record<string, unknown> = {
      isAvailable: params.isAvailable,
      categoryId: params.categoryId,
      condition: params.condition,
      ownerId: params.ownerId,
    }

    // Remove undefined values
    Object.keys(where).forEach(key => {
      if (where[key] === undefined) {
        delete where[key]
      }
    })

    // Add search functionality
    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { description: { contains: params.search, mode: 'insensitive' } },
      ]
    }

    // Add location search
    if (params.location) {
      where.location = { contains: params.location, mode: 'insensitive' }
    }

    return await prisma.tool.count({ where })
  }
}
