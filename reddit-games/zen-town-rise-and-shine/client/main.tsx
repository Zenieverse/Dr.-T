import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import { ZenTownGame } from '../ui/ZenTownGame';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ZenTownGame runtimeContext="reddit_devvit" />
  </React.StrictMode>
);
