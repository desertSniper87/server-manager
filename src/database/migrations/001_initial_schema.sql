-- Initial schema migration
-- This migration creates the base tables for the Server Infrastructure Tracker

-- Create migration tracking table
CREATE TABLE IF NOT EXISTS migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    version VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Insert this migration record
INSERT OR IGNORE INTO migrations (version, description) 
VALUES ('001', 'Initial schema with servers and connections tables');