import request from 'supertest'
import { createTestApp } from '../../__tests__/testApp'

describe('Server API Endpoints', () => {
  let app: any

  beforeEach(() => {
    const testApp = createTestApp()
    app = testApp.app
  })

  describe('POST /api/servers', () => {
    it('should create a new server with valid data', async () => {
      const serverData = {
        name: 'test-server-1',
        hostname: 'test.example.com',
        ipAddress: '192.168.1.100',
        operatingSystem: 'Ubuntu 22.04',
        serverType: 'virtual',
        stack: 'prod',
        description: 'Test server for production',
        status: 'active'
      }

      const response = await request(app)
        .post('/api/servers')
        .send(serverData)
        .expect(201)

      expect(response.body.message).toBe('Server created successfully')
      expect(response.body.data).toMatchObject({
        name: serverData.name,
        hostname: serverData.hostname,
        stack: serverData.stack
      })
      expect(response.body.data.id).toBeDefined()
    })

    it('should reject server creation with invalid stack', async () => {
      const serverData = {
        name: 'test-server-2',
        stack: 'invalid-stack',
        serverType: 'virtual'
      }

      const response = await request(app)
        .post('/api/servers')
        .send(serverData)
        .expect(400)

      expect(response.body.error).toBe('ValidationError')
      expect(response.body.details).toBeDefined()
    })

    it('should reject server creation with missing required fields', async () => {
      const serverData = {
        hostname: 'test.example.com'
        // Missing name and stack
      }

      const response = await request(app)
        .post('/api/servers')
        .send(serverData)
        .expect(400)

      expect(response.body.error).toBe('ValidationError')
      expect(response.body.details).toBeDefined()
    })

    it('should reject duplicate server names', async () => {
      const serverData = {
        name: 'duplicate-server',
        stack: 'prod',
        serverType: 'virtual'
      }

      // Create first server
      await request(app)
        .post('/api/servers')
        .send(serverData)
        .expect(201)

      // Try to create duplicate
      const response = await request(app)
        .post('/api/servers')
        .send(serverData)
        .expect(400)

      expect(response.body.error).toBe('ValidationError')
      expect(response.body.message).toContain('already exists')
    })
  })

  describe('GET /api/servers', () => {
    it('should list all servers', async () => {
      const response = await request(app)
        .get('/api/servers')
        .expect(200)

      expect(response.body.data).toBeDefined()
      expect(response.body.total).toBeDefined()
      expect(response.body.count).toBeDefined()
    })
  })

  describe('GET /api/servers/:id', () => {
    it('should get server by ID', async () => {
      const response = await request(app)
        .get('/api/servers/1')
        .expect(200)

      expect(response.body.data.id).toBe(1)
    })

    it('should return 404 for non-existent server', async () => {
      const response = await request(app)
        .get('/api/servers/99999')
        .expect(404)

      expect(response.body.error).toBe('NotFoundError')
    })

    it('should return 400 for invalid ID', async () => {
      const response = await request(app)
        .get('/api/servers/invalid-id')
        .expect(400)

      expect(response.body.error).toBe('ValidationError')
    })
  })

  describe('PUT /api/servers/:id', () => {
    it('should update server with valid data', async () => {
      const updateData = {
        description: 'Updated description',
        status: 'maintenance'
      }

      const response = await request(app)
        .put('/api/servers/1')
        .send(updateData)
        .expect(200)

      expect(response.body.message).toBe('Server updated successfully')
      expect(response.body.data.description).toBe(updateData.description)
      expect(response.body.data.status).toBe(updateData.status)
    })

    it('should return 404 for non-existent server', async () => {
      const response = await request(app)
        .put('/api/servers/99999')
        .send({ description: 'test' })
        .expect(404)

      expect(response.body.error).toBe('NotFoundError')
    })
  })

  describe('DELETE /api/servers/:id', () => {
    it('should delete server', async () => {
      const response = await request(app)
        .delete('/api/servers/1')
        .expect(200)

      expect(response.body.message).toBe('Server deleted successfully')
    })

    it('should return 404 for non-existent server', async () => {
      const response = await request(app)
        .delete('/api/servers/99999')
        .expect(404)

      expect(response.body.error).toBe('NotFoundError')
    })
  })
})