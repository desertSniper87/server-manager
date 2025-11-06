import React, { useState } from 'react'
import { Server, CreateServerRequest } from '../services/serverApi'
import { useAppToast } from '../App'
import LoadingSpinner from './LoadingSpinner'
import './ServerForm.css'

interface ServerFormProps {
  server?: Server
  onSubmit: (data: CreateServerRequest) => Promise<void>
  onCancel: () => void
}

const ServerForm: React.FC<ServerFormProps> = ({ server, onSubmit, onCancel }) => {
  const { showSuccess, showError } = useAppToast()
  
  const [formData, setFormData] = useState<CreateServerRequest>({
    name: server?.name || '',
    hostname: server?.hostname || '',
    ipAddress: server?.ipAddress || '',
    operatingSystem: server?.operatingSystem || '',
    serverType: server?.serverType || 'virtual',
    stack: server?.stack || 'test',
    description: server?.description || '',
    status: server?.status || 'active',
  })
  
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const validateField = (field: keyof CreateServerRequest, value: string): string => {
    switch (field) {
      case 'name':
        if (!value.trim()) return 'Server name is required'
        if (value.length < 2) return 'Server name must be at least 2 characters'
        if (value.length > 100) return 'Server name must be less than 100 characters'
        if (!/^[a-zA-Z0-9\-_.]+$/.test(value)) return 'Server name can only contain letters, numbers, hyphens, underscores, and dots'
        break
      case 'hostname':
        if (value && value.length < 2) return 'Hostname must be at least 2 characters'
        if (value && value.length > 253) return 'Hostname must be less than 253 characters'
        if (value && !/^[a-zA-Z0-9\-_.]+$/.test(value)) return 'Hostname can only contain letters, numbers, hyphens, underscores, and dots'
        break
      case 'ipAddress':
        if (value && !/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(value)) {
          return 'Please enter a valid IP address (e.g., 192.168.1.100)'
        }
        if (value) {
          const parts = value.split('.')
          if (parts.some(part => parseInt(part) > 255)) {
            return 'IP address octets must be between 0 and 255'
          }
        }
        break
      case 'operatingSystem':
        if (value && value.length > 100) return 'Operating system must be less than 100 characters'
        break
      case 'description':
        if (value && value.length > 500) return 'Description must be less than 500 characters'
        break
    }
    return ''
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}
    
    Object.keys(formData).forEach(key => {
      const field = key as keyof CreateServerRequest
      const value = formData[field] as string
      const error = validateField(field, value)
      if (error) {
        newErrors[field] = error
      }
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Mark all fields as touched for validation display
    const allTouched = Object.keys(formData).reduce((acc, key) => {
      acc[key] = true
      return acc
    }, {} as Record<string, boolean>)
    setTouched(allTouched)
    
    if (!validateForm()) {
      showError('Please fix the validation errors before submitting')
      return
    }

    try {
      setLoading(true)
      await onSubmit(formData)
      showSuccess(server ? 'Server updated successfully' : 'Server created successfully')
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred'
      showError(errorMessage)
      setErrors({ submit: errorMessage })
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (field: keyof CreateServerRequest, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    
    // Mark field as touched
    setTouched(prev => ({ ...prev, [field]: true }))
    
    // Validate field in real-time
    const error = validateField(field, value)
    setErrors(prev => ({ ...prev, [field]: error }))
  }

  const handleBlur = (field: keyof CreateServerRequest) => {
    setTouched(prev => ({ ...prev, [field]: true }))
    const value = formData[field] as string
    const error = validateField(field, value)
    setErrors(prev => ({ ...prev, [field]: error }))
  }

  return (
    <form onSubmit={handleSubmit} className="server-form">
      {errors.submit && (
        <div className="error-message submit-error">
          {errors.submit}
        </div>
      )}

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="name" className="form-label">
            Server Name *
          </label>
          <input
            type="text"
            id="name"
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            onBlur={() => handleBlur('name')}
            className={`form-input ${errors.name && touched.name ? 'error' : ''}`}
            placeholder="Enter server name"
            disabled={loading}
            required
            aria-describedby={errors.name && touched.name ? 'name-error' : undefined}
          />
          {errors.name && touched.name && (
            <div className="error-message" id="name-error" role="alert">
              {errors.name}
            </div>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="hostname" className="form-label">
            Hostname
          </label>
          <input
            type="text"
            id="hostname"
            value={formData.hostname}
            onChange={(e) => handleChange('hostname', e.target.value)}
            onBlur={() => handleBlur('hostname')}
            className={`form-input ${errors.hostname && touched.hostname ? 'error' : ''}`}
            placeholder="Enter hostname"
            disabled={loading}
            aria-describedby={errors.hostname && touched.hostname ? 'hostname-error' : undefined}
          />
          {errors.hostname && touched.hostname && (
            <div className="error-message" id="hostname-error" role="alert">
              {errors.hostname}
            </div>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="ipAddress" className="form-label">
            IP Address
          </label>
          <input
            type="text"
            id="ipAddress"
            value={formData.ipAddress}
            onChange={(e) => handleChange('ipAddress', e.target.value)}
            onBlur={() => handleBlur('ipAddress')}
            className={`form-input ${errors.ipAddress && touched.ipAddress ? 'error' : ''}`}
            placeholder="192.168.1.100"
            disabled={loading}
            aria-describedby={errors.ipAddress && touched.ipAddress ? 'ip-error' : undefined}
          />
          {errors.ipAddress && touched.ipAddress && (
            <div className="error-message" id="ip-error" role="alert">
              {errors.ipAddress}
            </div>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="operatingSystem" className="form-label">
            Operating System
          </label>
          <input
            type="text"
            id="operatingSystem"
            value={formData.operatingSystem}
            onChange={(e) => handleChange('operatingSystem', e.target.value)}
            onBlur={() => handleBlur('operatingSystem')}
            className={`form-input ${errors.operatingSystem && touched.operatingSystem ? 'error' : ''}`}
            placeholder="Ubuntu 22.04, Windows Server 2022, etc."
            disabled={loading}
            aria-describedby={errors.operatingSystem && touched.operatingSystem ? 'os-error' : undefined}
          />
          {errors.operatingSystem && touched.operatingSystem && (
            <div className="error-message" id="os-error" role="alert">
              {errors.operatingSystem}
            </div>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="serverType" className="form-label">
            Server Type *
          </label>
          <select
            id="serverType"
            value={formData.serverType}
            onChange={(e) => handleChange('serverType', e.target.value)}
            className="form-input"
            disabled={loading}
          >
            <option value="physical">Physical</option>
            <option value="virtual">Virtual</option>
            <option value="container">Container</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="stack" className="form-label">
            Stack Environment *
          </label>
          <select
            id="stack"
            value={formData.stack}
            onChange={(e) => handleChange('stack', e.target.value)}
            className="form-input"
            disabled={loading}
          >
            <option value="prod">Production</option>
            <option value="staging">Staging</option>
            <option value="test">Test</option>
          </select>
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="status" className="form-label">
          Status
        </label>
        <select
          id="status"
          value={formData.status}
          onChange={(e) => handleChange('status', e.target.value)}
          className="form-input"
          disabled={loading}
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="maintenance">Maintenance</option>
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="description" className="form-label">
          Description
        </label>
        <textarea
          id="description"
          value={formData.description}
          onChange={(e) => handleChange('description', e.target.value)}
          onBlur={() => handleBlur('description')}
          className={`form-textarea ${errors.description && touched.description ? 'error' : ''}`}
          placeholder="Optional description or notes about this server"
          rows={3}
          disabled={loading}
          aria-describedby={errors.description && touched.description ? 'description-error' : undefined}
        />
        {errors.description && touched.description && (
          <div className="error-message" id="description-error" role="alert">
            {errors.description}
          </div>
        )}
      </div>

      <div className="form-actions">
        <button
          type="button"
          onClick={onCancel}
          className="btn btn-secondary"
          disabled={loading}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading}
        >
          {loading ? (
            <>
              <LoadingSpinner size="small" />
              {server ? 'Updating...' : 'Creating...'}
            </>
          ) : (
            server ? 'Update Server' : 'Create Server'
          )}
        </button>
      </div>
    </form>
  )
}

export default ServerForm