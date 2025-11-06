import api from './api'

export interface Connection {
  id: number
  sourceServerId: number
  targetServerId: number
  connectionType: 'network' | 'dependency' | 'data_flow'
  port?: number
  protocol?: 'tcp' | 'udp' | 'http' | 'https'
  description?: string
  createdAt: string
}

export interface CreateConnectionRequest {
  sourceServerId: number
  targetServerId: number
  connectionType: 'network' | 'dependency' | 'data_flow'
  port?: number
  protocol?: 'tcp' | 'udp' | 'http' | 'https'
  description?: string
}

export const connectionApi = {
  // Get all connections
  getConnections: async (): Promise<Connection[]> => {
    const response = await api.get('/connections')
    return response.data
  },

  // Create new connection
  createConnection: async (connection: CreateConnectionRequest): Promise<Connection> => {
    const response = await api.post('/connections', connection)
    return response.data
  },

  // Delete connection
  deleteConnection: async (id: number): Promise<void> => {
    await api.delete(`/connections/${id}`)
  },
}