import {
  messageTemplates,
  getTemplatesByCategory,
  getTemplateById,
  replaceTemplateVariables,
  extractTemplateVariables,
} from '../messageTemplates'

describe('messageTemplates', () => {
  describe('getTemplatesByCategory', () => {
    it('should return templates for borrowing_request category', () => {
      const templates = getTemplatesByCategory('borrowing_request')

      expect(templates.length).toBeGreaterThan(0)
      expect(templates.every(t => t.category === 'borrowing_request')).toBe(
        true
      )

      // Check that we have the expected templates
      const templateIds = templates.map(t => t.id)
      expect(templateIds).toContain('borrow_polite')
      expect(templateIds).toContain('borrow_urgent')
      expect(templateIds).toContain('borrow_detailed')
    })

    it('should return templates for follow_up category', () => {
      const templates = getTemplatesByCategory('follow_up')

      expect(templates.length).toBeGreaterThan(0)
      expect(templates.every(t => t.category === 'follow_up')).toBe(true)
    })

    it('should return empty array for non-existent category', () => {
      const templates = getTemplatesByCategory(
        'non_existent' as 'borrowing_request'
      )
      expect(templates).toEqual([])
    })
  })

  describe('getTemplateById', () => {
    it('should return template by id', () => {
      const template = getTemplateById('borrow_polite')

      expect(template).toBeDefined()
      expect(template?.id).toBe('borrow_polite')
      expect(template?.category).toBe('borrowing_request')
      expect(template?.title).toBe('Polite Borrowing Request')
    })

    it('should return undefined for non-existent id', () => {
      const template = getTemplateById('non_existent')
      expect(template).toBeUndefined()
    })
  })

  describe('replaceTemplateVariables', () => {
    it('should replace variables in template', () => {
      const template = 'Hi {ownerName}, I would like to borrow your {toolName}.'
      const variables = {
        ownerName: 'John',
        toolName: 'Drill',
      }

      const result = replaceTemplateVariables(template, variables)
      expect(result).toBe('Hi John, I would like to borrow your Drill.')
    })

    it('should handle multiple occurrences of same variable', () => {
      const template = '{name} said {name} likes {name}'
      const variables = { name: 'Alice' }

      const result = replaceTemplateVariables(template, variables)
      expect(result).toBe('Alice said Alice likes Alice')
    })

    it('should leave unreplaced variables as is', () => {
      const template = 'Hi {ownerName}, I need {toolName} for {project}.'
      const variables = {
        ownerName: 'John',
        toolName: 'Drill',
      }

      const result = replaceTemplateVariables(template, variables)
      expect(result).toBe('Hi John, I need Drill for {project}.')
    })

    it('should handle empty variables object', () => {
      const template = 'Hi {ownerName}, I would like to borrow your {toolName}.'
      const variables = {}

      const result = replaceTemplateVariables(template, variables)
      expect(result).toBe(template) // Should remain unchanged
    })
  })

  describe('extractTemplateVariables', () => {
    it('should extract variables from template', () => {
      const template =
        'Hi {ownerName}, I would like to borrow your {toolName} from {startDate} to {endDate}.'

      const variables = extractTemplateVariables(template)
      expect(variables).toEqual([
        'ownerName',
        'toolName',
        'startDate',
        'endDate',
      ])
    })

    it('should handle duplicate variables', () => {
      const template = '{name} said {name} likes {toolName}'

      const variables = extractTemplateVariables(template)
      expect(variables).toEqual(['name', 'name', 'toolName'])
    })

    it('should return empty array for template with no variables', () => {
      const template = 'This is a plain text message.'

      const variables = extractTemplateVariables(template)
      expect(variables).toEqual([])
    })

    it('should handle malformed variables', () => {
      const template = 'Hi {ownerName, I would like {toolName}.'

      const variables = extractTemplateVariables(template)
      // The regex will match the malformed variable as well
      expect(variables).toEqual(['ownerName, I would like {toolName'])
    })
  })

  describe('template structure validation', () => {
    it('should have all required properties for each template', () => {
      messageTemplates.forEach(template => {
        expect(template).toHaveProperty('id')
        expect(template).toHaveProperty('category')
        expect(template).toHaveProperty('title')
        expect(template).toHaveProperty('content')
        expect(template).toHaveProperty('variables')

        expect(typeof template.id).toBe('string')
        expect(typeof template.category).toBe('string')
        expect(typeof template.title).toBe('string')
        expect(typeof template.content).toBe('string')
        expect(Array.isArray(template.variables)).toBe(true)
      })
    })

    it('should have unique template ids', () => {
      const ids = messageTemplates.map(t => t.id)
      const uniqueIds = new Set(ids)
      expect(uniqueIds.size).toBe(ids.length)
    })

    it('should have variables that match content placeholders', () => {
      messageTemplates.forEach(template => {
        const extractedVars = extractTemplateVariables(template.content)
        const uniqueExtractedVars = [...new Set(extractedVars)]

        // All variables in the template should be in the variables array
        uniqueExtractedVars.forEach(variable => {
          expect(template.variables).toContain(variable)
        })
      })
    })

    it('should have valid category values', () => {
      const validCategories = [
        'borrowing_request',
        'follow_up',
        'thank_you',
        'reminder',
        'general',
      ]

      messageTemplates.forEach(template => {
        expect(validCategories).toContain(template.category)
      })
    })
  })

  describe('specific template content validation', () => {
    it('should have polite borrowing request template with correct variables', () => {
      const template = getTemplateById('borrow_polite')

      expect(template).toBeDefined()
      expect(template?.variables).toContain('ownerName')
      expect(template?.variables).toContain('toolName')
      expect(template?.variables).toContain('startDate')
      expect(template?.variables).toContain('endDate')
      expect(template?.content).toContain('{ownerName}')
      expect(template?.content).toContain('{toolName}')
    })

    it('should have thank you template with correct variables', () => {
      const template = getTemplateById('thank_you_approval')

      expect(template).toBeDefined()
      expect(template?.variables).toContain('toolName')
      expect(template?.content).toContain('{toolName}')
    })
  })
})
