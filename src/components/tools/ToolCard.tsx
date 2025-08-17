'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { 

  Star, 
  Calendar,
  Eye,
  Heart,
  Share2
} from 'lucide-react'

interface ToolOwner {
  id: string
  name: string
  email: string
}

interface ToolCategory {
  id: string
  name: string
}

interface Tool {
  id: string
  name: string
  description: string
  images: string[]
  tags: string[]
  isAvailable: boolean
  createdAt: string
  owner: ToolOwner
  category: ToolCategory
  _count?: {
    reviews: number
  }
}

interface ToolCardProps {
  tool: Tool
  variant?: 'default' | 'compact' | 'detailed'
  showOwner?: boolean
  showCategory?: boolean
  className?: string
}

export default function ToolCard({ 
  tool, 
  variant = 'default',
  showOwner = true,
  showCategory = true,
  className = ''
}: ToolCardProps) {
  const [imageError, setImageError] = useState(false)
  const [isLiked, setIsLiked] = useState(false)

  const primaryImage = tool.images?.[0] || '/images/tool-placeholder.jpg'
  const ownerInitials = tool.owner.name.split(' ').map(n => n[0]).join('').toUpperCase()

  const handleImageError = () => {
    setImageError(true)
  }

  const handleLike = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsLiked(!isLiked)
  }

  const handleShare = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (navigator.share) {
      navigator.share({
        title: tool.name,
        text: tool.description,
        url: `/tools/${tool.id}`
      })
    }
  }

  if (variant === 'compact') {
    return (
      <Link href={`/tools/${tool.id}`}>
        <Card className={`hover:shadow-md transition-shadow cursor-pointer ${className}`}>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                {!imageError ? (
                  <Image
                    src={primaryImage}
                    alt={tool.name}
                    fill
                    className="object-cover"
                    onError={handleImageError}
                  />
                ) : (
                  <div className="w-full h-full bg-muted flex items-center justify-center">
                    <span className="text-muted-foreground text-xs">No Image</span>
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm truncate">{tool.name}</h3>
                <p className="text-xs text-muted-foreground truncate">{tool.description}</p>
                <div className="flex items-center mt-1 space-x-2">
                  {showCategory && (
                    <Badge variant="secondary" className="text-xs">
                      {tool.category.name}
                    </Badge>
                  )}
                  <div className={`w-2 h-2 rounded-full ${tool.isAvailable ? 'bg-green-500' : 'bg-red-500'}`} />
                  <span className="text-xs text-muted-foreground">
                    {tool.isAvailable ? 'Available' : 'Unavailable'}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    )
  }

  return (
    <Link href={`/tools/${tool.id}`}>
      <Card className={`hover:shadow-lg transition-all duration-200 cursor-pointer group ${className}`}>
        <CardHeader className="p-0">
          <div className="relative aspect-[4/3] overflow-hidden rounded-t-lg">
            {!imageError ? (
              <Image
                src={primaryImage}
                alt={tool.name}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-200"
                onError={handleImageError}
              />
            ) : (
              <div className="w-full h-full bg-muted flex items-center justify-center">
                <span className="text-muted-foreground">No Image Available</span>
              </div>
            )}
            
            {/* Status Badge */}
            <div className="absolute top-3 left-3">
              <Badge 
                variant={tool.isAvailable ? "default" : "destructive"}
                className="text-xs"
              >
                {tool.isAvailable ? 'Available' : 'Unavailable'}
              </Badge>
            </div>

            {/* Action Buttons */}
            <div className="absolute top-3 right-3 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                size="sm"
                variant="secondary"
                className="h-8 w-8 p-0"
                onClick={handleLike}
              >
                <Heart className={`h-4 w-4 ${isLiked ? 'fill-red-500 text-red-500' : ''}`} />
              </Button>
              <Button
                size="sm"
                variant="secondary"
                className="h-8 w-8 p-0"
                onClick={handleShare}
              >
                <Share2 className="h-4 w-4" />
              </Button>
            </div>

            {/* Image Count */}
            {tool.images.length > 1 && (
              <div className="absolute bottom-3 right-3">
                <Badge variant="secondary" className="text-xs">
                  +{tool.images.length - 1} more
                </Badge>
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-4">
          <div className="space-y-3">
            {/* Title and Category */}
            <div>
              <h3 className="font-semibold text-lg line-clamp-1">{tool.name}</h3>
              {showCategory && (
                <Badge variant="outline" className="mt-1 text-xs">
                  {tool.category.name}
                </Badge>
              )}
            </div>

            {/* Description */}
            <p className="text-sm text-muted-foreground line-clamp-2">
              {tool.description}
            </p>

            {/* Tags */}
            {tool.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {tool.tags.slice(0, 3).map((tag, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
                {tool.tags.length > 3 && (
                  <Badge variant="secondary" className="text-xs">
                    +{tool.tags.length - 3}
                  </Badge>
                )}
              </div>
            )}

            {/* Owner Info */}
            {showOwner && (
              <div className="flex items-center space-x-2 pt-2 border-t">
                <Avatar className="h-6 w-6">
                  <AvatarFallback className="text-xs">
                    {ownerInitials}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm text-muted-foreground truncate">
                  {tool.owner.name}
                </span>
              </div>
            )}
          </div>
        </CardContent>

        <CardFooter className="p-4 pt-0">
          <div className="flex items-center justify-between w-full text-xs text-muted-foreground">
            <div className="flex items-center space-x-3">
              {tool._count?.reviews && (
                <div className="flex items-center space-x-1">
                  <Star className="h-3 w-3" />
                  <span>{tool._count.reviews} reviews</span>
                </div>
              )}
              <div className="flex items-center space-x-1">
                <Calendar className="h-3 w-3" />
                <span>{new Date(tool.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
            <Button size="sm" className="h-7">
              <Eye className="h-3 w-3 mr-1" />
              View
            </Button>
          </div>
        </CardFooter>
      </Card>
    </Link>
  )
}
