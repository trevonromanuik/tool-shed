'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'

export default function VerifyEmailPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(
    'loading'
  )
  const [message, setMessage] = useState('')

  useEffect(() => {
    const token = searchParams?.get('token')
    const email = searchParams?.get('email')

    if (!token || !email) {
      setStatus('error')
      setMessage('Invalid verification link')
      return
    }

    const verifyEmail = async () => {
      try {
        const response = await fetch(
          `/api/auth/verify-email?token=${token}&email=${encodeURIComponent(email)}`
        )
        const data = await response.json()

        if (response.ok) {
          setStatus('success')
          setMessage(data.message)

          // Redirect to sign in after 3 seconds
          setTimeout(() => {
            router.push(
              '/auth/signin?message=Email verified successfully! Please sign in.'
            )
          }, 3000)
        } else {
          setStatus('error')
          setMessage(data.error || 'Verification failed')
        }
      } catch {
        setStatus('error')
        setMessage('Network error. Please try again.')
      }
    }

    verifyEmail()
  }, [searchParams, router])

  return (
    <div className="min-h-screen bg-background py-12">
      <div className="container mx-auto px-4">
        <div className="max-w-md mx-auto">
          <div className="bg-card border border-border rounded-lg p-6 shadow-sm text-center">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-foreground">
                Email Verification
              </h1>
            </div>

            {status === 'loading' && (
              <div>
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-muted-foreground">Verifying your email...</p>
              </div>
            )}

            {status === 'success' && (
              <div>
                <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-8 h-8 text-success"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <h2 className="text-lg font-semibold text-foreground mb-2">
                  Email Verified!
                </h2>
                <p className="text-muted-foreground mb-4">{message}</p>
                <p className="text-sm text-muted-foreground">
                  Redirecting to sign in page in 3 seconds...
                </p>
              </div>
            )}

            {status === 'error' && (
              <div>
                <div className="w-16 h-16 bg-error/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-8 h-8 text-error"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </div>
                <h2 className="text-lg font-semibold text-foreground mb-2">
                  Verification Failed
                </h2>
                <p className="text-muted-foreground mb-6">{message}</p>

                <div className="space-y-3">
                  <Link
                    href="/auth/signin"
                    className="block w-full bg-primary text-primary-foreground py-2 px-4 rounded-md hover:bg-primary/90 transition-colors"
                  >
                    Go to Sign In
                  </Link>
                  <Link
                    href="/auth/register"
                    className="block w-full border border-border text-foreground py-2 px-4 rounded-md hover:bg-muted transition-colors"
                  >
                    Register Again
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export const metadata = {
  title: 'Verify Email - Tool Shed',
  description: 'Verify your email address',
}
