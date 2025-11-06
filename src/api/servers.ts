import { Router, Request, Response, NextFunction } from 'express'
import { ServerRepository } from '../repositories/ServerRepository'
import { validateServer, validateServerUpdate } from '../validation/serverValidation'
import { DatabaseManager } from '../database/DatabaseManager'

const router = Router()
const dbManager = new DatabaseManager()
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

// GET /api/servers - List all servers with optional filtering, search, and sorting
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { stack, search, sortBy = 'name', sortOrder = 'asc', limit, offset } = req.query

    // Validate stack filter
    if (stack && !['prod', 'staging', 'test'].includes(stack as string)) {
      throw new ValidationError('Invalid stack filter. Must be one of: prod, staging, test')
    }

    // Validate sort parameters
    const validSortFields = ['name', 'hostname', 'stack', 'status', 'created_at', 'updated_at']
    if (!validSortFields.includes(sortBy as string)) {
      throw new ValidationError(`Invalid sortBy field. Must be one of: ${validSortFields.join(', ')}`)
    }

    if (!['asc', 'desc'].includes(sortOrder as string)) {
      throw new ValidationError('Invalid sortOrder. Must be "asc" or "desc"')
    }

    const result = serverRepository.findAll({
      stack: stack as string,
      search: search as string,
      sortBy: sortBy as string,
      sortOrder: sortOrder as 'asc' | 'desc',
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined
    })

    res.json({
      data: result.servers,
      total: result.total,
      count: result.servers.length
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/servers - Create a new server
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validation = validateServer(req.body)
    if (validation.error) {
      const details: Record<string, string[]> = {}
      validation.error.details.forEach(detail => {
        const field = detail.path.join('.')
        if (!details[field]) details[field] = []
        details[field].push(detail.message)
      })
      throw new ValidationError('Validation failed', details)
    }

    const server = await serverRepository.create(validation.value)
    res.status(201).json({
      message: 'Server created successfully',
      data: server
    })
  } catch (error) {
    if (error instanceof Error && error.message.includes('UNIQUE constraint failed')) {
      next(new ValidationError('Server name already exists'))
    } else {
      next(error)
    }
  }
})

// GET /api/servers/:id - Get server by ID
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) {
      throw new ValidationError('Invalid server ID')
    }

    const server = await serverRepository.findById(id)
    if (!server) {
      throw new NotFoundError('Server not found')
    }

    res.json({
      data: server
    })
  } catch (error) {
    next(error)
  }
})

// PUT /api/servers/:id - Update server
router.put('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) {
      throw new ValidationError('Invalid server ID')
    }

    // Check if server exists
    const existingServer = await serverRepository.findById(id)
    if (!existingServer) {
      throw new NotFoundError('Server not found')
    }

    const validation = validateServerUpdate(req.body)
    if (validation.error) {
      const details: Record<string, string[]> = {}
      validation.error.details.forEach(detail => {
        const field = detail.path.join('.')
        if (!details[field]) details[field] = []
        details[field].push(detail.message)
      })
      throw new ValidationError('Validation failed', details)
    }

    const updatedServer = await serverRepository.update(id, validation.value)
    res.json({
      message: 'Server updated successfully',
      data: updatedServer
    })
  } catch (error) {
    if (error instanceof Error && error.message.includes('UNIQUE constraint failed')) {
      next(new ValidationError('Server name already exists'))
    } else {
      next(error)
    }
  }
})

// DELETE /api/servers/:id - Delete server
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) {
      throw new ValidationError('Invalid server ID')
    }

    // Check if server exists
    const existingServer = await serverRepository.findById(id)
    if (!existingServer) {
      throw new NotFoundError('Server not found')
    }

    await serverRepository.delete(id)
    res.json({
      message: 'Server deleted successfully'
    })
  } catch (error) {
    next(error)
  }
})

export default router