import { Router, Request, Response, NextFunction } from 'express'
import { ConnectionRepository } from '../repositories/ConnectionRepository'
import { ServerRepository } from '../repositories/ServerRepository'
import { validateConnection } from '../validation/connectionValidation'
import { DatabaseManager } from '../database/DatabaseManager'

const router = Router()
const dbManager = new DatabaseManager()
const connectionRepository = new ConnectionRepository(dbManager.getDatabase())
const serverRepository = new ServerRepository(dbManager.getDatabase())

// Custom error classes
class ValidationError extends Error {
  statusCode = 400
  details?: Record<string, string[]>
  
  constructor(message: string, details?: Record<string, string[]>) {
    super(message)
    this.name = 'ValidationError'
    this.details = details
  }
}

class NotFoundError extends Error {
  statusCode = 404
  
  constructor(message: string) {
    super(message)
    this.name = 'NotFoundError'
  }
}

// GET /api/connections - List all connections
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const connections = await connectionRepository.findAll()
    res.json({
      data: connections,
      count: connections.length
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/connections - Create a new connection
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validation = validateConnection(req.body)
    if (validation.error) {
      const details: Record<string, string[]> = {}
      validation.error.details.forEach(detail => {
        const field = detail.path.join('.')
        if (!details[field]) details[field] = []
        details[field].push(detail.message)
      })
      throw new ValidationError('Validation failed', details)
    }

    const { sourceServerId, targetServerId } = validation.value

    // Validate that both servers exist
    const sourceServer = await serverRepository.findById(sourceServerId)
    if (!sourceServer) {
      throw new ValidationError('Source server not found')
    }

    const targetServer = await serverRepository.findById(targetServerId)
    if (!targetServer) {
      throw new ValidationError('Target server not found')
    }

    // Prevent self-references
    if (sourceServerId === targetServerId) {
      throw new ValidationError('Cannot create connection from server to itself')
    }

    // Check for duplicate connections
    const existingConnections = connectionRepository.findByServerIds(sourceServerId, targetServerId)
    const duplicateConnection = existingConnections.find(conn => 
      conn.connectionType === validation.value.connectionType
    )
    
    if (duplicateConnection) {
      throw new ValidationError('Connection with this type already exists between these servers')
    }

    const connection = await connectionRepository.create(validation.value)
    res.status(201).json({
      message: 'Connection created successfully',
      data: connection
    })
  } catch (error) {
    next(error)
  }
})

// DELETE /api/connections/:id - Delete connection
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) {
      throw new ValidationError('Invalid connection ID')
    }

    // Check if connection exists
    const existingConnection = await connectionRepository.findById(id)
    if (!existingConnection) {
      throw new NotFoundError('Connection not found')
    }

    await connectionRepository.delete(id)
    res.json({
      message: 'Connection deleted successfully'
    })
  } catch (error) {
    next(error)
  }
})

export default router