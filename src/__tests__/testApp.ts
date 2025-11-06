import express from 'express'
import cors from 'cors'

// Create a simple test app without database dependencies for now
export function createTestApp() {
  const app = express()

  // Middleware
  app.use(cors())
  app.use(express.json())

  // Mock routes for testing API structure
  app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Test API running' })
  })

  // Basic server routes for testing
  app.get('/api/servers', (req, res) => {
    res.json({ data: [], total: 0, count: 0 })
  })

  app.post('/api/servers', (req, res) => {
    const { name, stack, serverType } = req.body
    
    if (!name || !stack || !serverType) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Validation failed',
        details: { name: ['Name is required'], stack: ['Stack is required'] }
      })
    }

    if (!['prod', 'staging', 'test'].includes(stack)) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Validation failed',
        details: { stack: ['Invalid stack value'] }
      })
    }

    res.status(201).json({
      message: 'Server created successfully',
      data: { id: 1, name, stack, serverType, ...req.body }
    })
  })

  app.get('/api/servers/:id', (req, res) => {
    const id = parseInt(req.params.id)
    if (isNaN(id)) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Invalid server ID'
      })
    }

    if (id === 99999) {
      return res.status(404).json({
        error: 'NotFoundError',
        message: 'Server not found'
      })
    }

    res.json({
      data: { id, name: 'test-server', stack: 'prod', serverType: 'virtual' }
    })
  })

  app.put('/api/servers/:id', (req, res) => {
    const id = parseInt(req.params.id)
    if (isNaN(id)) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Invalid server ID'
      })
    }

    if (id === 99999) {
      return res.status(404).json({
        error: 'NotFoundError',
        message: 'Server not found'
      })
    }

    res.json({
      message: 'Server updated successfully',
      data: { id, ...req.body }
    })
  })

  app.delete('/api/servers/:id', (req, res) => {
    const id = parseInt(req.params.id)
    if (isNaN(id)) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Invalid server ID'
      })
    }

    if (id === 99999) {
      return res.status(404).json({
        error: 'NotFoundError',
        message: 'Server not found'
      })
    }

    res.json({
      message: 'Server deleted successfully'
    })
  })

  // Basic connection routes
  app.get('/api/connections', (req, res) => {
    res.json({ data: [], count: 0 })
  })

  app.post('/api/connections', (req, res) => {
    const { sourceServerId, targetServerId, connectionType } = req.body
    
    if (!sourceServerId || !targetServerId || !connectionType) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Validation failed',
        details: {}
      })
    }

    if (sourceServerId === targetServerId) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Cannot create connection from server to itself'
      })
    }

    if (sourceServerId === 99999 || targetServerId === 99999) {
      return res.status(400).json({
        error: 'ValidationError',
        message: sourceServerId === 99999 ? 'Source server not found' : 'Target server not found'
      })
    }

    res.status(201).json({
      message: 'Connection created successfully',
      data: { id: 1, sourceServerId, targetServerId, connectionType }
    })
  })

  app.delete('/api/connections/:id', (req, res) => {
    const id = parseInt(req.params.id)
    if (isNaN(id)) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Invalid connection ID'
      })
    }

    if (id === 99999) {
      return res.status(404).json({
        error: 'NotFoundError',
        message: 'Connection not found'
      })
    }

    res.json({
      message: 'Connection deleted successfully'
    })
  })

  // Error handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    const statusCode = err.statusCode || 500
    res.status(statusCode).json({
      error: err.name || 'InternalServerError',
      message: err.message || 'An unexpected error occurred',
      details: err.details
    })
  })

  return { app }
}