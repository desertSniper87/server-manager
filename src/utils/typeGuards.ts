import { Server, ServerType, ServerStatus, StackEnvironment } from '../models/Server';
import { Connection, ConnectionType, Protocol } from '../models/Connection';

// Server type guards
export function isServerType(value: unknown): value is ServerType {
  return typeof value === 'string' && ['physical', 'virtual', 'container'].includes(value);
}

export function isServerStatus(value: unknown): value is ServerStatus {
  return typeof value === 'string' && ['active', 'inactive', 'maintenance'].includes(value);
}

export function isStackEnvironment(value: unknown): value is StackEnvironment {
  return typeof value === 'string' && ['prod', 'staging', 'test'].includes(value);
}

export function isConnectionType(value: unknown): value is ConnectionType {
  return typeof value === 'string' && ['network', 'dependency', 'data_flow'].includes(value);
}

export function isProtocol(value: unknown): value is Protocol {
  return typeof value === 'string' && ['tcp', 'udp', 'http', 'https'].includes(value);
}

// Object type guards
export function isServer(obj: unknown): obj is Server {
  if (!obj || typeof obj !== 'object') return false;
  
  const server = obj as Record<string, unknown>;
  
  return (
    typeof server.id === 'number' &&
    typeof server.name === 'string' &&
    isStackEnvironment(server.stack) &&
    isServerStatus(server.status) &&
    server.createdAt instanceof Date &&
    server.updatedAt instanceof Date &&
    (server.hostname === undefined || typeof server.hostname === 'string') &&
    (server.ipAddress === undefined || typeof server.ipAddress === 'string') &&
    (server.operatingSystem === undefined || typeof server.operatingSystem === 'string') &&
    (server.serverType === undefined || isServerType(server.serverType)) &&
    (server.description === undefined || typeof server.description === 'string')
  );
}

export function isConnection(obj: unknown): obj is Connection {
  if (!obj || typeof obj !== 'object') return false;
  
  const connection = obj as Record<string, unknown>;
  
  return (
    typeof connection.id === 'number' &&
    typeof connection.sourceServerId === 'number' &&
    typeof connection.targetServerId === 'number' &&
    connection.createdAt instanceof Date &&
    (connection.connectionType === undefined || isConnectionType(connection.connectionType)) &&
    (connection.port === undefined || typeof connection.port === 'number') &&
    (connection.protocol === undefined || isProtocol(connection.protocol)) &&
    (connection.description === undefined || typeof connection.description === 'string')
  );
}

// Utility functions for data transformation
export function transformDatabaseRowToServer(row: any): Server {
  return {
    id: row.id,
    name: row.name,
    hostname: row.hostname || undefined,
    ipAddress: row.ip_address || undefined,
    operatingSystem: row.operating_system || undefined,
    serverType: row.server_type || undefined,
    stack: row.stack,
    description: row.description || undefined,
    status: row.status,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at)
  };
}

export function transformDatabaseRowToConnection(row: any): Connection {
  return {
    id: row.id,
    sourceServerId: row.source_server_id,
    targetServerId: row.target_server_id,
    connectionType: row.connection_type || undefined,
    port: row.port || undefined,
    protocol: row.protocol || undefined,
    description: row.description || undefined,
    createdAt: new Date(row.created_at)
  };
}

export function transformServerToDatabase(server: Partial<Server>): Record<string, any> {
  const dbRow: Record<string, any> = {};
  
  if (server.name !== undefined) dbRow.name = server.name;
  if (server.hostname !== undefined) dbRow.hostname = server.hostname || null;
  if (server.ipAddress !== undefined) dbRow.ip_address = server.ipAddress || null;
  if (server.operatingSystem !== undefined) dbRow.operating_system = server.operatingSystem || null;
  if (server.serverType !== undefined) dbRow.server_type = server.serverType || null;
  if (server.stack !== undefined) dbRow.stack = server.stack;
  if (server.description !== undefined) dbRow.description = server.description || null;
  if (server.status !== undefined) dbRow.status = server.status;
  
  return dbRow;
}

export function transformConnectionToDatabase(connection: Partial<Connection>): Record<string, any> {
  const dbRow: Record<string, any> = {};
  
  if (connection.sourceServerId !== undefined) dbRow.source_server_id = connection.sourceServerId;
  if (connection.targetServerId !== undefined) dbRow.target_server_id = connection.targetServerId;
  if (connection.connectionType !== undefined) dbRow.connection_type = connection.connectionType || null;
  if (connection.port !== undefined) dbRow.port = connection.port || null;
  if (connection.protocol !== undefined) dbRow.protocol = connection.protocol || null;
  if (connection.description !== undefined) dbRow.description = connection.description || null;
  
  return dbRow;
}