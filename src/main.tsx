import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { createChangelog, createEditor, createGallery } from './composition-root';
import { App } from './presentation/App';
import './presentation/styles/app.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App store={createEditor()} gallery={createGallery()} changelog={createChangelog()} />
    <Analytics />
  </StrictMode>,
);
