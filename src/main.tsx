import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque/wght.css'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource/mrs-saint-delafield/400.css'
import '@fontsource/jetbrains-mono/500.css'
// site type: Big Shoulders Display (headlines) and DM Sans (text). Bricolage stays for the 3D card art.
import '@fontsource-variable/big-shoulders-display'
import '@fontsource-variable/dm-sans'
import './styles/index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
