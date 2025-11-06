// Simple in-memory database for demonstration purposes
// This replaces better-sqlite3 to avoid compilation issues

export interface Server {
  id: number;
  name: string;
  hostname?: string;
  ipAddress?: string;
  operatingSystem?: string;
  serverType: 'physical' | 'virtual' | 'container';
  stack: 'prod' | 'staging' | 'test';
  description?: string;
  status: 'active' | 'inactive' | 'maintenance';
  createdAt: string;
  updatedAt: string;
}

export interface Connection {
  id: number;
  sourceServerId: number;
  targetServerId: number;
  connectionType: 'network' | 'dependency' | 'data_flow';
  port?: number;
  protocol?: 'tcp' | 'udp' | 'http' | 'https';
  description?: string;
  createdAt: string;
}

export class SimpleDatabase {
  private static instance: SimpleDatabase;
  private servers: Map<number, Server> = new Map();
  private connections: Map<number, Connection> = new Map();
  private nextServerId = 1;
  private nextConnectionId = 1;

  public static getInstance(): SimpleDatabase {
    if (!SimpleDatabase.instance) {
      SimpleDatabase.instance = new SimpleDatabase();
    }
    return SimpleDatabase.instance;
  }

  // Server operations
  public createServer(data: Omit<Server, 'id' | 'createdAt' | 'updatedAt'>): Server {
    const server: Server = {
      ...data,
      id: this.nextServerId++,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    this.servers.set(server.id, server);
    return server;
  }

  public getServer(id: number): Server | undefined {
    return this.servers.get(id);
  }

  public getAllServers(): Server[] {
    return Array.from(this.servers.values());
  }

  public updateServer(id: number, data: Partial<Omit<Server, 'id' | 'createdAt'>>): Server | null {
    const existing = this.servers.get(id);
    if (!existing) return null;

    const updated: Server = {
      ...existing,
      ...data,
      updatedAt: new Date().toISOString()
    };
    
    this.servers.set(id, updated);
    return updated;
  }

  public deleteServer(id: number): boolean {
    // Delete associated connections first
    const connectionsToDelete = Array.from(this.connections.values())
      .filter(conn => conn.sourceServerId === id || conn.targetServerId === id);
    
    connectionsToDelete.forEach(conn => this.connections.delete(conn.id));
    
    return this.servers.delete(id);
  }

  public searchServers(params: {
    search?: string;
    stack?: string;
    status?: string;
    serverType?: string;
  }): Server[] {
    let results = Array.from(this.servers.values());

    if (params.search) {
      const searchLower = params.search.toLowerCase();
      results = results.filter(server => 
        server.name.toLowerCase().includes(searchLower) ||
        server.hostname?.toLowerCase().includes(searchLower) ||
        server.ipAddress?.includes(params.search!) ||
        server.description?.toLowerCase().includes(searchLower)
      );
    }

    if (params.stack) {
      results = results.filter(server => server.stack === params.stack);
    }

    if (params.status) {
      results = results.filter(server => server.status === params.status);
    }

    if (params.serverType) {
      results = results.filter(server => server.serverType === params.serverType);
    }

    return results;
  }

  // Connection operations
  public createConnection(data: Omit<Connection, 'id' | 'createdAt'>): Connection {
    // Validate servers exist
    if (!this.servers.has(data.sourceServerId) || !this.servers.has(data.targetServerId)) {
      throw new Error('Source or target server does not exist');
    }

    // Check for duplicate
    const existing = Array.from(this.connections.values()).find(conn =>
      conn.sourceServerId === data.sourceServerId &&
      conn.targetServerId === data.targetServerId &&
      conn.connectionType === data.connectionType
    );

    if (existing) {
      throw new Error('Connection already exists');
    }

    const connection: Connection = {
      ...data,
      id: this.nextConnectionId++,
      createdAt: new Date().toISOString()
    };
    
    this.connections.set(connection.id, connection);
    return connection;
  }

  public getConnection(id: number): Connection | undefined {
    return this.connections.get(id);
  }

  public getAllConnections(): Connection[] {
    return Array.from(this.connections.values());
  }

  public deleteConnection(id: number): boolean {
    return this.connections.delete(id);
  }

  public getConnectionsByServer(serverId: number): Connection[] {
    return Array.from(this.connections.values())
      .filter(conn => conn.sourceServerId === serverId || conn.targetServerId === serverId);
  }

  // Utility methods
  public clear(): void {
    this.servers.clear();
    this.connections.clear();
    this.nextServerId = 1;
    this.nextConnectionId = 1;
  }

  public seedSampleData(): void {
    // Create sample servers
    const servers = [
      {
        name: 'web-prod-01',
        hostname: 'web-prod-01.company.com',
        ipAddress: '10.0.1.10',
        operatingSystem: 'Ubuntu 22.04 LTS',
        serverType: 'virtual' as const,
        stack: 'prod' as const,
        description: 'Primary production web server',
        status: 'active' as const
      },
      {
        name: 'db-prod-01',
        hostname: 'db-prod-01.company.com',
        ipAddress: '10.0.1.20',
        operatingSystem: 'Ubuntu 22.04 LTS',
        serverType: 'physical' as const,
        stack: 'prod' as const,
        description: 'Production database server',
        status: 'active' as const
      },
      {
        name: 'web-staging-01',
        hostname: 'web-staging-01.company.com',
        ipAddress: '10.0.2.10',
        operatingSystem: 'Ubuntu 22.04 LTS',
        serverType: 'virtual' as const,
        stack: 'staging' as const,
        description: 'Staging web server',
        status: 'active' as const
      }
    ];

    const createdServers = servers.map(server => this.createServer(server));

    // Create sample connections
    this.createConnection({
      sourceServerId: createdServers[0].id,
      targetServerId: createdServers[1].id,
      connectionType: 'dependency',
      port: 5432,
      protocol: 'tcp',
      description: 'Web to database connection'
    });

    console.log(`Seeded ${createdServers.length} servers and 1 connection`);
  }

  public isHealthy(): boolean {
    return true; // Always healthy for in-memory database
  }

  public getInfo() {
    return {
      tables: ['servers', 'connections'],
      version: '1.0.0-memory',
      serverCount: this.servers.size,
      connectionCount: this.connections.size
    };
  }
}