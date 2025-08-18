import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/categories - Get all categories
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const includeCount = searchParams.get('includeCount') === 'true'

    const categories = await prisma.category.findMany({
      orderBy: {
        name: 'asc',
      },
      ...(includeCount && {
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
      }),
    })

    return NextResponse.json({ categories })
  } catch (error) {
    console.error('Error fetching categories:', error)
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    )
  }
}
