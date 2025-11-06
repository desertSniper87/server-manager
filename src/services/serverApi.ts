import api from './api'

export interface Server {
  id: number
  name: string
  hostname?: string
  ipAddress?: string
  operatingSystem?: string
  serverType: 'physical' | 'virtual' | 'container'
  stack: 'prod' | 'staging' | 'test'
  description?: string
  status: 'active' | 'inactive' | 'maintenance'
  createdAt: string
  updatedAt: string
}

export interface CreateServerRequest {
  name: string
  hostname?: string
  ipAddress?: string
  operatingSystem?: string
  serverType: 'physical' | 'virtual' | 'container'
  stack: 'prod' | 'staging' | 'test'
  description?: string
  status?: 'active' | 'inactive' | 'maintenance'
}

export interface UpdateServerRequest extends Partial<CreateServerRequest> {}

export interface ServerListParams {
  search?: string
  stack?: 'prod' | 'staging' | 'test'
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export const serverApi = {
  // Get all servers with optional filtering and sorting
  getServers: async (params?: ServerListParams): Promise<Server[]> => {
    const response = await api.get('/servers', { params })
    return response.data
  },

  // Get server by ID
  getServer: async (id: number): Promise<Server> => {
    const response = await api.get(`/servers/${id}`)
    return response.data
  },

  // Create new server
  createServer: async (server: CreateServerRequest): Promise<Server> => {
    const response = await api.post('/servers', server)
    return response.data
  },

  // Update existing server
  updateServer: async (id: number, server: UpdateServerRequest): Promise<Server> => {
    const response = await api.put(`/servers/${id}`, server)
    return response.data
  },

  // Delete server
  deleteServer: async (id: number): Promise<void> => {
    await api.delete(`/servers/${id}`)
  },
}