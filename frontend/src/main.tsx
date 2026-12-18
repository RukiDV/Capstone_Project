import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Pixel fonts of the design, only the Latin letters (other characters use the fallback font)
import '@fontsource/press-start-2p/latin-400.css'
import '@fontsource/vt323/latin-400.css'
import './styles/tokens.css'
import './index.css'
import { BrowserRouter } from 'react-router'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
