/// <reference types="vite/client" />

import React from 'react';
import ReactDOM from 'react-dom/client';
import { exitExpandedMode, getWebViewMode, requestExpandedMode } from '@devvit/web/client';
import './index.css';
import { ZenTownGame } from '../ui/ZenTownGame';

const isDev = import.meta.env.DEV;
let initialWebViewMode: 'inline' | 'expanded' = 'expanded';
if (!isDev) {
  try {
    initialWebViewMode = getWebViewMode() === 'expanded' ? 'expanded' : 'inline';
  } catch {
    initialWebViewMode = 'inline';
  }
}

const handleRequestExpandedMode = (event: React.MouseEvent<HTMLElement>) => {
  try {
    requestExpandedMode(event.nativeEvent, 'game', { title: 'Zen Town: Rise and Shine' });
  } catch {
    // Stay in active view if host runtime does not support expanded mode.
  }
};

const handleExitExpandedMode = (event: React.MouseEvent<HTMLElement>) => {
  try {
    exitExpandedMode(event.nativeEvent);
  } catch {
    // Ignore outside expanded Devvit mode.
  }
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ZenTownGame
      runtimeContext={isDev ? 'drt_host' : 'reddit_devvit'}
      standalone={isDev}
      assetBaseOverride={isDev ? '' : undefined}
      webViewMode={initialWebViewMode}
      onRequestExpandedMode={isDev ? undefined : handleRequestExpandedMode}
      onExitExpandedMode={isDev ? undefined : handleExitExpandedMode}
    />
  </React.StrictMode>
);
