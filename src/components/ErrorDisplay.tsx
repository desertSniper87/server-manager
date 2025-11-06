import React from 'react'
import './ErrorDisplay.css'

interface ErrorDisplayProps {
  error?: string | Error | null
  message?: string
  onRetry?: () => void
  onClose?: () => void
  variant?: 'inline' | 'card' | 'banner' | 'toast'
  title?: string
}

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ 
  error, 
  message,
  onRetry, 
  onClose,
  variant = 'card',
  title = 'Something went wrong'
}) => {
  // Handle both error prop and message prop for flexibility
  const errorMessage = message || (typeof error === 'string' ? error : error?.message) || 'An unexpected error occurred'
  
  if (!error && !message) return null

  const getErrorIcon = () => {
    switch (variant) {
      case 'toast':
        return '❌'
      case 'banner':
        return '⚠️'
      default:
        return '⚠️'
    }
  }

  return (
    <div className={`error-display error-${variant}`} role="alert">
      <div className="error-content">
        <div className="error-icon">{getErrorIcon()}</div>
        <div className="error-text">
          <h4 className="error-title">{title}</h4>
          <p className="error-message">{errorMessage}</p>
        </div>
      </div>
      <div className="error-actions">
        {onRetry && (
          <button className="btn btn-primary btn-sm" onClick={onRetry}>
            Try Again
          </button>
        )}
        {onClose && (
          <button 
            className="btn btn-secondary btn-sm" 
            onClick={onClose}
            aria-label="Close error message"
          >
            ×
          </button>
        )}
      </div>
    </div>
  )
}

export default ErrorDisplay