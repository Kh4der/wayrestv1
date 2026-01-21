import React from 'react'
import ReactDOM from 'react-dom/client'
import { ReactKeycloakProvider } from '@react-keycloak/web'
import keycloak from './keycloak'
import App from './App.jsx'
import './index.css'

const keycloakInitOptions = {
  onLoad: 'check-sso',
  silentCheckSsoRedirectUri: window.location.origin + '/silent-check-sso.html',
  pkceMethod: 'S256',
  checkLoginIframe: false
}

const LoadingComponent = () => (
  <div className="min-h-screen bg-gray-50 flex items-center justify-center">
    <div className="text-center">
      <span className="text-4xl">⚡</span>
      <p className="mt-4 text-gray-600">Loading WayRest...</p>
    </div>
  </div>
)

const onKeycloakEvent = (event, error) => {
  if (error) {
    console.error('Keycloak error:', error)
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <ReactKeycloakProvider
    authClient={keycloak}
    initOptions={keycloakInitOptions}
    LoadingComponent={<LoadingComponent />}
    onEvent={onKeycloakEvent}
  >
    <App />
  </ReactKeycloakProvider>,
)
