import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import LobbyPage from './pages/LobbyPage'
import RoomPage from './pages/RoomPage'

function App() {
  const { token } = useAuthStore()

  return (
    <Router>
      <Routes>
        <Route 
          path="/login" 
          element={!token ? <LoginPage /> : <Navigate to="/lobby" />} 
        />
        <Route 
          path="/register" 
          element={!token ? <RegisterPage /> : <Navigate to="/lobby" />} 
        />
        <Route 
          path="/lobby" 
          element={token ? <LobbyPage /> : <Navigate to="/login" />} 
        />
        <Route 
          path="/room/:roomId" 
          element={token ? <RoomPage /> : <Navigate to="/login" />} 
        />
        <Route path="/" element={<Navigate to="/lobby" />} />
      </Routes>
    </Router>
  )
}

export default App
