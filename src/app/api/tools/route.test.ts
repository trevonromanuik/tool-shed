/**
 * @jest-environment node
 */
import {
  setupTestEnvironment,
  getMockGetServerSession,
  getMockPrisma,
  createRequest,
  createMockSession,
  createMockTool,
  expectValidationError,
} from '@/test/api-test-utils'

// Get typed mocks
const mockGetServerSession = getMockGetServerSession()
const mockPrisma = getMockPrisma()

// Import route after mocks are set up
import { GET, POST } from '../tools/route'

describe('/api/tools', () => {
  setupTestEnvironment()

  describe('GET', () => {
    it('should return tools with pagination', async () => {
      const mockTools = [
        createMockTool({
          id: '1',
          description: 'A good hammer',
          images: '["image1.jpg"]',
          tags: '["tool", "hardware"]',
        }),
      ]

      mockPrisma.tool.findMany.mockResolvedValue(mockTools)
      mockPrisma.tool.count.mockResolvedValue(1)

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/tools',
      })
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.tools).toHaveLength(1)
      expect(data.tools[0].images).toEqual(['image1.jpg'])
      expect(data.tools[0].tags).toEqual(['tool', 'hardware'])
      expect(data.pagination).toEqual({
        page: 1,
        limit: 12,
        totalCount: 1,
        totalPages: 1,
        hasNext: false,
        hasPrev: false,
      })
    })

    it('should filter tools by search query', async () => {
      mockPrisma.tool.findMany.mockResolvedValue([])
      mockPrisma.tool.count.mockResolvedValue(0)

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/tools?search=hammer',
      })
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.tool.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [
              { name: { contains: 'hammer', mode: 'insensitive' } },
              { description: { contains: 'hammer', mode: 'insensitive' } },
            ],
          }),
        })
      )
    })

    it('should filter tools by category', async () => {
      mockPrisma.tool.findMany.mockResolvedValue([])
      mockPrisma.tool.count.mockResolvedValue(0)

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/tools?categoryId=cat1',
      })
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockPrisma.tool.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            categoryId: 'cat1',
          }),
        })
      )
    })

    it('should handle database errors', async () => {
      mockPrisma.tool.findMany.mockRejectedValue(new Error('Database error'))

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/tools',
      })
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data).toEqual({ error: 'Failed to fetch tools' })
    })
  })

  describe('POST', () => {
    it('should create a new tool when authenticated', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const mockTool = createMockTool({
        id: '1',
        description: 'A good hammer for construction',
      })

      mockPrisma.tool.create.mockResolvedValue(mockTool)

      const requestBody = {
        name: 'Hammer',
        description: 'A good hammer for construction',
        categoryId: 'cat1',
        images: ['https://example.com/image1.jpg'],
        tags: ['tool'],
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/tools',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data.tool.name).toBe('Hammer')
      expect(data.tool.images).toEqual(['https://example.com/image1.jpg'])
      expect(data.tool.tags).toEqual(['tool'])
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/tools',
        body: {},
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Authentication required' })
    })

    it('should return 400 for invalid data', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const requestBody = {
        name: '', // Invalid: empty name
        description: 'Short', // Invalid: too short
      }

      const request = createRequest({
        method: 'POST',
        url: 'http://localhost:3000/api/tools',
        body: requestBody,
      })

      const response = await POST(request)
      const data = await response.json()

      expectValidationError(response, data)
    })
  })
})
