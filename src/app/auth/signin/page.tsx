import SignInForm from '@/components/auth/SignInForm'

export default function SignInPage() {
  return (
    <div className="min-h-screen bg-background py-12">
      <div className="container mx-auto px-4">
        <SignInForm />
      </div>
    </div>
  )
}

export const metadata = {
  title: 'Sign In - Tool Shed',
  description: 'Sign in to your Tool Shed account',
}
