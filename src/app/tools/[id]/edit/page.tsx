'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { X, Plus, Loader2, Trash2 } from 'lucide-react'

interface Category {
  id: string
  name: string
  description: string
}

interface FormData {
  name: string
  description: string
  categoryId: string
  images: string[]
  tags: string[]
  isAvailable: boolean
}

export default function EditToolPage() {
  const params = useParams()
  const router = useRouter()
  const { status, data: session } = useSession()
  const toolId = params?.id as string

  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  const [formData, setFormData] = useState<FormData | null>(null)
  const [newTag, setNewTag] = useState('')
  const [imageUrl, setImageUrl] = useState('')

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const [toolRes, catRes] = await Promise.all([
          fetch(`/api/tools/${toolId}`),
          fetch('/api/categories'),
        ])
        if (catRes.ok) {
          const catData = await catRes.json()
          setCategories(catData.categories)
        }
        if (toolRes.ok) {
          const { tool } = await toolRes.json()
          // Gate: only owner can access
          if (tool.owner.id !== session?.user?.id) {
            router.push(`/tools/${toolId}`)
            return
          }
          setFormData({
            name: tool.name,
            description: tool.description,
            categoryId: tool.category.id,
            images: tool.images || [],
            tags: tool.tags || [],
            isAvailable: tool.isAvailable,
          })
        }
      } catch (e) {
        console.error('Failed to load tool for edit', e)
      } finally {
        setLoading(false)
      }
    }
    if (toolId) fetchInitial()
  }, [toolId, router, session?.user?.id])

  const handleInputChange = (
    field: keyof FormData,
    value: string | boolean
  ) => {
    setFormData(prev => (prev ? { ...prev, [field]: value } : prev))
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }))
  }

  const handleAddImage = () => {
    if (
      formData &&
      imageUrl.trim() &&
      !formData.images.includes(imageUrl.trim())
    ) {
      setFormData(
        prev => prev && { ...prev, images: [...prev.images, imageUrl.trim()] }
      )
      setImageUrl('')
    }
  }

  const handleRemoveImage = (index: number) => {
    setFormData(
      prev =>
        prev && { ...prev, images: prev.images.filter((_, i) => i !== index) }
    )
  }

  const handleAddTag = () => {
    const tag = newTag.trim().toLowerCase()
    if (formData && tag && !formData.tags.includes(tag)) {
      setFormData(prev => prev && { ...prev, tags: [...prev.tags, tag] })
      setNewTag('')
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(
      prev =>
        prev && { ...prev, tags: prev.tags.filter(t => t !== tagToRemove) }
    )
  }

  const validateForm = (): boolean => {
    if (!formData) return false
    const newErrors: Record<string, string> = {}
    if (!formData.name.trim()) newErrors.name = 'Tool name is required'
    if (!formData.description.trim())
      newErrors.description = 'Description is required'
    if (!formData.categoryId) newErrors.categoryId = 'Please select a category'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm() || !formData) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/tools/${toolId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (res.ok) {
        router.push(`/tools/${toolId}`)
      } else {
        if (data.details) {
          const serverErrors: Record<string, string> = {}
          data.details.forEach((err: { path: string[]; message: string }) => {
            serverErrors[err.path[0]] = err.message
          })
          setErrors(serverErrors)
        } else {
          setErrors({ name: data.error || 'Failed to update tool' })
        }
      }
    } catch (e) {
      console.error('Failed to update tool', e)
      setErrors({ name: 'Network error. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Delete this tool? This cannot be undone.')) return
    try {
      const res = await fetch(`/api/tools/${toolId}`, { method: 'DELETE' })
      const data = await res.json()
      if (res.ok) {
        router.push('/my-tools')
      } else {
        alert(data.error || 'Failed to delete tool')
      }
    } catch (e) {
      console.error('Delete failed', e)
      alert('Network error while deleting tool')
    }
  }

  if (status === 'loading' || loading || !formData) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading tool...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Edit Tool</h1>
            <p className="text-muted-foreground mt-1">
              Update your tool details
            </p>
          </div>
          <Button variant="outline" onClick={handleDelete}>
            <Trash2 className="h-4 w-4 mr-2" /> Delete Tool
          </Button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Tool Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={e => handleInputChange('name', e.target.value)}
                  className={errors.name ? 'border-red-500' : ''}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select
                  value={formData.categoryId}
                  onValueChange={v => handleInputChange('categoryId', v)}
                >
                  <SelectTrigger
                    className={errors.categoryId ? 'border-red-500' : ''}
                  >
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(c => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  rows={4}
                  value={formData.description}
                  onChange={e =>
                    handleInputChange('description', e.target.value)
                  }
                  className={errors.description ? 'border-red-500' : ''}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Images</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex space-x-2">
                <Input
                  value={imageUrl}
                  onChange={e => setImageUrl(e.target.value)}
                  placeholder="Enter image URL"
                  className="flex-1"
                />
                <Button
                  type="button"
                  onClick={handleAddImage}
                  disabled={!imageUrl.trim()}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {formData.images.length > 0 && (
                <div className="space-y-2">
                  {formData.images.map((image, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 border rounded"
                    >
                      <span className="text-sm truncate flex-1 mr-2">
                        {image}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveImage(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tags</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex space-x-2">
                <Input
                  value={newTag}
                  onChange={e => setNewTag(e.target.value)}
                  placeholder="Add a tag"
                  className="flex-1"
                />
                <Button
                  type="button"
                  onClick={handleAddTag}
                  disabled={!newTag.trim()}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map(tag => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="flex items-center space-x-1"
                    >
                      <span>#{tag}</span>
                      <X
                        className="h-3 w-3 cursor-pointer"
                        onClick={() => handleRemoveTag(tag)}
                      />
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Availability</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="available"
                  checked={formData.isAvailable}
                  onCheckedChange={checked =>
                    handleInputChange('isAvailable', checked as boolean)
                  }
                />
                <Label htmlFor="available">Tool is currently available</Label>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="min-w-[120px]"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
