import request from 'supertest';
import express from 'express';
import { DatabaseManager } from '../../database/DatabaseManager';
import { DataSeeder } from '../../database/DataSeeder';

describe('Application Integration E2E Tests', () => {
  let app: express.Application;
  let dbManager: DatabaseManager;
  let dataSeeder: DataSeeder;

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

    // Add health check endpoint
    app.get('/api/health', async (req, res) => {
      try {
        const dbHealthy = dbManager?.isHealthy() || false;
        const dbInfo = dbManager?.getInfo();
        
        res.status(dbHealthy ? 200 : 503).json({
          status: dbHealthy ? 'OK' : 'ERROR',
          message: 'Server Infrastructure Tracker API',
          timestamp: new Date().toISOString(),
          database: {
            healthy: dbHealthy,
            tables: dbInfo?.tables || [],
            version: dbInfo?.version || 'unknown'
          }
        });
      } catch (error) {
        res.status(503).json({
          status: 'ERROR',
          message: 'Health check failed',
          error: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString()
        });
      }
    });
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

  describe('Application Health and Status', () => {
    test('should provide healthy status when database is working', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'OK',
        message: 'Server Infrastructure Tracker API',
        database: {
          healthy: true,
          tables: expect.arrayContaining(['servers', 'connections'])
        }
      });
      expect(response.body.timestamp).toBeDefined();
    });

    test('should handle API errors gracefully', async () => {
      // Test invalid endpoints
      await request(app)
        .get('/api/nonexistent')
        .expect(404);

      // Test malformed requests
      await request(app)
        .post('/api/servers')
        .send('invalid json')
        .expect(400);
    });
  });

  describe('Complete Application Workflows', () => {
    test('should support full infrastructure lifecycle', async () => {
      // Step 1: Start with empty system
      let healthResponse = await request(app)
        .get('/api/health')
        .expect(200);
      expect(healthResponse.body.status).toBe('OK');

      // Step 2: Create infrastructure components
      const servers = [
        {
          name: 'web-prod-01',
          hostname: 'web-prod-01.company.com',
          ipAddress: '10.0.1.10',
          operatingSystem: 'Ubuntu 22.04 LTS',
          serverType: 'virtual',
          stack: 'prod',
          description: 'Production web server',
          status: 'active'
        },
        {
          name: 'db-prod-01',
          hostname: 'db-prod-01.company.com',
          ipAddress: '10.0.1.20',
          operatingSystem: 'Ubuntu 22.04 LTS',
          serverType: 'physical',
          stack: 'prod',
          description: 'Production database server',
          status: 'active'
        },
        {
          name: 'lb-prod-01',
          hostname: 'lb-prod-01.company.com',
          ipAddress: '10.0.1.5',
          operatingSystem: 'Ubuntu 22.04 LTS',
          serverType: 'virtual',
          stack: 'prod',
          description: 'Production load balancer',
          status: 'active'
        }
      ];

      const createdServers = [];
      for (const server of servers) {
        const response = await request(app)
          .post('/api/servers')
          .send(server)
          .expect(201);
        createdServers.push(response.body);
      }

      // Step 3: Create connections
      const connections = [
        {
          sourceServerId: createdServers[2].id, // lb-prod-01
          targetServerId: createdServers[0].id, // web-prod-01
          connectionType: 'network',
          port: 80,
          protocol: 'http',
          description: 'Load balancer to web server'
        },
        {
          sourceServerId: createdServers[0].id, // web-prod-01
          targetServerId: createdServers[1].id, // db-prod-01
          connectionType: 'dependency',
          port: 5432,
          protocol: 'tcp',
          description: 'Web server to database'
        }
      ];

      const createdConnections = [];
      for (const connection of connections) {
        const response = await request(app)
          .post('/api/connections')
          .send(connection)
          .expect(201);
        createdConnections.push(response.body);
      }

      // Step 4: Verify complete system state
      const serversResponse = await request(app)
        .get('/api/servers')
        .expect(200);
      expect(serversResponse.body).toHaveLength(3);

      const connectionsResponse = await request(app)
        .get('/api/connections')
        .expect(200);
      expect(connectionsResponse.body).toHaveLength(2);

      // Step 5: Generate and verify visualization
      const vizResponse = await request(app)
        .get('/api/visualization/diagram')
        .expect(200);
      
      servers.forEach(server => {
        expect(vizResponse.text).toContain(server.name);
      });

      // Step 6: Test filtering and search
      const prodServersResponse = await request(app)
        .get('/api/servers?stack=prod')
        .expect(200);
      expect(prodServersResponse.body).toHaveLength(3);

      const webServersResponse = await request(app)
        .get('/api/servers?search=web')
        .expect(200);
      expect(webServersResponse.body).toHaveLength(1);
      expect(webServersResponse.body[0].name).toBe('web-prod-01');

      // Step 7: Test updates
      const updatedServer = await request(app)
        .put(`/api/servers/${createdServers[0].id}`)
        .send({ 
          description: 'Updated production web server',
          status: 'maintenance'
        })
        .expect(200);
      
      expect(updatedServer.body.description).toBe('Updated production web server');
      expect(updatedServer.body.status).toBe('maintenance');

      // Step 8: Test cascade deletion
      await request(app)
        .delete(`/api/servers/${createdServers[0].id}`)
        .expect(204);

      // Verify server is deleted
      await request(app)
        .get(`/api/servers/${createdServers[0].id}`)
        .expect(404);

      // Verify connections involving this server are also deleted
      const remainingConnectionsResponse = await request(app)
        .get('/api/connections')
        .expect(200);
      expect(remainingConnectionsResponse.body).toHaveLength(0);

      // Step 9: Verify system still healthy
      healthResponse = await request(app)
        .get('/api/health')
        .expect(200);
      expect(healthResponse.body.status).toBe('OK');
    });

    test('should handle concurrent operations', async () => {
      // Create multiple servers concurrently
      const serverPromises = [];
      for (let i = 1; i <= 5; i++) {
        const serverPromise = request(app)
          .post('/api/servers')
          .send({
            name: `concurrent-server-${i}`,
            serverType: 'virtual',
            stack: 'test'
          });
        serverPromises.push(serverPromise);
      }

      const serverResponses = await Promise.all(serverPromises);
      
      // All should succeed
      serverResponses.forEach(response => {
        expect(response.status).toBe(201);
      });

      // Verify all servers were created
      const listResponse = await request(app)
        .get('/api/servers')
        .expect(200);
      expect(listResponse.body).toHaveLength(5);
    });

    test('should maintain data consistency under stress', async () => {
      // Create base infrastructure
      const server1Response = await request(app)
        .post('/api/servers')
        .send({
          name: 'stress-server-1',
          serverType: 'virtual',
          stack: 'test'
        })
        .expect(201);

      const server2Response = await request(app)
        .post('/api/servers')
        .send({
          name: 'stress-server-2',
          serverType: 'virtual',
          stack: 'test'
        })
        .expect(201);

      const server1Id = server1Response.body.id;
      const server2Id = server2Response.body.id;

      // Perform multiple operations rapidly
      const operations = [];

      // Create connections
      for (let i = 0; i < 3; i++) {
        operations.push(
          request(app)
            .post('/api/connections')
            .send({
              sourceServerId: server1Id,
              targetServerId: server2Id,
              connectionType: 'network',
              port: 8080 + i,
              description: `Connection ${i}`
            })
        );
      }

      // Update servers
      operations.push(
        request(app)
          .put(`/api/servers/${server1Id}`)
          .send({ description: 'Updated server 1' })
      );

      operations.push(
        request(app)
          .put(`/api/servers/${server2Id}`)
          .send({ description: 'Updated server 2' })
      );

      // Generate visualizations
      operations.push(
        request(app).get('/api/visualization/diagram')
      );

      // Execute all operations
      const results = await Promise.allSettled(operations);

      // Most operations should succeed (some connections might fail due to duplicates)
      const successCount = results.filter(result => 
        result.status === 'fulfilled' && 
        (result.value.status === 200 || result.value.status === 201)
      ).length;

      expect(successCount).toBeGreaterThan(3);

      // Verify system is still consistent
      const finalServersResponse = await request(app)
        .get('/api/servers')
        .expect(200);
      expect(finalServersResponse.body).toHaveLength(2);

      const finalConnectionsResponse = await request(app)
        .get('/api/connections')
        .expect(200);
      expect(finalConnectionsResponse.body.length).toBeGreaterThan(0);
    });
  });

  describe('Error Recovery and Edge Cases', () => {
    test('should handle database constraints properly', async () => {
      // Test unique constraint on server names
      const server = {
        name: 'unique-test-server',
        serverType: 'virtual',
        stack: 'test'
      };

      await request(app)
        .post('/api/servers')
        .send(server)
        .expect(201);

      // Try to create duplicate
      await request(app)
        .post('/api/servers')
        .send(server)
        .expect(400);

      // System should still be healthy
      const healthResponse = await request(app)
        .get('/api/health')
        .expect(200);
      expect(healthResponse.body.status).toBe('OK');
    });

    test('should handle foreign key constraints', async () => {
      // Try to create connection with non-existent servers
      const invalidConnection = {
        sourceServerId: 99999,
        targetServerId: 99998,
        connectionType: 'network'
      };

      await request(app)
        .post('/api/connections')
        .send(invalidConnection)
        .expect(400);

      // System should still be healthy
      const healthResponse = await request(app)
        .get('/api/health')
        .expect(200);
      expect(healthResponse.body.status).toBe('OK');
    });

    test('should handle large payloads gracefully', async () => {
      const largeDescription = 'x'.repeat(10000); // 10KB description
      
      const server = {
        name: 'large-payload-server',
        serverType: 'virtual',
        stack: 'test',
        description: largeDescription
      };

      // Should handle large but reasonable payloads
      await request(app)
        .post('/api/servers')
        .send(server)
        .expect(201);

      // Verify data was stored correctly
      const response = await request(app)
        .get('/api/servers?search=large-payload')
        .expect(200);
      
      expect(response.body[0].description).toBe(largeDescription);
    });
  });
});