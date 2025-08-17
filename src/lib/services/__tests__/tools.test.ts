import { ToolService } from '../tools'
import { mockReset, DeepMockProxy } from 'jest-mock-extended'
import { PrismaClient } from '@prisma/client'

// Mock Prisma
jest.mock('@/lib/prisma')

import { prisma } from '@/lib/prisma'
const mockPrisma = prisma as DeepMockProxy<PrismaClient>

describe('ToolService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockReset(mockPrisma)
  })

  describe('createTool', () => {
    it('should create a tool successfully', async () => {
      const mockTool = {
        id: 'tool-1',
        name: 'Electric Drill',
        description: 'Powerful electric drill',
        categoryId: 'cat-1',
        ownerId: 'user-1',
        condition: 'EXCELLENT',
        isAvailable: true,
        images: ['image1.jpg'],
        location: 'New York',
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      mockPrisma.tool.create.mockResolvedValue(mockTool)

      const result = await ToolService.createTool({
        name: 'Electric Drill',
        description: 'Powerful electric drill',
        categoryId: 'cat-1',
        ownerId: 'user-1',
        condition: 'EXCELLENT',
        images: ['image1.jpg'],
        location: 'New York',
      })

      expect(mockPrisma.tool.create).toHaveBeenCalledWith({
        data: {
          name: 'Electric Drill',
          description: 'Powerful electric drill',
          categoryId: 'cat-1',
          ownerId: 'user-1',
          condition: 'EXCELLENT',
          images: '["image1.jpg"]',
          location: 'New York',
          isAvailable: true,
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

      expect(result).toEqual(mockTool)
    })

    it('should throw error for invalid condition', async () => {
      await expect(
        ToolService.createTool({
          name: 'Electric Drill',
          description: 'Powerful electric drill',
          categoryId: 'cat-1',
          ownerId: 'user-1',
          condition: 'INVALID' as 'EXCELLENT',
          images: ['image1.jpg'],
          location: 'New York',
        })
      ).rejects.toThrow('Invalid tool condition')
    })
  })

  describe('getTools', () => {
    it('should return tools with default pagination', async () => {
      const mockTools = [
        {
          id: 'tool-1',
          name: 'Electric Drill',
          isAvailable: true,
          category: { id: 'cat-1', name: 'Power Tools' },
          owner: { id: 'user-1', name: 'John Doe' },
        },
      ]

      mockPrisma.tool.findMany.mockResolvedValue(mockTools)

      const result = await ToolService.getTools({})

      expect(mockPrisma.tool.findMany).toHaveBeenCalledWith({
        where: {
          isAvailable: undefined,
          categoryId: undefined,
          location: undefined,
          name: undefined,
          condition: undefined,
          ownerId: undefined,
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
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 20,
      })

      expect(result).toEqual(mockTools)
    })

    it('should filter tools by search query', async () => {
      const mockTools = [
        {
          id: 'tool-1',
          name: 'Electric Drill',
          description: 'Powerful drill for home projects',
        },
      ]

      mockPrisma.tool.findMany.mockResolvedValue(mockTools)

      await ToolService.getTools({
        search: 'drill',
        limit: 10,
        offset: 5,
      })

      expect(mockPrisma.tool.findMany).toHaveBeenCalledWith({
        where: {
          isAvailable: undefined,
          categoryId: undefined,
          location: undefined,
          condition: undefined,
          ownerId: undefined,
          OR: [
            { name: { contains: 'drill', mode: 'insensitive' } },
            { description: { contains: 'drill', mode: 'insensitive' } },
          ],
        },
        include: expect.any(Object),
        orderBy: { createdAt: 'desc' },
        skip: 5,
        take: 10,
      })
    })

    it('should filter tools by category and availability', async () => {
      await ToolService.getTools({
        categoryId: 'cat-1',
        isAvailable: true,
        condition: 'EXCELLENT',
        location: 'New York',
      })

      expect(mockPrisma.tool.findMany).toHaveBeenCalledWith({
        where: {
          isAvailable: true,
          categoryId: 'cat-1',
          location: { contains: 'New York', mode: 'insensitive' },
          condition: 'EXCELLENT',
        },
        include: expect.any(Object),
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 20,
      })
    })
  })

  describe('getToolById', () => {
    it('should return tool by id', async () => {
      const mockTool = {
        id: 'tool-1',
        name: 'Electric Drill',
        description: 'Powerful electric drill',
        category: { id: 'cat-1', name: 'Power Tools' },
        owner: { id: 'user-1', name: 'John Doe' },
        reviews: [],
      }

      mockPrisma.tool.findUnique.mockResolvedValue(mockTool)

      const result = await ToolService.getToolById('tool-1')

      expect(mockPrisma.tool.findUnique).toHaveBeenCalledWith({
        where: { id: 'tool-1' },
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

      expect(result).toEqual(mockTool)
    })

    it('should return null for non-existent tool', async () => {
      mockPrisma.tool.findUnique.mockResolvedValue(null)

      const result = await ToolService.getToolById('non-existent')

      expect(result).toBeNull()
    })
  })

  describe('updateTool', () => {
    it('should update tool successfully', async () => {
      const mockTool = {
        id: 'tool-1',
        name: 'Updated Drill',
        description: 'Updated description',
        ownerId: 'user-1',
      }

      mockPrisma.tool.findUnique.mockResolvedValue({
        id: 'tool-1',
        ownerId: 'user-1',
        name: 'Test Tool',
        description: 'Test description',
        categoryId: 'cat-1',
        condition: 'EXCELLENT',
        images: [],
        location: 'Test Location',
        isAvailable: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      mockPrisma.tool.update.mockResolvedValue(mockTool)

      const result = await ToolService.updateTool('tool-1', 'user-1', {
        name: 'Updated Drill',
        description: 'Updated description',
      })

      expect(mockPrisma.tool.update).toHaveBeenCalledWith({
        where: { id: 'tool-1' },
        data: {
          name: 'Updated Drill',
          description: 'Updated description',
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

      expect(result).toEqual(mockTool)
    })

    it('should throw error if tool not found', async () => {
      mockPrisma.tool.findUnique.mockResolvedValue(null)

      await expect(
        ToolService.updateTool('non-existent', 'user-1', {
          name: 'Updated Drill',
        })
      ).rejects.toThrow('Tool not found')
    })

    it('should throw error if user is not owner', async () => {
      mockPrisma.tool.findUnique.mockResolvedValue({
        id: 'tool-1',
        ownerId: 'other-user',
        name: 'Test Tool',
        description: 'Test description',
        categoryId: 'cat-1',
        condition: 'EXCELLENT',
        images: [],
        location: 'Test Location',
        isAvailable: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      await expect(
        ToolService.updateTool('tool-1', 'user-1', {
          name: 'Updated Drill',
        })
      ).rejects.toThrow('Not authorized to update this tool')
    })
  })

  describe('deleteTool', () => {
    it('should delete tool successfully', async () => {
      const mockTool = { id: 'tool-1', ownerId: 'user-1' }

      mockPrisma.tool.findUnique.mockResolvedValue(mockTool)
      mockPrisma.tool.delete.mockResolvedValue(mockTool)

      const result = await ToolService.deleteTool('tool-1', 'user-1')

      expect(mockPrisma.tool.delete).toHaveBeenCalledWith({
        where: { id: 'tool-1' },
      })

      expect(result).toEqual({ success: true })
    })

    it('should throw error if tool not found', async () => {
      mockPrisma.tool.findUnique.mockResolvedValue(null)

      await expect(
        ToolService.deleteTool('non-existent', 'user-1')
      ).rejects.toThrow('Tool not found')
    })

    it('should throw error if user is not owner', async () => {
      mockPrisma.tool.findUnique.mockResolvedValue({
        id: 'tool-1',
        ownerId: 'other-user',
        name: 'Test Tool',
        description: 'Test description',
        categoryId: 'cat-1',
        condition: 'EXCELLENT',
        images: [],
        location: 'Test Location',
        isAvailable: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      await expect(
        ToolService.deleteTool('tool-1', 'user-1')
      ).rejects.toThrow('Not authorized to delete this tool')
    })
  })

  describe('getToolsByOwner', () => {
    it('should return tools by owner', async () => {
      const mockTools = [
        { id: 'tool-1', name: 'Drill', ownerId: 'user-1' },
        { id: 'tool-2', name: 'Saw', ownerId: 'user-1' },
      ]

      mockPrisma.tool.findMany.mockResolvedValue(mockTools)

      const result = await ToolService.getToolsByOwner('user-1')

      expect(mockPrisma.tool.findMany).toHaveBeenCalledWith({
        where: { ownerId: 'user-1' },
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

      expect(result).toEqual(mockTools)
    })
  })

  describe('getCategories', () => {
    it('should return all categories', async () => {
      const mockCategories = [
        { id: 'cat-1', name: 'Power Tools', description: 'Electric tools' },
        { id: 'cat-2', name: 'Hand Tools', description: 'Manual tools' },
      ]

      mockPrisma.category.findMany.mockResolvedValue(mockCategories)

      const result = await ToolService.getCategories()

      expect(mockPrisma.category.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
      })

      expect(result).toEqual(mockCategories)
    })
  })

  describe('searchTools', () => {
    it('should search tools with advanced filters', async () => {
      const mockTools = [
        { id: 'tool-1', name: 'Electric Drill' },
      ]

      mockPrisma.tool.findMany.mockResolvedValue(mockTools)

      await ToolService.searchTools({
        query: 'drill',
        categoryIds: ['cat-1', 'cat-2'],
        conditions: ['EXCELLENT', 'GOOD'],
        isAvailable: true,
        location: 'New York',
        sortBy: 'name',
        sortOrder: 'asc',
        limit: 15,
        offset: 10,
      })

      expect(mockPrisma.tool.findMany).toHaveBeenCalledWith({
        where: {
          AND: [
            {
              OR: [
                { name: { contains: 'drill', mode: 'insensitive' } },
                { description: { contains: 'drill', mode: 'insensitive' } },
              ],
            },
            { categoryId: { in: ['cat-1', 'cat-2'] } },
            { condition: { in: ['EXCELLENT', 'GOOD'] } },
            { isAvailable: true },
            { location: { contains: 'New York', mode: 'insensitive' } },
          ],
        },
        include: expect.any(Object),
        orderBy: { name: 'asc' },
        skip: 10,
        take: 15,
      })
    })
  })
})
