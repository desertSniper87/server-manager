import express, { Request, Response, NextFunction } from 'express'
import cors from 'cors'
import path from 'path'
import { SimpleDatabase } from './database/SimpleDatabase'

const app = express()
const PORT = process.env.PORT || 3001

// Initialize simple database
const db = SimpleDatabase.getInstance()

async function initializeDatabase() {
  try {
    console.log('Initializing in-memory database...')
    
    // Seed sample data for demonstration
    db.seedSampleData()
    
    const info = db.getInfo()
    console.log(`Database initialized: ${info.serverCount} servers, ${info.connectionCount} connections`)
  } catch (error) {
    console.error('Database initialization failed:', error)
    throw error
  }
}

// Request logging middleware
const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const timestamp = new Date().toISOString()
  console.log(`[${timestamp}] ${req.method} ${req.url}`)
  next()
}

// Error response interface
interface ErrorResponse {
  error: string
  message: string
  details?: Record<string, string[]>
}

// Global error handler
const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err)
  
  const errorResponse: ErrorResponse = {
    error: err.name || 'InternalServerError',
    message: err.message || 'An unexpected error occurred'
  }

  // Add validation details if available
  if (err.details) {
    errorResponse.details = err.details
  }

  // Determine status code
  let statusCode = 500
  if (err.statusCode) {
    statusCode = err.statusCode
  } else if (err.name === 'ValidationError') {
    statusCode = 400
  } else if (err.name === 'NotFoundError') {
    statusCode = 404
  }

  res.status(statusCode).json(errorResponse)
}

// Middleware setup
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? false : ['http://localhost:3000', 'http://localhost:5173'],
  credentials: true
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(requestLogger)

// Import API routes
import serverRoutes from './api/simple-servers'
import connectionRoutes from './api/simple-connections'
import visualizationRoutes from './api/simple-visualization'

// API routes
app.use('/api/servers', serverRoutes)
app.use('/api/connections', connectionRoutes)
app.use('/api/visualization', visualizationRoutes)

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  try {
    const dbHealthy = db.isHealthy()
    const dbInfo = db.getInfo()
    
    const health = {
      status: dbHealthy ? 'OK' : 'ERROR',
      message: 'Server Infrastructure Tracker API',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      database: {
        healthy: dbHealthy,
        tables: dbInfo.tables,
        version: dbInfo.version,
        serverCount: dbInfo.serverCount,
        connectionCount: dbInfo.connectionCount
      },
      uptime: process.uptime()
    }
    
    res.status(dbHealthy ? 200 : 503).json(health)
  } catch (error) {
    res.status(503).json({
      status: 'ERROR',
      message: 'Health check failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    })
  }
})

// Development endpoints
if (process.env.NODE_ENV !== 'production') {
  app.post('/api/dev/seed', (req: Request, res: Response) => {
    try {
      db.clear()
      db.seedSampleData()
      const info = db.getInfo()
      res.json({ 
        message: 'Data seeded successfully', 
        stats: {
          serverCount: info.serverCount,
          connectionCount: info.connectionCount
        }
      })
    } catch (error) {
      res.status(500).json({ 
        error: 'Seeding failed', 
        message: error instanceof Error ? error.message : 'Unknown error' 
      })
    }
  })
  
  app.delete('/api/dev/clear', (req: Request, res: Response) => {
    try {
      db.clear()
      res.json({ message: 'All data cleared successfully' })
    } catch (error) {
      res.status(500).json({ 
        error: 'Clear failed', 
        message: error instanceof Error ? error.message : 'Unknown error' 
      })
    }
  })
}

// 404 handler for API routes
app.use('/api/*', (req: Request, res: Response) => {
  res.status(404).json({
    error: 'NotFound',
    message: `API endpoint ${req.originalUrl} not found`
  })
})

// Serve React app for all non-API routes
app.use(express.static(path.join(__dirname, 'public')))
app.get('*', (req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'))
})

// Apply error handler
app.use(errorHandler)

// Graceful shutdown handling
process.on('SIGTERM', gracefulShutdown)
process.on('SIGINT', gracefulShutdown)

function gracefulShutdown(signal: string) {
  console.log(`\nReceived ${signal}. Starting graceful shutdown...`)
  console.log('Graceful shutdown completed')
  process.exit(0)
}

// Start server
async function startServer() {
  try {
    // Initialize database first
    await initializeDatabase()
    
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`)
      console.log(`📡 API available at http://localhost:${PORT}/api`)
      console.log(`🌐 Frontend available at http://localhost:${PORT}`)
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`)
      
      if (process.env.NODE_ENV !== 'production') {
        console.log(`🔧 Development endpoints:`)
        console.log(`   - Seed data: POST http://localhost:${PORT}/api/dev/seed`)
        console.log(`   - Clear data: DELETE http://localhost:${PORT}/api/dev/clear`)
      }
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

// Start the application
startServer().catch(error => {
  console.error('Application startup failed:', error)
  process.exit(1)
})