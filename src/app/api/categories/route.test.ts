/**
 * @jest-environment node
 */
import {
  setupTestEnvironment,
  getMockPrisma,
  createRequest,
} from '@/test/api-test-utils'

// Get typed mocks
const mockPrisma = getMockPrisma()

// Import route after mocks are set up
import { GET } from './route'

describe('/api/categories', () => {
  setupTestEnvironment()

  describe('GET', () => {
    it('should return categories without count', async () => {
      const mockCategories = [
        { id: '1', name: 'Tools', description: 'Hand tools' },
        { id: '2', name: 'Electronics', description: 'Electronic devices' },
      ]

      mockPrisma.category.findMany.mockResolvedValue(mockCategories)

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/categories',
      })
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual({ categories: mockCategories })
      expect(mockPrisma.category.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
      })
    })

    it('should return categories with count when includeCount=true', async () => {
      const mockCategoriesWithCount = [
        {
          id: '1',
          name: 'Tools',
          description: 'Hand tools',
          _count: { tools: 5 },
        },
        {
          id: '2',
          name: 'Electronics',
          description: 'Electronic devices',
          _count: { tools: 3 },
        },
      ]

      mockPrisma.category.findMany.mockResolvedValue(mockCategoriesWithCount)

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/categories?includeCount=true',
      })
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual({ categories: mockCategoriesWithCount })
      expect(mockPrisma.category.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
        include: {
          _count: {
            select: {
              tools: {
                where: {
                  isAvailable: true,
                },
              },
            },
          },
        },
      })
    })

    it('should handle database errors', async () => {
      mockPrisma.category.findMany.mockRejectedValue(
        new Error('Database error')
      )

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/categories',
      })
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data).toEqual({ error: 'Failed to fetch categories' })
    })
  })
})
