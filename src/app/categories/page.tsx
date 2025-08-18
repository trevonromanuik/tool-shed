'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Search,
  Wrench,
  Hammer,
  Leaf,
  Car,
  Ruler,
  Shield,
  Package,
  ArrowRight,
  Loader2,
} from 'lucide-react'
import type { Category } from '@/app/types'

// Category icons mapping
const categoryIcons: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  'Power Tools': Wrench,
  'Hand Tools': Hammer,
  'Garden Tools': Leaf,
  Automotive: Car,
  'Measuring & Testing': Ruler,
  'Safety Equipment': Shield,
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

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
      } finally {
        setLoading(false)
      }
    }

    fetchCategories()
  }, [])

  const filteredCategories = categories.filter(
    category =>
      category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      category.description.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const totalTools = categories.reduce(
    (sum, category) => sum + (category._count?.tools || 0),
    0
  )

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading categories...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">Tool Categories</h1>
        <p className="text-xl text-muted-foreground mb-6">
          Explore tools by category to find exactly what you need
        </p>
        <div className="flex items-center justify-center space-x-6 text-sm text-muted-foreground">
          <div className="flex items-center space-x-2">
            <Package className="h-4 w-4" />
            <span>{totalTools} total tools</span>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="outline">{categories.length} categories</Badge>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="max-w-md mx-auto mb-12">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search categories..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Categories Grid */}
      {filteredCategories.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCategories.map(category => {
            const IconComponent = categoryIcons[category.name] || Package
            const toolCount = category._count?.tools || 0

            return (
              <Link key={category.id} href={`/browse?category=${category.id}`}>
                <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer group h-full">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-primary/10 rounded-lg group-hover:bg-primary/20 transition-colors">
                          <IconComponent className="h-6 w-6 text-primary" />
                        </div>
                        <CardTitle className="text-lg">
                          {category.name}
                        </CardTitle>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-muted-foreground mb-4 line-clamp-2">
                      {category.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="text-xs">
                        {toolCount} {toolCount === 1 ? 'tool' : 'tools'}
                      </Badge>
                      {toolCount > 0 && (
                        <span className="text-xs text-muted-foreground">
                          Browse tools →
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-12">
          <Search className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">No categories found</h3>
          <p className="text-muted-foreground mb-4">
            Try adjusting your search terms or browse all categories.
          </p>
          <Button variant="outline" onClick={() => setSearchTerm('')}>
            Clear Search
          </Button>
        </div>
      )}

      {/* Popular Categories Section */}
      {searchTerm === '' && (
        <div className="mt-16">
          <h2 className="text-2xl font-bold mb-6 text-center">
            Popular Categories
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {categories
              .sort((a, b) => (b._count?.tools || 0) - (a._count?.tools || 0))
              .slice(0, 4)
              .map(category => {
                const IconComponent = categoryIcons[category.name] || Package
                const toolCount = category._count?.tools || 0

                return (
                  <Link
                    key={category.id}
                    href={`/browse?category=${category.id}`}
                  >
                    <Card className="hover:shadow-md transition-shadow cursor-pointer text-center p-6">
                      <div className="flex flex-col items-center space-y-3">
                        <div className="p-3 bg-primary/10 rounded-full">
                          <IconComponent className="h-8 w-8 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold">{category.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {toolCount} tools
                          </p>
                        </div>
                      </div>
                    </Card>
                  </Link>
                )
              })}
          </div>
        </div>
      )}

      {/* Call to Action */}
      <div className="mt-16 text-center">
        <Card className="max-w-2xl mx-auto">
          <CardContent className="pt-8 pb-8">
            <h3 className="text-xl font-semibold mb-2">
              Can&apos;t find what you&apos;re looking for?
            </h3>
            <p className="text-muted-foreground mb-6">
              Browse all available tools or post a request to let the community
              know what you need.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/browse">
                <Button className="w-full sm:w-auto">Browse All Tools</Button>
              </Link>
              <Link href="/requests/new">
                <Button variant="outline" className="w-full sm:w-auto">
                  Post a Request
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
