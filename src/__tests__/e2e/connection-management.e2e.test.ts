import request from 'supertest';
import express from 'express';
import { DatabaseManager } from '../../database/DatabaseManager';
import { DataSeeder } from '../../database/DataSeeder';

describe('Connection Management E2E Tests', () => {
  let app: express.Application;
  let dbManager: DatabaseManager;
  let dataSeeder: DataSeeder;
  let server1Id: number;
  let server2Id: number;
  let connectionId: number;

  beforeAll(async () => {
    // Initialize test database
    dbManager = DatabaseManager.getInstance({
      path: ':memory:',
      verbose: false
    });
    
    dataSeeder = new DataSeeder();
    
    // Create Express app for testing
    app = express();
    app.use(express.json());
    
    // Import and use routes
    const serverRoutes = require('../../api/servers').default;
    const connectionRoutes = require('../../api/connections').default;
    
    app.use('/api/servers', serverRoutes);
    app.use('/api/connections', connectionRoutes);
  });

  beforeEach(async () => {
    // Clear data before each test
    await dataSeeder.clearAllData();
    
    // Create test servers for connection tests
    const server1 = {
      name: 'web-server-01',
      hostname: 'web-01.example.com',
      ipAddress: '192.168.1.10',
      serverType: 'virtual',
      stack: 'prod',
      status: 'active'
    };

    const server2 = {
      name: 'db-server-01',
      hostname: 'db-01.example.com',
      ipAddress: '192.168.1.20',
      serverType: 'virtual',
      stack: 'prod',
      status: 'active'
    };

    const server1Response = await request(app)
      .post('/api/servers')
      .send(server1);
    server1Id = server1Response.body.id;

    const server2Response = await request(app)
      .post('/api/servers')
      .send(server2);
    server2Id = server2Response.body.id;
  });

  afterAll(async () => {
    if (dbManager) {
      await dbManager.gracefulShutdown();
    }
  });

  describe('Complete Connection Management Workflow', () => {
    test('should create, read, and delete connections', async () => {
      // Step 1: Create a new connection
      const newConnection = {
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'dependency',
        port: 5432,
        protocol: 'tcp',
        description: 'Web server to database connection'
      };

      const createResponse = await request(app)
        .post('/api/connections')
        .send(newConnection)
        .expect(201);

      expect(createResponse.body).toMatchObject({
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'dependency',
        port: 5432,
        protocol: 'tcp'
      });
      expect(createResponse.body.id).toBeDefined();
      connectionId = createResponse.body.id;

      // Step 2: List all connections
      const listResponse = await request(app)
        .get('/api/connections')
        .expect(200);

      expect(Array.isArray(listResponse.body)).toBe(true);
      expect(listResponse.body).toHaveLength(1);
      expect(listResponse.body[0]).toMatchObject(newConnection);

      // Step 3: Delete the connection
      await request(app)
        .delete(`/api/connections/${connectionId}`)
        .expect(204);

      // Step 4: Verify deletion
      const finalListResponse = await request(app)
        .get('/api/connections')
        .expect(200);

      expect(finalListResponse.body).toHaveLength(0);
    });

    test('should handle multiple connection types', async () => {
      const connections = [
        {
          sourceServerId: server1Id,
          targetServerId: server2Id,
          connectionType: 'network',
          port: 80,
          protocol: 'http',
          description: 'HTTP connection'
        },
        {
          sourceServerId: server1Id,
          targetServerId: server2Id,
          connectionType: 'dependency',
          port: 5432,
          protocol: 'tcp',
          description: 'Database dependency'
        },
        {
          sourceServerId: server2Id,
          targetServerId: server1Id,
          connectionType: 'data_flow',
          description: 'Data flow back to web server'
        }
      ];

      // Create all connections
      const createdConnections = [];
      for (const connection of connections) {
        const response = await request(app)
          .post('/api/connections')
          .send(connection)
          .expect(201);
        createdConnections.push(response.body);
      }

      // Verify all connections exist
      const listResponse = await request(app)
        .get('/api/connections')
        .expect(200);

      expect(listResponse.body).toHaveLength(3);

      // Verify each connection type
      const networkConnection = listResponse.body.find(c => c.connectionType === 'network');
      const dependencyConnection = listResponse.body.find(c => c.connectionType === 'dependency');
      const dataFlowConnection = listResponse.body.find(c => c.connectionType === 'data_flow');

      expect(networkConnection).toBeDefined();
      expect(dependencyConnection).toBeDefined();
      expect(dataFlowConnection).toBeDefined();

      expect(networkConnection.port).toBe(80);
      expect(dependencyConnection.port).toBe(5432);
      expect(dataFlowConnection.port).toBeNull();
    });

    test('should cascade delete connections when server is deleted', async () => {
      // Create a connection
      const connection = {
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'network',
        port: 80,
        protocol: 'http'
      };

      await request(app)
        .post('/api/connections')
        .send(connection)
        .expect(201);

      // Verify connection exists
      const listResponse = await request(app)
        .get('/api/connections')
        .expect(200);
      expect(listResponse.body).toHaveLength(1);

      // Delete one of the servers
      await request(app)
        .delete(`/api/servers/${server1Id}`)
        .expect(204);

      // Verify connection was cascade deleted
      const finalListResponse = await request(app)
        .get('/api/connections')
        .expect(200);
      expect(finalListResponse.body).toHaveLength(0);
    });
  });

  describe('Connection Validation', () => {
    test('should prevent invalid connections', async () => {
      // Test missing required fields
      const invalidConnection = {
        sourceServerId: server1Id
        // Missing targetServerId and connectionType
      };

      await request(app)
        .post('/api/connections')
        .send(invalidConnection)
        .expect(400);

      // Test non-existent source server
      const nonExistentSourceConnection = {
        sourceServerId: 99999,
        targetServerId: server2Id,
        connectionType: 'network'
      };

      await request(app)
        .post('/api/connections')
        .send(nonExistentSourceConnection)
        .expect(400);

      // Test non-existent target server
      const nonExistentTargetConnection = {
        sourceServerId: server1Id,
        targetServerId: 99999,
        connectionType: 'network'
      };

      await request(app)
        .post('/api/connections')
        .send(nonExistentTargetConnection)
        .expect(400);

      // Test self-connection (same source and target)
      const selfConnection = {
        sourceServerId: server1Id,
        targetServerId: server1Id,
        connectionType: 'network'
      };

      await request(app)
        .post('/api/connections')
        .send(selfConnection)
        .expect(400);
    });

    test('should prevent duplicate connections', async () => {
      const connection = {
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'network',
        port: 80,
        protocol: 'http'
      };

      // Create first connection
      await request(app)
        .post('/api/connections')
        .send(connection)
        .expect(201);

      // Try to create duplicate connection
      await request(app)
        .post('/api/connections')
        .send(connection)
        .expect(400);
    });

    test('should validate port ranges', async () => {
      // Test invalid port (too low)
      const lowPortConnection = {
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'network',
        port: 0
      };

      await request(app)
        .post('/api/connections')
        .send(lowPortConnection)
        .expect(400);

      // Test invalid port (too high)
      const highPortConnection = {
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'network',
        port: 65536
      };

      await request(app)
        .post('/api/connections')
        .send(highPortConnection)
        .expect(400);

      // Test valid port
      const validPortConnection = {
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'network',
        port: 8080
      };

      await request(app)
        .post('/api/connections')
        .send(validPortConnection)
        .expect(201);
    });

    test('should validate connection types and protocols', async () => {
      // Test invalid connection type
      const invalidTypeConnection = {
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'invalid_type'
      };

      await request(app)
        .post('/api/connections')
        .send(invalidTypeConnection)
        .expect(400);

      // Test invalid protocol
      const invalidProtocolConnection = {
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'network',
        protocol: 'invalid_protocol'
      };

      await request(app)
        .post('/api/connections')
        .send(invalidProtocolConnection)
        .expect(400);

      // Test valid combinations
      const validConnections = [
        {
          sourceServerId: server1Id,
          targetServerId: server2Id,
          connectionType: 'network',
          protocol: 'tcp'
        },
        {
          sourceServerId: server1Id,
          targetServerId: server2Id,
          connectionType: 'dependency',
          protocol: 'http'
        },
        {
          sourceServerId: server1Id,
          targetServerId: server2Id,
          connectionType: 'data_flow',
          protocol: 'https'
        }
      ];

      for (const connection of validConnections) {
        await request(app)
          .post('/api/connections')
          .send(connection)
          .expect(201);
      }
    });
  });

  describe('Connection Error Handling', () => {
    test('should handle non-existent connection operations', async () => {
      const nonExistentId = 99999;

      // Test DELETE non-existent connection
      await request(app)
        .delete(`/api/connections/${nonExistentId}`)
        .expect(404);
    });

    test('should handle malformed connection requests', async () => {
      // Test invalid JSON
      await request(app)
        .post('/api/connections')
        .send('invalid json')
        .expect(400);

      // Test invalid connection ID in URL
      await request(app)
        .delete('/api/connections/invalid-id')
        .expect(400);
    });
  });
});