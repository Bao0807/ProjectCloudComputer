import React from 'react';
import ReactDOM from 'react-dom/client';
import { App, AppProviders } from '@app/index';
import '@common/styles/tokens.css';
import '@common/styles/global.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </React.StrictMode>
);
