import { BaseRepository } from './BaseRepository';
import { Connection, CreateConnectionRequest, UpdateConnectionRequest, ConnectionWithServers } from '../models/Connection';
import { transformDatabaseRowToConnection, transformConnectionToDatabase } from '../utils/typeGuards';

export class ConnectionRepository extends BaseRepository {

  public create(connectionData: CreateConnectionRequest): Connection {
    try {
      // Validate that both servers exist
      if (!this.serverExists(connectionData.sourceServerId)) {
        throw new Error('Source server does not exist');
      }
      if (!this.serverExists(connectionData.targetServerId)) {
        throw new Error('Target server does not exist');
      }

      // Check for duplicate connection
      if (this.connectionExists(connectionData.sourceServerId, connectionData.targetServerId, connectionData.connectionType)) {
        throw new Error('Connection already exists between these servers');
      }

      const dbData = transformConnectionToDatabase(connectionData);
      dbData.created_at = new Date().toISOString();

      const stmt = this.db.prepare(`
        INSERT INTO connections (
          source_server_id, target_server_id, connection_type, 
          port, protocol, description, created_at
        ) VALUES (
          @source_server_id, @target_server_id, @connection_type,
          @port, @protocol, @description, @created_at
        )
      `);

      const result = stmt.run(dbData);
      
      if (!result.lastInsertRowid) {
        throw new Error('Failed to create connection');
      }

      const created = this.findById(Number(result.lastInsertRowid));
      if (!created) {
        throw new Error('Failed to retrieve created connection');
      }

      return created;
    } catch (error) {
      this.handleError(error, 'create connection');
    }
  }

  public findById(id: number): Connection | null {
    try {
      const stmt = this.db.prepare('SELECT * FROM connections WHERE id = ?');
      const row = stmt.get(id);
      
      return row ? transformDatabaseRowToConnection(row) : null;
    } catch (error) {
      this.handleError(error, 'find connection by id');
    }
  }

  public findAll(): Connection[] {
    try {
      const stmt = this.db.prepare('SELECT * FROM connections ORDER BY created_at DESC');
      const rows = stmt.all();
      return rows.map(transformDatabaseRowToConnection);
    } catch (error) {
      this.handleError(error, 'find all connections');
    }
  }

  public findWithServerDetails(): ConnectionWithServers[] {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          c.*,
          s1.id as source_id, s1.name as source_name, s1.stack as source_stack,
          s2.id as target_id, s2.name as target_name, s2.stack as target_stack
        FROM connections c
        JOIN servers s1 ON c.source_server_id = s1.id
        JOIN servers s2 ON c.target_server_id = s2.id
        ORDER BY c.created_at DESC
      `);
      
      const rows = stmt.all();
      
      return rows.map((row: any) => ({
        ...transformDatabaseRowToConnection(row),
        sourceServer: {
          id: row.source_id,
          name: row.source_name,
          stack: row.source_stack
        },
        targetServer: {
          id: row.target_id,
          name: row.target_name,
          stack: row.target_stack
        }
      }));
    } catch (error) {
      this.handleError(error, 'find connections with server details');
    }
  }

  public findByServerId(serverId: number): Connection[] {
    try {
      const stmt = this.db.prepare(`
        SELECT * FROM connections 
        WHERE source_server_id = ? OR target_server_id = ?
        ORDER BY created_at DESC
      `);
      const rows = stmt.all(serverId, serverId);
      return rows.map(transformDatabaseRowToConnection);
    } catch (error) {
      this.handleError(error, 'find connections by server id');
    }
  }

  public findByServerIds(sourceId: number, targetId: number): Connection[] {
    try {
      const stmt = this.db.prepare(`
        SELECT * FROM connections 
        WHERE (source_server_id = ? AND target_server_id = ?)
           OR (source_server_id = ? AND target_server_id = ?)
        ORDER BY created_at DESC
      `);
      const rows = stmt.all(sourceId, targetId, targetId, sourceId);
      return rows.map(transformDatabaseRowToConnection);
    } catch (error) {
      this.handleError(error, 'find connections by server ids');
    }
  }

  public update(id: number, updateData: UpdateConnectionRequest): Connection | null {
    try {
      const existing = this.findById(id);
      if (!existing) {
        return null;
      }

      const dbData = transformConnectionToDatabase(updateData);

      // Build dynamic UPDATE query
      const updateFields = Object.keys(dbData);
      if (updateFields.length === 0) {
        return existing; // No changes to make
      }

      const setClause = updateFields.map(field => `${field} = @${field}`).join(', ');
      const stmt = this.db.prepare(`UPDATE connections SET ${setClause} WHERE id = @id`);
      
      const result = stmt.run({ ...dbData, id });
      
      if (result.changes === 0) {
        return null;
      }

      return this.findById(id);
    } catch (error) {
      this.handleError(error, 'update connection');
    }
  }

  public delete(id: number): boolean {
    try {
      const stmt = this.db.prepare('DELETE FROM connections WHERE id = ?');
      const result = stmt.run(id);
      return result.changes > 0;
    } catch (error) {
      this.handleError(error, 'delete connection');
    }
  }

  public deleteByServerId(serverId: number): number {
    try {
      const stmt = this.db.prepare(`
        DELETE FROM connections 
        WHERE source_server_id = ? OR target_server_id = ?
      `);
      const result = stmt.run(serverId, serverId);
      return result.changes;
    } catch (error) {
      this.handleError(error, 'delete connections by server id');
    }
  }

  public connectionExists(sourceId: number, targetId: number, connectionType?: string): boolean {
    try {
      let query = `
        SELECT 1 FROM connections 
        WHERE source_server_id = ? AND target_server_id = ?
      `;
      const params: any[] = [sourceId, targetId];

      if (connectionType) {
        query += ' AND connection_type = ?';
        params.push(connectionType);
      }

      const stmt = this.db.prepare(query);
      return !!stmt.get(...params);
    } catch (error) {
      this.handleError(error, 'check connection exists');
    }
  }

  private serverExists(serverId: number): boolean {
    try {
      const stmt = this.db.prepare('SELECT 1 FROM servers WHERE id = ?');
      return !!stmt.get(serverId);
    } catch (error) {
      this.handleError(error, 'check server exists');
    }
  }

  public getConnectionsByStack(stack: string): ConnectionWithServers[] {
    try {
      const stmt = this.db.prepare(`
        SELECT 
          c.*,
          s1.id as source_id, s1.name as source_name, s1.stack as source_stack,
          s2.id as target_id, s2.name as target_name, s2.stack as target_stack
        FROM connections c
        JOIN servers s1 ON c.source_server_id = s1.id
        JOIN servers s2 ON c.target_server_id = s2.id
        WHERE s1.stack = ? OR s2.stack = ?
        ORDER BY c.created_at DESC
      `);
      
      const rows = stmt.all(stack, stack);
      
      return rows.map((row: any) => ({
        ...transformDatabaseRowToConnection(row),
        sourceServer: {
          id: row.source_id,
          name: row.source_name,
          stack: row.source_stack
        },
        targetServer: {
          id: row.target_id,
          name: row.target_name,
          stack: row.target_stack
        }
      }));
    } catch (error) {
      this.handleError(error, 'get connections by stack');
    }
  }

  public deleteAll(): boolean {
    try {
      const stmt = this.db.prepare('DELETE FROM connections');
      const result = stmt.run();
      return result.changes >= 0; // Return true even if no rows were deleted
    } catch (error) {
      this.handleError(error, 'delete all connections');
    }
  }
}