import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { StartupBoundary } from './components/StartupBoundary';
import './styles.css';

// An open tab can still reference a removed bundle after a Cloudflare deployment.
window.addEventListener('vite:preloadError', (event) => {
  const key = 'kwp.preload-retry.v1';
  const now = Date.now();
  try {
    if (now - Number(sessionStorage.getItem(key) ?? 0) < 15000) return;
    sessionStorage.setItem(key, String(now));
  } catch {
    return;
  }
  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StartupBoundary>
      <App />
    </StartupBoundary>
  </StrictMode>,
);
