/// <reference types="vite/client" />

import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import { ZenTownGame } from '../ui/ZenTownGame';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ZenTownGame
      runtimeContext={import.meta.env.DEV ? 'drt_host' : 'reddit_devvit'}
      standalone={import.meta.env.DEV}
      assetBaseOverride={import.meta.env.DEV ? '' : undefined}
    />
  </React.StrictMode>
);
