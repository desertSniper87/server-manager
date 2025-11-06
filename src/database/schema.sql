-- Server Infrastructure Tracker Database Schema

-- Servers table with stack field for environment classification
CREATE TABLE IF NOT EXISTS servers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(255) NOT NULL UNIQUE,
    hostname VARCHAR(255),
    ip_address VARCHAR(45),
    operating_system VARCHAR(100),
    server_type VARCHAR(50) CHECK (server_type IN ('physical', 'virtual', 'container')),
    stack VARCHAR(20) NOT NULL CHECK (stack IN ('prod', 'staging', 'test')),
    description TEXT,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Connections table for server relationships
CREATE TABLE IF NOT EXISTS connections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source_server_id INTEGER NOT NULL,
    target_server_id INTEGER NOT NULL,
    connection_type VARCHAR(50) CHECK (connection_type IN ('network', 'dependency', 'data_flow')),
    port INTEGER,
    protocol VARCHAR(20) CHECK (protocol IN ('tcp', 'udp', 'http', 'https')),
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (source_server_id) REFERENCES servers(id) ON DELETE CASCADE,
    FOREIGN KEY (target_server_id) REFERENCES servers(id) ON DELETE CASCADE,
    UNIQUE(source_server_id, target_server_id, connection_type),
    CHECK (source_server_id != target_server_id)
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_servers_stack ON servers(stack);
CREATE INDEX IF NOT EXISTS idx_servers_status ON servers(status);
CREATE INDEX IF NOT EXISTS idx_servers_name ON servers(name);
CREATE INDEX IF NOT EXISTS idx_connections_source ON connections(source_server_id);
CREATE INDEX IF NOT EXISTS idx_connections_target ON connections(target_server_id);
CREATE INDEX IF NOT EXISTS idx_connections_type ON connections(connection_type);