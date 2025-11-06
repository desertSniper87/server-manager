import { Router, Request, Response } from 'express';
import { VisualizationService, DiagramOptions } from '../services/VisualizationService';
import { ServerRepository } from '../repositories/ServerRepository';
import { ConnectionRepository } from '../repositories/ConnectionRepository';
import { DatabaseManager } from '../database/DatabaseManager';

const router = Router();

// Initialize repositories and service
const dbManager = DatabaseManager.getInstance();
const serverRepository = new ServerRepository(dbManager.getDatabase());
const connectionRepository = new ConnectionRepository(dbManager.getDatabase());
const visualizationService = new VisualizationService(serverRepository, connectionRepository);

/**
 * GET /api/visualization/diagram
 * Generate infrastructure diagram with optional stack filtering
 */
router.get('/diagram', async (req: Request, res: Response) => {
  try {
    const { stack, layout, theme, format } = req.query;

    // Build diagram options
    const options: DiagramOptions = {};
    
    if (stack && typeof stack === 'string') {
      if (!['prod', 'staging', 'test'].includes(stack)) {
        return res.status(400).json({
          error: 'Invalid stack parameter',
          message: 'Stack must be one of: prod, staging, test'
        });
      }
      options.stack = stack;
    }

    if (layout && typeof layout === 'string') {
      if (!['dagre', 'elk', 'tala'].includes(layout)) {
        return res.status(400).json({
          error: 'Invalid layout parameter',
          message: 'Layout must be one of: dagre, elk, tala'
        });
      }
      options.layout = layout as 'dagre' | 'elk' | 'tala';
    }

    if (theme && typeof theme === 'string') {
      if (!['default', 'dark', 'light'].includes(theme)) {
        return res.status(400).json({
          error: 'Invalid theme parameter',
          message: 'Theme must be one of: default, dark, light'
        });
      }
      options.theme = theme as 'default' | 'dark' | 'light';
    }

    if (format && typeof format === 'string') {
      if (!['svg', 'png', 'text'].includes(format)) {
        return res.status(400).json({
          error: 'Invalid format parameter',
          message: 'Format must be one of: svg, png, text'
        });
      }
      options.format = format as 'svg' | 'png' | 'text';
    }

    // Generate diagram
    const result = await visualizationService.generateDiagram(options);

    if (!result.success) {
      // If D2 is not available, try text fallback
      if (result.error.type === 'd2_not_found') {
        const fallbackResult = await visualizationService.generateTextFallback(options);
        
        if (fallbackResult.success) {
          res.set('Content-Type', 'text/plain');
          return res.send(fallbackResult.data.content);
        }
      }

      // Handle other errors
      const statusCode = result.error.type === 'validation' ? 400 : 500;
      return res.status(statusCode).json({
        error: result.error.type,
        message: result.error.message,
        details: result.error.details
      });
    }

    // Set appropriate content type based on format
    const contentType = result.data.format === 'svg' 
      ? 'image/svg+xml' 
      : result.data.format === 'png' 
        ? 'image/png' 
        : 'text/plain';

    res.set('Content-Type', contentType);
    res.set('Cache-Control', 'public, max-age=300'); // Cache for 5 minutes
    res.send(result.data.content);

  } catch (error) {
    console.error('Error generating diagram:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to generate diagram'
    });
  }
});

/**
 * POST /api/visualization/invalidate-cache
 * Invalidate diagram cache for specific stack or all
 */
router.post('/invalidate-cache', async (req: Request, res: Response) => {
  try {
    const { stack } = req.body;

    if (stack && typeof stack === 'string' && !['prod', 'staging', 'test'].includes(stack)) {
      return res.status(400).json({
        error: 'Invalid stack parameter',
        message: 'Stack must be one of: prod, staging, test'
      });
    }

    visualizationService.invalidateCache(stack);

    res.json({
      message: stack 
        ? `Cache invalidated for ${stack} stack`
        : 'All cache invalidated',
      stack: stack || 'all'
    });

  } catch (error) {
    console.error('Error invalidating cache:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to invalidate cache'
    });
  }
});

/**
 * GET /api/visualization/cache-stats
 * Get cache statistics
 */
router.get('/cache-stats', async (req: Request, res: Response) => {
  try {
    const stats = visualizationService.getCacheStats();
    res.json(stats);
  } catch (error) {
    console.error('Error getting cache stats:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to get cache statistics'
    });
  }
});

export default router;