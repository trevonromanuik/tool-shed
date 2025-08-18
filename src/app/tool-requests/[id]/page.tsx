'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import type { ToolRequest, Tool } from '@/app/types'

export default function ToolRequestDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  const requestId = params?.id as string

  const [requestData, setRequestData] = useState<ToolRequest | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Offer form state
  const [selectedToolId, setSelectedToolId] = useState<string>('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [ownerTools, setOwnerTools] = useState<Tool[]>([])

  useEffect(() => {
    const load = async () => {
      try {
        const [reqRes, toolsRes] = await Promise.all([
          fetch(`/api/tool-requests/${requestId}`),
          fetch(`/api/tools?ownerId=${session?.user?.id || ''}`),
        ])
        if (reqRes.ok) {
          const data = await reqRes.json()
          setRequestData(data.request)
        } else {
          const d = await reqRes.json()
          setError(d.error || 'Failed to load request')
        }
        if (toolsRes.ok) {
          const d = await toolsRes.json()
          setOwnerTools(d.tools)
        }
      } catch {
        setError('Network error')
      } finally {
        setLoading(false)
      }
    }
    if (requestId) load()
  }, [requestId, session?.user?.id])

  const isRequester =
    session?.user?.id && requestData?.requester?.id === session.user.id

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedToolId) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/tool-requests/${requestId}/responses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toolId: selectedToolId, message }),
      })
      const data = await res.json()
      if (res.ok) {
        // Refresh request
        const reqRes = await fetch(`/api/tool-requests/${requestId}`)
        const reqData = await reqRes.json()
        setRequestData(reqData.request)
        setSelectedToolId('')
        setMessage('')
      } else {
        alert(data.error || 'Failed to submit offer')
      }
    } catch {
      alert('Network error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading)
    return <div className="container mx-auto px-4 py-8">Loading…</div>
  if (error || !requestData)
    return (
      <div className="container mx-auto px-4 py-8 text-red-500">
        {error || 'Not found'}
      </div>
    )

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">{requestData.title}</h1>
        {isRequester && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => router.push(`/tool-requests/${requestId}/edit`)}
            >
              Edit
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                if (!confirm('Delete this request?')) return
                const res = await fetch(`/api/tool-requests/${requestId}`, {
                  method: 'DELETE',
                })
                if (res.ok) router.push('/tool-requests')
              }}
            >
              Delete
            </Button>
          </div>
        )}
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Request Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-muted-foreground">{requestData.description}</p>
          <div className="text-sm text-muted-foreground">
            Needed {new Date(requestData.neededFrom).toLocaleDateString()} -{' '}
            {new Date(requestData.neededUntil).toLocaleDateString()}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Responses */}
        <Card>
          <CardHeader>
            <CardTitle>Offers ({requestData.responses?.length || 0})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {requestData.responses?.length ? (
              requestData.responses.map(resp => (
                <div key={resp.id} className="border rounded p-3">
                  <div className="font-medium">{resp.tool.name}</div>
                  <div className="text-sm text-muted-foreground">
                    {resp.message}
                  </div>
                  <Link
                    className="text-sm underline mt-1 inline-block"
                    href={`/tools/${resp.tool.id}`}
                  >
                    View Tool
                  </Link>
                </div>
              ))
            ) : (
              <div className="text-muted-foreground">No offers yet.</div>
            )}
          </CardContent>
        </Card>

        {/* Offer Form for owners */}
        <Card>
          <CardHeader>
            <CardTitle>Offer one of your tools</CardTitle>
          </CardHeader>
          <CardContent>
            {session?.user?.id ? (
              <form onSubmit={handleSubmitOffer} className="space-y-4">
                <div>
                  <Label htmlFor="tool">Select your tool</Label>
                  <select
                    id="tool"
                    value={selectedToolId}
                    onChange={e => setSelectedToolId(e.target.value)}
                    className="w-full border rounded px-3 py-2"
                  >
                    <option value="">Choose a tool…</option>
                    {ownerTools.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    rows={3}
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={!selectedToolId || submitting}
                  >
                    {submitting ? 'Sending…' : 'Send Offer'}
                  </Button>
                </div>
              </form>
            ) : (
              <div>Please sign in to offer a tool.</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
