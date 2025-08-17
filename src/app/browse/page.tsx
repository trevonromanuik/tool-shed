'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import ToolGrid from '@/components/tools/ToolGrid'
import ToolFilters from '@/components/tools/ToolFilters'
import { Button } from '@/components/ui/button'
import { Plus, Loader2 } from 'lucide-react'
import Link from 'next/link'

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

interface Category {
  id: string
  name: string
  _count?: {
    tools: number
  }
}

interface Pagination {
  page: number
  limit: number
  totalCount: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

interface FilterState {
  search: string
  categoryId: string
  isAvailable: boolean | null
  tags: string[]
  location: string
}

export default function BrowseToolsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const [tools, setTools] = useState<Tool[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  
  // Initialize filters from URL params
  const [filters, setFilters] = useState<FilterState>({
    search: searchParams?.get('search') || '',
    categoryId: searchParams?.get('category') || '',
    isAvailable: searchParams?.get('available') === 'true' ? true :
                 searchParams?.get('available') === 'false' ? false : null,
    tags: searchParams?.get('tags')?.split(',').filter(Boolean) || [],
    location: searchParams?.get('location') || '',
  })

  const [sortBy, setSortBy] = useState(searchParams?.get('sort') || 'newest')
  const [currentPage, setCurrentPage] = useState(parseInt(searchParams?.get('page') || '1'))

  // Popular tags (could be fetched from API)
  const popularTags = [
    'construction', 'woodworking', 'automotive', 'gardening', 
    'power-tools', 'hand-tools', 'professional', 'diy'
  ]

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch('/api/categories?includeCount=true')
        if (response.ok) {
          const data = await response.json()
          setCategories(data.categories)
        }
      } catch (error) {
        console.error('Error fetching categories:', error)
      }
    }

    fetchCategories()
  }, [])

  // Fetch tools when filters change
  useEffect(() => {
    const fetchTools = async () => {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        
        params.set('page', currentPage.toString())
        params.set('limit', '12')
        
        if (filters.search) params.set('search', filters.search)
        if (filters.categoryId) params.set('categoryId', filters.categoryId)
        if (filters.isAvailable !== null) params.set('available', filters.isAvailable.toString())
        if (filters.location) params.set('location', filters.location)
        if (sortBy) params.set('sort', sortBy)

        const response = await fetch(`/api/tools?${params.toString()}`)
        if (response.ok) {
          const data = await response.json()
          setTools(data.tools)
          setPagination(data.pagination)
        }
      } catch (error) {
        console.error('Error fetching tools:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchTools()
  }, [filters, sortBy, currentPage])

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams()
    
    if (filters.search) params.set('search', filters.search)
    if (filters.categoryId) params.set('category', filters.categoryId)
    if (filters.isAvailable !== null) params.set('available', filters.isAvailable.toString())
    if (filters.location) params.set('location', filters.location)
    if (filters.tags.length > 0) params.set('tags', filters.tags.join(','))
    if (sortBy !== 'newest') params.set('sort', sortBy)
    if (currentPage !== 1) params.set('page', currentPage.toString())

    const newUrl = params.toString() ? `/browse?${params.toString()}` : '/browse'
    router.replace(newUrl, { scroll: false })
  }, [filters, sortBy, currentPage, router])

  const handleFiltersChange = (newFilters: FilterState) => {
    setFilters(newFilters)
    setCurrentPage(1) // Reset to first page when filters change
  }

  const handleSortChange = (sort: string) => {
    setSortBy(sort)
    setCurrentPage(1) // Reset to first page when sort changes
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Browse Tools</h1>
          <p className="text-muted-foreground mt-2">
            Discover tools shared by your community
          </p>
        </div>
        <Link href="/tools/add">
          <Button className="flex items-center space-x-2">
            <Plus className="h-4 w-4" />
            <span>Add Tool</span>
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="mb-8">
        <ToolFilters
          categories={categories}
          filters={filters}
          onFiltersChange={handleFiltersChange}
          popularTags={popularTags}
        />
      </div>

      {/* Tools Grid */}
      <ToolGrid
        tools={tools}
        pagination={pagination || undefined}
        loading={loading}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onSortChange={handleSortChange}
        onPageChange={handlePageChange}
        showFilters={true}
      />

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading tools...</span>
        </div>
      )}
    </div>
  )
}
