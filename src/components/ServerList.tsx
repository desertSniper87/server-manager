import React, { useState, useEffect } from 'react'
import { Server, serverApi, ServerListParams } from '../services/serverApi'
import { useAppToast } from '../App'
import ServerForm from './ServerForm'
import ServerDetail from './ServerDetail'
import Modal from './Modal'
import LoadingSpinner from './LoadingSpinner'
import ErrorDisplay from './ErrorDisplay'
import ConfirmDialog from './ConfirmDialog'
import './ServerList.css'

const ServerList: React.FC = () => {
  const { showSuccess, showError } = useAppToast()
  
  const [servers, setServers] = useState<Server[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [stackFilter, setStackFilter] = useState<'all' | 'prod' | 'staging' | 'test'>('all')
  const [sortBy, setSortBy] = useState<string>('name')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedServer, setSelectedServer] = useState<Server | null>(null)
  
  // Confirmation dialog state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [serverToDelete, setServerToDelete] = useState<Server | null>(null)

  const loadServers = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const params: ServerListParams = {
        search: searchTerm || undefined,
        stack: stackFilter !== 'all' ? stackFilter : undefined,
        sortBy,
        sortOrder,
      }
      
      const data = await serverApi.getServers(params)
      setServers(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load servers')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadServers()
  }, [searchTerm, stackFilter, sortBy, sortOrder])

  const handleCreateServer = async (serverData: any) => {
    try {
      await serverApi.createServer(serverData)
      setShowCreateModal(false)
      loadServers()
      // Success toast is handled by the form component
    } catch (err) {
      throw err // Let the form handle the error
    }
  }

  const handleUpdateServer = async (serverData: any) => {
    if (!selectedServer) return
    
    try {
      await serverApi.updateServer(selectedServer.id, serverData)
      setShowEditModal(false)
      setSelectedServer(null)
      loadServers()
      // Success toast is handled by the form component
    } catch (err) {
      throw err // Let the form handle the error
    }
  }

  const handleDeleteServer = async () => {
    if (!serverToDelete) return
    
    try {
      await serverApi.deleteServer(serverToDelete.id)
      setShowDeleteConfirm(false)
      setServerToDelete(null)
      showSuccess(`Server "${serverToDelete.name}" deleted successfully`)
      loadServers()
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete server'
      showError(errorMessage)
      setError(errorMessage)
    }
  }

  const openEditModal = (server: Server) => {
    setSelectedServer(server)
    setShowEditModal(true)
  }

  const openDetailModal = (server: Server) => {
    setSelectedServer(server)
    setShowDetailModal(true)
  }

  const openDeleteConfirm = (server: Server) => {
    setServerToDelete(server)
    setShowDeleteConfirm(true)
  }

  const getStackBadgeClass = (stack: string) => {
    switch (stack) {
      case 'prod': return 'stack-badge-prod'
      case 'staging': return 'stack-badge-staging'
      case 'test': return 'stack-badge-test'
      default: return 'stack-badge-default'
    }
  }

  if (loading) {
    return <LoadingSpinner size="large" message="Loading servers..." />
  }

  return (
    <div className="server-list">
      <div className="server-list-header">
        <h2>Server Management</h2>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          Add Server
        </button>
      </div>

      {error && (
        <ErrorDisplay 
          error={error} 
          onRetry={loadServers}
          variant="banner"
        />
      )}

      <div className="server-filters">
        <div className="filter-group">
          <input
            type="text"
            placeholder="Search servers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-input search-input"
          />
        </div>
        
        <div className="filter-group">
          <select
            value={stackFilter}
            onChange={(e) => setStackFilter(e.target.value as any)}
            className="form-input"
          >
            <option value="all">All Stacks</option>
            <option value="prod">Production</option>
            <option value="staging">Staging</option>
            <option value="test">Test</option>
          </select>
        </div>
        
        <div className="filter-group">
          <select
            value={`${sortBy}-${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split('-')
              setSortBy(field)
              setSortOrder(order as 'asc' | 'desc')
            }}
            className="form-input"
          >
            <option value="name-asc">Name (A-Z)</option>
            <option value="name-desc">Name (Z-A)</option>
            <option value="stack-asc">Stack (A-Z)</option>
            <option value="stack-desc">Stack (Z-A)</option>
            <option value="createdAt-desc">Newest First</option>
            <option value="createdAt-asc">Oldest First</option>
          </select>
        </div>
      </div>

      <div className="server-grid">
        {servers.length === 0 ? (
          <div className="empty-state">
            <p>No servers found. {searchTerm || stackFilter !== 'all' ? 'Try adjusting your filters.' : 'Add your first server to get started.'}</p>
          </div>
        ) : (
          servers.map((server) => (
            <div key={server.id} className="server-card">
              <div className="server-card-header">
                <h3 className="server-name">{server.name}</h3>
                <span className={`stack-badge ${getStackBadgeClass(server.stack)}`}>
                  {server.stack}
                </span>
              </div>
              
              <div className="server-info">
                {server.hostname && (
                  <div className="info-item">
                    <strong>Hostname:</strong> {server.hostname}
                  </div>
                )}
                {server.ipAddress && (
                  <div className="info-item">
                    <strong>IP:</strong> {server.ipAddress}
                  </div>
                )}
                <div className="info-item">
                  <strong>Type:</strong> {server.serverType}
                </div>
                <div className="info-item">
                  <strong>Status:</strong> 
                  <span className={`status-badge status-${server.status}`}>
                    {server.status}
                  </span>
                </div>
              </div>
              
              <div className="server-actions">
                <button 
                  className="btn btn-secondary btn-sm"
                  onClick={() => openDetailModal(server)}
                >
                  View
                </button>
                <button 
                  className="btn btn-primary btn-sm"
                  onClick={() => openEditModal(server)}
                >
                  Edit
                </button>
                <button 
                  className="btn btn-danger btn-sm"
                  onClick={() => openDeleteConfirm(server)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Server Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Add New Server"
        size="medium"
      >
        <ServerForm
          onSubmit={handleCreateServer}
          onCancel={() => setShowCreateModal(false)}
        />
      </Modal>

      {/* Edit Server Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false)
          setSelectedServer(null)
        }}
        title="Edit Server"
        size="medium"
      >
        {selectedServer && (
          <ServerForm
            server={selectedServer}
            onSubmit={handleUpdateServer}
            onCancel={() => {
              setShowEditModal(false)
              setSelectedServer(null)
            }}
          />
        )}
      </Modal>

      {/* Server Detail Modal */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => {
          setShowDetailModal(false)
          setSelectedServer(null)
        }}
        title="Server Details"
        size="medium"
      >
        {selectedServer && (
          <ServerDetail
            server={selectedServer}
            onEdit={() => {
              setShowDetailModal(false)
              openEditModal(selectedServer)
            }}
            onDelete={() => {
              setShowDetailModal(false)
              openDeleteConfirm(selectedServer)
            }}
          />
        )}
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false)
          setServerToDelete(null)
        }}
        onConfirm={handleDeleteServer}
        title="Delete Server"
        message={`Are you sure you want to delete "${serverToDelete?.name}"? This action cannot be undone and will remove all associated connections.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  )
}

export default ServerList