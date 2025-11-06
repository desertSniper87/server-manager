import { join } from 'path';

export interface AppConfig {
  // Server configuration
  server: {
    port: number;
    host: string;
    cors: {
      origin: string[] | boolean;
      credentials: boolean;
    };
  };
  
  // Database configuration
  database: {
    path: string;
    enableWAL: boolean;
    enableForeignKeys: boolean;
    timeout: number;
    verbose: boolean;
  };
  
  // Application configuration
  app: {
    environment: 'development' | 'production' | 'test';
    logLevel: 'debug' | 'info' | 'warn' | 'error';
    seedData: boolean;
    enableBackups: boolean;
    backupInterval: number; // in hours
  };
  
  // D2 visualization configuration
  visualization: {
    d2Path: string;
    cacheEnabled: boolean;
    cacheTimeout: number; // in minutes
    maxDiagramSize: number; // in MB
  };
}

class ConfigManager {
  private static instance: ConfigManager;
  private config: AppConfig;

  private constructor() {
    this.config = this.loadConfig();
  }

  public static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }

  private loadConfig(): AppConfig {
    const env = process.env.NODE_ENV || 'development';
    
    // Base configuration
    const baseConfig: AppConfig = {
      server: {
        port: parseInt(process.env.PORT || '3001'),
        host: process.env.HOST || '0.0.0.0',
        cors: {
          origin: env === 'production' 
            ? (process.env.CORS_ORIGIN?.split(',') || false)
            : ['http://localhost:3000', 'http://localhost:5173'],
          credentials: true
        }
      },
      
      database: {
        path: process.env.DB_PATH || join(process.cwd(), 'data', 'infrastructure.db'),
        enableWAL: process.env.DB_WAL !== 'false',
        enableForeignKeys: process.env.DB_FOREIGN_KEYS !== 'false',
        timeout: parseInt(process.env.DB_TIMEOUT || '5000'),
        verbose: process.env.DB_VERBOSE === 'true' || env === 'development'
      },
      
      app: {
        environment: env as 'development' | 'production' | 'test',
        logLevel: (process.env.LOG_LEVEL as any) || (env === 'production' ? 'info' : 'debug'),
        seedData: process.env.SEED_DATA === 'true' || env === 'development',
        enableBackups: process.env.ENABLE_BACKUPS !== 'false',
        backupInterval: parseInt(process.env.BACKUP_INTERVAL || '24')
      },
      
      visualization: {
        d2Path: process.env.D2_PATH || 'd2',
        cacheEnabled: process.env.D2_CACHE !== 'false',
        cacheTimeout: parseInt(process.env.D2_CACHE_TIMEOUT || '30'),
        maxDiagramSize: parseInt(process.env.D2_MAX_SIZE || '10')
      }
    };

    // Environment-specific overrides
    if (env === 'test') {
      baseConfig.database.path = ':memory:';
      baseConfig.database.verbose = false;
      baseConfig.app.seedData = false;
      baseConfig.app.enableBackups = false;
      baseConfig.visualization.cacheEnabled = false;
    }

    return baseConfig;
  }

  public getConfig(): AppConfig {
    return { ...this.config };
  }

  public get<K extends keyof AppConfig>(section: K): AppConfig[K] {
    return this.config[section];
  }

  public isDevelopment(): boolean {
    return this.config.app.environment === 'development';
  }

  public isProduction(): boolean {
    return this.config.app.environment === 'production';
  }

  public isTest(): boolean {
    return this.config.app.environment === 'test';
  }

  public updateConfig(updates: Partial<AppConfig>): void {
    this.config = { ...this.config, ...updates };
  }

  public validateConfig(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate server configuration
    if (this.config.server.port < 1 || this.config.server.port > 65535) {
      errors.push('Server port must be between 1 and 65535');
    }

    // Validate database configuration
    if (this.config.database.timeout < 1000) {
      errors.push('Database timeout must be at least 1000ms');
    }

    // Validate app configuration
    if (!['development', 'production', 'test'].includes(this.config.app.environment)) {
      errors.push('App environment must be development, production, or test');
    }

    if (!['debug', 'info', 'warn', 'error'].includes(this.config.app.logLevel)) {
      errors.push('Log level must be debug, info, warn, or error');
    }

    if (this.config.app.backupInterval < 1) {
      errors.push('Backup interval must be at least 1 hour');
    }

    // Validate visualization configuration
    if (this.config.visualization.cacheTimeout < 1) {
      errors.push('D2 cache timeout must be at least 1 minute');
    }

    if (this.config.visualization.maxDiagramSize < 1) {
      errors.push('Max diagram size must be at least 1 MB');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  public logConfig(): void {
    const safeConfig = { ...this.config };
    
    // Remove sensitive information for logging
    console.log('Application Configuration:');
    console.log('- Environment:', safeConfig.app.environment);
    console.log('- Server Port:', safeConfig.server.port);
    console.log('- Database Path:', safeConfig.database.path);
    console.log('- Log Level:', safeConfig.app.logLevel);
    console.log('- Seed Data:', safeConfig.app.seedData);
    console.log('- Enable Backups:', safeConfig.app.enableBackups);
    console.log('- D2 Cache Enabled:', safeConfig.visualization.cacheEnabled);
  }
}

export const config = ConfigManager.getInstance();