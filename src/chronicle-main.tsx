import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { ChronicleApp, ChronicleErrorBoundary } from './components/chronicle';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <ChronicleErrorBoundary>
        <ChronicleApp standalone />
      </ChronicleErrorBoundary>
    </React.StrictMode>
  );
}
