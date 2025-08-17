import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ReportingService } from '@/lib/services/reporting'
import { z } from 'zod'
import { formatZodError } from '@/lib/utils/validation'

const createReportSchema = z.object({
  reportedId: z.string().optional(),
  toolId: z.string().optional(),
  messageId: z.string().optional(),
  type: z.enum([
    'INAPPROPRIATE_BEHAVIOR',
    'SPAM',
    'HARASSMENT',
    'FAKE_LISTING',
    'DAMAGED_TOOL',
    'NOT_RETURNED',
    'INAPPROPRIATE_CONTENT',
    'OTHER'
  ]),
  reason: z.string().min(1),
  description: z.string().optional(),
})



export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = createReportSchema.parse(body)

    const report = await ReportingService.createReport({
      reporterId: session.user.id,
      reportedId: validatedData.reportedId,
      toolId: validatedData.toolId,
      messageId: validatedData.messageId,
      type: validatedData.type,
      reason: validatedData.reason,
      description: validatedData.description,
    })

    return NextResponse.json(report)
  } catch (error) {
    console.error('Error creating report:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        formatZodError(error),
        { status: 400 }
      )
    }

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json(
      { error: 'Failed to create report' },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // For now, only allow users to see their own reports
    // In a real app, you'd check for admin permissions here
    const reports = await ReportingService.getReportsByUser(session.user.id)

    return NextResponse.json(reports)
  } catch (error) {
    console.error('Error fetching reports:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        formatZodError(error),
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to fetch reports' },
      { status: 500 }
    )
  }
}
