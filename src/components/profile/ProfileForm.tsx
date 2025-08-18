'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface ProfileData {
  name: string
  bio: string
  location: string
  profileImage: string
  privacySettings: {
    showEmail: boolean
    showLocation: boolean
    allowMessages: boolean
  }
}

interface ProfileFormProps {
  initialData?: Partial<ProfileData>
}

export default function ProfileForm({ initialData }: ProfileFormProps) {
  const { data: session, update } = useSession()
  const [formData, setFormData] = useState<ProfileData>({
    name: '',
    bio: '',
    location: '',
    profileImage: '',
    privacySettings: {
      showEmail: false,
      showLocation: true,
      allowMessages: true,
    },
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [isSaved, setIsSaved] = useState(false)

  useEffect(() => {
    if (initialData) {
      setFormData(prev => ({
        ...prev,
        ...initialData,
        privacySettings: {
          ...prev.privacySettings,
          ...initialData.privacySettings,
        },
      }))
    }
  }, [initialData])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked

    if (name.startsWith('privacy.')) {
      const privacyKey = name.split('.')[1]
      setFormData(prev => ({
        ...prev,
        privacySettings: {
          ...prev.privacySettings,
          [privacyKey]: type === 'checkbox' ? checked : value,
        },
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value,
      }))
    }

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }

    // Clear saved state when user makes changes
    if (isSaved) {
      setIsSaved(false)
    }
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required'
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters'
    }

    if (formData.bio.length > 500) {
      newErrors.bio = 'Bio must be less than 500 characters'
    }

    if (formData.location.length > 100) {
      newErrors.location = 'Location must be less than 100 characters'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setIsLoading(true)
    setErrors({})

    try {
      const response = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          bio: formData.bio.trim() || null,
          location: formData.location.trim() || null,
          profileImage: formData.profileImage.trim() || null,
          privacySettings: formData.privacySettings,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        if (data.details) {
          const serverErrors: Record<string, string> = {}
          data.details.forEach((error: { path: string[]; message: string }) => {
            serverErrors[error.path[0]] = error.message
          })
          setErrors(serverErrors)
        } else {
          setErrors({ general: data.error || 'Update failed' })
        }
        return
      }

      // Update successful
      setIsSaved(true)

      // Update the session with new user data
      await update({
        ...session,
        user: {
          ...session?.user,
          name: data.user.name,
          image: data.user.profileImage,
        },
      })

      // Clear saved state after 3 seconds
      setTimeout(() => setIsSaved(false), 3000)
    } catch (error) {
      console.error('Profile update error:', error)
      setErrors({ general: 'Network error. Please try again.' })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">
            Profile Settings
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage your profile information and privacy settings
          </p>
        </div>

        {errors.general && (
          <div className="bg-error/10 border border-error/20 text-error px-4 py-3 rounded-md mb-4">
            {errors.general}
          </div>
        )}

        {isSaved && (
          <div className="bg-success/10 border border-success/20 text-success px-4 py-3 rounded-md mb-4">
            Profile updated successfully!
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-4">
              Basic Information
            </h2>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="name"
                  className="block text-sm font-medium text-foreground mb-1"
                >
                  Full Name *
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className={`w-full px-3 py-2 border rounded-md bg-input text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring ${
                    errors.name ? 'border-error' : 'border-border'
                  }`}
                  placeholder="Enter your full name"
                  disabled={isLoading}
                />
                {errors.name && (
                  <p className="text-error text-sm mt-1">{errors.name}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="location"
                  className="block text-sm font-medium text-foreground mb-1"
                >
                  Location
                </label>
                <input
                  type="text"
                  id="location"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  className={`w-full px-3 py-2 border rounded-md bg-input text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring ${
                    errors.location ? 'border-error' : 'border-border'
                  }`}
                  placeholder="City, State or general area"
                  disabled={isLoading}
                />
                {errors.location && (
                  <p className="text-error text-sm mt-1">{errors.location}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="bio"
                  className="block text-sm font-medium text-foreground mb-1"
                >
                  Bio
                </label>
                <textarea
                  id="bio"
                  name="bio"
                  value={formData.bio}
                  onChange={handleChange}
                  rows={4}
                  className={`w-full px-3 py-2 border rounded-md bg-input text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none ${
                    errors.bio ? 'border-error' : 'border-border'
                  }`}
                  placeholder="Tell others about yourself and what tools you might share"
                  disabled={isLoading}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {formData.bio.length}/500 characters
                </p>
                {errors.bio && (
                  <p className="text-error text-sm mt-1">{errors.bio}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="profileImage"
                  className="block text-sm font-medium text-foreground mb-1"
                >
                  Profile Image URL
                </label>
                <input
                  type="url"
                  id="profileImage"
                  name="profileImage"
                  value={formData.profileImage}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="https://example.com/your-photo.jpg"
                  disabled={isLoading}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Enter a URL to your profile photo (optional)
                </p>
              </div>
            </div>
          </div>

          {/* Privacy Settings */}
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-4">
              Privacy Settings
            </h2>

            <div className="space-y-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="privacy.showEmail"
                  checked={formData.privacySettings.showEmail}
                  onChange={handleChange}
                  className="rounded border-border text-primary focus:ring-ring"
                  disabled={isLoading}
                />
                <span className="ml-3">
                  <span className="text-sm font-medium text-foreground">
                    Show email address
                  </span>
                  <p className="text-xs text-muted-foreground">
                    Allow other users to see your email address
                  </p>
                </span>
              </label>

              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="privacy.showLocation"
                  checked={formData.privacySettings.showLocation}
                  onChange={handleChange}
                  className="rounded border-border text-primary focus:ring-ring"
                  disabled={isLoading}
                />
                <span className="ml-3">
                  <span className="text-sm font-medium text-foreground">
                    Show location
                  </span>
                  <p className="text-xs text-muted-foreground">
                    Display your location to help others find nearby tools
                  </p>
                </span>
              </label>

              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="privacy.allowMessages"
                  checked={formData.privacySettings.allowMessages}
                  onChange={handleChange}
                  className="rounded border-border text-primary focus:ring-ring"
                  disabled={isLoading}
                />
                <span className="ml-3">
                  <span className="text-sm font-medium text-foreground">
                    Allow messages
                  </span>
                  <p className="text-xs text-muted-foreground">
                    Let other users send you messages about tools
                  </p>
                </span>
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isLoading}
              className="bg-primary text-primary-foreground px-6 py-2 rounded-md hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
