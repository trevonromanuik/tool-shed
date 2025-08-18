import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import Link from 'next/link'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/signin?callbackUrl=/dashboard')
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">
            Welcome back, {session.user?.name || 'User'}!
          </h1>
          <p className="text-muted-foreground mt-2">
            Here&apos;s what&apos;s happening in your tool sharing community
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Quick Stats */}
          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Your Tools
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Listed</span>
                <span className="font-medium">0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Currently Borrowed
                </span>
                <span className="font-medium">0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Available</span>
                <span className="font-medium">0</span>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Recent Activity
            </h3>
            <div className="text-center py-8">
              <p className="text-muted-foreground">No recent activity</p>
              <p className="text-sm text-muted-foreground mt-2">
                Start by adding your first tool!
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Quick Actions
            </h3>
            <div className="space-y-3">
              <Link
                href="/tools/add"
                className="block w-full bg-primary text-primary-foreground text-center py-2 px-4 rounded-md hover:bg-primary/90 transition-colors"
              >
                Add a Tool
              </Link>
              <Link
                href="/browse"
                className="block w-full border border-border text-foreground text-center py-2 px-4 rounded-md hover:bg-muted transition-colors"
              >
                Browse Tools
              </Link>
              <Link
                href="/requests"
                className="block w-full border border-border text-foreground text-center py-2 px-4 rounded-md hover:bg-muted transition-colors"
              >
                View Requests
              </Link>
            </div>
          </div>
        </div>

        {/* Welcome Message for New Users */}
        <div className="mt-8 bg-primary/10 border border-primary/20 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-foreground mb-2">
            Welcome to Tool Shed! 🛠️
          </h2>
          <p className="text-muted-foreground mb-4">
            You&apos;re now part of a community that believes in sharing
            resources and building connections. Here&apos;s how to get started:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-2">
                <span className="text-2xl">📝</span>
              </div>
              <h3 className="font-medium text-foreground">1. Add Your Tools</h3>
              <p className="text-sm text-muted-foreground">
                List tools you&apos;re willing to share with neighbors
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-2">
                <span className="text-2xl">🔍</span>
              </div>
              <h3 className="font-medium text-foreground">
                2. Browse & Borrow
              </h3>
              <p className="text-sm text-muted-foreground">
                Find tools you need from community members
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-2">
                <span className="text-2xl">🤝</span>
              </div>
              <h3 className="font-medium text-foreground">
                3. Connect & Share
              </h3>
              <p className="text-sm text-muted-foreground">
                Build relationships through tool sharing
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export const metadata = {
  title: 'Dashboard - Tool Shed',
  description: 'Your Tool Shed dashboard',
}
