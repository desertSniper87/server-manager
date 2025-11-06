import { ConnectionRepository } from '../repositories/ConnectionRepository';
import { ServerRepository } from '../repositories/ServerRepository';
import { Connection, CreateConnectionRequest, UpdateConnectionRequest, ConnectionWithServers } from '../models/Connection';
import { validateCreateConnection, validateUpdateConnection } from '../validation/connectionValidation';

export interface ConnectionServiceError {
  type: 'validation' | 'not_found' | 'duplicate' | 'database' | 'business_rule';
  message: string;
  details?: Record<string, string[]>;
}

export class ConnectionService {
  private connectionRepository: ConnectionRepository;
  private serverRepository: ServerRepository;

  constructor(connectionRepository: ConnectionRepository, serverRepository: ServerRepository) {
    this.connectionRepository = connectionRepository;
    this.serverRepository = serverRepository;
  }

  /**
   * Create a new connection with validation and business rules
   */
  public async createConnection(connectionData: CreateConnectionRequest): Promise<{ success: true; data: Connection } | { success: false; error: ConnectionServiceError }> {
    try {
      // Validate input data
      const validation = validateCreateConnection(connectionData);
      if (validation.error) {
        return {
          success: false,
          error: {
            type: 'validation',
            message: 'Invalid connection data',
            details: this.formatValidationErrors(validation.error)
          }
        };
      }

      const validatedData = validation.value;

      // Business rule: Prevent self-references
      if (validatedData.sourceServerId === validatedData.targetServerId) {
        return {
          success: false,
          error: {
            type: 'business_rule',
            message: 'Cannot create connection from server to itself'
          }
        };
      }

      // Business rule: Verify both servers exist
      const sourceExists = this.serverRepository.exists(validatedData.sourceServerId);
      const targetExists = this.serverRepository.exists(validatedData.targetServerId);

      if (!sourceExists) {
        return {
          success: false,
          error: {
            type: 'not_found',
            message: `Source server with id ${validatedData.sourceServerId} not found`
          }
        };
      }

      if (!targetExists) {
        return {
          success: false,
          error: {
            type: 'not_found',
            message: `Target server with id ${validatedData.targetServerId} not found`
          }
        };
      }   
   // Business rule: Check for duplicate connections
      const duplicateExists = this.connectionRepository.connectionExists(
        validatedData.sourceServerId,
        validatedData.targetServerId,
        validatedData.connectionType
      );

      if (duplicateExists) {
        return {
          success: false,
          error: {
            type: 'duplicate',
            message: 'Connection already exists between these servers with the same type'
          }
        };
      }

      // Business rule: Sanitize and normalize data
      const sanitizedData = this.sanitizeConnectionData(validatedData);

      // Create connection
      const connection = this.connectionRepository.create(sanitizedData);
      
      return { success: true, data: connection };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to create connection'
        }
      };
    }
  }

  /**
   * Update an existing connection with validation and business rules
   */
  public async updateConnection(id: number, updateData: UpdateConnectionRequest): Promise<{ success: true; data: Connection } | { success: false; error: ConnectionServiceError }> {
    try {
      // Validate input data
      const validation = validateUpdateConnection(updateData);
      if (validation.error) {
        return {
          success: false,
          error: {
            type: 'validation',
            message: 'Invalid connection data',
            details: this.formatValidationErrors(validation.error)
          }
        };
      }

      const validatedData = validation.value;

      // Check if connection exists
      const existingConnection = this.connectionRepository.findById(id);
      if (!existingConnection) {
        return {
          success: false,
          error: {
            type: 'not_found',
            message: `Connection with id ${id} not found`
          }
        };
      }

      // Business rule: Sanitize and normalize data
      const sanitizedData = this.sanitizeConnectionData(validatedData);

      // Update connection
      const updatedConnection = this.connectionRepository.update(id, sanitizedData);
      if (!updatedConnection) {
        return {
          success: false,
          error: {
            type: 'database',
            message: 'Failed to update connection'
          }
        };
      }

      return { success: true, data: updatedConnection };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to update connection'
        }
      };
    }
  }

  /**
   * Delete a connection
   */
  public async deleteConnection(id: number): Promise<{ success: true } | { success: false; error: ConnectionServiceError }> {
    try {
      // Check if connection exists
      const existingConnection = this.connectionRepository.findById(id);
      if (!existingConnection) {
        return {
          success: false,
          error: {
            type: 'not_found',
            message: `Connection with id ${id} not found`
          }
        };
      }

      // Delete connection
      const deleted = this.connectionRepository.delete(id);
      if (!deleted) {
        return {
          success: false,
          error: {
            type: 'database',
            message: 'Failed to delete connection'
          }
        };
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to delete connection'
        }
      };
    }
  }

  /**
   * Get connection by ID
   */
  public async getConnectionById(id: number): Promise<{ success: true; data: Connection } | { success: false; error: ConnectionServiceError }> {
    try {
      const connection = this.connectionRepository.findById(id);
      if (!connection) {
        return {
          success: false,
          error: {
            type: 'not_found',
            message: `Connection with id ${id} not found`
          }
        };
      }

      return { success: true, data: connection };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to retrieve connection'
        }
      };
    }
  }

  /**
   * Get all connections
   */
  public async getAllConnections(): Promise<{ success: true; data: Connection[] } | { success: false; error: ConnectionServiceError }> {
    try {
      const connections = this.connectionRepository.findAll();
      return { success: true, data: connections };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to retrieve connections'
        }
      };
    }
  }

  /**
   * Get connections with server details
   */
  public async getConnectionsWithServerDetails(): Promise<{ success: true; data: ConnectionWithServers[] } | { success: false; error: ConnectionServiceError }> {
    try {
      const connections = this.connectionRepository.findWithServerDetails();
      return { success: true, data: connections };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to retrieve connections with server details'
        }
      };
    }
  }

  /**
   * Get connections for a specific server
   */
  public async getConnectionsByServerId(serverId: number): Promise<{ success: true; data: Connection[] } | { success: false; error: ConnectionServiceError }> {
    try {
      // Verify server exists
      const serverExists = this.serverRepository.exists(serverId);
      if (!serverExists) {
        return {
          success: false,
          error: {
            type: 'not_found',
            message: `Server with id ${serverId} not found`
          }
        };
      }

      const connections = this.connectionRepository.findByServerId(serverId);
      return { success: true, data: connections };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to retrieve connections for server'
        }
      };
    }
  }

  /**
   * Get connections between two specific servers
   */
  public async getConnectionsBetweenServers(sourceId: number, targetId: number): Promise<{ success: true; data: Connection[] } | { success: false; error: ConnectionServiceError }> {
    try {
      // Verify both servers exist
      const sourceExists = this.serverRepository.exists(sourceId);
      const targetExists = this.serverRepository.exists(targetId);

      if (!sourceExists) {
        return {
          success: false,
          error: {
            type: 'not_found',
            message: `Source server with id ${sourceId} not found`
          }
        };
      }

      if (!targetExists) {
        return {
          success: false,
          error: {
            type: 'not_found',
            message: `Target server with id ${targetId} not found`
          }
        };
      }

      const connections = this.connectionRepository.findByServerIds(sourceId, targetId);
      return { success: true, data: connections };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to retrieve connections between servers'
        }
      };
    }
  }

  /**
   * Get connections by stack environment
   */
  public async getConnectionsByStack(stack: string): Promise<{ success: true; data: ConnectionWithServers[] } | { success: false; error: ConnectionServiceError }> {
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

      const connections = this.connectionRepository.getConnectionsByStack(stack);
      return { success: true, data: connections };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to retrieve connections by stack'
        }
      };
    }
  }

  /**
   * Delete all connections for a server (cascade operation)
   */
  public async deleteConnectionsByServerId(serverId: number): Promise<{ success: true; data: { deletedCount: number } } | { success: false; error: ConnectionServiceError }> {
    try {
      // Verify server exists
      const serverExists = this.serverRepository.exists(serverId);
      if (!serverExists) {
        return {
          success: false,
          error: {
            type: 'not_found',
            message: `Server with id ${serverId} not found`
          }
        };
      }

      const deletedCount = this.connectionRepository.deleteByServerId(serverId);
      return { success: true, data: { deletedCount } };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'database',
          message: 'Failed to delete connections for server'
        }
      };
    }
  }

  /**
   * Check if connection exists between servers
   */
  public async connectionExists(sourceId: number, targetId: number, connectionType?: string): Promise<boolean> {
    try {
      return this.connectionRepository.connectionExists(sourceId, targetId, connectionType);
    } catch (error) {
      return false;
    }
  }

  /**
   * Sanitize and normalize connection data
   */
  private sanitizeConnectionData(data: CreateConnectionRequest | UpdateConnectionRequest): CreateConnectionRequest | UpdateConnectionRequest {
    const sanitized = { ...data };

    // Trim and normalize string fields
    if (sanitized.description) {
      sanitized.description = sanitized.description.trim() || undefined;
    }

    // Normalize port (ensure it's within valid range)
    if (sanitized.port !== undefined && (sanitized.port < 1 || sanitized.port > 65535)) {
      delete sanitized.port;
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