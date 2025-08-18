import RegisterForm from '@/components/auth/RegisterForm'

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-background py-12">
      <div className="container mx-auto px-4">
        <RegisterForm />
      </div>
    </div>
  )
}

export const metadata = {
  title: 'Register - Tool Shed',
  description:
    'Create your Tool Shed account to start sharing tools with your community',
}
