'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ToolCard from '@/components/tools/ToolCard'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Plus,
  Loader2,
  Package,
  Eye,
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Calendar,
  User,
} from 'lucide-react'
import type { Tool, BorrowedTool } from '@/app/types'

export default function MyToolsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [myTools, setMyTools] = useState<Tool[]>([])
  const [borrowedTools, setBorrowedTools] = useState<BorrowedTool[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('my-tools')
  const [sortBy, setSortBy] = useState('newest')

  // Redirect if not authenticated
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin?callbackUrl=' + encodeURIComponent('/my-tools'))
    }
  }, [status, router])

  // Fetch user's tools
  useEffect(() => {
    const fetchMyTools = async () => {
      if (!session?.user?.id) return

      try {
        const response = await fetch(
          `/api/tools?ownerId=${session.user.id}&limit=50`
        )
        if (response.ok) {
          const data = await response.json()
          setMyTools(data.tools)
        }
      } catch (error) {
        console.error('Error fetching my tools:', error)
      }
    }

    const fetchBorrowedTools = async () => {
      if (!session?.user?.id) return

      try {
        // This would need to be implemented in the API
        // const response = await fetch(`/api/borrowed-tools?borrowerId=${session.user.id}`)
        // For now, we'll use empty array
        setBorrowedTools([])
      } catch (error) {
        console.error('Error fetching borrowed tools:', error)
      }
    }

    if (session?.user?.id) {
      Promise.all([fetchMyTools(), fetchBorrowedTools()]).finally(() => {
        setLoading(false)
      })
    }
  }, [session?.user?.id])

  const handleToggleAvailability = async (
    toolId: string,
    isAvailable: boolean
  ) => {
    try {
      const response = await fetch(`/api/tools/${toolId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isAvailable: !isAvailable }),
      })

      if (response.ok) {
        setMyTools(prev =>
          prev.map(tool =>
            tool.id === toolId ? { ...tool, isAvailable: !isAvailable } : tool
          )
        )
      }
    } catch (error) {
      console.error('Error updating tool availability:', error)
    }
  }

  const handleDeleteTool = async (toolId: string) => {
    if (
      !confirm(
        'Are you sure you want to delete this tool? This action cannot be undone.'
      )
    ) {
      return
    }

    try {
      const response = await fetch(`/api/tools/${toolId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setMyTools(prev => prev.filter(tool => tool.id !== toolId))
      }
    } catch (error) {
      console.error('Error deleting tool:', error)
    }
  }

  const sortedTools = [...myTools].sort((a, b) => {
    switch (sortBy) {
      case 'newest':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      case 'oldest':
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      case 'name-asc':
        return a.name.localeCompare(b.name)
      case 'name-desc':
        return b.name.localeCompare(a.name)
      case 'available':
        return b.isAvailable ? 1 : -1
      default:
        return 0
    }
  })

  const availableCount = myTools.filter(tool => tool.isAvailable).length
  const unavailableCount = myTools.filter(tool => !tool.isAvailable).length
  const totalBorrows = myTools.reduce(
    (sum, tool) => sum + (tool._count?.borrowedTools || 0),
    0
  )

  if (status === 'loading' || loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading your tools...</span>
        </div>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return null // Will redirect
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">My Tools</h1>
          <p className="text-muted-foreground mt-2">
            Manage your shared tools and track borrowing activity
          </p>
        </div>
        <Link href="/tools/add">
          <Button className="flex items-center space-x-2">
            <Plus className="h-4 w-4" />
            <span>Add Tool</span>
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <Package className="h-8 w-8 text-blue-500" />
              <div>
                <div className="text-2xl font-bold">{myTools.length}</div>
                <div className="text-sm text-muted-foreground">Total Tools</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <ToggleRight className="h-8 w-8 text-green-500" />
              <div>
                <div className="text-2xl font-bold">{availableCount}</div>
                <div className="text-sm text-muted-foreground">Available</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <ToggleLeft className="h-8 w-8 text-orange-500" />
              <div>
                <div className="text-2xl font-bold">{unavailableCount}</div>
                <div className="text-sm text-muted-foreground">Unavailable</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <User className="h-8 w-8 text-purple-500" />
              <div>
                <div className="text-2xl font-bold">{totalBorrows}</div>
                <div className="text-sm text-muted-foreground">
                  Total Borrows
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-6"
      >
        <TabsList>
          <TabsTrigger value="my-tools">
            My Tools ({myTools.length})
          </TabsTrigger>
          <TabsTrigger value="borrowed">
            Borrowed ({borrowedTools.length})
          </TabsTrigger>
        </TabsList>

        {/* My Tools Tab */}
        <TabsContent value="my-tools" className="space-y-6">
          {myTools.length > 0 ? (
            <>
              {/* Controls */}
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  Showing {myTools.length} tools
                </div>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest First</SelectItem>
                    <SelectItem value="oldest">Oldest First</SelectItem>
                    <SelectItem value="name-asc">Name A-Z</SelectItem>
                    <SelectItem value="name-desc">Name Z-A</SelectItem>
                    <SelectItem value="available">Available First</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Tools Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {sortedTools.map(tool => (
                  <div key={tool.id} className="relative">
                    <ToolCard
                      tool={tool}
                      showOwner={false}
                      className="h-full"
                    />

                    {/* Tool Actions Overlay */}
                    <div className="absolute top-2 right-2 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link href={`/tools/${tool.id}`}>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-8 w-8 p-0"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Link href={`/tools/${tool.id}/edit`}>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-8 w-8 p-0"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-8 w-8 p-0"
                        onClick={() =>
                          handleToggleAvailability(tool.id, tool.isAvailable)
                        }
                      >
                        {tool.isAvailable ? (
                          <ToggleRight className="h-4 w-4 text-green-500" />
                        ) : (
                          <ToggleLeft className="h-4 w-4 text-orange-500" />
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-8 w-8 p-0 text-red-500 hover:text-red-600"
                        onClick={() => handleDeleteTool(tool.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <Package className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No tools yet</h3>
              <p className="text-muted-foreground mb-4">
                Start sharing by adding your first tool to the community.
              </p>
              <Link href="/tools/add">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Tool
                </Button>
              </Link>
            </div>
          )}
        </TabsContent>

        {/* Borrowed Tools Tab */}
        <TabsContent value="borrowed" className="space-y-6">
          {borrowedTools.length > 0 ? (
            <div className="space-y-4">
              {borrowedTools.map(borrowedTool => (
                <Card key={borrowedTool.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-16 h-16 bg-muted rounded-lg" />
                        <div>
                          <h4 className="font-semibold">
                            {borrowedTool.tool?.name}
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            Borrowed from {borrowedTool.borrower.name}
                          </p>
                          <div className="flex items-center space-x-4 mt-1 text-xs text-muted-foreground">
                            <span>
                              Borrowed:{' '}
                              {new Date(
                                borrowedTool.borrowedAt
                              ).toLocaleDateString()}
                            </span>
                            <span>
                              Return by:{' '}
                              {new Date(
                                borrowedTool.expectedReturnAt
                              ).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge
                          variant={
                            borrowedTool.status === 'BORROWED'
                              ? 'default'
                              : 'secondary'
                          }
                        >
                          {borrowedTool.status}
                        </Badge>
                        <Link href={`/tools/${borrowedTool.tool?.id}`}>
                          <Button size="sm" variant="outline">
                            View Tool
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Calendar className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No borrowed tools</h3>
              <p className="text-muted-foreground mb-4">
                Tools you borrow from others will appear here.
              </p>
              <Link href="/browse">
                <Button variant="outline">Browse Available Tools</Button>
              </Link>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
