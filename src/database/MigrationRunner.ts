import { DatabaseManager } from './DatabaseManager';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

export class MigrationRunner {
  private dbManager: DatabaseManager;

  constructor(dbManager: DatabaseManager) {
    this.dbManager = dbManager;
  }

  public async runMigrations(): Promise<void> {
    const db = this.dbManager.getDatabase();
    
    // Ensure migrations table exists
    db.exec(`
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        version VARCHAR(50) NOT NULL UNIQUE,
        description TEXT,
        executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const migrationsDir = join(__dirname, 'migrations');
    const migrationFiles = readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort();

    for (const file of migrationFiles) {
      const version = file.replace('.sql', '');
      
      // Check if migration already executed
      const existing = db.prepare('SELECT version FROM migrations WHERE version = ?').get(version);
      
      if (!existing) {
        console.log(`Running migration: ${file}`);
        
        const migrationPath = join(migrationsDir, file);
        const migrationSql = readFileSync(migrationPath, 'utf8');
        
        try {
          this.dbManager.runMigration(migrationSql);
          console.log(`Migration ${file} completed successfully`);
        } catch (error) {
          console.error(`Migration ${file} failed:`, error);
          throw error;
        }
      } else {
        console.log(`Migration ${file} already executed, skipping`);
      }
    }
  }

  public getExecutedMigrations(): Array<{ version: string; description: string; executed_at: string }> {
    const db = this.dbManager.getDatabase();
    return db.prepare('SELECT version, description, executed_at FROM migrations ORDER BY executed_at').all() as any[];
  }
}