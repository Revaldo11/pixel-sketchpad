import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createEditor } from './composition-root';
import { App } from './presentation/App';
import './presentation/styles/app.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App store={createEditor()} />
  </StrictMode>,
);
