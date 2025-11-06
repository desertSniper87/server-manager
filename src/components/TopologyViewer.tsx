import React, { useState, useEffect, useRef } from 'react'
import { visualizationApi, VisualizationParams } from '../services/visualizationApi'
import { serverApi, Server } from '../services/serverApi'
import LoadingSpinner from './LoadingSpinner'
import ErrorDisplay from './ErrorDisplay'
import './TopologyViewer.css'

const TopologyViewer: React.FC = () => {
  const [diagramSvg, setDiagramSvg] = useState<string>('')
  const [servers, setServers] = useState<Server[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedStack, setSelectedStack] = useState<'all' | 'prod' | 'staging' | 'test'>('all')
  const [refreshing, setRefreshing] = useState(false)
  const svgContainerRef = useRef<HTMLDivElement>(null)
  const [zoomLevel, setZoomLevel] = useState(1)
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })

  useEffect(() => {
    loadData()
  }, [selectedStack])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Load servers for stack filtering
      const serversData = await serverApi.getServers()
      setServers(serversData)
      
      // Load diagram
      await loadDiagram()
    } catch (err) {
      setError('Failed to load topology data')
      console.error('Error loading topology:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadDiagram = async () => {
    try {
      const params: VisualizationParams = {}
      
      if (selectedStack !== 'all') {
        params.stack = selectedStack
      }
      
      const svgContent = await visualizationApi.getDiagram(params)
      setDiagramSvg(svgContent)
    } catch (err: any) {
      if (err.response?.status === 404) {
        setError('No diagram available. Create some servers and connections first.')
      } else if (err.response?.data?.message) {
        setError(err.response.data.message)
      } else {
        setError('Failed to generate diagram')
      }
      console.error('Error loading diagram:', err)
    }
  }

  const handleRefresh = async () => {
    try {
      setRefreshing(true)
      setError(null)
      await loadDiagram()
    } catch (err) {
      setError('Failed to refresh diagram')
      console.error('Error refreshing diagram:', err)
    } finally {
      setRefreshing(false)
    }
  }

  const handleStackFilter = (stack: 'all' | 'prod' | 'staging' | 'test') => {
    setSelectedStack(stack)
    // Reset zoom and pan when changing filters
    setZoomLevel(1)
    setPanOffset({ x: 0, y: 0 })
  }

  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(prev * 1.2, 3))
  }

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(prev / 1.2, 0.3))
  }

  const handleResetView = () => {
    setZoomLevel(1)
    setPanOffset({ x: 0, y: 0 })
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    setDragStart({
      x: e.clientX - panOffset.x,
      y: e.clientY - panOffset.y
    })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return
    
    setPanOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    })
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const handleSvgClick = (e: React.MouseEvent) => {
    // Handle node clicking - extract server info from SVG elements
    const target = e.target as SVGElement
    const serverId = target.getAttribute('data-server-id')
    
    if (serverId) {
      const server = servers.find(s => s.id === parseInt(serverId))
      if (server) {
        // You could implement a server detail modal or navigation here
        console.log('Clicked server:', server)
        // For now, just show an alert
        alert(`Server: ${server.name}\nStack: ${server.stack}\nType: ${server.serverType}`)
      }
    }
  }

  const getStackCounts = () => {
    const counts = {
      all: servers.length,
      prod: servers.filter(s => s.stack === 'prod').length,
      staging: servers.filter(s => s.stack === 'staging').length,
      test: servers.filter(s => s.stack === 'test').length
    }
    return counts
  }

  const stackCounts = getStackCounts()

  if (loading) {
    return (
      <div className="topology-viewer">
        <div className="topology-header">
          <h2>Infrastructure Topology</h2>
        </div>
        <LoadingSpinner />
      </div>
    )
  }

  return (
    <div className="topology-viewer">
      <div className="topology-header">
        <h2>Infrastructure Topology</h2>
        <div className="topology-controls">
          <div className="stack-filters">
            <button
              className={`filter-btn ${selectedStack === 'all' ? 'active' : ''}`}
              onClick={() => handleStackFilter('all')}
            >
              All ({stackCounts.all})
            </button>
            <button
              className={`filter-btn prod ${selectedStack === 'prod' ? 'active' : ''}`}
              onClick={() => handleStackFilter('prod')}
            >
              Production ({stackCounts.prod})
            </button>
            <button
              className={`filter-btn staging ${selectedStack === 'staging' ? 'active' : ''}`}
              onClick={() => handleStackFilter('staging')}
            >
              Staging ({stackCounts.staging})
            </button>
            <button
              className={`filter-btn test ${selectedStack === 'test' ? 'active' : ''}`}
              onClick={() => handleStackFilter('test')}
            >
              Test ({stackCounts.test})
            </button>
          </div>
          
          <div className="view-controls">
            <button
              className="control-btn"
              onClick={handleZoomIn}
              title="Zoom In"
            >
              🔍+
            </button>
            <button
              className="control-btn"
              onClick={handleZoomOut}
              title="Zoom Out"
            >
              🔍-
            </button>
            <button
              className="control-btn"
              onClick={handleResetView}
              title="Reset View"
            >
              ⌂
            </button>
            <button
              className="control-btn"
              onClick={handleRefresh}
              disabled={refreshing}
              title="Refresh Diagram"
            >
              {refreshing ? '⟳' : '↻'}
            </button>
          </div>
        </div>
      </div>

      {error && <ErrorDisplay message={error} onClose={() => setError(null)} />}

      <div className="topology-content">
        {diagramSvg ? (
          <div 
            className="svg-container"
            ref={svgContainerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
          >
            <div
              className="svg-wrapper"
              style={{
                transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel})`,
                transformOrigin: 'center center'
              }}
              onClick={handleSvgClick}
              dangerouslySetInnerHTML={{ __html: diagramSvg }}
            />
          </div>
        ) : (
          <div className="empty-diagram">
            <div className="empty-content">
              <h3>No Infrastructure Diagram Available</h3>
              <p>
                {selectedStack === 'all' 
                  ? 'Create some servers and connections to generate your infrastructure topology.'
                  : `No servers found in the ${selectedStack} environment. Try selecting a different stack or create servers in this environment.`
                }
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="topology-legend">
        <h4>Legend</h4>
        <div className="legend-items">
          <div className="legend-item">
            <div className="legend-color prod"></div>
            <span>Production</span>
          </div>
          <div className="legend-item">
            <div className="legend-color staging"></div>
            <span>Staging</span>
          </div>
          <div className="legend-item">
            <div className="legend-color test"></div>
            <span>Test</span>
          </div>
        </div>
        <div className="legend-help">
          <p><strong>Controls:</strong></p>
          <ul>
            <li>Click and drag to pan</li>
            <li>Use zoom buttons to zoom in/out</li>
            <li>Click nodes for server details</li>
            <li>Filter by environment using buttons above</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default TopologyViewer