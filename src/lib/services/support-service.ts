export interface CreateTicketParams {
  userId: string
  userName: string
  userEmail: string
  userRole?: string
  subject: string
  category: string
  message: string
  priority?: string
}

export interface UpdateTicketParams {
  status?: string
  adminResponse?: string
  resolvedBy?: string
}

export interface SupportTicket {
  id: string
  userId: string
  userName: string
  userEmail: string
  userRole: string
  subject: string
  category: string
  message: string
  priority: string
  status: string
  adminResponse: string | null
  resolvedBy: string | null
  createdAt: string
  updatedAt: string
}

// In-memory support tickets store
const tickets: SupportTicket[] = [
  {
    id: 'tkt-1',
    userId: 'usr-cand-1',
    userName: 'Aarav Kumar',
    userEmail: 'aarav.kumar@example.com',
    userRole: 'candidate',
    subject: 'Audio delay during mock session',
    category: 'Technical Issue',
    message: 'I experienced around 2 seconds of audio delay during my speech-to-text practice.',
    priority: 'medium',
    status: 'open',
    adminResponse: null,
    resolvedBy: null,
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
]

export const SupportService = {
  createTicket: async (params: CreateTicketParams) => {
    if (!params.userId || !params.userEmail || !params.subject || !params.message) {
      throw new Error('Missing required fields: userId, userEmail, subject, and message are mandatory.')
    }

    const ticketId = 'tkt-' + Date.now() + '-' + Math.floor(1000 + Math.random() * 9000)
    const now = new Date().toISOString()

    const newTicket: SupportTicket = {
      id: ticketId,
      userId: params.userId,
      userName: params.userName || 'User',
      userEmail: params.userEmail,
      userRole: params.userRole || 'candidate',
      subject: params.subject,
      category: params.category || 'General Inquiry',
      message: params.message,
      priority: params.priority || 'medium',
      status: 'open',
      adminResponse: null,
      resolvedBy: null,
      createdAt: now,
      updatedAt: now,
    }

    tickets.unshift(newTicket)
    return newTicket
  },

  getTickets: async (filter?: { userId?: string; status?: string; category?: string }) => {
    return tickets.filter((t) => {
      if (filter?.userId && t.userId !== filter.userId) return false
      if (filter?.status && filter.status !== 'All' && t.status !== filter.status) return false
      if (filter?.category && filter.category !== 'All' && t.category !== filter.category) return false
      return true
    })
  },

  getTicketById: async (id: string) => {
    return tickets.find((t) => t.id === id) || null
  },

  updateTicket: async (id: string, params: UpdateTicketParams) => {
    const existing = tickets.find((t) => t.id === id)
    if (!existing) {
      throw new Error(`Support ticket ${id} not found`)
    }

    if (params.status) existing.status = params.status
    if (params.adminResponse !== undefined) existing.adminResponse = params.adminResponse
    if (params.resolvedBy !== undefined) existing.resolvedBy = params.resolvedBy
    existing.updatedAt = new Date().toISOString()

    return existing
  },
}
