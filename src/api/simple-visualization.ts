import { Router, Request, Response } from 'express';
import { SimpleDatabase } from '../database/SimpleDatabase';

const router = Router();
const db = SimpleDatabase.getInstance();

// GET /api/visualization/diagram - Generate infrastructure diagram
router.get('/diagram', (req: Request, res: Response) => {
  try {
    const { stack } = req.query;
    
    let servers = db.getAllServers();
    let connections = db.getAllConnections();

    // Filter by stack if specified
    if (stack && stack !== 'all') {
      servers = servers.filter(server => server.stack === stack);
      const serverIds = new Set(servers.map(s => s.id));
      connections = connections.filter(conn => 
        serverIds.has(conn.sourceServerId) && serverIds.has(conn.targetServerId)
      );
    }

    if (servers.length === 0) {
      return res.status(404).json({
        error: 'No servers found',
        message: stack ? `No servers found in ${stack} environment` : 'No servers available for visualization'
      });
    }

    // Generate simple D2 diagram
    let d2Content = `# Infrastructure Topology\n\n`;
    
    // Add servers
    servers.forEach(server => {
      const shape = server.serverType === 'physical' ? 'cylinder' : 
                   server.serverType === 'container' ? 'hexagon' : 'rectangle';
      const color = server.stack === 'prod' ? 'red' : 
                   server.stack === 'staging' ? 'orange' : 'green';
      
      d2Content += `${server.name}: {\n`;
      d2Content += `  label: "${server.name}\\n${server.stack}"\n`;
      d2Content += `  shape: ${shape}\n`;
      d2Content += `  style.fill: ${color}\n`;
      d2Content += `}\n\n`;
    });

    // Add connections
    connections.forEach(conn => {
      const sourceServer = servers.find(s => s.id === conn.sourceServerId);
      const targetServer = servers.find(s => s.id === conn.targetServerId);
      
      if (sourceServer && targetServer) {
        const label = conn.port ? `${conn.connectionType}:${conn.port}` : conn.connectionType;
        d2Content += `${sourceServer.name} -> ${targetServer.name}: "${label}"\n`;
      }
    });

    // Return as SVG-like content for demonstration
    const svgContent = `
      <svg viewBox="0 0 800 600" xmlns="http://www.w3.org/2000/svg">
        <style>
          .server { fill: #e3f2fd; stroke: #1976d2; stroke-width: 2; }
          .prod { fill: #ffebee; stroke: #d32f2f; }
          .staging { fill: #fff3e0; stroke: #f57c00; }
          .test { fill: #e8f5e8; stroke: #388e3c; }
          .connection { stroke: #666; stroke-width: 2; marker-end: url(#arrowhead); }
          text { font-family: Arial, sans-serif; font-size: 12px; text-anchor: middle; }
        </style>
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#666" />
          </marker>
        </defs>
        ${servers.map((server, i) => {
          const x = 100 + (i % 3) * 200;
          const y = 100 + Math.floor(i / 3) * 150;
          return `
            <rect x="${x-60}" y="${y-30}" width="120" height="60" class="server ${server.stack}" />
            <text x="${x}" y="${y-5}">${server.name}</text>
            <text x="${x}" y="${y+10}" font-size="10">${server.stack}</text>
          `;
        }).join('')}
        ${connections.map(conn => {
          const sourceIndex = servers.findIndex(s => s.id === conn.sourceServerId);
          const targetIndex = servers.findIndex(s => s.id === conn.targetServerId);
          if (sourceIndex === -1 || targetIndex === -1) return '';
          
          const x1 = 100 + (sourceIndex % 3) * 200;
          const y1 = 100 + Math.floor(sourceIndex / 3) * 150;
          const x2 = 100 + (targetIndex % 3) * 200;
          const y2 = 100 + Math.floor(targetIndex / 3) * 150;
          
          return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="connection" />`;
        }).join('')}
      </svg>
    `;

    res.setHeader('Content-Type', 'image/svg+xml');
    return res.send(svgContent);
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to generate diagram',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;