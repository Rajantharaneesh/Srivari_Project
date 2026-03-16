import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';

const PrivateRoute = ({ children }) => {
  const isLoggedIn = localStorage.getItem('isLoggedIn');
  return isLoggedIn === 'true' ? children : <Navigate to="/login" />;
};

import { useClipboardProtection } from './hooks/useClipboardProtection';
import { useInactivityTimeout } from './hooks/useInactivityTimeout';

const GlobalHooks = ({ children }) => {
  useClipboardProtection();
  useInactivityTimeout();
  return children;
};

function App() {
  return (
    <BrowserRouter>
      <GlobalHooks>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            }
          />
          <Route path="/" element={<Home />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </GlobalHooks>
    </BrowserRouter>
  );
}

export default App;
