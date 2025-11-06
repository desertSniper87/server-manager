import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import { ServerRepository } from '../repositories/ServerRepository';
import { ConnectionRepository } from '../repositories/ConnectionRepository';
import { Server } from '../models/Server';
import { ConnectionWithServers } from '../models/Connection';

const execAsync = promisify(exec);

export interface VisualizationServiceError {
  type: 'validation' | 'generation' | 'file_system' | 'database' | 'd2_not_found';
  message: string;
  details?: string;
}

export interface DiagramOptions {
  stack?: string;
  layout?: 'dagre' | 'elk' | 'tala';
  theme?: 'default' | 'dark' | 'light';
  format?: 'svg' | 'png' | 'text';
}

export interface DiagramResult {
  content: string;
  format: string;
  generatedAt: Date;
  cacheKey: string;
}

export class VisualizationService {
  private serverRepository: ServerRepository;
  private connectionRepository: ConnectionRepository;
  private cacheDir: string;
  private cache: Map<string, { result: DiagramResult; expiresAt: Date }>;
  private cacheExpiryMinutes: number;

  constructor(
    serverRepository: ServerRepository, 
    connectionRepository: ConnectionRepository,
    cacheDir: string = './cache/diagrams',
    cacheExpiryMinutes: number = 30
  ) {
    this.serverRepository = serverRepository;
    this.connectionRepository = connectionRepository;
    this.cacheDir = cacheDir;
    this.cache = new Map();
    this.cacheExpiryMinutes = cacheExpiryMinutes;
    
    // Ensure cache directory exists
    this.ensureCacheDirectory();
  }

  /**
   * Generate infrastructure diagram with D2
   */
  public async generateDiagram(options: DiagramOptions = {}): Promise<{ success: true; data: DiagramResult } | { success: false; error: VisualizationServiceError }> {
    try {
      // Validate options
      const validationResult = this.validateOptions(options);
      if (!validationResult.success) {
        return { success: false, error: validationResult.error };
      }

      const normalizedOptions = this.normalizeOptions(options);
      const cacheKey = this.generateCacheKey(normalizedOptions);

      // Check cache first
      const cachedResult = this.getCachedResult(cacheKey);
      if (cachedResult) {
        return { success: true, data: cachedResult };
      }

      // Check if D2 is available
      const d2Available = await this.checkD2Available();
      if (!d2Available) {
        return {
          success: false,
          error: {
            type: 'd2_not_found',
            message: 'D2 CLI not found. Please install D2 to generate diagrams.',
            details: 'Visit https://d2lang.com/tour/install for installation instructions'
          }
        };
      }

      // Get data from repositories
      const servers = normalizedOptions.stack 
        ? this.serverRepository.getServersByStack(normalizedOptions.stack)
        : this.serverRepository.findAll().servers;

      const connections = normalizedOptions.stack
        ? this.connectionRepository.getConnectionsByStack(normalizedOptions.stack)
        : this.connectionRepository.findWithServerDetails();

      // Generate D2 script
      const d2Script = this.generateD2Script(servers, connections, normalizedOptions);

      // Generate diagram using D2
      const diagramResult = await this.executeD2Generation(d2Script, normalizedOptions, cacheKey);
      if (!diagramResult.success) {
        return { success: false, error: diagramResult.error };
      }

      // Cache the result
      this.cacheResult(cacheKey, diagramResult.data);

      return { success: true, data: diagramResult.data };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'generation',
          message: 'Failed to generate diagram',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  /**
   * Generate text-based fallback representation
   */
  public async generateTextFallback(options: DiagramOptions = {}): Promise<{ success: true; data: DiagramResult } | { success: false; error: VisualizationServiceError }> {
    try {
      const normalizedOptions = this.normalizeOptions(options);
      
      // Get data from repositories
      const servers = normalizedOptions.stack 
        ? this.serverRepository.getServersByStack(normalizedOptions.stack)
        : this.serverRepository.findAll().servers;

      const connections = normalizedOptions.stack
        ? this.connectionRepository.getConnectionsByStack(normalizedOptions.stack)
        : this.connectionRepository.findWithServerDetails();

      // Generate text representation
      const textContent = this.generateTextRepresentation(servers, connections, normalizedOptions);
      
      const result: DiagramResult = {
        content: textContent,
        format: 'text',
        generatedAt: new Date(),
        cacheKey: this.generateCacheKey({ ...normalizedOptions, format: 'text' })
      };

      return { success: true, data: result };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'generation',
          message: 'Failed to generate text fallback',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }  /**

   * Invalidate cache for specific stack or all
   */
  public invalidateCache(stack?: string): void {
    if (stack) {
      // Invalidate cache entries for specific stack
      for (const [key, value] of this.cache.entries()) {
        if (key.includes(`stack:${stack}`)) {
          this.cache.delete(key);
        }
      }
    } else {
      // Clear all cache
      this.cache.clear();
    }
  }

  /**
   * Get cache statistics
   */
  public getCacheStats(): { totalEntries: number; validEntries: number; expiredEntries: number } {
    const now = new Date();
    let validEntries = 0;
    let expiredEntries = 0;

    for (const [key, value] of this.cache.entries()) {
      if (value.expiresAt > now) {
        validEntries++;
      } else {
        expiredEntries++;
        this.cache.delete(key); // Clean up expired entries
      }
    }

    return {
      totalEntries: this.cache.size,
      validEntries,
      expiredEntries
    };
  }

  /**
   * Validate diagram options
   */
  private validateOptions(options: DiagramOptions): { success: true } | { success: false; error: VisualizationServiceError } {
    if (options.stack && !['prod', 'staging', 'test'].includes(options.stack)) {
      return {
        success: false,
        error: {
          type: 'validation',
          message: 'Invalid stack environment. Must be one of: prod, staging, test'
        }
      };
    }

    if (options.layout && !['dagre', 'elk', 'tala'].includes(options.layout)) {
      return {
        success: false,
        error: {
          type: 'validation',
          message: 'Invalid layout. Must be one of: dagre, elk, tala'
        }
      };
    }

    if (options.format && !['svg', 'png', 'text'].includes(options.format)) {
      return {
        success: false,
        error: {
          type: 'validation',
          message: 'Invalid format. Must be one of: svg, png, text'
        }
      };
    }

    return { success: true };
  }

  /**
   * Normalize options with defaults
   */
  private normalizeOptions(options: DiagramOptions): Required<DiagramOptions> {
    return {
      stack: options.stack || 'all',
      layout: options.layout || 'dagre',
      theme: options.theme || 'default',
      format: options.format || 'svg'
    };
  }

  /**
   * Generate cache key from options
   */
  private generateCacheKey(options: Required<DiagramOptions>): string {
    return `stack:${options.stack}_layout:${options.layout}_theme:${options.theme}_format:${options.format}`;
  }

  /**
   * Get cached result if valid
   */
  private getCachedResult(cacheKey: string): DiagramResult | null {
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > new Date()) {
      return cached.result;
    }
    
    if (cached) {
      this.cache.delete(cacheKey); // Remove expired entry
    }
    
    return null;
  }

  /**
   * Cache diagram result
   */
  private cacheResult(cacheKey: string, result: DiagramResult): void {
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + this.cacheExpiryMinutes);
    
    this.cache.set(cacheKey, { result, expiresAt });
  }

  /**
   * Check if D2 CLI is available
   */
  private async checkD2Available(): Promise<boolean> {
    try {
      await execAsync('d2 --version');
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Generate D2 script from servers and connections
   */
  private generateD2Script(servers: Server[], connections: ConnectionWithServers[], options: Required<DiagramOptions>): string {
    const stackColors = {
      prod: '#ff6b6b',
      staging: '#ffd93d',
      test: '#6bcf7f',
      all: '#74c0fc'
    };

    let script = `# Infrastructure Diagram - ${options.stack === 'all' ? 'All Stacks' : options.stack.toUpperCase()}\n\n`;

    // Add servers as nodes
    servers.forEach(server => {
      const nodeId = this.sanitizeNodeId(server.name);
      const stackColor = stackColors[server.stack] || stackColors.all;
      
      script += `${nodeId}: {\n`;
      script += `  label: "${server.name}\\n(${server.ipAddress || 'N/A'})\\n[${server.stack.toUpperCase()}]"\n`;
      script += `  shape: rectangle\n`;
      script += `  style: {\n`;
      script += `    fill: "${stackColor}"\n`;
      script += `    stroke: "#333"\n`;
      script += `    stroke-width: 2\n`;
      script += `  }\n`;
      script += `}\n\n`;
    });

    // Add connections as edges
    connections.forEach(connection => {
      const sourceId = this.sanitizeNodeId(connection.sourceServer.name);
      const targetId = this.sanitizeNodeId(connection.targetServer.name);
      
      let label = connection.connectionType || 'connection';
      if (connection.port) {
        label += `:${connection.port}`;
      }
      if (connection.protocol) {
        label += ` (${connection.protocol.toUpperCase()})`;
      }

      script += `${sourceId} -> ${targetId}: {\n`;
      script += `  label: "${label}"\n`;
      script += `  style: {\n`;
      script += `    stroke: "#666"\n`;
      script += `    stroke-width: 1.5\n`;
      script += `  }\n`;
      script += `}\n\n`;
    });

    return script;
  }

  /**
   * Execute D2 generation
   */
  private async executeD2Generation(
    d2Script: string, 
    options: Required<DiagramOptions>, 
    cacheKey: string
  ): Promise<{ success: true; data: DiagramResult } | { success: false; error: VisualizationServiceError }> {
    try {
      // Create temporary files
      const timestamp = Date.now();
      const scriptPath = path.join(this.cacheDir, `script_${timestamp}.d2`);
      const outputPath = path.join(this.cacheDir, `diagram_${timestamp}.${options.format}`);

      // Write D2 script to file
      fs.writeFileSync(scriptPath, d2Script);

      // Build D2 command
      let command = `d2 "${scriptPath}" "${outputPath}"`;
      
      if (options.layout !== 'dagre') {
        command += ` --layout=${options.layout}`;
      }
      
      if (options.theme !== 'default') {
        command += ` --theme=${options.theme}`;
      }

      // Execute D2
      const { stdout, stderr } = await execAsync(command, { timeout: 30000 });

      // Read generated file
      if (!fs.existsSync(outputPath)) {
        throw new Error('D2 failed to generate output file');
      }

      const content = fs.readFileSync(outputPath, 'utf8');

      // Clean up temporary files
      fs.unlinkSync(scriptPath);
      fs.unlinkSync(outputPath);

      const result: DiagramResult = {
        content,
        format: options.format,
        generatedAt: new Date(),
        cacheKey
      };

      return { success: true, data: result };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'generation',
          message: 'D2 generation failed',
          details: error instanceof Error ? error.message : 'Unknown D2 error'
        }
      };
    }
  }

  /**
   * Generate text-based representation as fallback
   */
  private generateTextRepresentation(servers: Server[], connections: ConnectionWithServers[], options: Required<DiagramOptions>): string {
    let text = `Infrastructure Overview - ${options.stack === 'all' ? 'All Stacks' : options.stack.toUpperCase()}\n`;
    text += '='.repeat(50) + '\n\n';

    // Group servers by stack
    const serversByStack = servers.reduce((acc, server) => {
      if (!acc[server.stack]) {
        acc[server.stack] = [];
      }
      acc[server.stack].push(server);
      return acc;
    }, {} as Record<string, Server[]>);

    // Display servers by stack
    Object.entries(serversByStack).forEach(([stack, stackServers]) => {
      text += `${stack.toUpperCase()} Environment:\n`;
      text += '-'.repeat(20) + '\n';
      
      stackServers.forEach(server => {
        text += `• ${server.name}`;
        if (server.ipAddress) {
          text += ` (${server.ipAddress})`;
        }
        if (server.serverType) {
          text += ` [${server.serverType}]`;
        }
        text += '\n';
      });
      text += '\n';
    });

    // Display connections
    if (connections.length > 0) {
      text += 'Connections:\n';
      text += '-'.repeat(20) + '\n';
      
      connections.forEach(connection => {
        text += `${connection.sourceServer.name} → ${connection.targetServer.name}`;
        
        const details = [];
        if (connection.connectionType) {
          details.push(connection.connectionType);
        }
        if (connection.port) {
          details.push(`port ${connection.port}`);
        }
        if (connection.protocol) {
          details.push(connection.protocol.toUpperCase());
        }
        
        if (details.length > 0) {
          text += ` (${details.join(', ')})`;
        }
        text += '\n';
      });
    } else {
      text += 'No connections defined.\n';
    }

    return text;
  }

  /**
   * Sanitize node ID for D2 compatibility
   */
  private sanitizeNodeId(name: string): string {
    return name.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
  }

  /**
   * Ensure cache directory exists
   */
  private ensureCacheDirectory(): void {
    try {
      if (!fs.existsSync(this.cacheDir)) {
        fs.mkdirSync(this.cacheDir, { recursive: true });
      }
    } catch (error) {
      // Failed to create cache directory - continue without caching
    }
  }
}