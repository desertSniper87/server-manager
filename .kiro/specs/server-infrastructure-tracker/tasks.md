# Implementation Plan

- [x] 1. Set up project structure and core configuration
  - Create directory structure for backend (src/api, src/services, src/repositories, src/models) and frontend (src/components, src/services, src/types)
  - Initialize package.json with dependencies for Node.js, Express, SQLite, React, and D2 integration
  - Configure TypeScript for both backend and frontend with appropriate tsconfig files
  - Set up development scripts and build configuration
  - _Requirements: 6.1, 6.2_

- [x] 2. Implement database layer and data models
  - [x] 2.1 Create SQLite database schema and migration system
    - Write SQL schema for servers table with stack field (prod, staging, test) and connections tables with proper constraints
    - Implement database initialization and migration utilities
    - Create database connection management with better-sqlite3
    - _Requirements: 1.2, 1.5, 3.2, 5.2_

  - [x] 2.2 Implement Server and Connection TypeScript interfaces
    - Define TypeScript interfaces matching the database schema including stack field
    - Create data validation schemas using Joi with stack validation (prod, staging, test)
    - Implement type guards and utility functions for data models
    - _Requirements: 1.1, 1.3, 1.5, 3.1, 3.3_

  - [x] 2.3 Create repository classes for data access
    - Implement ServerRepository with CRUD operations
    - Implement ConnectionRepository with relationship management
    - Add proper error handling and transaction support
    - _Requirements: 1.2, 2.1, 3.2, 5.2_

  - [x] 2.4 Write unit tests for repository operations
    - Create unit tests for ServerRepository methods
    - Write unit tests for ConnectionRepository with relationship validation
    - Test database constraint enforcement and error scenarios
    - _Requirements: 1.2, 3.2, 5.4_

- [x] 3. Build REST API layer
  - [x] 3.1 Set up Express.js server with middleware
    - Configure Express application with CORS, JSON parsing, and error handling
    - Set up route structure and API versioning
    - Implement request logging and validation middleware
    - _Requirements: 6.1, 6.4_

  - [x] 3.2 Implement server management API endpoints
    - Create GET /api/servers endpoint for listing servers with search, sorting, and stack filtering
    - Implement POST /api/servers for creating new servers with stack validation (prod, staging, test)
    - Build GET /api/servers/:id, PUT /api/servers/:id, DELETE /api/servers/:id endpoints
    - Add proper HTTP status codes and error responses
    - _Requirements: 1.1, 1.2, 1.5, 1.6, 2.1, 2.2, 2.5, 2.6, 5.1, 5.2, 5.5_

  - [x] 3.3 Implement connection management API endpoints
    - Create GET /api/connections endpoint for listing all connections
    - Implement POST /api/connections for creating connections with validation
    - Build DELETE /api/connections/:id endpoint with cascade handling
    - _Requirements: 3.1, 3.2, 3.4, 3.5, 5.4_

  - [x] 3.4 Write integration tests for API endpoints
    - Test server CRUD operations with test database
    - Test connection management with relationship validation
    - Test error handling and edge cases for all endpoints
    - _Requirements: 1.2, 3.2, 5.2, 6.4_

- [x] 4. Implement service layer and business logic
  - [x] 4.1 Create ServerService with business logic
    - Implement server validation and sanitization logic including stack validation
    - Add business rules for server creation and updates with required stack field
    - Handle server deletion with connection cleanup
    - _Requirements: 1.3, 1.4, 1.5, 5.2, 5.4_

  - [x] 4.2 Create ConnectionService for relationship management
    - Implement connection validation preventing duplicates and self-references
    - Add business logic for connection types and properties
    - Handle connection deletion and cascade operations
    - _Requirements: 3.3, 3.4, 3.5, 5.4_

  - [x] 4.3 Implement VisualizationService for D2 integration
    - Create D2 script generation from server and connection data with stack-based styling
    - Implement D2 CLI execution and SVG generation with stack filtering support
    - Add caching mechanism for generated diagrams with invalidation
    - Handle D2 generation errors with fallback options
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.6, 4.7_

- [x] 5. Build React frontend foundation
  - [x] 5.1 Set up React application structure
    - Initialize React app with TypeScript and routing
    - Configure build tools and development server
    - Set up CSS modules or styled-components for styling
    - Create basic application layout with navigation
    - _Requirements: 6.1, 6.2, 6.3_

  - [x] 5.2 Create shared components and utilities
    - Implement Navigation component with routing
    - Create Modal and ConfirmDialog reusable components
    - Build LoadingSpinner and error display components
    - Set up API service layer with Axios for HTTP requests
    - _Requirements: 6.2, 6.4, 6.5_

  - [x] 5.3 Implement server management UI components
    - Create ServerList component with search, sorting, and stack filtering functionality
    - Build ServerForm component for adding and editing servers with stack selection dropdown
    - Implement server detail view with edit and delete actions showing stack information
    - Add confirmation dialogs for destructive operations
    - _Requirements: 1.1, 1.5, 1.6, 2.1, 2.2, 2.3, 2.5, 2.6, 5.1, 5.5, 6.5_

- [x] 6. Implement connection management and visualization
  - [x] 6.1 Create connection management UI
    - Build ConnectionManager component for creating server connections
    - Implement connection list view with server relationship display
    - Add connection deletion with confirmation
    - Create connection form with server selection and validation
    - _Requirements: 3.1, 3.3, 5.4, 6.5_

  - [x] 6.2 Implement D2 visualization component
    - Create TopologyViewer component for displaying infrastructure diagrams with stack filtering
    - Integrate D2-generated SVG rendering in React with stack-based visual styling
    - Add interactive features like zoom, pan, and node clicking
    - Implement diagram refresh when data changes and stack filter controls
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [x] 6.3 Add visualization API integration
    - Create GET /api/visualization/diagram endpoint with stack filtering support
    - Implement diagram caching and cache invalidation logic per stack
    - Add error handling for D2 generation failures
    - Support different diagram formats and layout options
    - _Requirements: 4.1, 4.4, 4.5, 4.6_

- [x] 7. Complete application integration and polish
  - [x] 7.1 Integrate all components into working application
    - Connect frontend components to backend API endpoints
    - Implement proper error handling and loading states throughout the UI
    - Add form validation and user feedback for all operations
    - Ensure responsive design works across different screen sizes
    - _Requirements: 6.1, 6.3, 6.4, 6.5_

  - [x] 7.2 Add data persistence and application startup
    - Implement database initialization on application startup
    - Create sample data seeding for development and testing
    - Add proper application configuration management
    - Ensure graceful handling of database connection issues
    - _Requirements: 1.2, 2.1, 6.1_

  - [x] 7.3 Write end-to-end tests for complete workflows
    - Test complete server management workflow from creation to deletion
    - Test connection creation and visualization update workflow
    - Test error scenarios and edge cases across the full application
    - _Requirements: 1.1, 3.1, 4.1, 6.5_