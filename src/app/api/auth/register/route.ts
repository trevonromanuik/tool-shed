import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { hashPassword } from '@/lib/password'
import { formatZodError } from '@/lib/utils/validation'

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  bio: z.string().optional(),
  location: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = registerSchema.parse(body)

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      )
    }

    // Hash password
    const hashedPassword = await hashPassword(validatedData.password)

    // Create user
    const user = await prisma.user.create({
      data: {
        name: validatedData.name,
        email: validatedData.email,
        hashedPassword,
        bio: validatedData.bio,
        location: validatedData.location,
        isEmailVerified: false, // Will be verified later
      },
      select: {
        id: true,
        name: true,
        email: true,
        bio: true,
        location: true,
        createdAt: true,
      },
    })

    // Send verification email
    try {
      const verificationResponse = await fetch(
        `${process.env.NEXTAUTH_URL}/api/auth/verify-email`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email: validatedData.email }),
        }
      )

      if (verificationResponse.ok) {
        const verificationData = await verificationResponse.json()
        return NextResponse.json(
          {
            message:
              'User created successfully. Please check your email to verify your account.',
            user,
            // In development, include verification URL for testing
            ...(process.env.NODE_ENV === 'development' &&
              verificationData.verificationUrl && {
                verificationUrl: verificationData.verificationUrl,
              }),
          },
          { status: 201 }
        )
      } else {
        // User created but verification email failed
        return NextResponse.json(
          {
            message:
              'User created successfully, but verification email could not be sent. You can request a new verification email later.',
            user,
          },
          { status: 201 }
        )
      }
    } catch (emailError) {
      console.error('Verification email error:', emailError)
      return NextResponse.json(
        {
          message:
            'User created successfully, but verification email could not be sent. You can request a new verification email later.',
          user,
        },
        { status: 201 }
      )
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(formatZodError(error), { status: 400 })
    }

    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
