import React, { useState, useEffect } from 'react'
import { connectionApi, Connection, CreateConnectionRequest } from '../services/connectionApi'
import { serverApi, Server } from '../services/serverApi'
import { useAppToast } from '../App'
import Modal from './Modal'
import ConfirmDialog from './ConfirmDialog'
import LoadingSpinner from './LoadingSpinner'
import ErrorDisplay from './ErrorDisplay'
import './ConnectionManager.css'

interface ConnectionWithServerNames extends Connection {
  sourceServerName: string
  targetServerName: string
}

const ConnectionManager: React.FC = () => {
  const { showSuccess, showError } = useAppToast()
  
  const [connections, setConnections] = useState<ConnectionWithServerNames[]>([])
  const [servers, setServers] = useState<Server[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [connectionToDelete, setConnectionToDelete] = useState<Connection | null>(null)
  const [formData, setFormData] = useState<CreateConnectionRequest>({
    sourceServerId: 0,
    targetServerId: 0,
    connectionType: 'network',
    port: undefined,
    protocol: undefined,
    description: ''
  })
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const [connectionsData, serversData] = await Promise.all([
        connectionApi.getConnections(),
        serverApi.getServers()
      ])
      
      // Enrich connections with server names
      const enrichedConnections = connectionsData.map(connection => {
        const sourceServer = serversData.find(s => s.id === connection.sourceServerId)
        const targetServer = serversData.find(s => s.id === connection.targetServerId)
        
        return {
          ...connection,
          sourceServerName: sourceServer?.name || 'Unknown Server',
          targetServerName: targetServer?.name || 'Unknown Server'
        }
      })
      
      setConnections(enrichedConnections)
      setServers(serversData)
    } catch (err) {
      setError('Failed to load connections and servers')
      console.error('Error loading data:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateConnection = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate form
    const errors: Record<string, string> = {}
    
    if (!formData.sourceServerId || formData.sourceServerId === 0) {
      errors.sourceServerId = 'Source server is required'
    }
    
    if (!formData.targetServerId || formData.targetServerId === 0) {
      errors.targetServerId = 'Target server is required'
    }
    
    if (formData.sourceServerId === formData.targetServerId) {
      errors.targetServerId = 'Target server must be different from source server'
    }
    
    if (!formData.connectionType) {
      errors.connectionType = 'Connection type is required'
    }
    
    if (formData.port && (formData.port < 1 || formData.port > 65535)) {
      errors.port = 'Port must be between 1 and 65535'
    }
    
    setFormErrors(errors)
    
    if (Object.keys(errors).length > 0) {
      return
    }
    
    try {
      setSubmitting(true)
      await connectionApi.createConnection(formData)
      
      // Reset form and close modal
      setFormData({
        sourceServerId: 0,
        targetServerId: 0,
        connectionType: 'network',
        port: undefined,
        protocol: undefined,
        description: ''
      })
      setFormErrors({})
      setShowCreateModal(false)
      
      showSuccess('Connection created successfully')
      
      // Reload data
      await loadData()
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to create connection'
      showError(errorMessage)
      setError(errorMessage)
      console.error('Error creating connection:', err)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteConnection = async () => {
    if (!connectionToDelete) return
    
    try {
      await connectionApi.deleteConnection(connectionToDelete.id)
      setShowDeleteDialog(false)
      setConnectionToDelete(null)
      showSuccess('Connection deleted successfully')
      await loadData()
    } catch (err) {
      const errorMessage = 'Failed to delete connection'
      showError(errorMessage)
      setError(errorMessage)
      console.error('Error deleting connection:', err)
    }
  }

  const openDeleteDialog = (connection: Connection) => {
    setConnectionToDelete(connection)
    setShowDeleteDialog(true)
  }

  const handleInputChange = (field: keyof CreateConnectionRequest, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
    
    // Clear error for this field
    if (formErrors[field]) {
      setFormErrors(prev => ({
        ...prev,
        [field]: ''
      }))
    }
  }

  if (loading) {
    return <LoadingSpinner />
  }

  return (
    <div className="connection-manager">
      <div className="connection-manager-header">
        <h2>Connection Management</h2>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          Add Connection
        </button>
      </div>

      {error && <ErrorDisplay message={error} onClose={() => setError(null)} />}

      <div className="connections-list">
        {connections.length === 0 ? (
          <div className="empty-state">
            <p>No connections found. Create your first connection to get started.</p>
          </div>
        ) : (
          <div className="connections-table">
            <table>
              <thead>
                <tr>
                  <th>Source Server</th>
                  <th>Target Server</th>
                  <th>Type</th>
                  <th>Port</th>
                  <th>Protocol</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {connections.map(connection => (
                  <tr key={connection.id}>
                    <td>{connection.sourceServerName}</td>
                    <td>{connection.targetServerName}</td>
                    <td>
                      <span className={`connection-type ${connection.connectionType}`}>
                        {connection.connectionType}
                      </span>
                    </td>
                    <td>{connection.port || '-'}</td>
                    <td>{connection.protocol || '-'}</td>
                    <td>{connection.description || '-'}</td>
                    <td>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => openDeleteDialog(connection)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Connection Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Connection"
      >
        <form onSubmit={handleCreateConnection} className="connection-form">
          <div className="form-group">
            <label htmlFor="sourceServerId">Source Server *</label>
            <select
              id="sourceServerId"
              value={formData.sourceServerId}
              onChange={(e) => handleInputChange('sourceServerId', parseInt(e.target.value))}
              className={formErrors.sourceServerId ? 'error' : ''}
            >
              <option value={0}>Select source server...</option>
              {servers.map(server => (
                <option key={server.id} value={server.id}>
                  {server.name} ({server.stack})
                </option>
              ))}
            </select>
            {formErrors.sourceServerId && (
              <span className="error-message">{formErrors.sourceServerId}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="targetServerId">Target Server *</label>
            <select
              id="targetServerId"
              value={formData.targetServerId}
              onChange={(e) => handleInputChange('targetServerId', parseInt(e.target.value))}
              className={formErrors.targetServerId ? 'error' : ''}
            >
              <option value={0}>Select target server...</option>
              {servers.map(server => (
                <option key={server.id} value={server.id}>
                  {server.name} ({server.stack})
                </option>
              ))}
            </select>
            {formErrors.targetServerId && (
              <span className="error-message">{formErrors.targetServerId}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="connectionType">Connection Type *</label>
            <select
              id="connectionType"
              value={formData.connectionType}
              onChange={(e) => handleInputChange('connectionType', e.target.value)}
              className={formErrors.connectionType ? 'error' : ''}
            >
              <option value="network">Network</option>
              <option value="dependency">Dependency</option>
              <option value="data_flow">Data Flow</option>
            </select>
            {formErrors.connectionType && (
              <span className="error-message">{formErrors.connectionType}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="port">Port</label>
            <input
              type="number"
              id="port"
              min="1"
              max="65535"
              value={formData.port || ''}
              onChange={(e) => handleInputChange('port', e.target.value ? parseInt(e.target.value) : undefined)}
              className={formErrors.port ? 'error' : ''}
              placeholder="Optional port number"
            />
            {formErrors.port && (
              <span className="error-message">{formErrors.port}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="protocol">Protocol</label>
            <select
              id="protocol"
              value={formData.protocol || ''}
              onChange={(e) => handleInputChange('protocol', e.target.value || undefined)}
            >
              <option value="">Select protocol...</option>
              <option value="tcp">TCP</option>
              <option value="udp">UDP</option>
              <option value="http">HTTP</option>
              <option value="https">HTTPS</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Optional description of the connection"
              rows={3}
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowCreateModal(false)}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Creating...' : 'Create Connection'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDeleteConnection}
        title="Delete Connection"
        message={
          connectionToDelete
            ? `Are you sure you want to delete the connection between "${connections.find(c => c.id === connectionToDelete.id)?.sourceServerName}" and "${connections.find(c => c.id === connectionToDelete.id)?.targetServerName}"?`
            : ''
        }
        confirmText="Delete"
        cancelText="Cancel"
      />
    </div>
  )
}

export default ConnectionManager