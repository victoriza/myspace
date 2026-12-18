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
// v0.27: the stylesheet in ten files, loaded in this order (same cascade as the old index.css).
import './styles/00-base.css'
import './styles/01-cosy-and-home-sky.css'
import './styles/02-evening-and-listen.css'
import './styles/03-ciudad.css'
import './styles/04-living-sky.css'
import './styles/05-motion.css'
import './styles/06-music-and-calm.css'
import './styles/07-cosy.css'
import './styles/08-magic.css'
import './styles/09-food.css'
import './styles/10-city-motion.css'
import './styles/11-books.css'
import './styles/12-header.css'
import './styles/13-item-layer.css'
import './styles/14-tabs.css'
import './styles/15-stage.css'
import './styles/16-welcome.css'
import './styles/17-polish.css'
import './styles/18-langs.css'
import './styles/19-near.css'
import './styles/20-balcony.css'
import './styles/21-plain-pages.css'
import './styles/22-front-page.css'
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
