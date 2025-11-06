import { DatabaseManager } from './DatabaseManager';
import { ServerRepository } from '../repositories/ServerRepository';
import { ConnectionRepository } from '../repositories/ConnectionRepository';

interface SeedData {
  servers: Array<{
    name: string;
    hostname?: string;
    ipAddress?: string;
    operatingSystem?: string;
    serverType: 'physical' | 'virtual' | 'container';
    stack: 'prod' | 'staging' | 'test';
    description?: string;
    status: 'active' | 'inactive' | 'maintenance';
  }>;
  connections: Array<{
    sourceServerName: string;
    targetServerName: string;
    connectionType: 'network' | 'dependency' | 'data_flow';
    port?: number;
    protocol?: 'tcp' | 'udp' | 'http' | 'https';
    description?: string;
  }>;
}

export class DataSeeder {
  private dbManager: DatabaseManager;
  private serverRepo: ServerRepository;
  private connectionRepo: ConnectionRepository;

  constructor() {
    this.dbManager = DatabaseManager.getInstance();
    this.serverRepo = new ServerRepository();
    this.connectionRepo = new ConnectionRepository();
  }

  public async seedSampleData(): Promise<void> {
    try {
      console.log('Starting data seeding...');
      
      // Check if data already exists
      const existingServers = await this.serverRepo.findAll();
      if (existingServers.length > 0) {
        console.log('Sample data already exists, skipping seeding');
        return;
      }

      const sampleData = this.getSampleData();
      
      // Seed servers first
      const serverMap = new Map<string, number>();
      
      for (const serverData of sampleData.servers) {
        const server = await this.serverRepo.create(serverData);
        serverMap.set(serverData.name, server.id);
        console.log(`Created server: ${server.name}`);
      }

      // Seed connections
      for (const connectionData of sampleData.connections) {
        const sourceId = serverMap.get(connectionData.sourceServerName);
        const targetId = serverMap.get(connectionData.targetServerName);
        
        if (sourceId && targetId) {
          const connection = await this.connectionRepo.create({
            sourceServerId: sourceId,
            targetServerId: targetId,
            connectionType: connectionData.connectionType,
            port: connectionData.port,
            protocol: connectionData.protocol,
            description: connectionData.description
          });
          console.log(`Created connection: ${connectionData.sourceServerName} -> ${connectionData.targetServerName}`);
        } else {
          console.warn(`Skipping connection: Could not find servers ${connectionData.sourceServerName} or ${connectionData.targetServerName}`);
        }
      }

      console.log('Data seeding completed successfully');
    } catch (error) {
      console.error('Data seeding failed:', error);
      throw error;
    }
  }

  public async clearAllData(): Promise<void> {
    try {
      console.log('Clearing all data...');
      
      // Delete in correct order due to foreign key constraints
      await this.connectionRepo.deleteAll();
      await this.serverRepo.deleteAll();
      
      console.log('All data cleared successfully');
    } catch (error) {
      console.error('Failed to clear data:', error);
      throw error;
    }
  }

  private getSampleData(): SeedData {
    return {
      servers: [
        // Production servers
        {
          name: 'web-prod-01',
          hostname: 'web-prod-01.company.com',
          ipAddress: '10.0.1.10',
          operatingSystem: 'Ubuntu 22.04 LTS',
          serverType: 'virtual',
          stack: 'prod',
          description: 'Primary production web server',
          status: 'active'
        },
        {
          name: 'web-prod-02',
          hostname: 'web-prod-02.company.com',
          ipAddress: '10.0.1.11',
          operatingSystem: 'Ubuntu 22.04 LTS',
          serverType: 'virtual',
          stack: 'prod',
          description: 'Secondary production web server',
          status: 'active'
        },
        {
          name: 'db-prod-01',
          hostname: 'db-prod-01.company.com',
          ipAddress: '10.0.1.20',
          operatingSystem: 'Ubuntu 22.04 LTS',
          serverType: 'physical',
          stack: 'prod',
          description: 'Primary production database server',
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
        },
        
        // Staging servers
        {
          name: 'web-staging-01',
          hostname: 'web-staging-01.company.com',
          ipAddress: '10.0.2.10',
          operatingSystem: 'Ubuntu 22.04 LTS',
          serverType: 'virtual',
          stack: 'staging',
          description: 'Staging web server',
          status: 'active'
        },
        {
          name: 'db-staging-01',
          hostname: 'db-staging-01.company.com',
          ipAddress: '10.0.2.20',
          operatingSystem: 'Ubuntu 22.04 LTS',
          serverType: 'virtual',
          stack: 'staging',
          description: 'Staging database server',
          status: 'active'
        },
        
        // Test servers
        {
          name: 'web-test-01',
          hostname: 'web-test-01.company.com',
          ipAddress: '10.0.3.10',
          operatingSystem: 'Ubuntu 22.04 LTS',
          serverType: 'container',
          stack: 'test',
          description: 'Test web server',
          status: 'active'
        },
        {
          name: 'db-test-01',
          hostname: 'db-test-01.company.com',
          ipAddress: '10.0.3.20',
          operatingSystem: 'Ubuntu 22.04 LTS',
          serverType: 'container',
          stack: 'test',
          description: 'Test database server',
          status: 'active'
        },
        
        // Monitoring and utilities
        {
          name: 'monitor-01',
          hostname: 'monitor-01.company.com',
          ipAddress: '10.0.0.100',
          operatingSystem: 'Ubuntu 22.04 LTS',
          serverType: 'virtual',
          stack: 'prod',
          description: 'Monitoring and logging server',
          status: 'active'
        },
        {
          name: 'backup-01',
          hostname: 'backup-01.company.com',
          ipAddress: '10.0.0.200',
          operatingSystem: 'Ubuntu 22.04 LTS',
          serverType: 'physical',
          stack: 'prod',
          description: 'Backup storage server',
          status: 'maintenance'
        }
      ],
      connections: [
        // Production connections
        {
          sourceServerName: 'lb-prod-01',
          targetServerName: 'web-prod-01',
          connectionType: 'network',
          port: 80,
          protocol: 'http',
          description: 'Load balancer to web server'
        },
        {
          sourceServerName: 'lb-prod-01',
          targetServerName: 'web-prod-02',
          connectionType: 'network',
          port: 80,
          protocol: 'http',
          description: 'Load balancer to web server'
        },
        {
          sourceServerName: 'web-prod-01',
          targetServerName: 'db-prod-01',
          connectionType: 'dependency',
          port: 5432,
          protocol: 'tcp',
          description: 'Web server to database'
        },
        {
          sourceServerName: 'web-prod-02',
          targetServerName: 'db-prod-01',
          connectionType: 'dependency',
          port: 5432,
          protocol: 'tcp',
          description: 'Web server to database'
        },
        
        // Staging connections
        {
          sourceServerName: 'web-staging-01',
          targetServerName: 'db-staging-01',
          connectionType: 'dependency',
          port: 5432,
          protocol: 'tcp',
          description: 'Staging web to database'
        },
        
        // Test connections
        {
          sourceServerName: 'web-test-01',
          targetServerName: 'db-test-01',
          connectionType: 'dependency',
          port: 5432,
          protocol: 'tcp',
          description: 'Test web to database'
        },
        
        // Monitoring connections
        {
          sourceServerName: 'monitor-01',
          targetServerName: 'web-prod-01',
          connectionType: 'network',
          port: 9100,
          protocol: 'http',
          description: 'Monitoring metrics collection'
        },
        {
          sourceServerName: 'monitor-01',
          targetServerName: 'web-prod-02',
          connectionType: 'network',
          port: 9100,
          protocol: 'http',
          description: 'Monitoring metrics collection'
        },
        {
          sourceServerName: 'monitor-01',
          targetServerName: 'db-prod-01',
          connectionType: 'network',
          port: 9187,
          protocol: 'http',
          description: 'Database monitoring'
        },
        
        // Backup connections
        {
          sourceServerName: 'db-prod-01',
          targetServerName: 'backup-01',
          connectionType: 'data_flow',
          port: 22,
          protocol: 'tcp',
          description: 'Database backup transfer'
        }
      ]
    };
  }

  public async getDataStats(): Promise<{
    serverCount: number;
    connectionCount: number;
    stackDistribution: Record<string, number>;
  }> {
    try {
      const servers = await this.serverRepo.findAll();
      const connections = await this.connectionRepo.findAll();
      
      const stackDistribution = servers.reduce((acc, server) => {
        acc[server.stack] = (acc[server.stack] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      return {
        serverCount: servers.length,
        connectionCount: connections.length,
        stackDistribution
      };
    } catch (error) {
      console.error('Failed to get data stats:', error);
      throw error;
    }
  }
}