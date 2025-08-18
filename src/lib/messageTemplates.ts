export interface MessageTemplate {
  id: string
  category:
    | 'borrowing_request'
    | 'follow_up'
    | 'thank_you'
    | 'reminder'
    | 'general'
  title: string
  content: string
  variables: string[] // Variables that can be replaced like {toolName}, {ownerName}, etc.
}

export const messageTemplates: MessageTemplate[] = [
  // Borrowing Request Templates
  {
    id: 'borrow_polite',
    category: 'borrowing_request',
    title: 'Polite Borrowing Request',
    content:
      "Hi {ownerName}, I hope you're doing well! I'm interested in borrowing your {toolName} for a project I'm working on. Would it be possible to borrow it from {startDate} to {endDate}? I'll take great care of it and return it in the same condition. Thank you for considering my request!",
    variables: ['ownerName', 'toolName', 'startDate', 'endDate'],
  },
  {
    id: 'borrow_urgent',
    category: 'borrowing_request',
    title: 'Urgent Request',
    content:
      "Hello {ownerName}, I have an urgent need for a {toolName} and noticed you have one available. Would it be possible to borrow it from {startDate} to {endDate}? I understand this is short notice, but I would really appreciate your help. I'm happy to discuss any terms or conditions.",
    variables: ['ownerName', 'toolName', 'startDate', 'endDate'],
  },
  {
    id: 'borrow_detailed',
    category: 'borrowing_request',
    title: 'Detailed Request',
    content:
      "Hi {ownerName}, I'm reaching out about borrowing your {toolName}. I need it for {projectDescription} and would like to borrow it from {startDate} to {endDate}. I have experience using similar tools and will ensure it's properly maintained and returned on time. Please let me know if you have any questions or specific requirements.",
    variables: [
      'ownerName',
      'toolName',
      'projectDescription',
      'startDate',
      'endDate',
    ],
  },
  {
    id: 'borrow_neighbor',
    category: 'borrowing_request',
    title: 'Neighbor Request',
    content:
      "Hello {ownerName}, I'm your neighbor and saw that you have a {toolName} available for borrowing. I'm working on a home improvement project and would love to borrow it from {startDate} to {endDate}. Since we're neighbors, pickup and return would be very convenient. Thanks for being part of our sharing community!",
    variables: ['ownerName', 'toolName', 'startDate', 'endDate'],
  },

  // Follow-up Templates
  {
    id: 'follow_up_gentle',
    category: 'follow_up',
    title: 'Gentle Follow-up',
    content:
      'Hi {ownerName}, I wanted to follow up on my request to borrow your {toolName}. I understand you might be busy, so no pressure at all. Just wanted to check if you had a chance to consider my request. Thanks!',
    variables: ['ownerName', 'toolName'],
  },
  {
    id: 'follow_up_alternative',
    category: 'follow_up',
    title: 'Alternative Dates',
    content:
      "Hello {ownerName}, I wanted to follow up on my borrowing request for your {toolName}. If the original dates don't work, I'm flexible and can adjust my timeline. Please let me know what dates might work better for you.",
    variables: ['ownerName', 'toolName'],
  },

  // Thank You Templates
  {
    id: 'thank_you_approval',
    category: 'thank_you',
    title: 'Thank You for Approval',
    content:
      "Thank you so much for approving my request to borrow your {toolName}! I really appreciate your trust and generosity. I'll take excellent care of it and return it on time as promised. Looking forward to picking it up!",
    variables: ['toolName'],
  },
  {
    id: 'thank_you_return',
    category: 'thank_you',
    title: 'Thank You After Return',
    content:
      'Hi {ownerName}, I wanted to thank you again for letting me borrow your {toolName}. It was exactly what I needed for my project and saved me a lot of time and money. I really appreciate being part of this sharing community. The tool is back in its original condition as promised!',
    variables: ['ownerName', 'toolName'],
  },

  // Reminder Templates
  {
    id: 'reminder_pickup',
    category: 'reminder',
    title: 'Pickup Reminder',
    content:
      "Hi {ownerName}, just a friendly reminder that I'm planning to pick up your {toolName} {pickupTime}. Please let me know if this still works for you or if we need to adjust the timing. Thanks!",
    variables: ['ownerName', 'toolName', 'pickupTime'],
  },
  {
    id: 'reminder_return',
    category: 'reminder',
    title: 'Return Reminder',
    content:
      "Hi {ownerName}, I wanted to confirm that I'll be returning your {toolName} {returnTime} as planned. The tool worked perfectly for my project. Thank you again for sharing!",
    variables: ['ownerName', 'toolName', 'returnTime'],
  },

  // General Templates
  {
    id: 'general_question',
    category: 'general',
    title: 'General Question',
    content:
      'Hi {ownerName}, I have a quick question about your {toolName}. {question} Thanks for your time!',
    variables: ['ownerName', 'toolName', 'question'],
  },
  {
    id: 'general_compliment',
    category: 'general',
    title: 'Compliment Tool',
    content:
      "Hi {ownerName}, I just wanted to say that your {toolName} looks like it's in excellent condition! It's exactly what I need for my project. Thank you for sharing such well-maintained tools with the community.",
    variables: ['ownerName', 'toolName'],
  },
]

export const getTemplatesByCategory = (
  category: MessageTemplate['category']
) => {
  return messageTemplates.filter(template => template.category === category)
}

export const getTemplateById = (id: string) => {
  return messageTemplates.find(template => template.id === id)
}

export const replaceTemplateVariables = (
  template: string,
  variables: Record<string, string>
): string => {
  let result = template
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`{${key}}`, 'g')
    result = result.replace(regex, value)
  })
  return result
}

export const extractTemplateVariables = (template: string): string[] => {
  const matches = template.match(/{([^}]+)}/g)
  if (!matches) return []
  return matches.map(match => match.slice(1, -1)) // Remove { and }
}
