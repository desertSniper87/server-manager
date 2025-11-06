import request from 'supertest';
import express from 'express';
import visualizationRoutes from '../visualization';
import { DatabaseManager } from '../../database/DatabaseManager';
import { ServerRepository } from '../../repositories/ServerRepository';
import { ConnectionRepository } from '../../repositories/ConnectionRepository';

// Create test app
const app = express();
app.use(express.json());
app.use('/api/visualization', visualizationRoutes);

describe('Visualization API', () => {
  let dbManager: DatabaseManager;
  let serverRepository: ServerRepository;
  let connectionRepository: ConnectionRepository;

  beforeAll(async () => {
    // Initialize test database
    dbManager = new DatabaseManager(':memory:');
    await dbManager.initialize();
    
    serverRepository = new ServerRepository(dbManager.getDatabase());
    connectionRepository = new ConnectionRepository(dbManager.getDatabase());
  });

  beforeEach(async () => {
    // Clean up database before each test
    dbManager.getDatabase().exec('DELETE FROM connections');
    dbManager.getDatabase().exec('DELETE FROM servers');
  });

  afterAll(async () => {
    // Clean up
    if (dbManager) {
      dbManager.close();
    }
  });

  describe('GET /api/visualization/diagram', () => {
    it('should return text fallback when no D2 is available', async () => {
      // Create test servers
      const server1 = serverRepository.create({
        name: 'web-server-1',
        hostname: 'web1.example.com',
        ipAddress: '192.168.1.10',
        serverType: 'virtual',
        stack: 'prod',
        status: 'active'
      });

      const server2 = serverRepository.create({
        name: 'db-server-1',
        hostname: 'db1.example.com',
        ipAddress: '192.168.1.20',
        serverType: 'virtual',
        stack: 'prod',
        status: 'active'
      });

      // Create test connection
      connectionRepository.create({
        sourceServerId: server1.id,
        targetServerId: server2.id,
        connectionType: 'network',
        port: 3306,
        protocol: 'tcp'
      });

      const response = await request(app)
        .get('/api/visualization/diagram')
        .expect(200);

      expect(response.headers['content-type']).toMatch(/text\/plain/);
      expect(response.text).toContain('Infrastructure Overview');
      expect(response.text).toContain('web-server-1');
      expect(response.text).toContain('db-server-1');
    });

    it('should filter by stack environment', async () => {
      // Create servers in different stacks
      serverRepository.create({
        name: 'prod-server',
        serverType: 'virtual',
        stack: 'prod',
        status: 'active'
      });

      serverRepository.create({
        name: 'test-server',
        serverType: 'virtual',
        stack: 'test',
        status: 'active'
      });

      const response = await request(app)
        .get('/api/visualization/diagram?stack=prod')
        .expect(200);

      expect(response.text).toContain('prod-server');
      expect(response.text).not.toContain('test-server');
    });

    it('should return 400 for invalid stack parameter', async () => {
      const response = await request(app)
        .get('/api/visualization/diagram?stack=invalid')
        .expect(400);

      expect(response.body.error).toBe('Invalid stack parameter');
    });

    it('should return 400 for invalid layout parameter', async () => {
      const response = await request(app)
        .get('/api/visualization/diagram?layout=invalid')
        .expect(400);

      expect(response.body.error).toBe('Invalid layout parameter');
    });

    it('should return 400 for invalid theme parameter', async () => {
      const response = await request(app)
        .get('/api/visualization/diagram?theme=invalid')
        .expect(400);

      expect(response.body.error).toBe('Invalid theme parameter');
    });

    it('should return 400 for invalid format parameter', async () => {
      const response = await request(app)
        .get('/api/visualization/diagram?format=invalid')
        .expect(400);

      expect(response.body.error).toBe('Invalid format parameter');
    });
  });

  describe('POST /api/visualization/invalidate-cache', () => {
    it('should invalidate cache for all stacks', async () => {
      const response = await request(app)
        .post('/api/visualization/invalidate-cache')
        .send({})
        .expect(200);

      expect(response.body.message).toBe('All cache invalidated');
      expect(response.body.stack).toBe('all');
    });

    it('should invalidate cache for specific stack', async () => {
      const response = await request(app)
        .post('/api/visualization/invalidate-cache')
        .send({ stack: 'prod' })
        .expect(200);

      expect(response.body.message).toBe('Cache invalidated for prod stack');
      expect(response.body.stack).toBe('prod');
    });

    it('should return 400 for invalid stack parameter', async () => {
      const response = await request(app)
        .post('/api/visualization/invalidate-cache')
        .send({ stack: 'invalid' })
        .expect(400);

      expect(response.body.error).toBe('Invalid stack parameter');
    });
  });

  describe('GET /api/visualization/cache-stats', () => {
    it('should return cache statistics', async () => {
      const response = await request(app)
        .get('/api/visualization/cache-stats')
        .expect(200);

      expect(response.body).toHaveProperty('totalEntries');
      expect(response.body).toHaveProperty('validEntries');
      expect(response.body).toHaveProperty('expiredEntries');
      expect(typeof response.body.totalEntries).toBe('number');
      expect(typeof response.body.validEntries).toBe('number');
      expect(typeof response.body.expiredEntries).toBe('number');
    });
  });
});