import api from './api'

export interface VisualizationParams {
  stack?: 'prod' | 'staging' | 'test'
  format?: 'svg' | 'png'
}

export const visualizationApi = {
  // Get infrastructure diagram
  getDiagram: async (params?: VisualizationParams): Promise<string> => {
    const response = await api.get('/visualization/diagram', { 
      params,
      responseType: 'text'
    })
    return response.data
  },
}