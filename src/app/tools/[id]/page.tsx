'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import Image from 'next/image'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import BorrowRequestModal from '@/components/messaging/BorrowRequestModal'
import type { Tool } from '@/app/types'

import {
  ArrowLeft,
  Calendar,
  MapPin,
  MessageCircle,
  Edit,
  Trash2,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
} from 'lucide-react'

export default function ToolDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session } = useSession()

  const [tool, setTool] = useState<Tool | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [showBorrowModal, setShowBorrowModal] = useState(false)
  const [imageError, setImageError] = useState(false)

  const toolId = params?.id as string

  useEffect(() => {
    const fetchTool = async () => {
      try {
        const response = await fetch(`/api/tools/${toolId}`)
        if (response.ok) {
          const data = await response.json()
          setTool(data.tool)
        } else if (response.status === 404) {
          setError('Tool not found')
        } else {
          setError('Failed to load tool')
        }
      } catch (error) {
        console.error('Error fetching tool:', error)
        setError('Failed to load tool')
      } finally {
        setLoading(false)
      }
    }

    if (toolId) {
      fetchTool()
    }
  }, [toolId])

  const handleBorrow = () => {
    if (!session) {
      router.push(
        '/auth/signin?callbackUrl=' + encodeURIComponent(window.location.href)
      )
      return
    }
    setShowBorrowModal(true)
  }

  const handleContact = () => {
    if (!session) {
      router.push(
        '/auth/signin?callbackUrl=' + encodeURIComponent(window.location.href)
      )
      return
    }
    // TODO: Implement messaging functionality
    console.log('Contact owner:', tool?.owner.id)
  }
  const handleToggleAvailability = async () => {
    if (!tool) return
    try {
      const res = await fetch(`/api/tools/${tool.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isAvailable: !tool.isAvailable }),
      })
      if (res.ok) {
        const data = await res.json()
        setTool(data.tool)
      }
    } catch (e) {
      console.error('Failed to toggle availability', e)
    }
  }

  const handleDeleteTool = async () => {
    if (!confirm('Delete this tool? This cannot be undone.')) return
    try {
      const res = await fetch(`/api/tools/${tool?.id}`, { method: 'DELETE' })
      const data = await res.json()
      if (res.ok) {
        router.push('/my-tools')
      } else {
        alert(data.error || 'Failed to delete tool')
      }
    } catch (e) {
      console.error('Failed to delete tool', e)
      alert('Network error while deleting tool')
    }
  }

  const isOwner = session?.user?.id === tool?.owner.id

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading tool...</span>
        </div>
      </div>
    )
  }

  if (error || !tool) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <AlertTriangle className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-2xl font-semibold mb-2">Tool Not Found</h2>
          <p className="text-muted-foreground mb-4">
            {error || 'The tool you are looking for does not exist.'}
          </p>
          <Button onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  const ownerInitials = tool.owner.name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
  const primaryImage = tool.images?.[currentImageIndex]

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Back Button */}
      <Button variant="ghost" className="mb-6" onClick={() => router.back()}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Browse
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Image Gallery */}
        <div className="space-y-4">
          <div className="relative aspect-square rounded-lg overflow-hidden bg-muted">
            {primaryImage && !imageError ? (
              <Image
                src={primaryImage}
                alt={tool.name}
                fill
                className="object-cover"
                priority
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-muted">
                <span className="text-muted-foreground">
                  No Image Available
                </span>
              </div>
            )}

            {/* Status Badge */}
            <div className="absolute top-4 left-4">
              <Badge
                variant={tool.isAvailable ? 'default' : 'secondary'}
                className="flex items-center space-x-1"
              >
                {tool.isAvailable ? (
                  <CheckCircle className="h-3 w-3" />
                ) : (
                  <XCircle className="h-3 w-3" />
                )}
                <span>{tool.isAvailable ? 'Available' : 'Unavailable'}</span>
              </Badge>
            </div>
          </div>

          {/* Thumbnail Gallery */}
          {tool.images.length > 1 && (
            <div className="flex space-x-2 overflow-x-auto">
              {tool.images.map((image, index) => (
                <button
                  key={index}
                  className={`relative w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 border-2 ${
                    index === currentImageIndex
                      ? 'border-primary'
                      : 'border-transparent'
                  }`}
                  onClick={() => {
                    setImageError(false)
                    setCurrentImageIndex(index)
                  }}
                >
                  <Image
                    src={image}
                    alt={`${tool.name} ${index + 1}`}
                    fill
                    className="object-cover"
                    onError={() => setImageError(true)}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tool Details */}
        <div className="space-y-6">
          {/* Header */}
          <div>
            <div className="flex items-start justify-between mb-2">
              <h1 className="text-3xl font-bold">{tool.name}</h1>
              {isOwner && (
                <div className="flex space-x-2">
                  <Link href={`/tools/${tool.id}/edit`}>
                    <Button size="sm" variant="outline">
                      <Edit className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant={tool.isAvailable ? 'secondary' : 'default'}
                    onClick={handleToggleAvailability}
                  >
                    {tool.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleDeleteTool}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete
                  </Button>
                </div>
              )}
            </div>

            <Badge variant="outline" className="mb-4">
              {tool.category.name}
            </Badge>

            <p className="text-muted-foreground leading-relaxed">
              {tool.description}
            </p>
          </div>

          {/* Tags */}
          {tool.tags.length > 0 && (
            <div>
              <h3 className="font-semibold mb-2">Tags</h3>
              <div className="flex flex-wrap gap-2">
                {tool.tags.map((tag, index) => (
                  <Badge key={index} variant="secondary">
                    #{tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {!isOwner && (
            <div className="flex space-x-3">
              <Button
                className="flex-1"
                onClick={handleBorrow}
                disabled={!tool.isAvailable}
              >
                {tool.isAvailable
                  ? 'Request to Borrow'
                  : 'Currently Unavailable'}
              </Button>
              <Button variant="outline" onClick={handleContact}>
                <MessageCircle className="h-4 w-4 mr-2" />
                Contact Owner
              </Button>
            </div>
          )}

          {/* Owner Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Tool Owner</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start space-x-4">
                <Avatar className="h-12 w-12">
                  <AvatarFallback>{ownerInitials}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h4 className="font-semibold">{tool.owner.name}</h4>
                  {tool.owner.bio && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {tool.owner.bio}
                    </p>
                  )}
                  <div className="flex items-center space-x-4 mt-2 text-sm text-muted-foreground">
                    {tool.owner.location && (
                      <div className="flex items-center space-x-1">
                        <MapPin className="h-3 w-3" />
                        <span>{tool.owner.location}</span>
                      </div>
                    )}
                    <div className="flex items-center space-x-1">
                      <Calendar className="h-3 w-3" />
                      <span>
                        Member since{' '}
                        {new Date(tool.owner.createdAt).getFullYear()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tool Stats */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold">
                    {tool._count?.borrowedTools || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Times Borrowed
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {tool._count?.reviews || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Reviews</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tool Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Tool Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Added</span>
                <span>{new Date(tool.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Last Updated</span>
                <span>{new Date(tool.updatedAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Category</span>
                <span>{tool.category.name}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Borrow Request Modal */}
      {tool && (
        <BorrowRequestModal
          isOpen={showBorrowModal}
          onClose={() => setShowBorrowModal(false)}
          toolId={tool.id}
          toolName={tool.name}
          toolOwnerName={tool.owner.name}
        />
      )}
    </div>
  )
}
