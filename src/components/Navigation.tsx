import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import './Navigation.css'

const Navigation: React.FC = () => {
  const location = useLocation()

  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true
    if (path !== '/' && location.pathname.startsWith(path)) return true
    return false
  }

  return (
    <nav className="navigation">
      <div className="nav-container">
        <div className="nav-brand">
          <Link to="/" className="brand-link">
            <h1>Server Infrastructure Tracker</h1>
          </Link>
        </div>
        <ul className="nav-links">
          <li>
            <Link 
              to="/servers" 
              className={`nav-link ${isActive('/servers') ? 'active' : ''}`}
            >
              Servers
            </Link>
          </li>
          <li>
            <Link 
              to="/connections" 
              className={`nav-link ${isActive('/connections') ? 'active' : ''}`}
            >
              Connections
            </Link>
          </li>
          <li>
            <Link 
              to="/topology" 
              className={`nav-link ${isActive('/topology') ? 'active' : ''}`}
            >
              Topology
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  )
}

export default Navigation