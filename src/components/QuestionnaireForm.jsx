import React, { useState } from 'react'

const QuestionnaireForm = ({ questionnaire, onUpdate, clinicName, doctorName }) => {
  const [formData, setFormData] = useState(questionnaire || {
    clinic_name: clinicName || "",
    doctor_name: doctorName || "",
    email: "",
    phone: "",
    address: "",
    practice_type: "",
    number_of_providers: "",
    current_system: "",
    integration_requirements: "",
    doctor_title: "",  // Required for BAA document
    // MSA-specific fields
    services_type: "",  // Required for MSA document
    subcontractor_name: "",
    subcontractor_address: "",
    services_including: "",
    company_state: "",
    subcontractor_signer_name: "",
    subcontractor_signer_title: "",
    submitted: false,
    submitted_at: null
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const updatedData = {
      ...formData,
      submitted: true,
      submitted_at: new Date().toISOString()
    }
    onUpdate(updatedData)
  }

  if (formData.submitted) {
    return (
      <div className="space-y-4">
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span className="text-sm font-medium text-green-800">Questionnaire Submitted</span>
          </div>
          <p className="text-xs text-green-700">
            Submitted on {new Date(formData.submitted_at).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}
          </p>
        </div>
        
        {/* Questionnaire Data Table */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Field</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Clinic Name</td>
                <td className="px-4 py-3 text-sm text-gray-700">{formData.clinic_name}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Doctor Name</td>
                <td className="px-4 py-3 text-sm text-gray-700">{formData.doctor_name}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Email</td>
                <td className="px-4 py-3 text-sm text-gray-700">{formData.email}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Phone</td>
                <td className="px-4 py-3 text-sm text-gray-700">{formData.phone}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Address</td>
                <td className="px-4 py-3 text-sm text-gray-700">{formData.address}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Practice Type</td>
                <td className="px-4 py-3 text-sm text-gray-700">{formData.practice_type}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Number of Providers</td>
                <td className="px-4 py-3 text-sm text-gray-700">{formData.number_of_providers}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Current System</td>
                <td className="px-4 py-3 text-sm text-gray-700">{formData.current_system}</td>
              </tr>
              {formData.integration_requirements && (
                <tr>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">Integration Requirements</td>
                  <td className="px-4 py-3 text-sm text-gray-700 whitespace-pre-wrap">{formData.integration_requirements}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Clinic Name *
          </label>
          <input
            type="text"
            name="clinic_name"
            value={formData.clinic_name}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Doctor Name *
          </label>
          <input
            type="text"
            name="doctor_name"
            value={formData.doctor_name}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Doctor Title (for BAA) *
        </label>
        <input
          type="text"
          name="doctor_title"
          value={formData.doctor_title || ''}
          onChange={handleChange}
          placeholder="e.g., Owner, Doctor, DDS"
          required
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <p className="text-xs text-gray-500 mt-1">Used for "Covered Entity Title" in BAA document</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email *
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Phone *
          </label>
          <input
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Address *
        </label>
        <textarea
          name="address"
          value={formData.address}
          onChange={handleChange}
          required
          rows="2"
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Practice Type *
          </label>
          <select
            name="practice_type"
            value={formData.practice_type}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Number of Providers *
          </label>
          <input
            type="number"
            name="number_of_providers"
            value={formData.number_of_providers}
            onChange={handleChange}
            required
            min="1"
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Current System *
        </label>
        <select
          name="current_system"
          value={formData.current_system}
          onChange={handleChange}
          required
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Select...</option>
          <option value="Open Dental">Open Dental</option>
          <option value="Dentrix">Dentrix</option>
          <option value="Eaglesoft">Eaglesoft</option>
          <option value="Other">Other</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Integration Requirements
        </label>
        <textarea
          name="integration_requirements"
          value={formData.integration_requirements}
          onChange={handleChange}
          rows="3"
          placeholder="Describe any specific integration requirements..."
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* MSA-Specific Fields Section */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        <h4 className="text-sm font-semibold text-gray-900 mb-3">MSA (Master Services Agreement) Information</h4>
        <p className="text-xs text-gray-600 mb-4">Optional fields for MSA document prefilling</p>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Subcontractor Name
            </label>
            <input
              type="text"
              name="subcontractor_name"
              value={formData.subcontractor_name}
              onChange={handleChange}
              placeholder="Defaults to clinic name"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Subcontractor Address
            </label>
            <input
              type="text"
              name="subcontractor_address"
              value={formData.subcontractor_address}
              onChange={handleChange}
              placeholder="Defaults to clinic address"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Services Type *
            </label>
            <input
              type="text"
              name="services_type"
              value={formData.services_type}
              onChange={handleChange}
              placeholder="e.g., IT, Consulting"
              required
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Company State
            </label>
            <input
              type="text"
              name="company_state"
              value={formData.company_state}
              onChange={handleChange}
              placeholder="e.g., Texas"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Services Description (Including)
          </label>
          <textarea
            name="services_including"
            value={formData.services_including}
            onChange={handleChange}
            rows="2"
            placeholder="Detailed services description..."
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-4 mt-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Subcontractor Signer Name
            </label>
            <input
              type="text"
              name="subcontractor_signer_name"
              value={formData.subcontractor_signer_name}
              onChange={handleChange}
              placeholder="Signer name"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Subcontractor Signer Title
            </label>
            <input
              type="text"
              name="subcontractor_signer_title"
              value={formData.subcontractor_signer_title}
              onChange={handleChange}
              placeholder="e.g., Owner, CEO"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
      >
        Submit Questionnaire
      </button>
    </form>
  )
}

export default QuestionnaireForm

