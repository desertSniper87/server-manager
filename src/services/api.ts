import axios, { AxiosInstance, AxiosResponse, AxiosError } from 'axios'

// Create axios instance with base configuration
const api: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor for logging and auth (if needed in future)
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`)
    return config
  },
  (error) => {
    console.error('API Request Error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
api.interceptors.response.use(
  (response: AxiosResponse) => {
    console.log(`API Response: ${response.status} ${response.config.url}`)
    return response
  },
  (error: AxiosError) => {
    console.error('API Response Error:', error)
    
    // Handle common error scenarios
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response
      
      switch (status) {
        case 400:
          throw new Error(data?.message || 'Invalid request data')
        case 404:
          throw new Error(data?.message || 'Resource not found')
        case 500:
          throw new Error(data?.message || 'Internal server error')
        default:
          throw new Error(data?.message || `Request failed with status ${status}`)
      }
    } else if (error.request) {
      // Network error
      throw new Error('Network error - please check your connection')
    } else {
      // Request setup error
      throw new Error('Request configuration error')
    }
  }
)

export default api