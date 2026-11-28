import { useEffect, useState } from 'react'
import './App.css'
import Register from './pages/register'
import Login from './pages/login'
import Home from './pages/Home'

function App() {
  const [path, setPath] = useState(window.location.pathname)

  useEffect(() => {
    const handleNavigation = () => setPath(window.location.pathname)
    window.addEventListener('popstate', handleNavigation)
    return () => window.removeEventListener('popstate', handleNavigation)
  }, [])

  if (path === '/login') return <Login />
  if (path === '/home' || path === '/') return <Home />
  return <Register />
}

export default App
