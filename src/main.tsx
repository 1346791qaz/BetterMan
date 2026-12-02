import '@fontsource/cinzel/500.css';
import '@fontsource/cinzel/600.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/barlow-condensed/600.css';
import './styles.css';
import { createRoot } from 'react-dom/client';
import App from './App';
import { loadGame } from './store';
import { isNative } from './native';

import { applyIfReadyOnLaunch, checkForUpdates, confirmBoot } from './updater';

// Android: if an update finished downloading last time, switch to it before anything else (page reloads).
applyIfReadyOnLaunch().then((switching) => {
  if (switching) return;
  loadGame();
  createRoot(document.getElementById('root')!).render(<App />);
  if (isNative) {
    setTimeout(() => confirmBoot(), 800);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkForUpdates();
    });
  }
});


if ('serviceWorker' in navigator && import.meta.env.PROD && !isNative) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW registration failed', e));
  });
}
