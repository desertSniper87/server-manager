# Design Document

## Overview

The Server Infrastructure Tracker is a web application built with a modern, lightweight architecture that prioritizes simplicity and extensibility. The system uses a Node.js backend with Express.js for API services, SQLite for data persistence, and a React frontend for the user interface. The D2 diagramming language is integrated for generating interactive infrastructure topology visualizations.

The architecture follows a clean separation of concerns with a RESTful API layer, service layer for business logic, and a data access layer for database operations. This design enables future extensibility for Ansible automation while maintaining a focused core feature set.

## Architecture

### System Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        UI[React Web Interface]
        VIZ[D2 Visualization Component]
    end
    
    subgraph "Backend Layer"
        API[Express.js REST API]
        SVC[Service Layer]
        DAL[Data Access Layer]
    end
    
    subgraph "Data Layer"
        DB[(SQLite Database)]
        D2[D2 Diagram Files]
    end
    
    UI --> API
    VIZ --> API
    API --> SVC
    SVC --> DAL
    DAL --> DB
    SVC --> D2
```

### Technology Stack

**Backend:**
- Node.js with Express.js for REST API
- SQLite with better-sqlite3 for database operations
- D2 CLI for diagram generation
- Joi for input validation
- CORS middleware for cross-origin requests

**Frontend:**
- React with functional components and hooks
- Axios for API communication
- React Router for navigation
- CSS Modules or Styled Components for styling
- D2 integration for rendering diagrams

**Development Tools:**
- Nodemon for development server
- Jest for testing
- ESLint and Prettier for code quality

## Components and Interfaces

### Backend Components

#### 1. REST API Layer (`/api`)
- **Server Management API** (`/api/servers`)
  - `GET /api/servers` - List all servers (supports ?stack=prod|staging|test filter)
  - `POST /api/servers` - Create new server (requires stack field)
  - `GET /api/servers/:id` - Get server details
  - `PUT /api/servers/:id` - Update server
  - `DELETE /api/servers/:id` - Delete server

- **Connection Management API** (`/api/connections`)
  - `GET /api/connections` - List all connections
  - `POST /api/connections` - Create new connection
  - `DELETE /api/connections/:id` - Delete connection

- **Visualization API** (`/api/visualization`)
  - `GET /api/visualization/diagram` - Generate and return D2 diagram (supports ?stack=prod|staging|test filter)

#### 2. Service Layer
- **ServerService** - Business logic for server operations
- **ConnectionService** - Business logic for connection management
- **VisualizationService** - D2 diagram generation and management
- **ValidationService** - Input validation and sanitization

#### 3. Data Access Layer
- **ServerRepository** - Database operations for servers
- **ConnectionRepository** - Database operations for connections
- **DatabaseManager** - SQLite connection and migration management

### Frontend Components

#### 1. Core Components
- **App** - Main application component with routing
- **ServerList** - Display and manage server inventory
- **ServerForm** - Add/edit server information
- **ConnectionManager** - Create and manage server connections
- **TopologyViewer** - Display D2-generated infrastructure diagrams

#### 2. Shared Components
- **Navigation** - Application navigation menu
- **Modal** - Reusable modal dialog
- **ConfirmDialog** - Confirmation dialogs for destructive actions
- **LoadingSpinner** - Loading state indicator

## Data Models

### Server Entity Schema

```sql
CREATE TABLE servers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(255) NOT NULL UNIQUE,
    hostname VARCHAR(255),
    ip_address VARCHAR(45),
    operating_system VARCHAR(100),
    server_type VARCHAR(50), -- physical, virtual, container
    stack VARCHAR(20) NOT NULL, -- prod, staging, test
    description TEXT,
    status VARCHAR(20) DEFAULT 'active', -- active, inactive, maintenance
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Connection Entity Schema

```sql
CREATE TABLE connections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source_server_id INTEGER NOT NULL,
    target_server_id INTEGER NOT NULL,
    connection_type VARCHAR(50), -- network, dependency, data_flow
    port INTEGER,
    protocol VARCHAR(20), -- tcp, udp, http, https
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (source_server_id) REFERENCES servers(id) ON DELETE CASCADE,
    FOREIGN KEY (target_server_id) REFERENCES servers(id) ON DELETE CASCADE,
    UNIQUE(source_server_id, target_server_id, connection_type)
);
```

### TypeScript Interfaces

```typescript
interface Server {
  id: number;
  name: string;
  hostname?: string;
  ipAddress?: string;
  operatingSystem?: string;
  serverType: 'physical' | 'virtual' | 'container';
  stack: 'prod' | 'staging' | 'test';
  description?: string;
  status: 'active' | 'inactive' | 'maintenance';
  createdAt: Date;
  updatedAt: Date;
}

interface Connection {
  id: number;
  sourceServerId: number;
  targetServerId: number;
  connectionType: 'network' | 'dependency' | 'data_flow';
  port?: number;
  protocol?: 'tcp' | 'udp' | 'http' | 'https';
  description?: string;
  createdAt: Date;
}
```

## Error Handling

### Backend Error Handling
- **Validation Errors** - Return 400 Bad Request with detailed field errors
- **Not Found Errors** - Return 404 Not Found for missing resources
- **Database Errors** - Return 500 Internal Server Error with generic message
- **D2 Generation Errors** - Return 500 with fallback text representation

### Frontend Error Handling
- **API Error Display** - Show user-friendly error messages in UI
- **Network Error Recovery** - Retry mechanisms for failed requests
- **Validation Feedback** - Real-time form validation with error highlights
- **Graceful Degradation** - Fallback content when visualization fails

### Error Response Format
```typescript
interface ErrorResponse {
  error: string;
  message: string;
  details?: Record<string, string[]>; // Field validation errors
}
```

## Testing Strategy

### Backend Testing
- **Unit Tests** - Test service layer business logic and data access methods
- **Integration Tests** - Test API endpoints with test database
- **Database Tests** - Test repository methods and database constraints

### Frontend Testing
- **Component Tests** - Test React components with React Testing Library
- **Integration Tests** - Test component interactions and API integration
- **E2E Tests** - Test complete user workflows with Playwright or Cypress

### Test Data Management
- **Test Database** - Separate SQLite database for testing
- **Test Fixtures** - Predefined server and connection data for consistent testing
- **Database Seeding** - Automated test data setup and teardown

## D2 Integration Strategy

### Diagram Generation Process
1. **Data Retrieval** - Fetch servers and connections from database
2. **D2 Script Generation** - Convert data to D2 syntax
3. **Diagram Rendering** - Execute D2 CLI to generate SVG
4. **Caching** - Cache generated diagrams with invalidation on data changes

### D2 Script Template
```d2
# Generated infrastructure diagram
{server_name_1}: {
  label: "{server_name} ({ip_address})\n[{stack}]"
  shape: rectangle
  style: {
    fill: "{stack_color}" # Different colors for prod/staging/test
  }
}

{server_name_1} -> {server_name_2}: {
  label: "{connection_type}:{port}"
}
```

### Visualization Features
- **Interactive Elements** - Clickable nodes linking to server details
- **Layout Options** - Multiple layout algorithms (hierarchical, force-directed)
- **Export Capabilities** - Download diagrams as SVG or PNG
- **Zoom and Pan** - Navigation controls for large topologies