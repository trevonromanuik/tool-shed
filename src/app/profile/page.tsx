import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import ProfileForm from '@/components/profile/ProfileForm'

export default async function ProfilePage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/signin?callbackUrl=/profile')
  }

  // Fetch user profile data
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      bio: true,
      location: true,
      profileImage: true,
      privacySettings: true,
      isEmailVerified: true,
      createdAt: true,
    }
  })

  if (!user) {
    redirect('/auth/signin')
  }

  // Parse privacy settings from JSON
  const privacySettings = (user.privacySettings as {
    showEmail?: boolean;
    showLocation?: boolean;
    allowMessages?: boolean;
  }) || {
    showEmail: false,
    showLocation: true,
    allowMessages: true,
  }

  const profileData = {
    name: user.name || '',
    bio: user.bio || '',
    location: user.location || '',
    profileImage: user.profileImage || '',
    privacySettings: {
      showEmail: privacySettings?.showEmail ?? false,
      showLocation: privacySettings?.showLocation ?? false,
      allowMessages: privacySettings?.allowMessages ?? false,
    },
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-4">
        <ProfileForm initialData={profileData} />
      </div>
    </div>
  )
}

export const metadata = {
  title: 'Profile - Tool Shed',
  description: 'Manage your Tool Shed profile',
}
