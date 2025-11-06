import request from 'supertest'
import { createTestApp } from '../../__tests__/testApp'

describe('Connection API Endpoints', () => {
  let app: any

  beforeEach(() => {
    const testApp = createTestApp()
    app = testApp.app
  })

  describe('POST /api/connections', () => {
    it('should create a new connection with valid data', async () => {
      const connectionData = {
        sourceServerId: 1,
        targetServerId: 2,
        connectionType: 'network',
        port: 3306,
        protocol: 'tcp',
        description: 'Database connection'
      }

      const response = await request(app)
        .post('/api/connections')
        .send(connectionData)
        .expect(201)

      expect(response.body.message).toBe('Connection created successfully')
      expect(response.body.data).toMatchObject({
        sourceServerId: 1,
        targetServerId: 2,
        connectionType: 'network'
      })
      expect(response.body.data.id).toBeDefined()
    })

    it('should reject connection with invalid source server', async () => {
      const connectionData = {
        sourceServerId: 99999,
        targetServerId: 2,
        connectionType: 'network'
      }

      const response = await request(app)
        .post('/api/connections')
        .send(connectionData)
        .expect(400)

      expect(response.body.error).toBe('ValidationError')
      expect(response.body.message).toContain('Source server not found')
    })

    it('should reject connection with invalid target server', async () => {
      const connectionData = {
        sourceServerId: 1,
        targetServerId: 99999,
        connectionType: 'network'
      }

      const response = await request(app)
        .post('/api/connections')
        .send(connectionData)
        .expect(400)

      expect(response.body.error).toBe('ValidationError')
      expect(response.body.message).toContain('Target server not found')
    })

    it('should reject self-referencing connection', async () => {
      const connectionData = {
        sourceServerId: 1,
        targetServerId: 1,
        connectionType: 'network'
      }

      const response = await request(app)
        .post('/api/connections')
        .send(connectionData)
        .expect(400)

      expect(response.body.error).toBe('ValidationError')
      expect(response.body.message).toContain('Cannot create connection from server to itself')
    })

    it('should reject connection with missing required fields', async () => {
      const connectionData = {
        sourceServerId: 1
        // Missing targetServerId and connectionType
      }

      const response = await request(app)
        .post('/api/connections')
        .send(connectionData)
        .expect(400)

      expect(response.body.error).toBe('ValidationError')
      expect(response.body.details).toBeDefined()
    })
  })

  describe('GET /api/connections', () => {
    it('should list all connections', async () => {
      const response = await request(app)
        .get('/api/connections')
        .expect(200)

      expect(response.body.data).toBeDefined()
      expect(response.body.count).toBeDefined()
    })
  })

  describe('DELETE /api/connections/:id', () => {
    it('should delete connection', async () => {
      const response = await request(app)
        .delete('/api/connections/1')
        .expect(200)

      expect(response.body.message).toBe('Connection deleted successfully')
    })

    it('should return 404 for non-existent connection', async () => {
      const response = await request(app)
        .delete('/api/connections/99999')
        .expect(404)

      expect(response.body.error).toBe('NotFoundError')
    })

    it('should return 400 for invalid connection ID', async () => {
      const response = await request(app)
        .delete('/api/connections/invalid-id')
        .expect(400)

      expect(response.body.error).toBe('ValidationError')
    })
  })
})