import { DatabaseManager } from '../../database/DatabaseManager';
import { ServerRepository } from '../ServerRepository';
import { CreateServerRequest, UpdateServerRequest } from '../../models/Server';

describe('ServerRepository', () => {
  let dbManager: DatabaseManager;
  let serverRepository: ServerRepository;

  beforeAll(() => {
    // Use in-memory database for tests
    dbManager = DatabaseManager.getInstance(':memory:');
    serverRepository = new ServerRepository(dbManager);
  });

  beforeEach(() => {
    // Clean up data before each test
    const db = dbManager.getDatabase();
    db.exec('DELETE FROM connections');
    db.exec('DELETE FROM servers');
  });

  afterAll(() => {
    dbManager.close();
  });

  describe('create', () => {
    it('should create a server with valid data', () => {
      const serverData: CreateServerRequest = {
        name: 'test-server',
        hostname: 'test.example.com',
        ipAddress: '192.168.1.100',
        operatingSystem: 'Ubuntu 20.04',
        serverType: 'virtual',
        stack: 'test',
        description: 'Test server',
        status: 'active'
      };

      const created = serverRepository.create(serverData);

      expect(created).toBeDefined();
      expect(created.id).toBeGreaterThan(0);
      expect(created.name).toBe(serverData.name);
      expect(created.hostname).toBe(serverData.hostname);
      expect(created.ipAddress).toBe(serverData.ipAddress);
      expect(created.stack).toBe(serverData.stack);
      expect(created.status).toBe(serverData.status);
      expect(created.createdAt).toBeInstanceOf(Date);
      expect(created.updatedAt).toBeInstanceOf(Date);
    });

    it('should create a server with minimal required data', () => {
      const serverData: CreateServerRequest = {
        name: 'minimal-server',
        stack: 'prod'
      };

      const created = serverRepository.create(serverData);

      expect(created).toBeDefined();
      expect(created.name).toBe(serverData.name);
      expect(created.stack).toBe(serverData.stack);
      expect(created.status).toBe('active'); // default value
    });

    it('should throw error for duplicate server name', () => {
      const serverData: CreateServerRequest = {
        name: 'duplicate-server',
        stack: 'test'
      };

      serverRepository.create(serverData);

      expect(() => {
        serverRepository.create(serverData);
      }).toThrow('A record with this information already exists');
    });

    it('should throw error for invalid stack value', () => {
      const serverData = {
        name: 'invalid-stack-server',
        stack: 'invalid'
      } as CreateServerRequest;

      expect(() => {
        serverRepository.create(serverData);
      }).toThrow();
    });
  });

  describe('findById', () => {
    it('should find server by id', () => {
      const serverData: CreateServerRequest = {
        name: 'findable-server',
        stack: 'staging'
      };

      const created = serverRepository.create(serverData);
      const found = serverRepository.findById(created.id);

      expect(found).toBeDefined();
      expect(found!.id).toBe(created.id);
      expect(found!.name).toBe(created.name);
    });

    it('should return null for non-existent id', () => {
      const found = serverRepository.findById(999);
      expect(found).toBeNull();
    });
  });

  describe('findByName', () => {
    it('should find server by name', () => {
      const serverData: CreateServerRequest = {
        name: 'named-server',
        stack: 'prod'
      };

      const created = serverRepository.create(serverData);
      const found = serverRepository.findByName(created.name);

      expect(found).toBeDefined();
      expect(found!.id).toBe(created.id);
      expect(found!.name).toBe(created.name);
    });

    it('should return null for non-existent name', () => {
      const found = serverRepository.findByName('non-existent');
      expect(found).toBeNull();
    });
  });

  describe('findAll', () => {
    beforeEach(() => {
      // Create test data
      serverRepository.create({ name: 'server-1', stack: 'prod', status: 'active' });
      serverRepository.create({ name: 'server-2', stack: 'staging', status: 'inactive' });
      serverRepository.create({ name: 'server-3', stack: 'test', status: 'active' });
    });

    it('should return all servers with default pagination', () => {
      const result = serverRepository.findAll();

      expect(result.servers).toHaveLength(3);
      expect(result.total).toBe(3);
    });

    it('should filter by stack', () => {
      const result = serverRepository.findAll({ stack: 'prod' });

      expect(result.servers).toHaveLength(1);
      expect(result.servers[0].name).toBe('server-1');
      expect(result.total).toBe(1);
    });

    it('should filter by status', () => {
      const result = serverRepository.findAll({ status: 'active' });

      expect(result.servers).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('should search by name', () => {
      const result = serverRepository.findAll({ search: 'server-2' });

      expect(result.servers).toHaveLength(1);
      expect(result.servers[0].name).toBe('server-2');
    });

    it('should apply pagination', () => {
      const result = serverRepository.findAll({ limit: 2, offset: 1 });

      expect(result.servers).toHaveLength(2);
      expect(result.total).toBe(3);
    });

    it('should sort by name descending', () => {
      const result = serverRepository.findAll({ sortBy: 'name', sortOrder: 'desc' });

      expect(result.servers[0].name).toBe('server-3');
      expect(result.servers[2].name).toBe('server-1');
    });
  });

  describe('update', () => {
    it('should update server data', () => {
      const serverData: CreateServerRequest = {
        name: 'updatable-server',
        stack: 'test'
      };

      const created = serverRepository.create(serverData);
      const updateData: UpdateServerRequest = {
        name: 'updated-server',
        hostname: 'updated.example.com',
        status: 'maintenance'
      };

      const updated = serverRepository.update(created.id, updateData);

      expect(updated).toBeDefined();
      expect(updated!.name).toBe(updateData.name);
      expect(updated!.hostname).toBe(updateData.hostname);
      expect(updated!.status).toBe(updateData.status);
      expect(updated!.stack).toBe(created.stack); // unchanged
    });

    it('should return null for non-existent server', () => {
      const updated = serverRepository.update(999, { name: 'new-name' });
      expect(updated).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete server', () => {
      const serverData: CreateServerRequest = {
        name: 'deletable-server',
        stack: 'test'
      };

      const created = serverRepository.create(serverData);
      const deleted = serverRepository.delete(created.id);

      expect(deleted).toBe(true);
      
      const found = serverRepository.findById(created.id);
      expect(found).toBeNull();
    });

    it('should return false for non-existent server', () => {
      const deleted = serverRepository.delete(999);
      expect(deleted).toBe(false);
    });
  });

  describe('exists', () => {
    it('should return true for existing server', () => {
      const created = serverRepository.create({ name: 'existing-server', stack: 'prod' });
      const exists = serverRepository.exists(created.id);
      expect(exists).toBe(true);
    });

    it('should return false for non-existent server', () => {
      const exists = serverRepository.exists(999);
      expect(exists).toBe(false);
    });
  });

  describe('getServersByStack', () => {
    beforeEach(() => {
      serverRepository.create({ name: 'prod-server-1', stack: 'prod' });
      serverRepository.create({ name: 'prod-server-2', stack: 'prod' });
      serverRepository.create({ name: 'test-server', stack: 'test' });
    });

    it('should return servers for specific stack', () => {
      const prodServers = serverRepository.getServersByStack('prod');
      
      expect(prodServers).toHaveLength(2);
      expect(prodServers.every(s => s.stack === 'prod')).toBe(true);
    });

    it('should return empty array for stack with no servers', () => {
      const servers = serverRepository.getServersByStack('staging');
      expect(servers).toHaveLength(0);
    });
  });
});