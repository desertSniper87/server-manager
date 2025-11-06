import { BaseRepository } from './BaseRepository';
import { Server, CreateServerRequest, UpdateServerRequest, ServerSearchParams } from '../models/Server';
import { transformDatabaseRowToServer, transformServerToDatabase } from '../utils/typeGuards';

export class ServerRepository extends BaseRepository {
  
  public create(serverData: CreateServerRequest): Server {
    try {
      const dbData = transformServerToDatabase(serverData);
      dbData.created_at = new Date().toISOString();
      dbData.updated_at = new Date().toISOString();

      const stmt = this.db.prepare(`
        INSERT INTO servers (
          name, hostname, ip_address, operating_system, server_type, 
          stack, description, status, created_at, updated_at
        ) VALUES (
          @name, @hostname, @ip_address, @operating_system, @server_type,
          @stack, @description, @status, @created_at, @updated_at
        )
      `);

      const result = stmt.run(dbData);
      
      if (!result.lastInsertRowid) {
        throw new Error('Failed to create server');
      }

      const created = this.findById(Number(result.lastInsertRowid));
      if (!created) {
        throw new Error('Failed to retrieve created server');
      }

      return created;
    } catch (error) {
      this.handleError(error, 'create server');
    }
  }

  public findById(id: number): Server | null {
    try {
      const stmt = this.db.prepare('SELECT * FROM servers WHERE id = ?');
      const row = stmt.get(id);
      
      return row ? transformDatabaseRowToServer(row) : null;
    } catch (error) {
      this.handleError(error, 'find server by id');
    }
  }

  public findByName(name: string): Server | null {
    try {
      const stmt = this.db.prepare('SELECT * FROM servers WHERE name = ?');
      const row = stmt.get(name);
      
      return row ? transformDatabaseRowToServer(row) : null;
    } catch (error) {
      this.handleError(error, 'find server by name');
    }
  }

  public findAll(params: ServerSearchParams = {}): { servers: Server[]; total: number } {
    try {
      const {
        search,
        stack,
        status,
        serverType,
        sortBy = 'name',
        sortOrder = 'asc',
        limit = 50,
        offset = 0
      } = params;

      let whereClause = 'WHERE 1=1';
      const queryParams: any[] = [];

      // Build WHERE clause
      if (search) {
        whereClause += ' AND (name LIKE ? OR hostname LIKE ? OR ip_address LIKE ? OR description LIKE ?)';
        const searchPattern = `%${search}%`;
        queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern);
      }

      if (stack) {
        whereClause += ' AND stack = ?';
        queryParams.push(stack);
      }

      if (status) {
        whereClause += ' AND status = ?';
        queryParams.push(status);
      }

      if (serverType) {
        whereClause += ' AND server_type = ?';
        queryParams.push(serverType);
      }

      // Validate sortBy to prevent SQL injection
      const validSortColumns = ['id', 'name', 'hostname', 'stack', 'status', 'created_at', 'updated_at'];
      const safeSortBy = validSortColumns.includes(sortBy) ? sortBy : 'name';
      const safeSortOrder = sortOrder === 'desc' ? 'DESC' : 'ASC';

      // Get total count
      const countStmt = this.db.prepare(`SELECT COUNT(*) as count FROM servers ${whereClause}`);
      const countResult = countStmt.get(...queryParams) as { count: number };
      const total = countResult.count;

      // Get paginated results
      const dataStmt = this.db.prepare(`
        SELECT * FROM servers 
        ${whereClause} 
        ORDER BY ${safeSortBy} ${safeSortOrder}
        LIMIT ? OFFSET ?
      `);
      
      const rows = dataStmt.all(...queryParams, limit, offset);
      const servers = rows.map(transformDatabaseRowToServer);

      return { servers, total };
    } catch (error) {
      this.handleError(error, 'find all servers');
    }
  }

  public update(id: number, updateData: UpdateServerRequest): Server | null {
    try {
      const existing = this.findById(id);
      if (!existing) {
        return null;
      }

      const dbData = transformServerToDatabase(updateData);
      dbData.updated_at = new Date().toISOString();

      // Build dynamic UPDATE query
      const updateFields = Object.keys(dbData);
      if (updateFields.length === 1) { // Only updated_at
        return existing; // No changes to make
      }

      const setClause = updateFields.map(field => `${field} = @${field}`).join(', ');
      const stmt = this.db.prepare(`UPDATE servers SET ${setClause} WHERE id = @id`);
      
      const result = stmt.run({ ...dbData, id });
      
      if (result.changes === 0) {
        return null;
      }

      return this.findById(id);
    } catch (error) {
      this.handleError(error, 'update server');
    }
  }

  public delete(id: number): boolean {
    try {
      return this.executeInTransaction(() => {
        // First delete all connections involving this server
        const deleteConnectionsStmt = this.db.prepare(`
          DELETE FROM connections 
          WHERE source_server_id = ? OR target_server_id = ?
        `);
        deleteConnectionsStmt.run(id, id);

        // Then delete the server
        const deleteServerStmt = this.db.prepare('DELETE FROM servers WHERE id = ?');
        const result = deleteServerStmt.run(id);
        
        return result.changes > 0;
      });
    } catch (error) {
      this.handleError(error, 'delete server');
    }
  }

  public exists(id: number): boolean {
    try {
      const stmt = this.db.prepare('SELECT 1 FROM servers WHERE id = ?');
      return !!stmt.get(id);
    } catch (error) {
      this.handleError(error, 'check server exists');
    }
  }

  public getServersByStack(stack: string): Server[] {
    try {
      const stmt = this.db.prepare('SELECT * FROM servers WHERE stack = ? ORDER BY name');
      const rows = stmt.all(stack);
      return rows.map(transformDatabaseRowToServer);
    } catch (error) {
      this.handleError(error, 'get servers by stack');
    }
  }

  public getConnectionCount(serverId: number): number {
    try {
      const stmt = this.db.prepare(`
        SELECT COUNT(*) as count FROM connections 
        WHERE source_server_id = ? OR target_server_id = ?
      `);
      const result = stmt.get(serverId, serverId) as { count: number };
      return result.count;
    } catch (error) {
      this.handleError(error, 'get connection count');
    }
  }

  public deleteAll(): boolean {
    try {
      return this.executeInTransaction(() => {
        // First delete all connections
        const deleteConnectionsStmt = this.db.prepare('DELETE FROM connections');
        deleteConnectionsStmt.run();

        // Then delete all servers
        const deleteServersStmt = this.db.prepare('DELETE FROM servers');
        const result = deleteServersStmt.run();
        
        return result.changes >= 0; // Return true even if no rows were deleted
      });
    } catch (error) {
      this.handleError(error, 'delete all servers');
    }
  }
}