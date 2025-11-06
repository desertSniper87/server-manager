import Database from 'better-sqlite3';
import { DatabaseManager } from '../database/DatabaseManager';

export abstract class BaseRepository {
  protected db: Database.Database;

  constructor(dbManager?: DatabaseManager) {
    this.db = (dbManager || DatabaseManager.getInstance()).getDatabase();
  }

  protected handleError(error: unknown, operation: string): never {
    console.error(`Repository error during ${operation}:`, error);
    
    if (error instanceof Error) {
      // Handle specific SQLite errors
      if (error.message.includes('UNIQUE constraint failed')) {
        throw new Error('A record with this information already exists');
      }
      if (error.message.includes('FOREIGN KEY constraint failed')) {
        throw new Error('Referenced record does not exist');
      }
      if (error.message.includes('CHECK constraint failed')) {
        throw new Error('Invalid data provided');
      }
      
      throw error;
    }
    
    throw new Error(`Unknown error during ${operation}`);
  }

  protected executeInTransaction<T>(callback: () => T): T {
    const transaction = this.db.transaction(callback);
    return transaction();
  }
}