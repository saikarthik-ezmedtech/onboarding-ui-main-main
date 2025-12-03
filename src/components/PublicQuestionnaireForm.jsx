import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import logo from '../assets/logo.jpg'

const PublicQuestionnaireForm = () => {
  const { formToken } = useParams()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [clinicInfo, setClinicInfo] = useState(null)
  const [formData, setFormData] = useState({
    clinic_name: '',
    doctor_name: '',
    email: '',
    phone: '',
    address: '',
    practice_type: '',
    number_of_providers: '',
    current_system: '',
    integration_requirements: '',
    doctor_title: '',  // Required for BAA document
    // MSA-specific fields
    services_type: '',  // Required for MSA document
    subcontractor_name: '',
    subcontractor_address: '',
    services_including: '',
    company_state: '',
    subcontractor_signer_name: '',
    subcontractor_signer_title: ''
  })

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

  useEffect(() => {
    loadFormInfo()
  }, [formToken])

  const loadFormInfo = async () => {
    try {
      setLoading(true)
      const response = await fetch(`${API_URL}/api/questionnaire-form/${formToken}`)
      
      if (!response.ok) {
        throw new Error('Invalid form link')
      }
      
      const data = await response.json()
      setClinicInfo(data)
      
      // Pre-fill clinic name and doctor name if available
      if (data.clinic_name) {
        setFormData(prev => ({ ...prev, clinic_name: data.clinic_name }))
      }
      if (data.doctor_name) {
        setFormData(prev => ({ ...prev, doctor_name: data.doctor_name }))
      }
      
      // Check if already submitted
      if (data.is_submitted) {
        setError('This questionnaire has already been submitted.')
      }
    } catch (err) {
      setError('Invalid or expired form link. Please contact support.')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')

    try {
      const response = await fetch(`${API_URL}/api/submit-questionnaire`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          form_token: formToken,
          ...formData
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to submit questionnaire')
      }

      // Show success state
      setSuccess(true)
      setError('') // Clear any errors
    } catch (err) {
      setError(err.message || 'Failed to submit questionnaire. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading form...</p>
        </div>
      </div>
    )
  }

  if (success || (error && error.includes('already been submitted'))) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Completed</h2>
          <p className="text-gray-600 mb-4">
            {success ? 'Questionnaire submitted successfully! Thank you for completing the form.' : 'This questionnaire has already been submitted. Thank you!'}
          </p>
          <p className="text-sm text-gray-500">You can close this page now.</p>
        </div>
      </div>
    )
  }

  if (error && error.includes('Invalid')) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Invalid Form Link</h2>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center gap-4 mb-4">
            <img src={logo} alt="EzMedTech Logo" className="h-12 w-auto" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Clinic Onboarding Questionnaire</h1>
              {clinicInfo && (
                <p className="text-sm text-gray-600">For: {clinicInfo.clinic_name}</p>
              )}
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          {error && !error.includes('Invalid') && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6" disabled={success}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Clinic Name *
                </label>
                <input
                  type="text"
                  name="clinic_name"
                  value={formData.clinic_name}
                  onChange={handleChange}
                  required
                  disabled={success}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Doctor Name *
                </label>
                <input
                  type="text"
                  name="doctor_name"
                  value={formData.doctor_name}
                  onChange={handleChange}
                  required
                  disabled={success}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Doctor Title (for BAA document) *
              </label>
              <input
                type="text"
                name="doctor_title"
                value={formData.doctor_title || ''}
                onChange={handleChange}
                placeholder="e.g., Owner, Doctor, DDS, etc."
                required
                disabled={success}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
              <p className="text-xs text-gray-500 mt-1">This will be used for "Covered Entity Title" field in the BAA document</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  disabled={success}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone *
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  disabled={success}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Address *
              </label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                required
                rows="2"
                disabled={success}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Practice Type *
                </label>
                <select
                  name="practice_type"
                  value={formData.practice_type}
                  onChange={handleChange}
                  required
                  disabled={success}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                >
                  <option value="">Select...</option>
                  <option value="General Practice">General Practice</option>
                  <option value="Specialist">Specialist</option>
                  <option value="Multi-Specialty">Multi-Specialty</option>
                  <option value="Dental Group">Dental Group</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Number of Providers *
                </label>
                <input
                  type="number"
                  name="number_of_providers"
                  value={formData.number_of_providers}
                  onChange={handleChange}
                  required
                  min="1"
                  disabled={success}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current System *
              </label>
              <select
                name="current_system"
                value={formData.current_system}
                onChange={handleChange}
                required
                disabled={success}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">Select...</option>
                <option value="Open Dental">Open Dental</option>
                <option value="Dentrix">Dentrix</option>
                <option value="Eaglesoft">Eaglesoft</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Integration Requirements
              </label>
              <textarea
                name="integration_requirements"
                value={formData.integration_requirements}
                onChange={handleChange}
                rows="3"
                placeholder="Describe any specific integration requirements..."
                disabled={success}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>

            {/* MSA-Specific Fields Section */}
            <div className="mt-8 pt-8 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">MSA (Master Services Agreement) Information</h3>
              <p className="text-sm text-gray-600 mb-6">The following fields are optional and will be used to prefill the MSA document.</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Subcontractor Name
                  </label>
                  <input
                    type="text"
                    name="subcontractor_name"
                    value={formData.subcontractor_name}
                    onChange={handleChange}
                    placeholder="Company name (defaults to clinic name)"
                    disabled={success}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Subcontractor Address
                  </label>
                  <input
                    type="text"
                    name="subcontractor_address"
                    value={formData.subcontractor_address}
                    onChange={handleChange}
                    placeholder="Address (defaults to clinic address)"
                    disabled={success}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Services Type *
                  </label>
                  <input
                    type="text"
                    name="services_type"
                    value={formData.services_type}
                    onChange={handleChange}
                    placeholder="e.g., IT, Consulting, Development"
                    required
                    disabled={success}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company State of Incorporation
                  </label>
                  <input
                    type="text"
                    name="company_state"
                    value={formData.company_state}
                    onChange={handleChange}
                    placeholder="e.g., Texas"
                    disabled={success}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Services Description (Including)
                </label>
                <textarea
                  name="services_including"
                  value={formData.services_including}
                  onChange={handleChange}
                  rows="2"
                  placeholder="Detailed description of services..."
                  disabled={success}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Subcontractor Signer Name
                  </label>
                  <input
                    type="text"
                    name="subcontractor_signer_name"
                    value={formData.subcontractor_signer_name}
                    onChange={handleChange}
                    placeholder="Name of person signing for subcontractor"
                    disabled={success}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Subcontractor Signer Title
                  </label>
                  <input
                    type="text"
                    name="subcontractor_signer_title"
                    value={formData.subcontractor_signer_title}
                    onChange={handleChange}
                    placeholder="e.g., Owner, CEO, President"
                    disabled={success}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || success}
              className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Submitting...' : success ? 'Submitted' : 'Submit Questionnaire'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default PublicQuestionnaireForm

