/**
 * Shared utilities for API route testing
 */
import { NextRequest } from 'next/server'
import { RequestInit } from 'next/dist/server/web/spec-extension/request'
import { mockReset, DeepMockProxy } from 'jest-mock-extended'
import { PrismaClient } from '@prisma/client'

// Common mock session type
export interface MockSession {
  user: {
    id: string
    name: string
    email: string
  }
}

// Default mock session
export const createMockSession = (
  overrides?: Partial<MockSession['user']>
): MockSession => ({
  user: {
    id: 'user1',
    name: 'John',
    email: 'john@example.com',
    ...overrides,
  },
})

export const getMockGetServerSession = () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getServerSession } = require('next-auth')
  return getServerSession as jest.MockedFunction<typeof getServerSession>
}

export const getMockPrisma = () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { prisma } = require('@/lib/prisma')
  return prisma as DeepMockProxy<PrismaClient>
}

// Request creation helpers
export interface CreateRequestOptions {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  url: string
  body?: Record<string, unknown>
  headers?: Record<string, string>
}

export const createRequest = (options: CreateRequestOptions): NextRequest => {
  const { method, url, body, headers = {} } = options

  const requestInit: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  }

  if (body && method !== 'GET') {
    requestInit.body = JSON.stringify(body)
  }

  return new NextRequest(url, requestInit)
}

// Common test setup and teardown
export const setupTestEnvironment = () => {
  beforeEach(() => {
    jest.clearAllMocks()

    // Reset Prisma mocks if available
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { prisma } = require('@/lib/prisma')
      if (prisma && typeof mockReset === 'function') {
        mockReset(prisma as DeepMockProxy<PrismaClient>)
      }
    } catch {
      // Prisma not mocked in this test
    }
  })
}

// Common assertion helpers
export const expectUnauthorized = (
  response: Response,
  data: Record<string, unknown>
) => {
  expect(response.status).toBe(401)
  expect(data).toEqual({ error: 'Unauthorized' })
}

export const expectValidationError = (
  response: Response,
  data: Record<string, unknown>
) => {
  expect(response.status).toBe(400)
  expect(data.error).toBe('Validation failed')
  expect(data.details).toBeDefined()
}

export const expectServiceError = (
  response: Response,
  data: Record<string, unknown>
) => {
  expect(response.status).toBe(500)
  expect(data).toEqual({ error: 'Internal server error' })
}

// Date serialization helpers
export const createMockWithDates = <T extends Record<string, unknown>>(
  data: T,
  dateFields: (keyof T)[] = ['createdAt', 'updatedAt']
): T => {
  const result = { ...data }
  dateFields.forEach(field => {
    if ((result[field] as unknown) instanceof Date) {
      result[field] = (result[field] as Date).toISOString() as T[keyof T]
    } else if (!result[field]) {
      result[field] = new Date().toISOString() as T[keyof T]
    }
  })
  return result
}

// Common mock data factories
export const createMockTool = (overrides?: Record<string, unknown>) =>
  createMockWithDates({
    id: 'tool1',
    name: 'Hammer',
    description: 'A good hammer for construction',
    categoryId: 'cat1',
    ownerId: 'user1',
    images: '["https://example.com/image1.jpg"]',
    tags: '["tool"]',
    isAvailable: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    owner: { id: 'user1', name: 'John', email: 'john@example.com' },
    category: { id: 'cat1', name: 'Tools' },
    ...overrides,
  })

export const createMockConversation = (overrides?: Record<string, unknown>) =>
  createMockWithDates({
    id: 'conv1',
    title: 'Conversation 1',
    toolId: 'tool1',
    participants: [],
    messages: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  })

export const createMockMessage = (overrides?: Record<string, unknown>) =>
  createMockWithDates({
    id: 'msg1',
    content: 'Hello!',
    senderId: 'user1',
    conversationId: 'conv1',
    messageType: 'TEXT',
    images: [],
    replyToId: null,
    metadata: {},
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  })

export const createMockNotification = (overrides?: Record<string, unknown>) =>
  createMockWithDates({
    id: 'notif1',
    userId: 'user1',
    title: 'Test Notification',
    message: 'This is a test notification',
    type: 'GENERAL',
    isRead: false,
    actionUrl: '/test',
    metadata: { test: true },
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  })

// Async params helper for Next.js 15 dynamic routes
export const createAsyncParams = <T extends Record<string, string>>(
  params: T
): Promise<T> => {
  return Promise.resolve(params)
}
