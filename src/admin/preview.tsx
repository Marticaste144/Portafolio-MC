import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import '../lab/lab.css';

// This entry is intentionally absent from the production build input.
// Even if explicitly built, DEV is replaced with false and the demo is excluded.
if (import.meta.env.DEV) {
  void import('./PreviewApp').then(({ PreviewApp }) => {
    document.body.dataset.surface = 'lab';
    createRoot(document.getElementById('root')!).render(<StrictMode><PreviewApp /></StrictMode>);
  });
} else {
  document.getElementById('root')!.textContent = 'Esta previsualización solo está disponible en desarrollo.';
}
