# Server Infrastructure Tracker

A web application for managing and visualizing server infrastructure with interactive topology diagrams.

## Features

- Server inventory management
- Connection tracking between servers
- Interactive infrastructure visualization using D2
- RESTful API for data management
- Modern React frontend

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- D2 CLI (for diagram generation)

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

## Development

Start the development servers:
```bash
npm run dev
```

This will start:
- Backend API server on http://localhost:3001
- Frontend development server on http://localhost:3000

### Individual Development Servers

Backend only:
```bash
npm run dev:backend
```

Frontend only:
```bash
npm run dev:frontend
```

## Building

Build the entire application:
```bash
npm run build
```

Build individual parts:
```bash
npm run build:backend  # Build backend to dist/
npm run build:frontend # Build frontend to dist/public/
```

## Testing

Run tests:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

## Linting

Check code style:
```bash
npm run lint
```

Fix linting issues:
```bash
npm run lint:fix
```

## Production

Start the production server:
```bash
npm start
```

## Project Structure

```
src/
├── api/          # Express.js routes and controllers
├── services/     # Business logic layer
├── repositories/ # Data access layer
├── models/       # Data models and TypeScript interfaces
├── components/   # React components
└── types/        # Frontend TypeScript types
```

## API Endpoints

- `GET /api/health` - Health check
- `GET /api/servers` - List servers
- `POST /api/servers` - Create server
- `GET /api/servers/:id` - Get server details
- `PUT /api/servers/:id` - Update server
- `DELETE /api/servers/:id` - Delete server
- `GET /api/connections` - List connections
- `POST /api/connections` - Create connection
- `DELETE /api/connections/:id` - Delete connection
- `GET /api/visualization/diagram` - Generate infrastructure diagram