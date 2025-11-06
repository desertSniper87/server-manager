import React from 'react'
import { Server } from '../services/serverApi'
import './ServerDetail.css'

interface ServerDetailProps {
  server: Server
  onEdit: () => void
  onDelete: () => void
}

const ServerDetail: React.FC<ServerDetailProps> = ({ server, onEdit, onDelete }) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const getStackBadgeClass = (stack: string) => {
    switch (stack) {
      case 'prod': return 'stack-badge-prod'
      case 'staging': return 'stack-badge-staging'
      case 'test': return 'stack-badge-test'
      default: return 'stack-badge-default'
    }
  }

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'active': return 'status-active'
      case 'inactive': return 'status-inactive'
      case 'maintenance': return 'status-maintenance'
      default: return 'status-default'
    }
  }

  return (
    <div className="server-detail">
      <div className="server-detail-header">
        <div className="server-title">
          <h3>{server.name}</h3>
          <div className="server-badges">
            <span className={`stack-badge ${getStackBadgeClass(server.stack)}`}>
              {server.stack}
            </span>
            <span className={`status-badge ${getStatusBadgeClass(server.status)}`}>
              {server.status}
            </span>
          </div>
        </div>
      </div>

      <div className="server-detail-content">
        <div className="detail-section">
          <h4>Basic Information</h4>
          <div className="detail-grid">
            <div className="detail-item">
              <label>Server Name:</label>
              <span>{server.name}</span>
            </div>
            
            {server.hostname && (
              <div className="detail-item">
                <label>Hostname:</label>
                <span>{server.hostname}</span>
              </div>
            )}
            
            {server.ipAddress && (
              <div className="detail-item">
                <label>IP Address:</label>
                <span className="ip-address">{server.ipAddress}</span>
              </div>
            )}
            
            <div className="detail-item">
              <label>Server Type:</label>
              <span className="server-type">{server.serverType}</span>
            </div>
            
            <div className="detail-item">
              <label>Stack Environment:</label>
              <span className={`stack-badge ${getStackBadgeClass(server.stack)}`}>
                {server.stack}
              </span>
            </div>
            
            <div className="detail-item">
              <label>Status:</label>
              <span className={`status-badge ${getStatusBadgeClass(server.status)}`}>
                {server.status}
              </span>
            </div>
          </div>
        </div>

        {server.operatingSystem && (
          <div className="detail-section">
            <h4>System Information</h4>
            <div className="detail-grid">
              <div className="detail-item">
                <label>Operating System:</label>
                <span>{server.operatingSystem}</span>
              </div>
            </div>
          </div>
        )}

        {server.description && (
          <div className="detail-section">
            <h4>Description</h4>
            <div className="description-content">
              {server.description}
            </div>
          </div>
        )}

        <div className="detail-section">
          <h4>Metadata</h4>
          <div className="detail-grid">
            <div className="detail-item">
              <label>Server ID:</label>
              <span className="server-id">#{server.id}</span>
            </div>
            
            <div className="detail-item">
              <label>Created:</label>
              <span>{formatDate(server.createdAt)}</span>
            </div>
            
            <div className="detail-item">
              <label>Last Updated:</label>
              <span>{formatDate(server.updatedAt)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="server-detail-actions">
        <button className="btn btn-primary" onClick={onEdit}>
          Edit Server
        </button>
        <button className="btn btn-danger" onClick={onDelete}>
          Delete Server
        </button>
      </div>
    </div>
  )
}

export default ServerDetail