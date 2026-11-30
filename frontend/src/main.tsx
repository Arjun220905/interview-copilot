import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthProvider'
import App from './App'
import './index.css'

ReactDOM.createRoot(
  document.getElementById('root')!
).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <React.Suspense fallback={<div role="status" className="p-6">Loading…</div>}>
          <App />
        </React.Suspense>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)