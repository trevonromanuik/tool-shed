'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export default function NewToolRequestPage() {
  const router = useRouter()
  const [categories, setCategories] = useState<{ id: string; name: string }[]>(
    []
  )
  const [loading, setLoading] = useState(true) // eslint-disable-line @typescript-eslint/no-unused-vars
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null) // eslint-disable-line @typescript-eslint/no-unused-vars

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState<string | undefined>(undefined)
  const [neededFrom, setNeededFrom] = useState('')
  const [neededUntil, setNeededUntil] = useState('')
  const [expiresAt, setExpiresAt] = useState('')

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/categories')
        const data = await res.json()
        if (res.ok) setCategories(data.categories)
        else setError(data.error || 'Failed to load categories')
      } catch {
        setError('Network error')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await fetch('/api/tool-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          categoryId,
          images: [],
          neededFrom,
          neededUntil,
          expiresAt,
        }),
      })
      const data = await res.json()
      if (res.ok) router.push(`/tool-requests/${data.request.id}`)
      else setError(data.error || 'Failed to create request')
    } catch {
      setError('Network error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <h1 className="text-3xl font-bold mb-6">Post a Tool Request</h1>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <Label htmlFor="title">Title *</Label>
          <Input
            id="title"
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="description">Description *</Label>
          <Textarea
            id="description"
            value={description}
            onChange={e => setDescription(e.target.value)}
            required
            rows={5}
          />
        </div>
        <div>
          <Label>Category</Label>
          <Select value={categoryId} onValueChange={v => setCategoryId(v)}>
            <SelectTrigger>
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="neededFrom">Needed From *</Label>
            <Input
              id="neededFrom"
              type="date"
              value={neededFrom}
              onChange={e => setNeededFrom(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="neededUntil">Needed Until *</Label>
            <Input
              id="neededUntil"
              type="date"
              value={neededUntil}
              onChange={e => setNeededUntil(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="expiresAt">Expires *</Label>
            <Input
              id="expiresAt"
              type="date"
              value={expiresAt}
              onChange={e => setExpiresAt(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Posting…' : 'Post Request'}
          </Button>
        </div>
      </form>
    </div>
  )
}
