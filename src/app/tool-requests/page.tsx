'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ToolRequest } from '@/app/types'

export default function ToolRequestsPage() {
  const [requests, setRequests] = useState<ToolRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const searchParams = useSearchParams()

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const res = await fetch('/api/tool-requests')
        const data = await res.json()
        if (res.ok) setRequests(data.requests)
        else setError(data.error || 'Failed to load requests')
      } catch {
        setError('Network error')
      } finally {
        setLoading(false)
      }
    }
    fetchRequests()
  }, [searchParams])

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Tool Requests</h1>
        <Link href="/tool-requests/new">
          <Button>Post a Request</Button>
        </Link>
      </div>

      {loading ? (
        <div>Loading requests...</div>
      ) : error ? (
        <div className="text-red-500">{error}</div>
      ) : requests.length === 0 ? (
        <div className="text-muted-foreground">No requests yet.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {requests.map(req => (
            <Card key={req.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <Link
                    href={`/tool-requests/${req.id}`}
                    className="hover:underline"
                  >
                    {req.title}
                  </Link>
                  <Badge variant="outline">{req.status}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-3">
                  {req.description}
                </p>
                <div className="mt-3 text-xs text-muted-foreground">
                  Needed {new Date(req.neededFrom).toLocaleDateString()} -{' '}
                  {new Date(req.neededUntil).toLocaleDateString()}
                </div>
                <div className="mt-3 text-xs">
                  Responses: {req._count?.responses ?? 0}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
