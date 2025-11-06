import {
  validateCreateServer,
  validateUpdateServer,
  validateServerSearch
} from '../serverValidation';

import {
  validateCreateConnection,
  validateUpdateConnection
} from '../connectionValidation';

describe('Server Validation', () => {
  describe('validateCreateServer', () => {
    it('should validate correct server data', () => {
      const validServer = {
        name: 'test-server',
        hostname: 'test.example.com',
        ipAddress: '192.168.1.100',
        operatingSystem: 'Ubuntu 20.04',
        serverType: 'virtual',
        stack: 'prod',
        description: 'Test server',
        status: 'active'
      };

      const result = validateCreateServer(validServer);
      expect(result.error).toBeUndefined();
      expect(result.value).toBeDefined();
    });

    it('should require name field', () => {
      const invalidServer = {
        stack: 'prod'
      };

      const result = validateCreateServer(invalidServer);
      expect(result.error).toBeDefined();
      expect(result.error?.details[0].path).toContain('name');
    });

    it('should require stack field', () => {
      const invalidServer = {
        name: 'test-server'
      };

      const result = validateCreateServer(invalidServer);
      expect(result.error).toBeDefined();
      expect(result.error?.details[0].path).toContain('stack');
    });

    it('should validate stack values', () => {
      const invalidServer = {
        name: 'test-server',
        stack: 'invalid'
      };

      const result = validateCreateServer(invalidServer);
      expect(result.error).toBeDefined();
    });

    it('should validate IP address format', () => {
      const invalidServer = {
        name: 'test-server',
        stack: 'prod',
        ipAddress: 'invalid-ip'
      };

      const result = validateCreateServer(invalidServer);
      expect(result.error).toBeDefined();
    });

    it('should accept valid IPv4 address', () => {
      const validServer = {
        name: 'test-server',
        stack: 'prod',
        ipAddress: '192.168.1.100'
      };

      const result = validateCreateServer(validServer);
      expect(result.error).toBeUndefined();
    });

    it('should accept valid IPv6 address', () => {
      const validServer = {
        name: 'test-server',
        stack: 'prod',
        ipAddress: '2001:db8::1'
      };

      const result = validateCreateServer(validServer);
      expect(result.error).toBeUndefined();
    });
  });

  describe('validateUpdateServer', () => {
    it('should validate partial server updates', () => {
      const updateData = {
        name: 'updated-server',
        status: 'maintenance'
      };

      const result = validateUpdateServer(updateData);
      expect(result.error).toBeUndefined();
    });

    it('should allow empty updates', () => {
      const result = validateUpdateServer({});
      expect(result.error).toBeUndefined();
    });
  });

  describe('validateServerSearch', () => {
    it('should validate search parameters', () => {
      const searchParams = {
        search: 'test',
        stack: 'prod',
        status: 'active',
        sortBy: 'name',
        sortOrder: 'asc',
        limit: 10,
        offset: 0
      };

      const result = validateServerSearch(searchParams);
      expect(result.error).toBeUndefined();
    });

    it('should apply default values', () => {
      const result = validateServerSearch({});
      expect(result.error).toBeUndefined();
      expect(result.value?.sortOrder).toBe('asc');
      expect(result.value?.limit).toBe(50);
      expect(result.value?.offset).toBe(0);
    });
  });
});

describe('Connection Validation', () => {
  describe('validateCreateConnection', () => {
    it('should validate correct connection data', () => {
      const validConnection = {
        sourceServerId: 1,
        targetServerId: 2,
        connectionType: 'network',
        port: 80,
        protocol: 'http',
        description: 'Web connection'
      };

      const result = validateCreateConnection(validConnection);
      expect(result.error).toBeUndefined();
    });

    it('should require sourceServerId', () => {
      const invalidConnection = {
        targetServerId: 2
      };

      const result = validateCreateConnection(invalidConnection);
      expect(result.error).toBeDefined();
    });

    it('should require targetServerId', () => {
      const invalidConnection = {
        sourceServerId: 1
      };

      const result = validateCreateConnection(invalidConnection);
      expect(result.error).toBeDefined();
    });

    it('should prevent same source and target server', () => {
      const invalidConnection = {
        sourceServerId: 1,
        targetServerId: 1
      };

      const result = validateCreateConnection(invalidConnection);
      expect(result.error).toBeDefined();
    });

    it('should validate port range', () => {
      const invalidConnection = {
        sourceServerId: 1,
        targetServerId: 2,
        port: 70000
      };

      const result = validateCreateConnection(invalidConnection);
      expect(result.error).toBeDefined();
    });

    it('should validate connection type', () => {
      const invalidConnection = {
        sourceServerId: 1,
        targetServerId: 2,
        connectionType: 'invalid'
      };

      const result = validateCreateConnection(invalidConnection);
      expect(result.error).toBeDefined();
    });
  });

  describe('validateUpdateConnection', () => {
    it('should validate connection updates', () => {
      const updateData = {
        connectionType: 'dependency',
        port: 443,
        description: 'Updated connection'
      };

      const result = validateUpdateConnection(updateData);
      expect(result.error).toBeUndefined();
    });

    it('should allow empty updates', () => {
      const result = validateUpdateConnection({});
      expect(result.error).toBeUndefined();
    });
  });
});