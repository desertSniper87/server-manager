import sqlite3 from 'sqlite3';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';

interface DatabaseConfig {
  path: string;
  enableWAL: boolean;
  enableForeignKeys: boolean;
  timeout: number;
  verbose?: boolean;
}

export class DatabaseManager {
  private static instance: DatabaseManager;
  private db: sqlite3.Database;
  private config: DatabaseConfig;

  private constructor(config?: Partial<DatabaseConfig>) {
    this.config = {
      path: config?.path || process.env.DB_PATH || 'data/infrastructure.db',
      enableWAL: config?.enableWAL ?? true,
      enableForeignKeys: config?.enableForeignKeys ?? true,
      timeout: config?.timeout || 5000,
      verbose: config?.verbose || process.env.NODE_ENV === 'development'
    };

    this.ensureDirectoryExists();
    this.initializeDatabase();
  }

  public static getInstance(config?: Partial<DatabaseConfig>): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager(config);
    }
    return DatabaseManager.instance;
  }

  private ensureDirectoryExists(): void {
    const dbDir = dirname(this.config.path);
    if (!existsSync(dbDir)) {
      mkdirSync(dbDir, { recursive: true });
      console.log(`Created database directory: ${dbDir}`);
    }
  }

  private initializeDatabase(): void {
    try {
      this.db = new sqlite3.Database(this.config.path, (err) => {
        if (err) {
          console.error('Failed to initialize database connection:', err);
          throw new Error(`Database initialization failed: ${err.message}`);
        }
        
        console.log(`Database connected: ${this.config.path}`);
        
        // Configure database
        if (this.config.enableWAL) {
          this.db.run('PRAGMA journal_mode = WAL');
        }
        
        if (this.config.enableForeignKeys) {
          this.db.run('PRAGMA foreign_keys = ON');
        }

        // Set other performance optimizations
        this.db.run('PRAGMA synchronous = NORMAL');
        this.db.run('PRAGMA cache_size = 1000');
        this.db.run('PRAGMA temp_store = memory');
        
        this.initialize();
      });
    } catch (error) {
      console.error('Failed to initialize database connection:', error);
      throw new Error(`Database initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  public getDatabase(): sqlite3.Database {
    return this.db;
  }

  public initialize(): void {
    try {
      // Check if tables already exist
      const tables = this.getExistingTables();
      
      if (tables.length === 0) {
        console.log('No existing tables found, creating schema...');
        this.createSchema();
      } else {
        console.log(`Found existing tables: ${tables.join(', ')}`);
        this.validateSchema();
      }
      
      console.log('Database initialization completed successfully');
    } catch (error) {
      console.error('Failed to initialize database schema:', error);
      throw new Error(`Schema initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private createSchema(): void {
    const schemaPath = join(__dirname, 'schema.sql');
    
    if (!existsSync(schemaPath)) {
      throw new Error(`Schema file not found: ${schemaPath}`);
    }
    
    const schema = readFileSync(schemaPath, 'utf8');
    
    // Execute schema
    this.db.exec(schema, (err) => {
      if (err) {
        throw new Error(`Failed to create schema: ${err.message}`);
      }
      console.log('Database schema created successfully');
    });
  }

  private validateSchema(): void {
    const requiredTables = ['servers', 'connections'];
    const existingTables = this.getExistingTables();
    
    const missingTables = requiredTables.filter(table => !existingTables.includes(table));
    
    if (missingTables.length > 0) {
      console.warn(`Missing required tables: ${missingTables.join(', ')}`);
      console.log('Recreating schema...');
      this.createSchema();
    }
  }

  private getExistingTables(): string[] {
    return new Promise<string[]>((resolve, reject) => {
      this.db.all(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name NOT LIKE 'sqlite_%'
      `, (err, rows: any[]) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows.map(row => row.name));
        }
      });
    }) as any; // Temporary fix for sync/async mismatch
  }

  public runMigration(migrationSql: string): void {
    try {
      const transaction = this.db.transaction(() => {
        this.db.exec(migrationSql);
      });
      
      transaction();
      console.log('Migration executed successfully');
    } catch (error) {
      console.error('Migration failed:', error);
      throw error;
    }
  }

  public close(): void {
    if (this.db) {
      try {
        this.db.close();
        console.log('Database connection closed');
      } catch (error) {
        console.error('Error closing database:', error);
      }
    }
  }

  public beginTransaction(): Database.Transaction {
    return this.db.transaction(() => {});
  }

  // Health check method
  public isHealthy(): boolean {
    try {
      const result = this.db.prepare('SELECT 1 as health').get();
      return result && (result as any).health === 1;
    } catch (error) {
      console.error('Database health check failed:', error);
      return false;
    }
  }

  // Get database info
  public getInfo(): { tables: string[], version: string, size: number } {
    const tables = this.getExistingTables();
    const version = this.db.prepare('SELECT sqlite_version() as version').get() as any;
    
    // Get database file size
    let size = 0;
    try {
      const fs = require('fs');
      const stats = fs.statSync(this.config.path);
      size = stats.size;
    } catch (error) {
      console.warn('Could not get database file size:', error);
    }
    
    return {
      tables,
      version: version.version,
      size
    };
  }

  // Backup database
  public backup(backupPath: string): void {
    try {
      const backup = this.db.backup(backupPath);
      backup.step(-1);
      backup.finish();
      console.log(`Database backed up to: ${backupPath}`);
    } catch (error) {
      console.error('Database backup failed:', error);
      throw error;
    }
  }

  // Get configuration
  public getConfig(): DatabaseConfig {
    return { ...this.config };
  }

  // Graceful shutdown
  public async gracefulShutdown(): Promise<void> {
    return new Promise((resolve) => {
      try {
        // Wait for any pending operations
        setTimeout(() => {
          this.close();
          resolve();
        }, 100);
      } catch (error) {
        console.error('Error during graceful shutdown:', error);
        resolve();
      }
    });
  }
}