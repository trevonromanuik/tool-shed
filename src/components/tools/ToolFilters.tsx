'use client'

import { useState, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { Search, Filter, X, MapPin, Tag } from 'lucide-react'
import type { Category, FilterState } from '@/app/types'

interface ToolFiltersProps {
  categories: Category[]
  filters: FilterState
  onFiltersChange: (filters: FilterState) => void
  popularTags?: string[]
  className?: string
}

export default function ToolFilters({
  categories,
  filters,
  onFiltersChange,
  popularTags = [],
  className = '',
}: ToolFiltersProps) {
  const [localFilters, setLocalFilters] = useState<FilterState>(filters)
  const [showAdvanced, setShowAdvanced] = useState(false)

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localFilters.search !== filters.search) {
        onFiltersChange(localFilters)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [localFilters.search, filters.search, onFiltersChange, localFilters])

  // Update other filters immediately
  useEffect(() => {
    if (
      localFilters.categoryId !== filters.categoryId ||
      localFilters.isAvailable !== filters.isAvailable ||
      localFilters.location !== filters.location ||
      JSON.stringify(localFilters.tags) !== JSON.stringify(filters.tags)
    ) {
      onFiltersChange(localFilters)
    }
  }, [
    localFilters.categoryId,
    localFilters.isAvailable,
    localFilters.location,
    localFilters.tags,
    filters.categoryId,
    filters.isAvailable,
    filters.location,
    filters.tags,
    onFiltersChange,
    localFilters,
  ])

  const handleSearchChange = (value: string) => {
    setLocalFilters(prev => ({ ...prev, search: value }))
  }

  const handleCategoryChange = (value: string) => {
    setLocalFilters(prev => ({
      ...prev,
      categoryId: value === 'all' ? '' : value,
    }))
  }

  const handleAvailabilityChange = (value: string) => {
    let isAvailable: boolean | null = null
    if (value === 'available') isAvailable = true
    if (value === 'unavailable') isAvailable = false

    setLocalFilters(prev => ({ ...prev, isAvailable }))
  }

  const handleLocationChange = (value: string) => {
    setLocalFilters(prev => ({ ...prev, location: value }))
  }

  const handleTagToggle = (tag: string) => {
    setLocalFilters(prev => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag],
    }))
  }

  const clearFilters = () => {
    const clearedFilters: FilterState = {
      search: '',
      categoryId: '',
      isAvailable: null,
      tags: [],
      location: '',
    }
    setLocalFilters(clearedFilters)
    onFiltersChange(clearedFilters)
  }

  const hasActiveFilters =
    filters.search ||
    filters.categoryId ||
    filters.isAvailable !== null ||
    filters.tags.length > 0 ||
    filters.location

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search tools..."
          value={localFilters.search}
          onChange={e => handleSearchChange(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Quick Filters */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Category Filter */}
        <Select
          value={localFilters.categoryId || 'all'}
          onValueChange={handleCategoryChange}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map(category => (
              <SelectItem key={category.id} value={category.id}>
                {category.name}
                {category._count?.tools && (
                  <span className="ml-1 text-muted-foreground">
                    ({category._count.tools})
                  </span>
                )}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Availability Filter */}
        <Select
          value={
            localFilters.isAvailable === true
              ? 'available'
              : localFilters.isAvailable === false
                ? 'unavailable'
                : 'all'
          }
          onValueChange={handleAvailabilityChange}
        >
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="available">Available</SelectItem>
            <SelectItem value="unavailable">Unavailable</SelectItem>
          </SelectContent>
        </Select>

        {/* Advanced Filters Toggle */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center space-x-1"
        >
          <Filter className="h-4 w-4" />
          <span>Filters</span>
          {hasActiveFilters && (
            <Badge
              variant="secondary"
              className="ml-1 h-5 w-5 p-0 flex items-center justify-center text-xs"
            >
              !
            </Badge>
          )}
        </Button>

        {/* Clear Filters */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="flex items-center space-x-1 text-muted-foreground"
          >
            <X className="h-4 w-4" />
            <span>Clear</span>
          </Button>
        )}
      </div>

      {/* Advanced Filters */}
      {showAdvanced && (
        <div className="border rounded-lg p-4 space-y-4 bg-muted/20">
          {/* Location Filter */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center space-x-1">
              <MapPin className="h-4 w-4" />
              <span>Location</span>
            </label>
            <Input
              placeholder="Enter city or area..."
              value={localFilters.location}
              onChange={e => handleLocationChange(e.target.value)}
            />
          </div>

          {/* Popular Tags */}
          {popularTags.length > 0 && (
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center space-x-1">
                <Tag className="h-4 w-4" />
                <span>Popular Tags</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {popularTags.map(tag => (
                  <Badge
                    key={tag}
                    variant={
                      localFilters.tags.includes(tag) ? 'default' : 'outline'
                    }
                    className="cursor-pointer hover:bg-primary/80"
                    onClick={() => handleTagToggle(tag)}
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Filters Display */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Active filters:</span>

          {filters.search && (
            <Badge variant="secondary" className="flex items-center space-x-1">
              <span>Search: &quot;{filters.search}&quot;</span>
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => handleSearchChange('')}
              />
            </Badge>
          )}

          {filters.categoryId && (
            <Badge variant="secondary" className="flex items-center space-x-1">
              <span>
                Category:{' '}
                {categories.find(c => c.id === filters.categoryId)?.name}
              </span>
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => handleCategoryChange('all')}
              />
            </Badge>
          )}

          {filters.isAvailable !== null && (
            <Badge variant="secondary" className="flex items-center space-x-1">
              <span>{filters.isAvailable ? 'Available' : 'Unavailable'}</span>
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => handleAvailabilityChange('all')}
              />
            </Badge>
          )}

          {filters.location && (
            <Badge variant="secondary" className="flex items-center space-x-1">
              <span>Location: {filters.location}</span>
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => handleLocationChange('')}
              />
            </Badge>
          )}

          {filters.tags.map(tag => (
            <Badge
              key={tag}
              variant="secondary"
              className="flex items-center space-x-1"
            >
              <span>#{tag}</span>
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => handleTagToggle(tag)}
              />
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
