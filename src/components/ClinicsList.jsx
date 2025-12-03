import React, { useState, useEffect } from 'react'
import { apiRequest } from '../utils/api'

const ClinicsList = ({ onSelectClinic }) => {
  const [clinics, setClinics] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [formData, setFormData] = useState({
    clinic_name: '',
    stage_id: null,
    doctor_name: '',
    doctor_email: '',
    clinic_logo: null
  })
  const [submitting, setSubmitting] = useState(false)
  const [logoPreview, setLogoPreview] = useState(null)
  const [selectedClinic, setSelectedClinic] = useState(null)
  const [expandedStepId, setExpandedStepId] = useState(null)

  useEffect(() => {
    fetchClinics()
  }, [])

  const toggleStep = (id) => {
    setExpandedStepId(expandedStepId === id ? null : id)
  }

  const fetchClinics = async () => {
    try {
      setLoading(true)
      const data = await apiRequest('/api/get-clinics')
      setClinics(data)
      setError('')
    } catch (err) {
      console.error('Error fetching clinics:', err)
      setError('Failed to load clinics. Please try again.')
    } finally {
      setLoading(false)
    }
  }


  const handleAddClinic = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')

    try {
      const newClinic = await apiRequest('/api/create-clinic', {
        method: 'POST',
        body: JSON.stringify(formData),
      })

      setClinics([...clinics, newClinic])
      setFormData({ clinic_name: '', stage_id: null, doctor_name: '', doctor_email: '', clinic_logo: null })
      setLogoPreview(null)
      setShowAddForm(false)
    } catch (err) {
      console.error('Error creating clinic:', err)
      setError(err.message || 'Failed to create clinic. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric'
    })
  }

  const handleLogoChange = (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Check file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
    if (!validTypes.includes(file.type)) {
      setError('Please upload a valid image file (JPG, PNG, JPEG, GIF, or WEBP)')
      return
    }

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size should be less than 5MB')
      return
    }

    // Convert to base64
    const reader = new FileReader()
    reader.onloadend = () => {
      const base64String = reader.result
      setFormData({ ...formData, clinic_logo: base64String })
      setLogoPreview(base64String)
      setError('')
    }
    reader.onerror = () => {
      setError('Failed to read image file')
    }
    reader.readAsDataURL(file)
  }

  const removeLogo = () => {
    setFormData({ ...formData, clinic_logo: null })
    setLogoPreview(null)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading clinics...</p>
        </div>
      </div>
    )
  }

  if (selectedClinic) {
    const steps = [
      {
        id: 1,
        title: "Request for Demo",
        status: "Completed",
        type: "View Only",
        description: "Conduct Introductory Call/Demo with Clinic",
        assignee: "Nagaraju team",
        stage: "Initial Engagement",
        subStages: "1/1 Sub-stages",
        progress: 100,
        subStagesList: [
          { id: 1, title: "Conduct Introductory Call/Demo with Clinic", status: "Completed" }
        ]
      },
      {
        id: 2,
        title: "Questionnaire & Legal Documents",
        status: "Completed",
        type: "View Only",
        description: "Send Clinic Onboarding Questionnaire and Execute Legal Documents",
        assignee: "Malavika",
        stage: "Compliance & Legal Setup",
        subStages: "3/3 Sub-stages",
        progress: 100,
        subStagesList: [
          { id: 1, title: "Send Clinic Onboarding Questionnaire", status: "Completed" },
          { id: 2, title: "Execute Legal Documents", status: "Completed" },
          { id: 3, title: "Verify Documents", status: "Completed" }
        ]
      },
      {
        id: 3,
        title: "Technical Provisioning",
        status: "Completed",
        type: null,
        description: "Set up technical infrastructure, API integration, and dashboard configuration",
        assignee: "Jnanendra/Srini",
        stage: "Technical Provisioning",
        subStages: "4/4 Sub-stages",
        progress: 100,
        subStagesList: [
          { id: 1, title: "Set up technical infrastructure", status: "Completed" },
          { id: 2, title: "API integration", status: "Completed" },
          { id: 3, title: "Dashboard configuration", status: "Completed" },
          { id: 4, title: "User Access Setup", status: "Completed" }
        ]
      },
      {
        id: 4,
        title: "Voice & Call Setup",
        status: "Completed",
        type: "View Only",
        description: "Configure call forwarding service integration",
        assignee: "Nagaraju",
        stage: "Voice & Call Setup",
        subStages: "1/1 Sub-stages",
        progress: 100,
        subStagesList: [
          { id: 1, title: "Configure call forwarding service integration", status: "Completed" }
        ]
      },
      {
        id: 5,
        title: "Testing & Go-Live",
        status: "Completed",
        type: null,
        description: "Perform End-to-End Testing and Go-Live with Ongoing Support",
        assignee: "Jnanendra/Srini/Nagaraju team",
        stage: "Testing & Go-Live",
        subStages: "2/2 Sub-stages",
        progress: 100,
        subStagesList: [
          { id: 1, title: "Perform End-to-End Testing", status: "Completed" },
          { id: 2, title: "Go-Live with Ongoing Support", status: "Completed" }
        ]
      }
    ]

    return (
      <div className="p-8 bg-[#f0f0f0] min-h-screen animate-fade-in">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <button
              onClick={() => setSelectedClinic(null)}
              className="p-3 rounded-xl bg-[#f0f0f0] shadow-[5px_5px_10px_#bebebe,-5px_-5px_10px_#ffffff] hover:shadow-[2px_2px_5px_#bebebe,-2px_-2px_5px_#ffffff] active:shadow-[inset_2px_2px_5px_#bebebe,inset_-2px_-2px_5px_#ffffff] transition-all text-gray-600"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold text-gray-800">{selectedClinic.clinic_name}</h1>
              {selectedClinic.doctor_name && (
                <div className="flex items-center gap-2 text-gray-600">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="text-sm">Dr. {selectedClinic.doctor_name}</span>
                </div>
              )}
              {selectedClinic.stage_name && (
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
                  Stage: {selectedClinic.stage_name}
                </div>
              )}
            </div>
          </div>

          {/* Overall Progress */}
          <div className="mb-10">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-semibold text-gray-600">Overall Progress</span>
              <span className="text-sm font-bold text-gray-800">100%</span>
            </div>
            <div className="h-3 w-full bg-gray-200 rounded-full overflow-hidden shadow-inner">
              <div className="h-full bg-blue-600 rounded-full w-full shadow-[0_0_10px_rgba(37,99,235,0.5)]"></div>
            </div>
          </div>

          {/* Timeline Steps */}
          <div className="space-y-6">
            {steps.map((step, index) => (
              <div
                key={step.id}
                className={`neumorphic-pressed bg-[#f0f0f0] p-6 rounded-3xl transition-all duration-500 hover:translate-y-[-2px] ${expandedStepId === step.id ? 'ring-2 ring-blue-100' : ''}`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div
                  className="flex items-start gap-4 cursor-pointer"
                  onClick={() => toggleStep(step.id)}
                >
                  {/* Step Number */}
                  {/* <div className="flex-shrink-0 w-6 h-6 rounded-full bg-[#f0f0f0] shadow-[5px_5px_10px_#bebebe,-5px_-5px_10px_#ffffff] flex items-center justify-center border border-white/20">
                    <span className="text-green-600 font-bold text-md">{step.id}</span>
                  </div> */}

                  {/* Content */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      {/* <h3 className="text-lg font-bold text-gray-800">{step.id}</h3> */}
                      <h3 className="text-lg font-bold text-gray-800">{step.id}.{" "}{step.title}</h3>
                      <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-medium border border-green-200 shadow-sm">
                        {step.status}
                      </span>
                      {step.type && (
                        <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-medium border border-blue-100 shadow-sm">
                          {step.type}
                        </span>
                      )}
                    </div>

                    <p className="text-gray-600 mb-4 text-sm">{step.description}</p>

                    <div className="flex items-center gap-6 text-xs text-gray-500">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        {step.assignee}
                      </div>
                      <div className="px-3 py-1 rounded-lg bg-[#f0f0f0] shadow-[inset_2px_2px_5px_#bebebe,inset_-2px_-2px_5px_#ffffff]">
                        {step.stage}
                      </div>
                      <div className="text-blue-600 font-medium">
                        {step.subStages}
                      </div>
                    </div>
                  </div>

                  {/* Right Side */}
                  <div className="flex items-center gap-6">
                    <div className="relative w-12 h-12 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle
                          cx="24"
                          cy="24"
                          r="20"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="transparent"
                          className="text-gray-300"
                        />
                        <circle
                          cx="24"
                          cy="24"
                          r="20"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="transparent"
                          strokeDasharray={125.6}
                          strokeDashoffset={0}
                          className="text-green-500"
                        />
                      </svg>
                      <span className="absolute text-[10px] font-bold text-gray-700">100%</span>
                    </div>
                    <button
                      className={`p-2 rounded-full hover:bg-gray-200/50 transition-all duration-300 ${expandedStepId === step.id ? 'rotate-180 bg-gray-200/50' : ''}`}
                    >
                      <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Sub-stages Expansion */}
                {expandedStepId === step.id && (
                  <div className="mt-6 animate-fade-in-down">
                    <div className="bg-[#f0f0f0] rounded-2xl p-5 border border-white/60 shadow-sm">
                      <h4 className="text-xs uppercase tracking-wider font-bold text-gray-500 mb-4 ml-1">Sub-stages</h4>
                      <div className="space-y-3">
                        {step.subStagesList.map((subStage) => (
                          <div key={subStage.id} className="flex items-center justify-between p-4 bg-[#f0f0f0] rounded-xl shadow-[5px_5px_10px_#bebebe,-5px_-5px_10px_#ffffff] border border-white/40 hover:border-blue-300/50 transition-all duration-300 group hover:translate-x-1">
                            <div className="flex items-center gap-4">
                              <div className={`w-6 h-6 rounded-full flex items-center justify-center ${subStage.status === 'Completed' ? 'bg-green-100 text-green-600' : 'bg-gray-200 text-gray-400'} shadow-inner`}>
                                {subStage.status === 'Completed' ? (
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                ) : (
                                  <div className="w-2 h-2 rounded-full bg-current" />
                                )}
                              </div>
                              <span className="text-sm font-semibold text-gray-700 group-hover:text-blue-700 transition-colors">{subStage.title}</span>
                            </div>
                            {subStage.status === 'Completed' && (
                              <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 text-[10px] font-bold border border-green-200 shadow-sm">
                                {subStage.status}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 bg-[#f0f0f0] min-h-screen">
      <div className="flex items-center justify-end mb-8">
        {!showAddForm && (
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-[#1e40af] text-white px-6 py-3 rounded-xl shadow-lg hover:shadow-xl hover:bg-blue-800 transition-all transform hover:-translate-y-1 flex items-center gap-2 text-base font-semibold"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Clinic
          </button>
        )}
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
          <p className="text-red-800 font-medium">{error}</p>
        </div>
      )}

      {showAddForm ? (
        <div className="flex justify-center">
          <div className="w-full max-w-2xl p-5 bg-[#f0f0f0] rounded-3xl shadow-[20px_20px_60px_#bebebe,-20px_-20px_60px_#ffffff] hover:shadow-[0_0_15px_rgba(0,0,0,0.2)] transition-all duration-300 border border-white/20">
            <h3 className="text-xl font-bold text-gray-700 mb-3 text-center">Add New Clinic</h3>
            <form onSubmit={handleAddClinic} className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="clinic_name" className="block text-sm font-bold text-gray-600 mb-1 ml-1">
                    Clinic Name *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                    <input
                      id="clinic_name"
                      type="text"
                      value={formData.clinic_name}
                      onChange={(e) => setFormData({ ...formData, clinic_name: e.target.value })}
                      required
                      className="w-full bg-[#f0f0f0] rounded-xl pl-11 pr-4 py-2.5 text-base text-gray-700 outline-none shadow-[inset_5px_5px_10px_#bebebe,inset_-5px_-5px_10px_#ffffff] focus:shadow-[0_0_15px_rgba(30,64,175,0.5)] border border-transparent hover:border-[#1e40af] focus:border-[#1e40af] transition-all placeholder-gray-400"
                      placeholder="Enter clinic name"
                      disabled={submitting}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="doctor_name" className="block text-sm font-bold text-gray-600 mb-1 ml-1">
                    Doctor Name *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <input
                      id="doctor_name"
                      type="text"
                      value={formData.doctor_name}
                      onChange={(e) => setFormData({ ...formData, doctor_name: e.target.value })}
                      required
                      className="w-full bg-[#f0f0f0] rounded-xl pl-11 pr-4 py-2.5 text-base text-gray-700 outline-none shadow-[inset_5px_5px_10px_#bebebe,inset_-5px_-5px_10px_#ffffff] focus:shadow-[0_0_15px_rgba(30,64,175,0.5)] border border-transparent hover:border-[#1e40af] focus:border-[#1e40af] transition-all placeholder-gray-400"
                      placeholder="Enter doctor name"
                      disabled={submitting}
                    />
                  </div>
                </div>
              </div>
              <div>
                <label htmlFor="doctor_email" className="block text-sm font-bold text-gray-600 mb-1 ml-1">
                  Doctor Email *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <input
                    id="doctor_email"
                    type="email"
                    value={formData.doctor_email}
                    onChange={(e) => setFormData({ ...formData, doctor_email: e.target.value })}
                    required
                    className="w-full bg-[#f0f0f0] rounded-xl pl-11 pr-4 py-2.5 text-base text-gray-700 outline-none shadow-[inset_5px_5px_10px_#bebebe,inset_-5px_-5px_10px_#ffffff] focus:shadow-[0_0_15px_rgba(30,64,175,0.5)] border border-transparent hover:border-[#1e40af] focus:border-[#1e40af] transition-all placeholder-gray-400"
                    placeholder="Enter doctor email"
                    disabled={submitting}
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500 ml-1">This email will receive demo request notifications</p>
              </div>
              <div>
                <label htmlFor="clinic_logo" className="block text-sm font-bold text-gray-600 mb-1 ml-1">
                  Upload file
                </label>
                {logoPreview ? (
                  <div className="space-y-2">
                    <div className="relative inline-block">
                      <img
                        src={logoPreview}
                        alt="Logo preview"
                        className="h-20 w-20 object-contain p-2 rounded-xl bg-[#f0f0f0] shadow-[inset_5px_5px_10px_#bebebe,inset_-5px_-5px_10px_#ffffff] border border-white/50"
                      />
                      <button
                        type="button"
                        onClick={removeLogo}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1.5 hover:bg-red-600 transition-colors shadow-md"
                        disabled={submitting}
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                    <p className="text-xs text-gray-500">Click remove to upload a different logo</p>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center w-full h-48 rounded-xl cursor-pointer hover:bg-[#d1d9e6] transition-colors bg-[#f0f0f0] border-2 border-dashed border-[#a3b1c6]">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <div className="p-3 rounded-full mb-3 shadow-[5px_5px_10px_#bebebe,-5px_-5px_10px_#ffffff]">
                        <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                      </div>
                      <p className="mb-1 text-sm font-bold text-gray-600">
                        Drag & drop or browse
                      </p>
                      <p className="text-xs text-gray-500">Up to 5MB per file</p>
                    </div>
                    <input
                      id="clinic_logo"
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                      onChange={handleLogoChange}
                      className="hidden"
                      disabled={submitting}
                    />
                  </label>
                )}
              </div>
              <div className="flex gap-4 pt-2 justify-center">
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#1e40af] text-white px-8 py-2.5 rounded-xl shadow-[5px_5px_10px_#bebebe,-5px_-5px_10px_#ffffff] hover:bg-[#f0f0f0] hover:text-[#1e40af] hover:shadow-[2px_2px_5px_#bebebe,-2px_-2px_5px_#ffffff] active:shadow-[inset_2px_2px_5px_#0d2b80,inset_-2px_-2px_5px_#2f55de] transition-all text-sm font-bold w-full sm:w-auto border border-transparent hover:border-[#1e40af]"
                >
                  {submitting ? 'Creating...' : 'Create Clinic'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false)
                    setFormData({ clinic_name: '', stage_id: null, doctor_name: '', doctor_email: '', clinic_logo: null })
                    setLogoPreview(null)
                    setError('')
                  }}
                  className="bg-[#f0f0f0] text-gray-700 px-8 py-2.5 rounded-xl shadow-[5px_5px_10px_#bebebe,-5px_-5px_10px_#ffffff] hover:shadow-[2px_2px_5px_#bebebe,-2px_-2px_5px_#ffffff] active:shadow-[inset_2px_2px_5px_#bebebe,inset_-2px_-2px_5px_#ffffff] transition-all text-sm font-bold w-full sm:w-auto border border-white/50"
                  disabled={submitting}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        clinics.length === 0 ? (
          <div className="text-center py-16 neumorphic-pressed bg-[#f0f0f0]">
            <svg className="w-20 h-20 text-gray-400 mx-auto mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <p className="text-gray-500 text-xl font-medium">No clinics found</p>
            <p className="text-gray-400 text-base mt-3">Click "Add Clinic" to create your first clinic</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clinics.map((clinic) => (
              <div
                key={clinic.clinic_id}
                onClick={() => setSelectedClinic(clinic)}
                className="neumorphic-pressed bg-[#f0f0f0] neumorphic-hover p-6 hover:transform hover:scale-[1.02] transition-all duration-300 cursor-pointer group"
              >
                <div className="flex items-start justify-between gap-5">
                  {clinic.clinic_logo && (
                    <div className="flex-shrink-0">
                      <img
                        src={clinic.clinic_logo}
                        alt={`${clinic.clinic_name} logo`}
                        className="h-20 w-20 object-contain neumorphic-inset rounded-xl p-2"
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xl font-bold text-gray-800 mb-3 truncate group-hover:text-blue-700 transition-colors">{clinic.clinic_name}</h3>
                    {clinic.doctor_name && (
                      <div className="flex items-center gap-2 mb-2">
                        <svg className="w-5 h-5 text-gray-700 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span className="text-base text-gray-700 truncate font-medium">Dr. {clinic.doctor_name}</span>
                      </div>
                    )}
                    {clinic.stage_name && (
                      <div className="flex items-center gap-2">
                        <svg className="w-5 h-5 text-gray-700 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                        <span className="text-base text-gray-700 truncate">{clinic.stage_name}</span>
                      </div>
                    )}
                  </div>
                  <div className="self-center">
                    <svg className="w-6 h-6 text-gray-400 group-hover:text-blue-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  )
}

export default ClinicsList

