import React from 'react'
import './LoadingSpinner.css'

interface LoadingSpinnerProps {
  size?: 'small' | 'medium' | 'large'
  message?: string
  overlay?: boolean
  inline?: boolean
  color?: 'primary' | 'secondary' | 'white'
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ 
  size = 'medium', 
  message,
  overlay = false,
  inline = false,
  color = 'primary'
}) => {
  const containerClasses = [
    'loading-spinner-container',
    overlay && 'loading-overlay',
    inline && 'loading-inline',
    `loading-${color}`
  ].filter(Boolean).join(' ')

  return (
    <div className={containerClasses}>
      <div className={`loading-spinner spinner-${size}`}>
        <div className="spinner" aria-label="Loading"></div>
      </div>
      {message && (
        <div className="loading-message" role="status" aria-live="polite">
          {message}
        </div>
      )}
    </div>
  )
}

export default LoadingSpinner