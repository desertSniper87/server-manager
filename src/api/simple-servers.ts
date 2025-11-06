import { Router, Request, Response } from 'express';
import { SimpleDatabase } from '../database/SimpleDatabase';

const router = Router();
const db = SimpleDatabase.getInstance();

// GET /api/servers - Get all servers with optional filtering
router.get('/', (req: Request, res: Response) => {
  try {
    const { search, stack, status, serverType, sortBy = 'name', sortOrder = 'asc' } = req.query;
    
    let servers = db.searchServers({
      search: search as string,
      stack: stack as string,
      status: status as string,
      serverType: serverType as string
    });

    // Sort servers
    servers.sort((a, b) => {
      const aVal = (a as any)[sortBy as string] || '';
      const bVal = (b as any)[sortBy as string] || '';
      
      if (sortOrder === 'desc') {
        return bVal.localeCompare(aVal);
      }
      return aVal.localeCompare(bVal);
    });

    res.json(servers);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch servers',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// GET /api/servers/:id - Get server by ID
router.get('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid server ID' });
    }

    const server = db.getServer(id);
    if (!server) {
      return res.status(404).json({ error: 'Server not found' });
    }

    return res.json(server);
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to fetch server',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/servers - Create new server
router.post('/', (req: Request, res: Response) => {
  try {
    const { name, hostname, ipAddress, operatingSystem, serverType, stack, description, status } = req.body;

    // Basic validation
    if (!name || !serverType || !stack) {
      return res.status(400).json({
        error: 'Validation failed',
        message: 'Name, serverType, and stack are required'
      });
    }

    // Check for duplicate name
    const existing = db.getAllServers().find(s => s.name === name);
    if (existing) {
      return res.status(400).json({
        error: 'Validation failed',
        message: 'Server name already exists'
      });
    }

    const server = db.createServer({
      name,
      hostname,
      ipAddress,
      operatingSystem,
      serverType,
      stack,
      description,
      status: status || 'active'
    });

    return res.status(201).json(server);
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to create server',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// PUT /api/servers/:id - Update server
router.put('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid server ID' });
    }

    const server = db.updateServer(id, req.body);
    if (!server) {
      return res.status(404).json({ error: 'Server not found' });
    }

    return res.json(server);
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to update server',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// DELETE /api/servers/:id - Delete server
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid server ID' });
    }

    const deleted = db.deleteServer(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Server not found' });
    }

    return res.status(204).send();
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to delete server',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;