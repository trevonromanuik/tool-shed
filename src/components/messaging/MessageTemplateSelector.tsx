'use client'

import { useState } from 'react'
import {
  getTemplatesByCategory,
  replaceTemplateVariables,
  MessageTemplate,
} from '@/lib/messageTemplates'

interface MessageTemplateSelectorProps {
  onSelectTemplate: (content: string) => void
  onClose: () => void
  defaultVariables?: Record<string, string>
}

export default function MessageTemplateSelector({
  onSelectTemplate,
  onClose,
  defaultVariables = {},
}: MessageTemplateSelectorProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<MessageTemplate['category']>('borrowing_request')
  const [selectedTemplate, setSelectedTemplate] =
    useState<MessageTemplate | null>(null)
  const [variables, setVariables] =
    useState<Record<string, string>>(defaultVariables)

  const categories = [
    { id: 'borrowing_request', label: 'Borrowing Requests', icon: '📋' },
    { id: 'follow_up', label: 'Follow-ups', icon: '🔄' },
    { id: 'thank_you', label: 'Thank You', icon: '🙏' },
    { id: 'reminder', label: 'Reminders', icon: '⏰' },
    { id: 'general', label: 'General', icon: '💬' },
  ] as const

  const templates = getTemplatesByCategory(selectedCategory)

  const handleTemplateSelect = (template: MessageTemplate) => {
    setSelectedTemplate(template)

    // Initialize variables with defaults
    const newVariables = { ...defaultVariables }
    template.variables.forEach(variable => {
      if (!newVariables[variable]) {
        newVariables[variable] = ''
      }
    })
    setVariables(newVariables)
  }

  const handleVariableChange = (variable: string, value: string) => {
    setVariables(prev => ({
      ...prev,
      [variable]: value,
    }))
  }

  const handleUseTemplate = () => {
    if (!selectedTemplate) return

    const content = replaceTemplateVariables(
      selectedTemplate.content,
      variables
    )
    onSelectTemplate(content)
    onClose()
  }

  const getPreview = () => {
    if (!selectedTemplate) return ''
    return replaceTemplateVariables(selectedTemplate.content, variables)
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">
              Message Templates
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500 rounded-full p-1"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <div className="flex h-[600px]">
            {/* Categories Sidebar */}
            <div className="w-1/4 border-r border-gray-200 overflow-y-auto">
              <div className="p-4">
                <h3 className="text-sm font-medium text-gray-700 mb-3">
                  Categories
                </h3>
                <div className="space-y-1">
                  {categories.map(category => (
                    <button
                      key={category.id}
                      onClick={() => {
                        setSelectedCategory(category.id)
                        setSelectedTemplate(null)
                      }}
                      className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                        selectedCategory === category.id
                          ? 'bg-blue-100 text-blue-900'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <span className="mr-2">{category.icon}</span>
                      {category.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Templates List */}
            <div className="w-1/3 border-r border-gray-200 overflow-y-auto">
              <div className="p-4">
                <h3 className="text-sm font-medium text-gray-700 mb-3">
                  Templates
                </h3>
                <div className="space-y-2">
                  {templates.map(template => (
                    <button
                      key={template.id}
                      onClick={() => handleTemplateSelect(template)}
                      className={`w-full text-left p-3 rounded-md border transition-colors ${
                        selectedTemplate?.id === template.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="font-medium text-sm text-gray-900 mb-1">
                        {template.title}
                      </div>
                      <div className="text-xs text-gray-500 line-clamp-2">
                        {template.content.substring(0, 100)}...
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Template Editor */}
            <div className="flex-1 flex flex-col">
              {selectedTemplate ? (
                <>
                  <div className="p-4 border-b border-gray-200">
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {selectedTemplate.title}
                    </h3>

                    {/* Variables */}
                    {selectedTemplate.variables.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-sm font-medium text-gray-700">
                          Fill in the details:
                        </h4>
                        <div className="grid grid-cols-1 gap-3">
                          {selectedTemplate.variables.map(variable => (
                            <div key={variable}>
                              <label className="block text-xs font-medium text-gray-600 mb-1">
                                {variable
                                  .replace(/([A-Z])/g, ' $1')
                                  .replace(/^./, str => str.toUpperCase())}
                              </label>
                              <input
                                type="text"
                                value={variables[variable] || ''}
                                onChange={e =>
                                  handleVariableChange(variable, e.target.value)
                                }
                                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                                placeholder={`Enter ${variable}`}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Preview */}
                  <div className="flex-1 p-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      Preview:
                    </h4>
                    <div className="bg-gray-50 rounded-md p-3 text-sm text-gray-900 min-h-[200px] whitespace-pre-wrap">
                      {getPreview()}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="p-4 border-t border-gray-200">
                    <div className="flex justify-end space-x-3">
                      <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleUseTemplate}
                        disabled={selectedTemplate.variables.some(
                          v => !variables[v]
                        )}
                        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Use Template
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <svg
                      className="w-12 h-12 mx-auto mb-4 text-gray-300"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <p>Select a template to preview and customize</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
