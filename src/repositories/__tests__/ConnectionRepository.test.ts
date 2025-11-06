import { DatabaseManager } from '../../database/DatabaseManager';
import { ServerRepository } from '../ServerRepository';
import { ConnectionRepository } from '../ConnectionRepository';
import { CreateConnectionRequest, UpdateConnectionRequest } from '../../models/Connection';

describe('ConnectionRepository', () => {
  let dbManager: DatabaseManager;
  let serverRepository: ServerRepository;
  let connectionRepository: ConnectionRepository;
  let server1Id: number;
  let server2Id: number;
  let server3Id: number;

  beforeAll(() => {
    // Use in-memory database for tests
    dbManager = DatabaseManager.getInstance(':memory:');
    serverRepository = new ServerRepository(dbManager);
    connectionRepository = new ConnectionRepository(dbManager);
  });

  beforeEach(() => {
    // Clean up data before each test
    const db = dbManager.getDatabase();
    db.exec('DELETE FROM connections');
    db.exec('DELETE FROM servers');

    // Create test servers
    const server1 = serverRepository.create({ name: 'server-1', stack: 'prod' });
    const server2 = serverRepository.create({ name: 'server-2', stack: 'staging' });
    const server3 = serverRepository.create({ name: 'server-3', stack: 'test' });
    
    server1Id = server1.id;
    server2Id = server2.id;
    server3Id = server3.id;
  });

  afterAll(() => {
    dbManager.close();
  });

  describe('create', () => {
    it('should create a connection with valid data', () => {
      const connectionData: CreateConnectionRequest = {
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'network',
        port: 80,
        protocol: 'http',
        description: 'Web connection'
      };

      const created = connectionRepository.create(connectionData);

      expect(created).toBeDefined();
      expect(created.id).toBeGreaterThan(0);
      expect(created.sourceServerId).toBe(connectionData.sourceServerId);
      expect(created.targetServerId).toBe(connectionData.targetServerId);
      expect(created.connectionType).toBe(connectionData.connectionType);
      expect(created.port).toBe(connectionData.port);
      expect(created.protocol).toBe(connectionData.protocol);
      expect(created.description).toBe(connectionData.description);
      expect(created.createdAt).toBeInstanceOf(Date);
    });

    it('should create a connection with minimal data', () => {
      const connectionData: CreateConnectionRequest = {
        sourceServerId: server1Id,
        targetServerId: server2Id
      };

      const created = connectionRepository.create(connectionData);

      expect(created).toBeDefined();
      expect(created.sourceServerId).toBe(connectionData.sourceServerId);
      expect(created.targetServerId).toBe(connectionData.targetServerId);
    });

    it('should throw error for non-existent source server', () => {
      const connectionData: CreateConnectionRequest = {
        sourceServerId: 999,
        targetServerId: server2Id
      };

      expect(() => {
        connectionRepository.create(connectionData);
      }).toThrow('Source server does not exist');
    });

    it('should throw error for non-existent target server', () => {
      const connectionData: CreateConnectionRequest = {
        sourceServerId: server1Id,
        targetServerId: 999
      };

      expect(() => {
        connectionRepository.create(connectionData);
      }).toThrow('Target server does not exist');
    });

    it('should throw error for duplicate connection', () => {
      const connectionData: CreateConnectionRequest = {
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'network'
      };

      connectionRepository.create(connectionData);

      expect(() => {
        connectionRepository.create(connectionData);
      }).toThrow('Connection already exists between these servers');
    });

    it('should allow same servers with different connection types', () => {
      const connection1: CreateConnectionRequest = {
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'network'
      };

      const connection2: CreateConnectionRequest = {
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'dependency'
      };

      const created1 = connectionRepository.create(connection1);
      const created2 = connectionRepository.create(connection2);

      expect(created1).toBeDefined();
      expect(created2).toBeDefined();
      expect(created1.id).not.toBe(created2.id);
    });
  });

  describe('findById', () => {
    it('should find connection by id', () => {
      const connectionData: CreateConnectionRequest = {
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'network'
      };

      const created = connectionRepository.create(connectionData);
      const found = connectionRepository.findById(created.id);

      expect(found).toBeDefined();
      expect(found!.id).toBe(created.id);
      expect(found!.sourceServerId).toBe(created.sourceServerId);
      expect(found!.targetServerId).toBe(created.targetServerId);
    });

    it('should return null for non-existent id', () => {
      const found = connectionRepository.findById(999);
      expect(found).toBeNull();
    });
  });

  describe('findAll', () => {
    beforeEach(() => {
      connectionRepository.create({ sourceServerId: server1Id, targetServerId: server2Id, connectionType: 'network' });
      connectionRepository.create({ sourceServerId: server2Id, targetServerId: server3Id, connectionType: 'dependency' });
    });

    it('should return all connections', () => {
      const connections = connectionRepository.findAll();

      expect(connections).toHaveLength(2);
    });
  });

  describe('findWithServerDetails', () => {
    beforeEach(() => {
      connectionRepository.create({ sourceServerId: server1Id, targetServerId: server2Id, connectionType: 'network' });
    });

    it('should return connections with server information', () => {
      const connections = connectionRepository.findWithServerDetails();

      expect(connections).toHaveLength(1);
      expect(connections[0].sourceServer).toBeDefined();
      expect(connections[0].targetServer).toBeDefined();
      expect(connections[0].sourceServer.name).toBe('server-1');
      expect(connections[0].targetServer.name).toBe('server-2');
      expect(connections[0].sourceServer.stack).toBe('prod');
      expect(connections[0].targetServer.stack).toBe('staging');
    });
  });

  describe('findByServerId', () => {
    beforeEach(() => {
      connectionRepository.create({ sourceServerId: server1Id, targetServerId: server2Id });
      connectionRepository.create({ sourceServerId: server2Id, targetServerId: server3Id });
      connectionRepository.create({ sourceServerId: server3Id, targetServerId: server1Id });
    });

    it('should find connections involving a specific server', () => {
      const connections = connectionRepository.findByServerId(server1Id);

      expect(connections).toHaveLength(2);
      expect(connections.some(c => c.sourceServerId === server1Id || c.targetServerId === server1Id)).toBe(true);
    });
  });

  describe('findByServerIds', () => {
    beforeEach(() => {
      connectionRepository.create({ sourceServerId: server1Id, targetServerId: server2Id, connectionType: 'network' });
      connectionRepository.create({ sourceServerId: server2Id, targetServerId: server1Id, connectionType: 'dependency' });
      connectionRepository.create({ sourceServerId: server2Id, targetServerId: server3Id });
    });

    it('should find connections between two specific servers', () => {
      const connections = connectionRepository.findByServerIds(server1Id, server2Id);

      expect(connections).toHaveLength(2);
      expect(connections.every(c => 
        (c.sourceServerId === server1Id && c.targetServerId === server2Id) ||
        (c.sourceServerId === server2Id && c.targetServerId === server1Id)
      )).toBe(true);
    });
  });

  describe('update', () => {
    it('should update connection data', () => {
      const connectionData: CreateConnectionRequest = {
        sourceServerId: server1Id,
        targetServerId: server2Id,
        connectionType: 'network',
        port: 80
      };

      const created = connectionRepository.create(connectionData);
      const updateData: UpdateConnectionRequest = {
        connectionType: 'dependency',
        port: 443,
        protocol: 'https',
        description: 'Updated connection'
      };

      const updated = connectionRepository.update(created.id, updateData);

      expect(updated).toBeDefined();
      expect(updated!.connectionType).toBe(updateData.connectionType);
      expect(updated!.port).toBe(updateData.port);
      expect(updated!.protocol).toBe(updateData.protocol);
      expect(updated!.description).toBe(updateData.description);
    });

    it('should return null for non-existent connection', () => {
      const updated = connectionRepository.update(999, { description: 'new description' });
      expect(updated).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete connection', () => {
      const connectionData: CreateConnectionRequest = {
        sourceServerId: server1Id,
        targetServerId: server2Id
      };

      const created = connectionRepository.create(connectionData);
      const deleted = connectionRepository.delete(created.id);

      expect(deleted).toBe(true);
      
      const found = connectionRepository.findById(created.id);
      expect(found).toBeNull();
    });

    it('should return false for non-existent connection', () => {
      const deleted = connectionRepository.delete(999);
      expect(deleted).toBe(false);
    });
  });

  describe('deleteByServerId', () => {
    beforeEach(() => {
      connectionRepository.create({ sourceServerId: server1Id, targetServerId: server2Id });
      connectionRepository.create({ sourceServerId: server2Id, targetServerId: server3Id });
      connectionRepository.create({ sourceServerId: server3Id, targetServerId: server1Id });
    });

    it('should delete all connections involving a server', () => {
      const deletedCount = connectionRepository.deleteByServerId(server1Id);

      expect(deletedCount).toBe(2);
      
      const remainingConnections = connectionRepository.findAll();
      expect(remainingConnections).toHaveLength(1);
      expect(remainingConnections[0].sourceServerId).toBe(server2Id);
      expect(remainingConnections[0].targetServerId).toBe(server3Id);
    });
  });

  describe('connectionExists', () => {
    beforeEach(() => {
      connectionRepository.create({ 
        sourceServerId: server1Id, 
        targetServerId: server2Id, 
        connectionType: 'network' 
      });
    });

    it('should return true for existing connection', () => {
      const exists = connectionRepository.connectionExists(server1Id, server2Id, 'network');
      expect(exists).toBe(true);
    });

    it('should return false for non-existent connection', () => {
      const exists = connectionRepository.connectionExists(server1Id, server3Id, 'network');
      expect(exists).toBe(false);
    });

    it('should return false for different connection type', () => {
      const exists = connectionRepository.connectionExists(server1Id, server2Id, 'dependency');
      expect(exists).toBe(false);
    });
  });

  describe('getConnectionsByStack', () => {
    beforeEach(() => {
      connectionRepository.create({ sourceServerId: server1Id, targetServerId: server2Id }); // prod -> staging
      connectionRepository.create({ sourceServerId: server2Id, targetServerId: server3Id }); // staging -> test
    });

    it('should return connections involving servers from specific stack', () => {
      const prodConnections = connectionRepository.getConnectionsByStack('prod');
      
      expect(prodConnections).toHaveLength(1);
      expect(prodConnections[0].sourceServer.stack).toBe('prod');
    });

    it('should return connections where either server is in the stack', () => {
      const stagingConnections = connectionRepository.getConnectionsByStack('staging');
      
      expect(stagingConnections).toHaveLength(2);
    });
  });
});