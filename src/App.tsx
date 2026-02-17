import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import Home from './pages/Home';
import Register from './pages/Register';
import ParentRegister from './pages/ParentRegister';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import { useEffect } from 'react';
import socketService from './services/socketService';
import { getMyProfile } from './api/userApi';

function App() {

  useEffect(() => {
    const connectSocket = async () => {
      try {
        const res = await getMyProfile();
        if (res.success && res.data?.id) {
          socketService.connect(res.data.id);
        }
      } catch (err) {
        console.error('Socket connect failed', err);
      }
    };

    connectSocket();
  }, []);

  return (
    <ThemeProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<Register />} />
          <Route path="/parent-register" element={<ParentRegister />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard/*" element={<Dashboard />} />
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;
