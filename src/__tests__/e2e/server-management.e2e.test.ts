import request from 'supertest';
import express from 'express';
import { DatabaseManager } from '../../database/DatabaseManager';
import { DataSeeder } from '../../database/DataSeeder';
import { config } from '../../config/AppConfig';

// Import the server setup
import '../../server';

describe('Server Management E2E Tests', () => {
  let app: express.Application;
  let dbManager: DatabaseManager;
  let dataSeeder: DataSeeder;
  let testServerId: number;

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
    const visualizationRoutes = require('../../api/visualization').default;
    
    app.use('/api/servers', serverRoutes);
    app.use('/api/connections', connectionRoutes);
    app.use('/api/visualization', visualizationRoutes);
  });

  beforeEach(async () => {
    // Clear data before each test
    await dataSeeder.clearAllData();
  });

  afterAll(async () => {
    if (dbManager) {
      await dbManager.gracefulShutdown();
    }
  });

  describe('Complete Server Management Workflow', () => {
    test('should create, read, update, and delete a server', async () => {
      // Step 1: Create a new server
      const newServer = {
        name: 'test-server-01',
        hostname: 'test-server-01.example.com',
        ipAddress: '192.168.1.100',
        operatingSystem: 'Ubuntu 22.04 LTS',
        serverType: 'virtual',
        stack: 'test',
        description: 'Test server for E2E testing',
        status: 'active'
      };

      const createResponse = await request(app)
        .post('/api/servers')
        .send(newServer)
        .expect(201);

      expect(createResponse.body).toMatchObject({
        name: newServer.name,
        hostname: newServer.hostname,
        ipAddress: newServer.ipAddress,
        stack: newServer.stack
      });
      expect(createResponse.body.id).toBeDefined();
      testServerId = createResponse.body.id;

      // Step 2: Read the created server
      const getResponse = await request(app)
        .get(`/api/servers/${testServerId}`)
        .expect(200);

      expect(getResponse.body).toMatchObject(newServer);

      // Step 3: List all servers (should include our new server)
      const listResponse = await request(app)
        .get('/api/servers')
        .expect(200);

      expect(Array.isArray(listResponse.body)).toBe(true);
      expect(listResponse.body).toHaveLength(1);
      expect(listResponse.body[0]).toMatchObject(newServer);

      // Step 4: Update the server
      const updateData = {
        description: 'Updated test server description',
        status: 'maintenance'
      };

      const updateResponse = await request(app)
        .put(`/api/servers/${testServerId}`)
        .send(updateData)
        .expect(200);

      expect(updateResponse.body.description).toBe(updateData.description);
      expect(updateResponse.body.status).toBe(updateData.status);

      // Step 5: Search for servers
      const searchResponse = await request(app)
        .get('/api/servers?search=test-server')
        .expect(200);

      expect(searchResponse.body).toHaveLength(1);
      expect(searchResponse.body[0].name).toBe(newServer.name);

      // Step 6: Filter by stack
      const stackResponse = await request(app)
        .get('/api/servers?stack=test')
        .expect(200);

      expect(stackResponse.body).toHaveLength(1);

      // Step 7: Delete the server
      await request(app)
        .delete(`/api/servers/${testServerId}`)
        .expect(204);

      // Step 8: Verify deletion
      await request(app)
        .get(`/api/servers/${testServerId}`)
        .expect(404);

      const finalListResponse = await request(app)
        .get('/api/servers')
        .expect(200);

      expect(finalListResponse.body).toHaveLength(0);
    });

    test('should handle server validation errors', async () => {
      // Test missing required fields
      const invalidServer = {
        hostname: 'invalid-server.example.com'
        // Missing required 'name' field
      };

      await request(app)
        .post('/api/servers')
        .send(invalidServer)
        .expect(400);

      // Test invalid IP address
      const invalidIpServer = {
        name: 'invalid-ip-server',
        ipAddress: '999.999.999.999',
        serverType: 'virtual',
        stack: 'test'
      };

      await request(app)
        .post('/api/servers')
        .send(invalidIpServer)
        .expect(400);

      // Test invalid stack value
      const invalidStackServer = {
        name: 'invalid-stack-server',
        serverType: 'virtual',
        stack: 'invalid-stack'
      };

      await request(app)
        .post('/api/servers')
        .send(invalidStackServer)
        .expect(400);
    });

    test('should handle duplicate server names', async () => {
      const server1 = {
        name: 'duplicate-server',
        serverType: 'virtual',
        stack: 'test'
      };

      // Create first server
      await request(app)
        .post('/api/servers')
        .send(server1)
        .expect(201);

      // Try to create second server with same name
      await request(app)
        .post('/api/servers')
        .send(server1)
        .expect(400);
    });

    test('should support server sorting and pagination', async () => {
      // Create multiple servers
      const servers = [
        { name: 'alpha-server', serverType: 'virtual', stack: 'test' },
        { name: 'beta-server', serverType: 'virtual', stack: 'prod' },
        { name: 'gamma-server', serverType: 'physical', stack: 'staging' }
      ];

      for (const server of servers) {
        await request(app)
          .post('/api/servers')
          .send(server)
          .expect(201);
      }

      // Test sorting by name (ascending)
      const sortedResponse = await request(app)
        .get('/api/servers?sortBy=name&sortOrder=asc')
        .expect(200);

      expect(sortedResponse.body[0].name).toBe('alpha-server');
      expect(sortedResponse.body[1].name).toBe('beta-server');
      expect(sortedResponse.body[2].name).toBe('gamma-server');

      // Test sorting by name (descending)
      const sortedDescResponse = await request(app)
        .get('/api/servers?sortBy=name&sortOrder=desc')
        .expect(200);

      expect(sortedDescResponse.body[0].name).toBe('gamma-server');
      expect(sortedDescResponse.body[2].name).toBe('alpha-server');

      // Test filtering by stack
      const prodResponse = await request(app)
        .get('/api/servers?stack=prod')
        .expect(200);

      expect(prodResponse.body).toHaveLength(1);
      expect(prodResponse.body[0].name).toBe('beta-server');
    });
  });

  describe('Server Error Handling', () => {
    test('should handle non-existent server operations', async () => {
      const nonExistentId = 99999;

      // Test GET non-existent server
      await request(app)
        .get(`/api/servers/${nonExistentId}`)
        .expect(404);

      // Test UPDATE non-existent server
      await request(app)
        .put(`/api/servers/${nonExistentId}`)
        .send({ description: 'Updated description' })
        .expect(404);

      // Test DELETE non-existent server
      await request(app)
        .delete(`/api/servers/${nonExistentId}`)
        .expect(404);
    });

    test('should handle malformed requests', async () => {
      // Test invalid JSON
      await request(app)
        .post('/api/servers')
        .send('invalid json')
        .expect(400);

      // Test invalid server ID in URL
      await request(app)
        .get('/api/servers/invalid-id')
        .expect(400);
    });
  });
});