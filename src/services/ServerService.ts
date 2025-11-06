import { ServerRepository } from '../repositories/ServerRepository';
import { ConnectionRepository } from '../repositories/ConnectionRepository';
import { Server, CreateServerRequest, UpdateServerRequest, ServerSearchParams } from '../models/Server';
import { validateCreateServer, validateUpdateServer, validateServerSearch } from '../validation/serverValidation';

export interface ServerServiceError {
  type: 'validation' | 'not_found' | 'duplicate' | 'database' | 'business_rule';
  message: string;
  details?: Record<string, string[]>;
}

export class ServerService {
  private serverRepository: ServerRepository;
  private connectionRepository: ConnectionRepository;

  constructor(serverRepository: ServerRepository, connectionRepository: ConnectionRepository) {
    this.serverRepository = serverRepository;
    this.connectionRepository = connectionRepository;
  }

  /**
   * Create a new server with validation and business rules
   */
  public async createServer(serverData: CreateServerRequest): Promise<{ success: true; data: Server } | { success: false; error: ServerServiceError }> {
    try {
      // Validate input data
      const validation = validateCreateServer(serverData);
      if (validation.error) {
        return {
          success: false,
          error: {
            type: 'validation',
            message: 'Invalid server data',
            details: this.formatValidationErrors(validation.error)
          }
        };
      }

      const validatedData = validation.value;

      // Business rule: Check for duplicate server name
      const existingServer = this.serverRepository.findByName(validatedData.name);
      if (existingServer) {
        return {
          success: false,
          error: {
            type: 'duplicate',
            message: `Server with name '${validatedData.name}' already exists`
          }
        };
      }

      // Business rule: Sanitize and normalize data
      const sanitizedData = this.sanitizeServerData(validatedData);

      // Create server
      const server = this.serverRepository.create(sanitizedData);
      
      return { success: true, data: server };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to create server'
        }
      };
    }
  }

  /**
   * Update an existing server with validation and business rules
   */
  public async updateServer(id: number, updateData: UpdateServerRequest): Promise<{ success: true; data: Server } | { success: false; error: ServerServiceError }> {
    try {
      // Validate input data
      const validation = validateUpdateServer(updateData);
      if (validation.error) {
        return {
          success: false,
          error: {
            type: 'validation',
            message: 'Invalid server data',
            details: this.formatValidationErrors(validation.error)
          }
        };
      }

      const validatedData = validation.value;

      // Check if server exists
      const existingServer = this.serverRepository.findById(id);
      if (!existingServer) {
        return {
          success: false,
          error: {
            type: 'not_found',
            message: `Server with id ${id} not found`
          }
        };
      }

      // Business rule: Check for duplicate name if name is being updated
      if (validatedData.name && validatedData.name !== existingServer.name) {
        const duplicateServer = this.serverRepository.findByName(validatedData.name);
        if (duplicateServer) {
          return {
            success: false,
            error: {
              type: 'duplicate',
              message: `Server with name '${validatedData.name}' already exists`
            }
          };
        }
      }

      // Business rule: Sanitize and normalize data
      const sanitizedData = this.sanitizeServerData(validatedData);

      // Update server
      const updatedServer = this.serverRepository.update(id, sanitizedData);
      if (!updatedServer) {
        return {
          success: false,
          error: {
            type: 'database',
            message: 'Failed to update server'
          }
        };
      }

      return { success: true, data: updatedServer };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to update server'
        }
      };
    }
  }

  /**
   * Delete a server with connection cleanup
   */
  public async deleteServer(id: number): Promise<{ success: true } | { success: false; error: ServerServiceError }> {
    try {
      // Check if server exists
      const existingServer = this.serverRepository.findById(id);
      if (!existingServer) {
        return {
          success: false,
          error: {
            type: 'not_found',
            message: `Server with id ${id} not found`
          }
        };
      }

      // Business rule: Check connection count for warning (but allow deletion)
      const connectionCount = this.serverRepository.getConnectionCount(id);
      
      // Delete server (repository handles connection cleanup)
      const deleted = this.serverRepository.delete(id);
      if (!deleted) {
        return {
          success: false,
          error: {
            type: 'database',
            message: 'Failed to delete server'
          }
        };
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to delete server'
        }
      };
    }
  }

  /**
   * Get server by ID
   */
  public async getServerById(id: number): Promise<{ success: true; data: Server } | { success: false; error: ServerServiceError }> {
    try {
      const server = this.serverRepository.findById(id);
      if (!server) {
        return {
          success: false,
          error: {
            type: 'not_found',
            message: `Server with id ${id} not found`
          }
        };
      }

      return { success: true, data: server };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to retrieve server'
        }
      };
    }
  }

  /**
   * Search servers with validation
   */
  public async searchServers(params: ServerSearchParams = {}): Promise<{ success: true; data: { servers: Server[]; total: number } } | { success: false; error: ServerServiceError }> {
    try {
      // Validate search parameters
      const validation = validateServerSearch(params);
      if (validation.error) {
        return {
          success: false,
          error: {
            type: 'validation',
            message: 'Invalid search parameters',
            details: this.formatValidationErrors(validation.error)
          }
        };
      }

      const validatedParams = validation.value;
      const result = this.serverRepository.findAll(validatedParams);

      return { success: true, data: result };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to search servers'
        }
      };
    }
  }

  /**
   * Get servers by stack environment
   */
  public async getServersByStack(stack: string): Promise<{ success: true; data: Server[] } | { success: false; error: ServerServiceError }> {
    try {
      // Validate stack parameter
      if (!['prod', 'staging', 'test'].includes(stack)) {
        return {
          success: false,
          error: {
            type: 'validation',
            message: 'Invalid stack environment. Must be one of: prod, staging, test'
          }
        };
      }

      const servers = this.serverRepository.getServersByStack(stack);
      return { success: true, data: servers };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to retrieve servers by stack'
        }
      };
    }
  }

  /**
   * Check if server exists
   */
  public async serverExists(id: number): Promise<boolean> {
    try {
      return this.serverRepository.exists(id);
    } catch (error) {
      return false;
    }
  }

  /**
   * Get connection count for a server
   */
  public async getServerConnectionCount(id: number): Promise<{ success: true; data: number } | { success: false; error: ServerServiceError }> {
    try {
      const server = this.serverRepository.findById(id);
      if (!server) {
        return {
          success: false,
          error: {
            type: 'not_found',
            message: `Server with id ${id} not found`
          }
        };
      }

      const count = this.serverRepository.getConnectionCount(id);
      return { success: true, data: count };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to get connection count'
        }
      };
    }
  }

  /**
   * Sanitize and normalize server data
   */
  private sanitizeServerData(data: CreateServerRequest | UpdateServerRequest): CreateServerRequest | UpdateServerRequest {
    const sanitized = { ...data };

    // Trim and normalize string fields
    if (sanitized.name) {
      sanitized.name = sanitized.name.trim();
    }
    if (sanitized.hostname) {
      sanitized.hostname = sanitized.hostname.trim() || undefined;
    }
    if (sanitized.ipAddress) {
      sanitized.ipAddress = sanitized.ipAddress.trim() || undefined;
    }
    if (sanitized.operatingSystem) {
      sanitized.operatingSystem = sanitized.operatingSystem.trim() || undefined;
    }
    if (sanitized.description) {
      sanitized.description = sanitized.description.trim() || undefined;
    }

    // Set default values
    if ('status' in sanitized && !sanitized.status) {
      sanitized.status = 'active';
    }

    return sanitized;
  }

  /**
   * Format Joi validation errors into a structured format
   */
  private formatValidationErrors(error: any): Record<string, string[]> {
    const details: Record<string, string[]> = {};
    
    if (error.details) {
      error.details.forEach((detail: any) => {
        const field = detail.path.join('.');
        if (!details[field]) {
          details[field] = [];
        }
        details[field].push(detail.message);
      });
    }

    return details;
  }
}