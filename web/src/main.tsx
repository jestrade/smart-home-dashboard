import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { applyHomeTheme } from './home';
import { initAnalytics } from './analytics';
import './styles.css';

applyHomeTheme();
initAnalytics();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
