/// <reference types="vite/client" />

import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import {
  addWebViewModeListener,
  exitExpandedMode,
  getWebViewMode,
  removeWebViewModeListener,
  requestExpandedMode,
} from '@devvit/web/client';
import './index.css';
import { ZenTownGame } from '../ui/ZenTownGame';

const isDev = import.meta.env.DEV && !import.meta.env.PROD;

function resolveCurrentWebViewMode(): 'inline' | 'expanded' {
  if (isDev) return 'expanded';
  try {
    return getWebViewMode() === 'expanded' ? 'expanded' : 'inline';
  } catch {
    return 'inline';
  }
}

const handleRequestExpandedMode = (event: React.MouseEvent<HTMLElement>) => {
  try {
    void Promise.resolve(
      requestExpandedMode(event.nativeEvent, 'game', { title: 'Zen Town: Rise and Shine' })
    ).catch(() => {
      // Stay in active view if host runtime rejects expanded mode.
    });
  } catch {
    // Stay in active view if host runtime does not support expanded mode.
  }
};

const handleExitExpandedMode = (event: React.MouseEvent<HTMLElement>) => {
  try {
    void Promise.resolve(exitExpandedMode(event.nativeEvent)).catch(() => {
      // Ignore outside expanded Devvit mode.
    });
  } catch {
    // Ignore outside expanded Devvit mode.
  }
};

const ZenTownDevvitEntry: React.FC = () => {
  const [webViewMode, setWebViewMode] = useState<'inline' | 'expanded'>(() =>
    resolveCurrentWebViewMode()
  );

  useEffect(() => {
    if (isDev) return;
    const syncMode = () => {
      setWebViewMode(resolveCurrentWebViewMode());
    };
    const handleModeChange = (mode: 'inline' | 'expanded') => {
      setWebViewMode(mode === 'expanded' ? 'expanded' : 'inline');
    };
    try {
      addWebViewModeListener(handleModeChange);
    } catch {
      // Ignore if host runtime only supports window focus sync.
    }
    window.addEventListener('focus', syncMode);
    return () => {
      try {
        removeWebViewModeListener(handleModeChange);
      } catch {
        // ignore
      }
      window.removeEventListener('focus', syncMode);
    };
  }, []);

  return (
    <ZenTownGame
      runtimeContext={isDev ? 'drt_host' : 'reddit_devvit'}
      standalone={isDev}
      assetBaseOverride={isDev ? '' : undefined}
      webViewMode={webViewMode}
      onRequestExpandedMode={isDev ? undefined : handleRequestExpandedMode}
      onExitExpandedMode={isDev ? undefined : handleExitExpandedMode}
    />
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ZenTownDevvitEntry />
  </React.StrictMode>
);

