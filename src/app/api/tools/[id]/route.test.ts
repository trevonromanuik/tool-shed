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
  createAsyncParams,
} from '@/test/api-test-utils'

// Import route after mocks are set up
import { GET, PUT, DELETE } from './route'

// Get typed mocks
const mockGetServerSession = getMockGetServerSession()
const mockPrisma = getMockPrisma()

describe('/api/tools/[id]', () => {
  setupTestEnvironment()

  describe('GET', () => {
    it('should return a specific tool', async () => {
      const mockTool = createMockTool({
        id: '1',
        description: 'A good hammer',
        images: '["image1.jpg"]',
        owner: {
          id: 'user1',
          name: 'John',
          email: 'john@example.com',
          bio: null,
          location: null,
        },
        category: { id: 'cat1', name: 'Tools', description: 'Hand tools' },
        reviews: [],
        borrowedTools: [],
        _count: { reviews: 0, borrowedTools: 0 },
      })

      mockPrisma.tool.findUnique.mockResolvedValue(mockTool)

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/tools/1',
      })
      const params = createAsyncParams({ id: '1' })
      const response = await GET(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.tool.name).toBe('Hammer')
      expect(data.tool.images).toEqual(['image1.jpg'])
      expect(data.tool.tags).toEqual(['tool'])
    })

    it('should return 404 when tool not found', async () => {
      mockPrisma.tool.findUnique.mockResolvedValue(null)

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/tools/999',
      })
      const params = createAsyncParams({ id: '999' })
      const response = await GET(request, { params })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data).toEqual({ error: 'Tool not found' })
    })

    it('should handle database errors', async () => {
      mockPrisma.tool.findUnique.mockRejectedValue(new Error('Database error'))

      const request = createRequest({
        method: 'GET',
        url: 'http://localhost:3000/api/tools/1',
      })
      const params = createAsyncParams({ id: '1' })
      const response = await GET(request, { params })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data).toEqual({ error: 'Failed to fetch tool' })
    })
  })

  describe('PUT', () => {
    it('should update a tool when owner is authenticated', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const existingTool = {
        id: '1',
        ownerId: 'user1',
        name: 'Old Hammer',
      }

      const updatedTool = createMockTool({
        id: '1',
        name: 'New Hammer',
        description: 'Updated description',
        images: '["image1.jpg"]',
      })

      mockPrisma.tool.findUnique.mockResolvedValue(existingTool)
      mockPrisma.tool.update.mockResolvedValue(updatedTool)

      const requestBody = {
        name: 'New Hammer',
        description: 'Updated description',
      }

      const request = createRequest({
        method: 'PUT',
        url: 'http://localhost:3000/api/tools/1',
        body: requestBody,
      })

      const params = createAsyncParams({ id: '1' })
      const response = await PUT(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.tool.name).toBe('New Hammer')
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = createRequest({
        method: 'PUT',
        url: 'http://localhost:3000/api/tools/1',
        body: {},
      })

      const params = createAsyncParams({ id: '1' })
      const response = await PUT(request, { params })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Authentication required' })
    })

    it('should return 404 when tool not found', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)
      mockPrisma.tool.findUnique.mockResolvedValue(null)

      const request = createRequest({
        method: 'PUT',
        url: 'http://localhost:3000/api/tools/999',
        body: { name: 'New Name' },
      })

      const params = createAsyncParams({ id: '999' })
      const response = await PUT(request, { params })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data).toEqual({ error: 'Tool not found' })
    })

    it('should return 403 when user is not the owner', async () => {
      const mockSession = createMockSession({
        id: 'user2',
        name: 'Jane',
        email: 'jane@example.com',
      })
      mockGetServerSession.mockResolvedValue(mockSession)

      const existingTool = {
        id: '1',
        ownerId: 'user1', // Different owner
        name: 'Hammer',
      }

      mockPrisma.tool.findUnique.mockResolvedValue(existingTool)

      const request = createRequest({
        method: 'PUT',
        url: 'http://localhost:3000/api/tools/1',
        body: { name: 'New Name' },
      })

      const params = createAsyncParams({ id: '1' })
      const response = await PUT(request, { params })
      const data = await response.json()

      expect(response.status).toBe(403)
      expect(data).toEqual({ error: 'You can only edit your own tools' })
    })
  })

  describe('DELETE', () => {
    it('should delete a tool when owner is authenticated', async () => {
      const mockSession = createMockSession()
      mockGetServerSession.mockResolvedValue(mockSession)

      const existingTool = {
        id: '1',
        ownerId: 'user1',
        name: 'Hammer',
        borrowedTools: [],
      }

      mockPrisma.tool.findUnique.mockResolvedValue(existingTool)
      mockPrisma.tool.delete.mockResolvedValue(existingTool)

      const request = createRequest({
        method: 'DELETE',
        url: 'http://localhost:3000/api/tools/1',
      })

      const params = createAsyncParams({ id: '1' })
      const response = await DELETE(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual({ message: 'Tool deleted successfully' })
    })

    it('should return 401 when not authenticated', async () => {
      mockGetServerSession.mockResolvedValue(null)

      const request = createRequest({
        method: 'DELETE',
        url: 'http://localhost:3000/api/tools/1',
      })

      const params = createAsyncParams({ id: '1' })
      const response = await DELETE(request, { params })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data).toEqual({ error: 'Authentication required' })
    })

    it('should return 403 when user is not the owner', async () => {
      const mockSession = createMockSession({
        id: 'user2',
        name: 'Jane',
        email: 'jane@example.com',
      })
      mockGetServerSession.mockResolvedValue(mockSession)

      const existingTool = {
        id: '1',
        ownerId: 'user1', // Different owner
        name: 'Hammer',
      }

      mockPrisma.tool.findUnique.mockResolvedValue(existingTool)

      const request = createRequest({
        method: 'DELETE',
        url: 'http://localhost:3000/api/tools/1',
      })

      const params = createAsyncParams({ id: '1' })
      const response = await DELETE(request, { params })
      const data = await response.json()

      expect(response.status).toBe(403)
      expect(data).toEqual({ error: 'You can only delete your own tools' })
    })
  })
})
