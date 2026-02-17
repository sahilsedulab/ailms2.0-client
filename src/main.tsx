import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { OnlineUsersProvider } from './contexts/OnlineUsersContext';
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <OnlineUsersProvider>
      <App />
    </OnlineUsersProvider>
  </StrictMode>,
);