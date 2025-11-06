import request from 'supertest';
import express from 'express';
import { DatabaseManager } from '../../database/DatabaseManager';
import { DataSeeder } from '../../database/DataSeeder';

describe('Visualization Workflow E2E Tests', () => {
  let app: express.Application;
  let dbManager: DatabaseManager;
  let dataSeeder: DataSeeder;
  let serverIds: number[] = [];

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
    serverIds = [];
  });

  afterAll(async () => {
    if (dbManager) {
      await dbManager.gracefulShutdown();
    }
  });

  describe('Complete Visualization Workflow', () => {
    test('should create infrastructure and generate visualization', async () => {
      // Step 1: Create servers across different stacks
      const servers = [
        {
          name: 'web-prod-01',
          hostname: 'web-prod-01.example.com',
          ipAddress: '10.0.1.10',
          serverType: 'virtual',
          stack: 'prod',
          status: 'active'
        },
        {
          name: 'db-prod-01',
          hostname: 'db-prod-01.example.com',
          ipAddress: '10.0.1.20',
          serverType: 'physical',
          stack: 'prod',
          status: 'active'
        },
        {
          name: 'web-staging-01',
          hostname: 'web-staging-01.example.com',
          ipAddress: '10.0.2.10',
          serverType: 'virtual',
          stack: 'staging',
          status: 'active'
        },
        {
          name: 'db-staging-01',
          hostname: 'db-staging-01.example.com',
          ipAddress: '10.0.2.20',
          serverType: 'virtual',
          stack: 'staging',
          status: 'active'
        }
      ];

      // Create all servers
      for (const server of servers) {
        const response = await request(app)
          .post('/api/servers')
          .send(server)
          .expect(201);
        serverIds.push(response.body.id);
      }

      // Step 2: Create connections between servers
      const connections = [
        {
          sourceServerId: serverIds[0], // web-prod-01
          targetServerId: serverIds[1], // db-prod-01
          connectionType: 'dependency',
          port: 5432,
          protocol: 'tcp',
          description: 'Production web to database'
        },
        {
          sourceServerId: serverIds[2], // web-staging-01
          targetServerId: serverIds[3], // db-staging-01
          connectionType: 'dependency',
          port: 5432,
          protocol: 'tcp',
          description: 'Staging web to database'
        }
      ];

      for (const connection of connections) {
        await request(app)
          .post('/api/connections')
          .send(connection)
          .expect(201);
      }

      // Step 3: Generate visualization for all stacks
      const allStacksResponse = await request(app)
        .get('/api/visualization/diagram')
        .expect(200);

      expect(typeof allStacksResponse.text).toBe('string');
      expect(allStacksResponse.text.length).toBeGreaterThan(0);
      // Should contain references to all servers
      expect(allStacksResponse.text).toContain('web-prod-01');
      expect(allStacksResponse.text).toContain('db-prod-01');
      expect(allStacksResponse.text).toContain('web-staging-01');
      expect(allStacksResponse.text).toContain('db-staging-01');

      // Step 4: Generate visualization filtered by production stack
      const prodStackResponse = await request(app)
        .get('/api/visualization/diagram?stack=prod')
        .expect(200);

      expect(typeof prodStackResponse.text).toBe('string');
      expect(prodStackResponse.text.length).toBeGreaterThan(0);
      // Should contain only production servers
      expect(prodStackResponse.text).toContain('web-prod-01');
      expect(prodStackResponse.text).toContain('db-prod-01');
      expect(prodStackResponse.text).not.toContain('web-staging-01');
      expect(prodStackResponse.text).not.toContain('db-staging-01');

      // Step 5: Generate visualization filtered by staging stack
      const stagingStackResponse = await request(app)
        .get('/api/visualization/diagram?stack=staging')
        .expect(200);

      expect(typeof stagingStackResponse.text).toBe('string');
      expect(stagingStackResponse.text.length).toBeGreaterThan(0);
      // Should contain only staging servers
      expect(stagingStackResponse.text).toContain('web-staging-01');
      expect(stagingStackResponse.text).toContain('db-staging-01');
      expect(stagingStackResponse.text).not.toContain('web-prod-01');
      expect(stagingStackResponse.text).not.toContain('db-prod-01');

      // Step 6: Test empty stack filter
      const testStackResponse = await request(app)
        .get('/api/visualization/diagram?stack=test')
        .expect(404); // Should return 404 when no servers in stack

      expect(testStackResponse.body.error).toBeDefined();
    });

    test('should handle visualization updates when infrastructure changes', async () => {
      // Create initial server
      const server = {
        name: 'test-server-01',
        serverType: 'virtual',
        stack: 'test',
        status: 'active'
      };

      const serverResponse = await request(app)
        .post('/api/servers')
        .send(server)
        .expect(201);
      const serverId = serverResponse.body.id;

      // Generate initial visualization
      const initialVizResponse = await request(app)
        .get('/api/visualization/diagram')
        .expect(200);

      expect(initialVizResponse.text).toContain('test-server-01');

      // Update server name
      await request(app)
        .put(`/api/servers/${serverId}`)
        .send({ name: 'updated-server-01' })
        .expect(200);

      // Generate updated visualization
      const updatedVizResponse = await request(app)
        .get('/api/visualization/diagram')
        .expect(200);

      expect(updatedVizResponse.text).toContain('updated-server-01');
      expect(updatedVizResponse.text).not.toContain('test-server-01');

      // Delete server
      await request(app)
        .delete(`/api/servers/${serverId}`)
        .expect(204);

      // Visualization should now return 404 (no servers)
      await request(app)
        .get('/api/visualization/diagram')
        .expect(404);
    });

    test('should handle complex network topologies', async () => {
      // Create a more complex topology: Load Balancer -> Web Servers -> Database
      const servers = [
        { name: 'lb-01', serverType: 'virtual', stack: 'prod', description: 'Load Balancer' },
        { name: 'web-01', serverType: 'virtual', stack: 'prod', description: 'Web Server 1' },
        { name: 'web-02', serverType: 'virtual', stack: 'prod', description: 'Web Server 2' },
        { name: 'db-01', serverType: 'physical', stack: 'prod', description: 'Database Server' },
        { name: 'cache-01', serverType: 'virtual', stack: 'prod', description: 'Cache Server' }
      ];

      // Create servers
      const createdServers = [];
      for (const server of servers) {
        const response = await request(app)
          .post('/api/servers')
          .send(server)
          .expect(201);
        createdServers.push(response.body);
      }

      // Create complex connections
      const connections = [
        // Load balancer to web servers
        {
          sourceServerId: createdServers[0].id, // lb-01
          targetServerId: createdServers[1].id, // web-01
          connectionType: 'network',
          port: 80,
          protocol: 'http'
        },
        {
          sourceServerId: createdServers[0].id, // lb-01
          targetServerId: createdServers[2].id, // web-02
          connectionType: 'network',
          port: 80,
          protocol: 'http'
        },
        // Web servers to database
        {
          sourceServerId: createdServers[1].id, // web-01
          targetServerId: createdServers[3].id, // db-01
          connectionType: 'dependency',
          port: 5432,
          protocol: 'tcp'
        },
        {
          sourceServerId: createdServers[2].id, // web-02
          targetServerId: createdServers[3].id, // db-01
          connectionType: 'dependency',
          port: 5432,
          protocol: 'tcp'
        },
        // Web servers to cache
        {
          sourceServerId: createdServers[1].id, // web-01
          targetServerId: createdServers[4].id, // cache-01
          connectionType: 'network',
          port: 6379,
          protocol: 'tcp'
        },
        {
          sourceServerId: createdServers[2].id, // web-02
          targetServerId: createdServers[4].id, // cache-01
          connectionType: 'network',
          port: 6379,
          protocol: 'tcp'
        }
      ];

      for (const connection of connections) {
        await request(app)
          .post('/api/connections')
          .send(connection)
          .expect(201);
      }

      // Generate visualization
      const vizResponse = await request(app)
        .get('/api/visualization/diagram')
        .expect(200);

      // Verify all servers are included
      servers.forEach(server => {
        expect(vizResponse.text).toContain(server.name);
      });

      // Verify the diagram contains connection information
      expect(vizResponse.text).toContain('->'); // D2 connection syntax
    });
  });

  describe('Visualization Error Handling', () => {
    test('should handle empty infrastructure', async () => {
      // Try to generate visualization with no servers
      await request(app)
        .get('/api/visualization/diagram')
        .expect(404);
    });

    test('should handle invalid stack filters', async () => {
      // Create a server first
      await request(app)
        .post('/api/servers')
        .send({
          name: 'test-server',
          serverType: 'virtual',
          stack: 'prod'
        })
        .expect(201);

      // Test invalid stack parameter
      const response = await request(app)
        .get('/api/visualization/diagram?stack=invalid-stack')
        .expect(400);

      expect(response.body.error).toBeDefined();
    });

    test('should handle servers without connections', async () => {
      // Create isolated servers (no connections)
      const servers = [
        { name: 'isolated-01', serverType: 'virtual', stack: 'test' },
        { name: 'isolated-02', serverType: 'virtual', stack: 'test' }
      ];

      for (const server of servers) {
        await request(app)
          .post('/api/servers')
          .send(server)
          .expect(201);
      }

      // Should still generate visualization even without connections
      const vizResponse = await request(app)
        .get('/api/visualization/diagram')
        .expect(200);

      expect(vizResponse.text).toContain('isolated-01');
      expect(vizResponse.text).toContain('isolated-02');
    });
  });

  describe('Visualization Performance', () => {
    test('should handle large number of servers and connections', async () => {
      // Create many servers
      const serverCount = 20;
      const createdServers = [];

      for (let i = 1; i <= serverCount; i++) {
        const server = {
          name: `server-${i.toString().padStart(2, '0')}`,
          serverType: 'virtual',
          stack: i <= 10 ? 'prod' : 'staging'
        };

        const response = await request(app)
          .post('/api/servers')
          .send(server)
          .expect(201);
        createdServers.push(response.body);
      }

      // Create connections between adjacent servers
      for (let i = 0; i < createdServers.length - 1; i++) {
        await request(app)
          .post('/api/connections')
          .send({
            sourceServerId: createdServers[i].id,
            targetServerId: createdServers[i + 1].id,
            connectionType: 'network',
            port: 80
          })
          .expect(201);
      }

      // Generate visualization - should complete within reasonable time
      const startTime = Date.now();
      const vizResponse = await request(app)
        .get('/api/visualization/diagram')
        .expect(200);
      const endTime = Date.now();

      expect(endTime - startTime).toBeLessThan(5000); // Should complete within 5 seconds
      expect(vizResponse.text.length).toBeGreaterThan(0);
    });
  });
});