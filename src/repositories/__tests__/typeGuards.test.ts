import {
  isServerType,
  isServerStatus,
  isStackEnvironment,
  isConnectionType,
  isProtocol,
  transformServerToDatabase,
  transformConnectionToDatabase
} from '../../utils/typeGuards';

describe('Type Guards', () => {
  describe('isServerType', () => {
    it('should return true for valid server types', () => {
      expect(isServerType('physical')).toBe(true);
      expect(isServerType('virtual')).toBe(true);
      expect(isServerType('container')).toBe(true);
    });

    it('should return false for invalid server types', () => {
      expect(isServerType('invalid')).toBe(false);
      expect(isServerType('')).toBe(false);
      expect(isServerType(null)).toBe(false);
      expect(isServerType(undefined)).toBe(false);
      expect(isServerType(123)).toBe(false);
    });
  });

  describe('isServerStatus', () => {
    it('should return true for valid server statuses', () => {
      expect(isServerStatus('active')).toBe(true);
      expect(isServerStatus('inactive')).toBe(true);
      expect(isServerStatus('maintenance')).toBe(true);
    });

    it('should return false for invalid server statuses', () => {
      expect(isServerStatus('invalid')).toBe(false);
      expect(isServerStatus('')).toBe(false);
      expect(isServerStatus(null)).toBe(false);
    });
  });

  describe('isStackEnvironment', () => {
    it('should return true for valid stack environments', () => {
      expect(isStackEnvironment('prod')).toBe(true);
      expect(isStackEnvironment('staging')).toBe(true);
      expect(isStackEnvironment('test')).toBe(true);
    });

    it('should return false for invalid stack environments', () => {
      expect(isStackEnvironment('production')).toBe(false);
      expect(isStackEnvironment('dev')).toBe(false);
      expect(isStackEnvironment('')).toBe(false);
    });
  });

  describe('isConnectionType', () => {
    it('should return true for valid connection types', () => {
      expect(isConnectionType('network')).toBe(true);
      expect(isConnectionType('dependency')).toBe(true);
      expect(isConnectionType('data_flow')).toBe(true);
    });

    it('should return false for invalid connection types', () => {
      expect(isConnectionType('invalid')).toBe(false);
      expect(isConnectionType('')).toBe(false);
    });
  });

  describe('isProtocol', () => {
    it('should return true for valid protocols', () => {
      expect(isProtocol('tcp')).toBe(true);
      expect(isProtocol('udp')).toBe(true);
      expect(isProtocol('http')).toBe(true);
      expect(isProtocol('https')).toBe(true);
    });

    it('should return false for invalid protocols', () => {
      expect(isProtocol('ftp')).toBe(false);
      expect(isProtocol('')).toBe(false);
    });
  });

  describe('transformServerToDatabase', () => {
    it('should transform server object to database format', () => {
      const server = {
        name: 'test-server',
        hostname: 'test.example.com',
        ipAddress: '192.168.1.100',
        operatingSystem: 'Ubuntu 20.04',
        serverType: 'virtual' as const,
        stack: 'prod' as const,
        description: 'Test server',
        status: 'active' as const
      };

      const dbFormat = transformServerToDatabase(server);

      expect(dbFormat).toEqual({
        name: 'test-server',
        hostname: 'test.example.com',
        ip_address: '192.168.1.100',
        operating_system: 'Ubuntu 20.04',
        server_type: 'virtual',
        stack: 'prod',
        description: 'Test server',
        status: 'active'
      });
    });

    it('should handle undefined values correctly', () => {
      const server = {
        name: 'minimal-server',
        stack: 'test' as const
      };

      const dbFormat = transformServerToDatabase(server);

      expect(dbFormat).toEqual({
        name: 'minimal-server',
        stack: 'test'
      });
    });
  });

  describe('transformConnectionToDatabase', () => {
    it('should transform connection object to database format', () => {
      const connection = {
        sourceServerId: 1,
        targetServerId: 2,
        connectionType: 'network' as const,
        port: 80,
        protocol: 'http' as const,
        description: 'Web connection'
      };

      const dbFormat = transformConnectionToDatabase(connection);

      expect(dbFormat).toEqual({
        source_server_id: 1,
        target_server_id: 2,
        connection_type: 'network',
        port: 80,
        protocol: 'http',
        description: 'Web connection'
      });
    });

    it('should handle minimal connection data', () => {
      const connection = {
        sourceServerId: 1,
        targetServerId: 2
      };

      const dbFormat = transformConnectionToDatabase(connection);

      expect(dbFormat).toEqual({
        source_server_id: 1,
        target_server_id: 2
      });
    });
  });
});