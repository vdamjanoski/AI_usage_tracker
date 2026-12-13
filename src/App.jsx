import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Signup from './pages/Signup'
import MyUseCases from './pages/MyUseCases'
import UseCaseForm from './pages/UseCaseForm'
import Review from './pages/Review'
import Dashboard from './pages/Dashboard'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        <Route path="/my-use-cases" element={<ProtectedRoute><MyUseCases /></ProtectedRoute>} />
        <Route path="/use-cases/new" element={<ProtectedRoute><UseCaseForm /></ProtectedRoute>} />
        <Route path="/use-cases/:id/edit" element={<ProtectedRoute><UseCaseForm /></ProtectedRoute>} />

        <Route path="/review" element={<ProtectedRoute managerOnly><Review /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute managerOnly><Dashboard /></ProtectedRoute>} />

        <Route path="/" element={<Navigate to="/my-use-cases" replace />} />
        <Route path="*" element={<Navigate to="/my-use-cases" replace />} />
      </Route>
    </Routes>
  )
}
