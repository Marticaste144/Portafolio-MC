import { StrictMode, Suspense, lazy, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Laboratorio de identidad (Bloque 1): vive en /#/lab y se carga aparte,
// así el sitio publicado no cambia ni suma peso.
const LabApp = lazy(() => import('./lab/LabApp.tsx'))

const isLab = () => window.location.hash.startsWith('#/lab')

function Root() {
  const [lab, setLab] = useState(isLab)
  useEffect(() => {
    const on = () => setLab(isLab())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  if (!lab) return <App />
  return (
    <Suspense fallback={null}>
      <LabApp />
    </Suspense>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
