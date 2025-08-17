import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { hashPassword } from '@/lib/password'
import crypto from 'crypto'
import { formatZodError } from '@/lib/utils/validation'

const requestResetSchema = z.object({
  email: z.string().email('Invalid email address'),
})

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Check if this is a password reset request or actual reset
    if (body.token) {
      // This is a password reset (with token)
      const validatedData = resetPasswordSchema.parse(body)

      // Find and validate reset token
      const resetToken = await prisma.verificationToken.findUnique({
        where: { token: validatedData.token }
      })

      if (!resetToken) {
        return NextResponse.json(
          { error: 'Invalid or expired reset token' },
          { status: 400 }
        )
      }

      if (resetToken.expires < new Date()) {
        // Delete expired token
        await prisma.verificationToken.delete({
          where: { token: validatedData.token }
        })
        
        return NextResponse.json(
          { error: 'Reset token has expired' },
          { status: 400 }
        )
      }

      if (resetToken.identifier !== validatedData.email) {
        return NextResponse.json(
          { error: 'Token does not match email' },
          { status: 400 }
        )
      }

      // Find user
      const user = await prisma.user.findUnique({
        where: { email: validatedData.email }
      })

      if (!user) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        )
      }

      // Hash new password
      const hashedPassword = await hashPassword(validatedData.password)

      // Update user password
      await prisma.user.update({
        where: { email: validatedData.email },
        data: { hashedPassword }
      })

      // Delete used token
      await prisma.verificationToken.delete({
        where: { token: validatedData.token }
      })

      return NextResponse.json({
        message: 'Password reset successfully'
      })

    } else {
      // This is a password reset request (send email)
      const validatedData = requestResetSchema.parse(body)

      // Find user
      const user = await prisma.user.findUnique({
        where: { email: validatedData.email }
      })

      if (!user) {
        // Don't reveal if user exists or not for security
        return NextResponse.json({
          message: 'If an account with that email exists, a password reset link has been sent.'
        })
      }

      // Generate reset token
      const token = crypto.randomBytes(32).toString('hex')
      const expires = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

      // Delete any existing reset tokens for this email
      await prisma.verificationToken.deleteMany({
        where: { identifier: validatedData.email }
      })

      // Store reset token
      await prisma.verificationToken.create({
        data: {
          identifier: validatedData.email,
          token,
          expires,
        }
      })

      // TODO: Send password reset email
      // For now, we'll just log the reset URL
      const resetUrl = `${process.env.NEXTAUTH_URL}/auth/reset-password?token=${token}&email=${encodeURIComponent(validatedData.email)}`
      console.log('Password reset URL:', resetUrl)

      return NextResponse.json({
        message: 'If an account with that email exists, a password reset link has been sent.',
        // In development, return the URL for testing
        ...(process.env.NODE_ENV === 'development' && { resetUrl })
      })
    }

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        formatZodError(error),
        { status: 400 }
      )
    }

    console.error('Password reset error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
