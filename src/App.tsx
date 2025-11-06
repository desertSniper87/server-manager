import React, { createContext, useContext } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Navigation from './components/Navigation'
import ServerList from './components/ServerList'
import ConnectionManager from './components/ConnectionManager'
import TopologyViewer from './components/TopologyViewer'
import ToastContainer from './components/ToastContainer'
import { useToast } from './hooks/useToast'
import './App.css'

// Create Toast Context for global toast access
interface ToastContextType {
  showToast: (message: string, type?: 'success' | 'error' | 'warning' | 'info', duration?: number) => void
  showSuccess: (message: string, duration?: number) => void
  showError: (message: string, duration?: number) => void
  showWarning: (message: string, duration?: number) => void
  showInfo: (message: string, duration?: number) => void
}

const ToastContext = createContext<ToastContextType | undefined>(undefined)

export const useAppToast = () => {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useAppToast must be used within ToastProvider')
  }
  return context
}

function App() {
  const { 
    toasts, 
    showToast, 
    showSuccess, 
    showError, 
    showWarning, 
    showInfo, 
    removeToast 
  } = useToast()

  const toastContextValue: ToastContextType = {
    showToast,
    showSuccess,
    showError,
    showWarning,
    showInfo
  }

  return (
    <ToastContext.Provider value={toastContextValue}>
      <Router>
        <div className="app">
          <Navigation />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<ServerList />} />
              <Route path="/servers" element={<ServerList />} />
              <Route path="/connections" element={<ConnectionManager />} />
              <Route path="/topology" element={<TopologyViewer />} />
            </Routes>
          </main>
          <ToastContainer toasts={toasts} onRemoveToast={removeToast} />
        </div>
      </Router>
    </ToastContext.Provider>
  )
}

export default App