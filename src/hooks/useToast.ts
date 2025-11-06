import { useState, useCallback } from 'react'
import { ToastProps } from '../components/Toast'

interface UseToastReturn {
  toasts: ToastProps[]
  showToast: (message: string, type?: ToastProps['type'], duration?: number) => void
  showSuccess: (message: string, duration?: number) => void
  showError: (message: string, duration?: number) => void
  showWarning: (message: string, duration?: number) => void
  showInfo: (message: string, duration?: number) => void
  removeToast: (id: string) => void
  clearAllToasts: () => void
}

export const useToast = (): UseToastReturn => {
  const [toasts, setToasts] = useState<ToastProps[]>([])

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id))
  }, [])

  const showToast = useCallback((
    message: string, 
    type: ToastProps['type'] = 'info', 
    duration = 5000
  ) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    
    const newToast: ToastProps = {
      id,
      message,
      type,
      duration,
      onClose: removeToast
    }

    setToasts(prev => [...prev, newToast])
    
    return id
  }, [removeToast])

  const showSuccess = useCallback((message: string, duration = 4000) => {
    return showToast(message, 'success', duration)
  }, [showToast])

  const showError = useCallback((message: string, duration = 6000) => {
    return showToast(message, 'error', duration)
  }, [showToast])

  const showWarning = useCallback((message: string, duration = 5000) => {
    return showToast(message, 'warning', duration)
  }, [showToast])

  const showInfo = useCallback((message: string, duration = 4000) => {
    return showToast(message, 'info', duration)
  }, [showToast])

  const clearAllToasts = useCallback(() => {
    setToasts([])
  }, [])

  return {
    toasts,
    showToast,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    removeToast,
    clearAllToasts
  }
}