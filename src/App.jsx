import React, { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import OnboardingDashboard from './components/OnboardingDashboard'
import Login from './components/Login'
import ClinicsList from './components/ClinicsList'
import PublicQuestionnaireForm from './components/PublicQuestionnaireForm'
import UploadSignedDocument from './components/UploadSignedDocument'
import { isAuthenticated, logout } from './utils/api'
import logo from './assets/logo.jpg'

// Public route component (no auth required)
function PublicRoute({ children }) {
  return children
}

// Protected route component (auth required)
function ProtectedRoute({ children }) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />
  }
  return children
}

function App() {
  const [authenticated, setAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [selectedClinic, setSelectedClinic] = useState(null)

  useEffect(() => {
    // Check if user is already authenticated on mount
    setAuthenticated(isAuthenticated())
    setLoading(false)
  }, [])

  const handleLoginSuccess = (userData) => {
    setAuthenticated(true)
  }

  const handleLogout = () => {
    logout()
    setAuthenticated(false)
    setSelectedClinic(null)
  }

  const handleSelectClinic = (clinic) => {
    setSelectedClinic(clinic)
  }

  const handleBackToClinics = () => {
    setSelectedClinic(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public route for questionnaire form */}
        <Route
          path="/questionnaire/:formToken"
          element={
            <PublicRoute>
              <PublicQuestionnaireForm />
            </PublicRoute>
          }
        />

        {/* Public route for uploading signed documents */}
        <Route
          path="/upload-signed-document/:clinicId/:documentType"
          element={
            <PublicRoute>
              <UploadSignedDocument />
            </PublicRoute>
          }
        />

        {/* Login route */}
        <Route
          path="/login"
          element={
            !authenticated ? (
              <Login onLoginSuccess={handleLoginSuccess} />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        {/* Protected routes */}
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              {!authenticated ? (
                <Login onLoginSuccess={handleLoginSuccess} />
              ) : !selectedClinic ? (
                <div className="min-h-screen bg-[#e3e3e3]">
                  <header className="bg-[#e3e3e3] py-4">
                    <div className="w-full px-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 pl-2">
                          <img
                            src={logo}
                            alt="Open Dental Logo"
                            className="h-12 w-auto object-contain mix-blend-multiply"
                          />
                          <h1 className="text-2xl font-bold text-gray-800">Open Dental Onboarding</h1>
                        </div>
                        <button
                          onClick={handleLogout}
                          className="bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2 text-sm font-medium shadow-md"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                          </svg>
                          <span>Logout</span>
                        </button>
                      </div>
                    </div>
                  </header>
                  <ClinicsList onSelectClinic={handleSelectClinic} />
                </div>
              ) : (
                <div className="min-h-screen bg-gray-50">
                  <OnboardingDashboard
                    onLogout={handleLogout}
                    selectedClinic={selectedClinic}
                    onBackToClinics={handleBackToClinics}
                  />
                </div>
              )}
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
