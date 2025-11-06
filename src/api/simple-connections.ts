import { Router, Request, Response } from 'express';
import { SimpleDatabase } from '../database/SimpleDatabase';

const router = Router();
const db = SimpleDatabase.getInstance();

// GET /api/connections - Get all connections
router.get('/', (req: Request, res: Response) => {
  try {
    const connections = db.getAllConnections();
    return res.json(connections);
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to fetch connections',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// POST /api/connections - Create new connection
router.post('/', (req: Request, res: Response) => {
  try {
    const { sourceServerId, targetServerId, connectionType, port, protocol, description } = req.body;

    // Basic validation
    if (!sourceServerId || !targetServerId || !connectionType) {
      return res.status(400).json({
        error: 'Validation failed',
        message: 'sourceServerId, targetServerId, and connectionType are required'
      });
    }

    if (sourceServerId === targetServerId) {
      return res.status(400).json({
        error: 'Validation failed',
        message: 'Source and target servers cannot be the same'
      });
    }

    // Validate port range
    if (port && (port < 1 || port > 65535)) {
      return res.status(400).json({
        error: 'Validation failed',
        message: 'Port must be between 1 and 65535'
      });
    }

    const connection = db.createConnection({
      sourceServerId: parseInt(sourceServerId),
      targetServerId: parseInt(targetServerId),
      connectionType,
      port: port ? parseInt(port) : undefined,
      protocol,
      description
    });

    return res.status(201).json(connection);
  } catch (error) {
    return res.status(400).json({
      error: 'Failed to create connection',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// DELETE /api/connections/:id - Delete connection
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid connection ID' });
    }

    const deleted = db.deleteConnection(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Connection not found' });
    }

    return res.status(204).send();
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to delete connection',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;