import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import App from './App.tsx'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/source-serif-4/wght.css'
import '@fontsource-variable/source-serif-4/wght-italic.css'
import './i18n'
import { holdSkyWhileScrolling } from './lib/motion'
import { followLinksInPlace } from './router'
// The stylesheet, by subject, loaded in this order. Distances and colours: 00-base.css; rows and cards: 21-pieces.css.
import './styles/00-base.css'
import './styles/01-cosy-and-home-sky.css'
import './styles/02-evening-and-listen.css'
import './styles/04-living-sky.css'
import './styles/05-motion.css'
import './styles/07-cosy.css'
import './styles/08-magic.css'
import './styles/13-item-layer.css'
import './styles/14-tabs.css'
import './styles/16-welcome.css'
import './styles/18-langs.css'
import './styles/20-balcony.css'
import './styles/21-pieces.css'
import './styles/22-scenes.css'
import { privatePath } from './lib/analytics'
import { APP_VERSION } from './lib/changelog'
import { startVersionTracking } from './lib/storage'
import { initInstall } from './lib/install'
import { initUpdates } from './lib/update'
import { AppProvider } from './state.tsx'

startVersionTracking(APP_VERSION)
initUpdates()
initInstall()

holdSkyWhileScrolling()
followLinksInPlace()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
    <Analytics beforeSend={privatePath} />
  </StrictMode>,
)
