import React, { useState, useEffect } from 'react'
import { onboardingStages } from '../data/onboardingSteps'
import logo from '../assets/logo.jpg'
import Modal from './Modal'
import DocumentUploadSection from './DocumentUploadSection'
import CombinedDocumentSection from './CombinedDocumentSection'
import { apiRequest } from '../utils/api'

const OnboardingDashboard = ({ onLogout, selectedClinic, onBackToClinics }) => {
  const [stages, setStages] = useState(onboardingStages.map(stage => ({
    ...stage,
    expanded: false,
    subStages: stage.subStages.map(subStage => ({
      ...subStage,
      questionnaire: subStage.questionnaire || null,
      document: subStage.document || null
    }))
  })))
  const [selectedSubStage, setSelectedSubStage] = useState(null)
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState({ isOpen: false, title: '', message: '', type: 'info', onClose: null })
  const [accessibleStageIds, setAccessibleStageIds] = useState([]) // Track which stages user can access
  const [backendStagesData, setBackendStagesData] = useState([]) // Store backend stage data for access checking

  // Initialize stages from backend if clinic is selected
  useEffect(() => {
    if (selectedClinic) {
      loadClinicStages()
    }
  }, [selectedClinic?.clinic_id]) // Only depend on clinic_id to avoid unnecessary reloads

  const loadClinicStages = async () => {
    if (!selectedClinic) return

    setLoading(true)
    try {
      const backendData = await apiRequest(`/api/clinic-stages/${selectedClinic.clinic_id}`)

      // Store backend data for access checking
      setBackendStagesData(backendData)

      // Extract accessible stage IDs from backend response (stages with is_accessible: true)
      const accessibleIds = backendData
        .filter(stage => stage.is_accessible === true)
        .map(stage => stage.stage_id)
      setAccessibleStageIds(accessibleIds)

      // Map backend data to frontend stages
      // Use ALL backend stages (including non-accessible ones) to check completion status
      setStages(prev => prev.map(stage => {
        // Find matching backend stage data (even if not accessible)
        const backendStage = backendData.find(bs => bs.stage_id === stage.id)

        if (!backendStage) {
          // If no backend data, check if this stage should exist
          // For stages the user doesn't have access to, we still want to know their status
          // But if it's not in backend response, it means it hasn't been started yet
          return {
            ...stage,
            status: 'Not Started' // Default to Not Started if no backend data
          }
        }

        // Update sub-stages from stage_data (new structure: stage_data directly contains sub-stages)
        let updatedSubStages = stage.subStages
        if (backendStage.stage_data) {
          updatedSubStages = stage.subStages.map(subStage => {
            const subStageKey = String(subStage.id)
            const backendSubStage = backendStage.stage_data[subStageKey]

            if (!backendSubStage) {
              return subStage // Keep default if no backend data
            }

            // Merge backend data with frontend structure
            // Ensure notes is a string, not JSON object
            let notesValue = backendSubStage.notes || subStage.notes
            if (notesValue && typeof notesValue !== 'string') {
              // If it's a JSON object, convert to string
              try {
                notesValue = JSON.stringify(notesValue)
              } catch {
                notesValue = String(notesValue)
              }
            }

            return {
              ...subStage,
              status: backendSubStage.status || subStage.status,
              completionDate: backendSubStage.completion_date || subStage.completionDate,
              notes: notesValue || '',
              questionnaire: backendSubStage.questionnaire || subStage.questionnaire,
              document: backendSubStage.document || subStage.document,
              form_link: backendSubStage.form_link || subStage.form_link,
              form_token: backendSubStage.form_token || subStage.form_token
            }
          })
        }

        // Determine stage status: check if all sub-stages are completed
        // If all sub-stages are completed, status should be "Completed" even if backend says "In Progress"
        const allSubStagesCompleted = updatedSubStages.length > 0 &&
          updatedSubStages.every(sub => sub.status === 'Completed')
        const anySubStageInProgress = updatedSubStages.some(sub => sub.status === 'In Progress')

        // Auto-detect completion: if all sub-stages are completed, mark stage as Completed
        let finalStatus = backendStage.status || stage.status
        if (allSubStagesCompleted && finalStatus !== 'Completed') {
          finalStatus = 'Completed'
        } else if (!allSubStagesCompleted && anySubStageInProgress && finalStatus === 'Not Started') {
          finalStatus = 'In Progress'
        }

        // Update main stage status
        const updatedStage = {
          ...stage,
          status: finalStatus,
          completionDate: backendStage.completion_date || (allSubStagesCompleted ? new Date().toISOString() : stage.completionDate),
          notes: backendStage.notes || stage.notes,
          subStages: updatedSubStages
        }

        return updatedStage
      }))
    } catch (err) {
      console.error('Error loading clinic stages:', err)
      // Don't show error to user, just use default state
    } finally {
      setLoading(false)
    }
  }

  const handleRequestDemo = async () => {
    // Check access before making API call
    if (!canAccessStage(1)) {
      const stage1 = stages.find(s => s.id === 1)
      const responsibleTeam = stage1?.responsibleTeam || 'the assigned team'
      setModal({
        isOpen: true,
        title: 'Access Restricted',
        message: `This stage (${stage1?.stageName || 'Request for Demo'}) will be updated by ${responsibleTeam}. You don't have permission to access it.`,
        type: 'warning'
      })
      return
    }

    try {
      const response = await apiRequest(`/api/update-substage/${selectedClinic.clinic_id}/1`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sub_stage_id: 1.1,
          action: 'request_demo'
        })
      })

      // Show success message with email status in modal
      if (response.email_sent && response.doctor_email) {
        setModal({
          isOpen: true,
          title: 'Demo Requested Successfully!',
          message: `An email notification has been sent to:\n${response.doctor_email}\n\nStatus updated to: ${response.status}`,
          type: 'success'
        })
      } else if (response.email_sent) {
        setModal({
          isOpen: true,
          title: 'Demo Requested Successfully!',
          message: `An email notification has been sent to the doctor's email.\n\nStatus updated to: ${response.status}`,
          type: 'success'
        })
      } else if (response.email_error) {
        setModal({
          isOpen: true,
          title: 'Demo Requested (Email Failed)',
          message: `Status updated to: ${response.status}\n\nFailed to send email:\n${response.email_error}`,
          type: 'warning'
        })
      } else {
        setModal({
          isOpen: true,
          title: 'Demo Requested (No Email)',
          message: `Status updated to: ${response.status}\n\nNo email sent - doctor email not found in clinic details.`,
          type: 'warning'
        })
      }

      // Reload data from backend to ensure sync and show updated status
      await loadClinicStages()
    } catch (err) {
      console.error('Error requesting demo:', err)
      setModal({
        isOpen: true,
        title: 'Error',
        message: 'Failed to request demo. Please try again.',
        type: 'error'
      })
    }
  }

  const handleToggleStage = (stageId) => {
    setStages(prev => prev.map(stage =>
      stage.id === stageId
        ? { ...stage, expanded: !stage.expanded }
        : stage
    ))
  }

  // Helper function to check if user can access a stage (direct access or previous stage completed)
  const canAccessStage = (stageId) => {
    // Check direct access
    if (accessibleStageIds.includes(stageId)) {
      return true
    }

    // Check if previous stage is completed - if so, allow access
    // Use backend data to check completion status (more reliable than frontend state)
    const previousStageId = stageId - 1
    if (previousStageId > 0) {
      // Check backend data first (most reliable)
      const previousBackendStage = backendStagesData.find(bs => bs.stage_id === previousStageId)
      if (previousBackendStage) {
        // Check if stage status is Completed
        if (previousBackendStage.status === 'Completed') {
          // Also check if all sub-stages are completed
          // New structure: stage_data directly contains sub-stages like {"1.1": {...}, "2.1": {...}}
          const subStages = previousBackendStage.stage_data || {}
          // Filter out non-sub-stage keys (like form_token, form_link which are in 2.1)
          const subStageKeys = Object.keys(subStages).filter(key => key.match(/^\d+\.\d+$/))

          // If no sub-stages defined, allow access if stage is Completed
          if (subStageKeys.length === 0) {
            return true
          }

          // Check if all sub-stages are completed
          const allSubStagesCompleted = subStageKeys.every(key => {
            const sub = subStages[key]
            return sub && (
              sub.status === 'Completed' ||
              (sub.questionnaire && sub.questionnaire.submitted) // For questionnaire sub-stage
            )
          })

          if (allSubStagesCompleted) {
            return true
          }
        }
      }

      // Fallback: Check frontend stages state
      const previousStage = stages.find(s => s.id === previousStageId)
      if (previousStage) {
        const previousStageCompleted = previousStage.status === 'Completed' &&
          previousStage.subStages.every(sub => sub.status === 'Completed')

        if (previousStageCompleted) {
          return true
        }
      }
    }

    return false
  }

  // Helper function to check if user can view a stage (read-only access for completed stages)
  const canViewStage = (stageId) => {
    // Direct access - can view and edit
    if (accessibleStageIds.includes(stageId)) {
      return { canView: true, canEdit: true }
    }

    // Check if stage is completed - allow read-only view
    const backendStage = backendStagesData.find(bs => bs.stage_id === stageId)
    const frontendStage = stages.find(s => s.id === stageId)

    const isCompleted = (backendStage && backendStage.status === 'Completed') ||
      (frontendStage && frontendStage.status === 'Completed')

    if (isCompleted) {
      return { canView: true, canEdit: false } // Can view but not edit
    }

    // Check if previous stage is completed - allow access to next stage
    if (canAccessStage(stageId)) {
      return { canView: true, canEdit: true }
    }

    return { canView: false, canEdit: false }
  }

  const handleSubStageClick = (stageId, subStageId) => {
    // Check if user can view this stage (read-only for completed stages)
    const access = canViewStage(stageId)

    if (!access.canView) {
      const stage = stages.find(s => s.id === stageId)
      const responsibleTeam = stage?.responsibleTeam || 'the assigned team'
      const stageName = stage?.stageName || `Stage ${stageId}`

      setModal({
        isOpen: true,
        title: 'Access Restricted',
        message: `This stage (${stageName}) will be updated by ${responsibleTeam}. You don't have permission to access it.`,
        type: 'warning'
      })
      return
    }

    // Determine if this should be read-only:
    // - If user doesn't have edit access, it's read-only
    // - If stage is completed and user doesn't have direct access, it's read-only
    const stage = stages.find(s => s.id === stageId)
    const subStage = stage?.subStages.find(s => s.id === subStageId)
    const isReadOnly = !access.canEdit ||
      (subStage?.status === 'Completed' && !accessibleStageIds.includes(stageId))

    setSelectedSubStage({ stageId, subStageId, readOnly: isReadOnly })
  }

  // Get next sub-stage or next stage - only if current sub-stage is completed
  const getNextSubStage = (currentStageId, currentSubStageId) => {
    const currentStage = stages.find(s => s.id === currentStageId)
    if (!currentStage) return null

    // Find current sub-stage and check if it's completed
    const currentSubStage = currentStage.subStages.find(s => s.id === currentSubStageId)
    if (!currentSubStage) return null

    // Only allow navigation if current sub-stage is completed
    if (currentSubStage.status !== 'Completed') {
      return null
    }

    // Special handling for Stage 2 with combined BAA/MSA
    if (currentStageId === 2) {
      // From 2.1 → go to 2.2 (combined BAA/MSA view)
      if (currentSubStageId === 2.1) {
        return {
          stageId: 2,
          subStageId: 2.2, // Combined BAA/MSA view
          type: 'substage'
        }
      }
      // From 2.2 or 2.3 (combined BAA/MSA) → check if both are completed, then go to 3.1
      if (currentSubStageId === 2.2 || currentSubStageId === 2.3) {
        const baaSubStage = currentStage.subStages.find(s => s.id === 2.2)
        const msaSubStage = currentStage.subStages.find(s => s.id === 2.3)

        // Only move to next stage if both BAA and MSA are completed
        if (baaSubStage?.status === 'Completed' && msaSubStage?.status === 'Completed') {
          const nextStage = stages.find(s => s.id === 3)
          if (nextStage && nextStage.subStages.length > 0) {
            // Check if next sub-stage is completed before allowing navigation
            const nextSubStage = nextStage.subStages[0]
            return {
              stageId: 3,
              subStageId: nextSubStage.id,
              type: 'stage'
            }
          }
        }
        return null
      }
    }

    // For all other stages, find the next sub-stage in the current stage
    const currentIndex = currentStage.subStages.findIndex(s => s.id === currentSubStageId)

    // If found and not the last sub-stage
    if (currentIndex >= 0 && currentIndex < currentStage.subStages.length - 1) {
      // Skip 2.3 if we're coming from 2.2 (since they're combined in UI)
      if (currentStageId === 2 && currentSubStageId === 2.2) {
        // Check if both BAA and MSA are completed
        const baaSubStage = currentStage.subStages.find(s => s.id === 2.2)
        const msaSubStage = currentStage.subStages.find(s => s.id === 2.3)

        if (baaSubStage?.status === 'Completed' && msaSubStage?.status === 'Completed') {
          // Move to stage 3
          const nextStage = stages.find(s => s.id === 3)
          if (nextStage && nextStage.subStages.length > 0) {
            return {
              stageId: 3,
              subStageId: nextStage.subStages[0].id,
              type: 'stage'
            }
          }
        }
        return null
      }

      // Get the next sub-stage in the array
      const nextSubStage = currentStage.subStages[currentIndex + 1]

      return {
        stageId: currentStageId,
        subStageId: nextSubStage.id,
        type: 'substage'
      }
    }

    // If this is the last sub-stage in the current stage, check if all sub-stages are completed
    const allSubStagesCompleted = currentStage.subStages.every(sub => sub.status === 'Completed')
    if (allSubStagesCompleted) {
      // Go to next stage's first sub-stage
      const nextStage = stages.find(s => s.id === currentStageId + 1)
      if (nextStage && nextStage.subStages.length > 0) {
        return {
          stageId: nextStage.id,
          subStageId: nextStage.subStages[0].id,
          type: 'stage'
        }
      }
    }

    return null
  }

  const handleNext = () => {
    if (!selectedSubStage) return

    // Check if current sub-stage is completed before allowing navigation
    const currentStage = stages.find(s => s.id === selectedSubStage.stageId)
    const currentSubStage = currentStage?.subStages.find(s => s.id === selectedSubStage.subStageId)

    // Only allow navigation if current sub-stage is completed
    if (!currentSubStage || currentSubStage.status !== 'Completed') {
      setModal({
        isOpen: true,
        title: 'Cannot Navigate',
        message: 'Please complete the current sub-stage before moving to the next one.',
        type: 'warning'
      })
      return
    }

    const next = getNextSubStage(selectedSubStage.stageId, selectedSubStage.subStageId)
    if (next) {
      setSelectedSubStage({ stageId: next.stageId, subStageId: next.subStageId })
      // Scroll to top of modal
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleQuestionnaireUpdate = async (stageId, subStageId, questionnaireData) => {
    // Update local state
    setStages(prev => prev.map(stage =>
      stage.id === stageId
        ? {
          ...stage,
          subStages: stage.subStages.map(subStage =>
            subStage.id === subStageId
              ? {
                ...subStage,
                questionnaire: questionnaireData,
                status: questionnaireData.submitted ? 'Completed' : subStage.status
              }
              : subStage
          )
        }
        : stage
    ))

    // Save to backend if submitted
    if (questionnaireData.submitted && selectedClinic) {
      try {
        await apiRequest(`/api/update-substage/${selectedClinic.clinic_id}/${stageId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            sub_stage_id: subStageId,
            status: 'Completed',
            questionnaire_data: questionnaireData
          })
        })
        // Reload data from backend to ensure sync
        await loadClinicStages()
        // Close the modal after successful submission
        setSelectedSubStage(null)
      } catch (err) {
        console.error('Error saving questionnaire:', err)
      }
    } else {
      // Check if all sub-stages are completed to mark main stage as completed
      checkAndUpdateStageStatus(stageId)
    }
  }

  const checkAndUpdateStageStatus = (stageId) => {
    setStages(prev => prev.map(stage => {
      if (stage.id === stageId) {
        const allCompleted = stage.subStages.every(sub => sub.status === 'Completed')
        const anyInProgress = stage.subStages.some(sub => sub.status === 'In Progress')

        let newStatus = stage.status
        if (allCompleted) {
          newStatus = 'Completed'
        } else if (anyInProgress && stage.status === 'Not Started') {
          newStatus = 'In Progress'
        }

        return { ...stage, status: newStatus }
      }
      return stage
    }))
  }

  const handleDocumentStatusUpdate = async (stageId, subStageId, documentData) => {
    // Update local state immediately for better UX
    setStages(prev => prev.map(stage =>
      stage.id === stageId
        ? {
          ...stage,
          subStages: stage.subStages.map(subStage =>
            subStage.id === subStageId
              ? {
                ...subStage,
                document: documentData,
                status: documentData.status === 'verified' ? 'Completed' :
                  documentData.status === 'sent' || documentData.status === 'signed' ? 'In Progress' :
                    subStage.status
              }
              : subStage
          )
        }
        : stage
    ))

    // If document is verified, save to backend and reload
    if (documentData.status === 'verified' && selectedClinic) {
      try {
        await apiRequest(`/api/update-substage/${selectedClinic.clinic_id}/${stageId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            sub_stage_id: subStageId,
            status: 'Completed'
          })
        })
        // Reload data from backend to ensure sync
        await loadClinicStages()
      } catch (err) {
        console.error('Error updating document status:', err)
      }
    } else {
      checkAndUpdateStageStatus(stageId)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed':
        return 'bg-green-100 text-green-800 border-green-300'
      case 'In Progress':
        return 'bg-blue-100 text-blue-800 border-blue-300'
      case 'Not Started':
        return 'bg-gray-100 text-gray-800 border-gray-300'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300'
    }
  }

  const getStageProgress = (stage) => {
    const total = stage.subStages.length
    if (total === 0) return 0 // Return 0 if no sub-stages
    const completed = stage.subStages.filter(s => s.status === 'Completed').length
    return Math.round((completed / total) * 100)
  }

  const totalStages = stages.length
  const completedStages = stages.filter(s => s.status === 'Completed').length
  const overallProgress = totalStages > 0 ? Math.round((completedStages / totalStages) * 100) : 0

  return (
    <div className="min-h-screen bg-[#e3e3e3]">
      {/* Header */}
      <header className="bg-[#e3e3e3] py-6">
        <div className="w-full px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 pl-2">
              <div className="flex items-center gap-4">
                <img src={logo} alt="Open Dental Logo" className="h-14 w-auto object-contain mix-blend-multiply" />
                <div>
                  <h1 className="text-3xl font-bold text-gray-800">Open Dental Onboarding</h1>
                  <p className="mt-1 text-sm text-gray-500">Track and manage clinic onboarding progress</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6 pr-2">
              {onLogout && (
                <button
                  onClick={onLogout}
                  className="bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2 text-sm font-medium shadow-md"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  <span>Logout</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Clinic Info Section - Compact */}
      {selectedClinic && (
        <div className="bg-[#e3e3e3] pb-4">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
            <div className="flex items-center gap-4">
              {/* Back Button */}
              {onBackToClinics && (
                <button
                  onClick={onBackToClinics}
                  className="neumorphic-btn p-2 rounded-lg transition-colors flex items-center justify-center"
                  title="Back to Clinics"
                >
                  <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
              )}
              {selectedClinic.clinic_logo && (
                <div className="flex-shrink-0">
                  <img
                    src={selectedClinic.clinic_logo}
                    alt={selectedClinic.clinic_name}
                    className="w-12 h-12 object-cover rounded-lg neumorphic-inset border-none"
                    onError={(e) => { e.target.style.display = 'none' }}
                  />
                </div>
              )}
              <div className="flex-1">
                <div className="flex items-center gap-4">
                  <h2 className="text-lg font-semibold text-gray-900">{selectedClinic.clinic_name}</h2>
                  {selectedClinic.doctor_name && (
                    <div className="flex items-center gap-1.5">
                      <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span className="text-sm text-gray-600">Dr. {selectedClinic.doctor_name}</span>
                    </div>
                  )}
                  {selectedClinic.stage_name && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-gray-500">Stage:</span>
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                        {selectedClinic.stage_name}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Overall Progress Bar */}
          {totalStages > 0 && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Overall Progress</span>
                <span className="text-sm font-medium text-gray-700">{overallProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 neumorphic-inset">
                <div
                  className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-500 shadow-md"
                  style={{ width: `${overallProgress}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Content - Horizontal Stages */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading clinic stages...</p>
            </div>
          </div>
        )}
        {!loading && (
          <div className="space-y-4">
            {stages.map((stage) => {
              const progress = getStageProgress(stage)

              // Check if user has access to this stage
              const hasAccess = accessibleStageIds.includes(stage.id)

              // Check if stage is completed (for read-only view)
              const isCompleted = stage.status === 'Completed'
              const canViewCompleted = isCompleted && !hasAccess // Can view completed stages even without direct access

              // Stage can start if it's stage 1, or if previous stage is completed
              // IMPORTANT: Check completion status from backend data, not just accessible stages
              // This allows users to proceed to their stage even if they don't have access to previous stages
              const previousStageId = stage.id - 1
              let previousStageCompleted = false

              if (stage.id === 1) {
                // Stage 1 can always start
                previousStageCompleted = true
              } else {
                // Check backend data first (most reliable)
                const previousBackendStage = backendStagesData.find(bs => bs.stage_id === previousStageId)
                if (previousBackendStage) {
                  // Check if stage status is Completed
                  if (previousBackendStage.status === 'Completed') {
                    previousStageCompleted = true
                  } else {
                    // Even if status isn't "Completed", check if all sub-stages are completed
                    // New structure: stage_data directly contains sub-stages like {"1.1": {...}, "2.1": {...}}
                    const subStages = previousBackendStage.stage_data || {}
                    // Filter out non-sub-stage keys (like form_token, form_link which are in 2.1)
                    const subStageKeys = Object.keys(subStages).filter(key => key.match(/^\d+\.\d+$/))

                    // If sub-stages exist, check if all are completed
                    if (subStageKeys.length > 0) {
                      const allSubStagesCompleted = subStageKeys.every(key => {
                        const sub = subStages[key]
                        return sub && (
                          sub.status === 'Completed' ||
                          (sub.questionnaire && sub.questionnaire.submitted) // For questionnaire sub-stage
                        )
                      })
                      if (allSubStagesCompleted) {
                        previousStageCompleted = true
                      }
                    }
                  }
                }

                // Fallback: Check frontend stages state (use this if backend check didn't find completion)
                if (!previousStageCompleted) {
                  const previousStageInStages = stages.find(s => s.id === previousStageId)
                  if (previousStageInStages) {
                    // Check if all sub-stages of previous stage are completed
                    const allSubStagesCompleted = previousStageInStages.subStages.length > 0 &&
                      previousStageInStages.subStages.every(sub => sub.status === 'Completed')
                    // Allow if stage status is Completed OR all sub-stages are completed
                    previousStageCompleted = previousStageInStages.status === 'Completed' || allSubStagesCompleted
                  }
                }
              }

              const canStart = stage.id === 1 || previousStageCompleted

              return (
                <div
                  key={stage.id}
                  className={`bg-white rounded-xl shadow-sm border-2 transition-all ${!hasAccess
                    ? 'border-gray-300 bg-gray-50 opacity-75'
                    : stage.expanded
                      ? 'border-blue-400 shadow-lg'
                      : 'border-gray-200 hover:border-gray-300'
                    }`}
                >
                  {/* Stage Header */}
                  <div
                    onClick={() => {
                      // Check if user can view this stage (read-only for completed stages)
                      const access = canViewStage(stage.id)

                      if (!access.canView) {
                        setModal({
                          isOpen: true,
                          title: 'Access Restricted',
                          message: `This stage (${stage.stageName}) will be updated by ${stage.responsibleTeam}. You don't have permission to access it.`,
                          type: 'warning'
                        })
                        return
                      }
                      handleToggleStage(stage.id)
                    }}
                    className="p-6 cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg ${stage.status === 'Completed'
                          ? 'bg-green-100 text-green-700'
                          : stage.status === 'In Progress'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-600'
                          }`}>
                          {stage.id}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-xl font-bold text-gray-900">{stage.stageName}</h3>
                            <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(stage.status)}`}>
                              {stage.status}
                            </span>
                            {!hasAccess && !canViewCompleted && (
                              <span className="px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-800 border border-red-300 flex items-center gap-1">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                                Restricted
                              </span>
                            )}
                            {!hasAccess && canViewCompleted && (
                              <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800 border border-blue-300 flex items-center gap-1">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                View Only
                              </span>
                            )}
                            {!canStart && stage.status === 'Not Started' && hasAccess && (
                              <span className="px-2 py-1 rounded text-xs font-medium bg-yellow-100 text-yellow-800 border border-yellow-300">
                                Locked
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 mb-2">{stage.description}</p>
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                              </svg>
                              {stage.responsibleTeam}
                            </span>
                            <span className="px-2 py-1 bg-gray-100 rounded">{stage.phase}</span>
                            <span className="text-blue-600 font-medium">
                              {stage.subStages.filter(s => s.status === 'Completed').length}/{stage.subStages.length} Sub-stages
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {/* Progress Circle */}
                        {stage.subStages.length > 0 && (
                          <div className="relative w-16 h-16">
                            <svg className="transform -rotate-90 w-16 h-16">
                              <circle
                                cx="32"
                                cy="32"
                                r="28"
                                stroke="currentColor"
                                strokeWidth="4"
                                fill="none"
                                className="text-gray-200"
                              />
                              <circle
                                cx="32"
                                cy="32"
                                r="28"
                                stroke="currentColor"
                                strokeWidth="4"
                                fill="none"
                                strokeDasharray={`${2 * Math.PI * 28}`}
                                strokeDashoffset={`${2 * Math.PI * 28 * (1 - progress / 100)}`}
                                className={`${stage.status === 'Completed' ? 'text-green-500' : 'text-blue-500'
                                  } transition-all duration-500`}
                              />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="text-xs font-bold text-gray-700">{progress}%</span>
                            </div>
                          </div>
                        )}
                        <svg
                          className={`w-6 h-6 text-gray-400 transition-transform ${stage.expanded ? 'rotate-180' : ''}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Sub-Stages (Expanded) */}
                  {stage.expanded && (
                    <div className="border-t border-gray-200 p-6 bg-gray-50">
                      <div className="space-y-3">
                        {stage.subStages
                          .filter(subStage => {
                            // For stage 2, filter out individual BAA and MSA, we'll show combined
                            if (stage.id === 2 && (subStage.id === 2.2 || subStage.id === 2.3)) {
                              return false
                            }
                            return true
                          })
                          .map((subStage) => {
                            const isCompleted = subStage.status === 'Completed'
                            const isInProgress = subStage.status === 'In Progress'
                            const isDisabled = !canStart && stage.status === 'Not Started'

                            return (
                              <div
                                key={subStage.id}
                                onClick={() => {
                                  if (isDisabled) {
                                    setModal({
                                      isOpen: true,
                                      title: 'Stage Locked',
                                      message: `Please complete all sub-stages in the previous stage before starting this stage.`,
                                      type: 'warning'
                                    })
                                    return
                                  }
                                  handleSubStageClick(stage.id, subStage.id)
                                }}
                                className={`bg-white rounded-lg border-2 p-4 transition-all ${isDisabled
                                  ? 'border-gray-300 bg-gray-100 cursor-not-allowed opacity-60'
                                  : isCompleted
                                    ? 'border-green-300 bg-green-50 cursor-pointer hover:bg-green-100'
                                    : isInProgress
                                      ? 'border-blue-300 bg-blue-50 cursor-pointer hover:bg-blue-100'
                                      : 'border-gray-200 hover:border-gray-300 cursor-pointer'
                                  }`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3 flex-1">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isCompleted
                                      ? 'bg-green-200 text-green-800'
                                      : isInProgress
                                        ? 'bg-blue-200 text-blue-800'
                                        : 'bg-gray-200 text-gray-600'
                                      }`}>
                                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                      </svg>
                                    </div>
                                    <div className="flex-1">
                                      <h4 className="font-semibold text-gray-900">{subStage.task}</h4>
                                      <p className="text-xs text-gray-600 mt-1">{subStage.description}</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(subStage.status)}`}>
                                      {subStage.status}
                                    </span>
                                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                  </div>
                                </div>
                              </div>
                            )
                          })}

                        {/* Combined BAA & MSA entry for Stage 2 */}
                        {stage.id === 2 && (() => {
                          const baaSubStage = stage.subStages.find(s => s.id === 2.2)
                          const msaSubStage = stage.subStages.find(s => s.id === 2.3)

                          if (!baaSubStage && !msaSubStage) return null

                          // Determine combined status
                          const baaCompleted = baaSubStage?.status === 'Completed'
                          const msaCompleted = msaSubStage?.status === 'Completed'
                          const baaInProgress = baaSubStage?.status === 'In Progress'
                          const msaInProgress = msaSubStage?.status === 'In Progress'

                          const isCompleted = baaCompleted && msaCompleted
                          const isInProgress = (baaInProgress || msaInProgress) || (baaCompleted || msaCompleted)
                          const isDisabled = !canStart && stage.status === 'Not Started'

                          return (
                            <div
                              key="legal-documents"
                              onClick={() => {
                                if (isDisabled) {
                                  setModal({
                                    isOpen: true,
                                    title: 'Stage Locked',
                                    message: `Please complete all sub-stages in the previous stage before starting this stage.`,
                                    type: 'warning'
                                  })
                                  return
                                }
                                // Open with BAA sub-stage ID, but show combined section
                                handleSubStageClick(stage.id, 2.2)
                              }}
                              className={`bg-white rounded-lg border-2 p-4 transition-all ${isDisabled
                                ? 'border-gray-300 bg-gray-100 cursor-not-allowed opacity-60'
                                : isCompleted
                                  ? 'border-green-300 bg-green-50 cursor-pointer hover:bg-green-100'
                                  : isInProgress
                                    ? 'border-blue-300 bg-blue-50 cursor-pointer hover:bg-blue-100'
                                    : 'border-gray-200 hover:border-gray-300 cursor-pointer'
                                }`}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3 flex-1">
                                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${isCompleted
                                    ? 'bg-green-200 text-green-800'
                                    : isInProgress
                                      ? 'bg-blue-200 text-blue-800'
                                      : 'bg-gray-200 text-gray-600'
                                    }`}>
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                  </div>
                                  <div className="flex-1">
                                    <h4 className="font-semibold text-gray-900">Legal Documents (BAA & MSA)</h4>
                                    <p className="text-xs text-gray-600 mt-1">Sign Business Associate Agreement and Master Service Agreement</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(isCompleted ? 'Completed' : isInProgress ? 'In Progress' : 'Not Started')}`}>
                                    {isCompleted ? 'Completed' : isInProgress ? 'In Progress' : 'Not Started'}
                                  </span>
                                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                  </svg>
                                </div>
                              </div>
                            </div>
                          )
                        })()}
                      </div>

                      {/* Stage 1: Request Demo Button */}
                      {stage.id === 1 && (() => {
                        const subStage1 = stage.subStages.find(s => s.id === 1.1)
                        const subStageStatus = subStage1?.status || 'Not Started'
                        return subStageStatus === 'Not Started' && canStart
                      })() && (
                          <div className="mt-4 pt-4 border-t border-gray-200">
                            <button
                              onClick={handleRequestDemo}
                              disabled={!canStart}
                              className={`w-full px-4 py-3 rounded-lg transition-colors font-medium flex items-center justify-center gap-2 ${canStart
                                ? 'bg-blue-600 text-white hover:bg-blue-700'
                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                }`}
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              Request for Demo
                            </button>
                          </div>
                        )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </main>

      {/* Sub-Stage Modal */}
      {selectedSubStage && (() => {
        const stage = stages.find(s => s.id === selectedSubStage.stageId)
        const subStage = stage?.subStages.find(s => s.id === selectedSubStage.subStageId)
        if (!subStage) return null

        // Check if this is read-only view (completed stage without edit access)
        const isReadOnly = selectedSubStage.readOnly === true ||
          (subStage.status === 'Completed' && !accessibleStageIds.includes(selectedSubStage.stageId))

        return (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setSelectedSubStage(null)}>
            <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold text-gray-900">
                    {selectedSubStage.stageId === 2 && (selectedSubStage.subStageId === 2.2 || selectedSubStage.subStageId === 2.3)
                      ? `${stage.stageName} - Legal Documents (BAA & MSA)`
                      : `${stage.stageName} - ${subStage.task}`}
                  </h2>
                  {isReadOnly && (
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-300 flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      Read-Only
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {/* Next Button */}
                  {getNextSubStage(selectedSubStage.stageId, selectedSubStage.subStageId) && (
                    <button
                      onClick={handleNext}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm font-medium flex items-center gap-2"
                    >
                      Next
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedSubStage(null)}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <p className="text-gray-600 text-sm">{subStage.description}</p>
                </div>

                {/* Questionnaire Form Link Generation for Stage 2, Sub-stage 1 */}
                {selectedSubStage.stageId === 2 && selectedSubStage.subStageId === 2.1 && (
                  <div className="border-t border-gray-200 pt-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Clinic Questionnaire</h3>

                    {/* Show submitted questionnaire data if already submitted */}
                    {subStage.questionnaire?.submitted ? (
                      <div className="space-y-4">
                        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                            <span className="text-sm font-medium text-green-800">Questionnaire Submitted</span>
                          </div>
                          <p className="text-xs text-green-700">
                            Submitted on {new Date(subStage.questionnaire.submitted_at).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}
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
                                <td className="px-4 py-3 text-sm text-gray-700">{subStage.questionnaire.clinic_name}</td>
                              </tr>
                              <tr>
                                <td className="px-4 py-3 text-sm font-medium text-gray-900">Doctor Name</td>
                                <td className="px-4 py-3 text-sm text-gray-700">{subStage.questionnaire.doctor_name}</td>
                              </tr>
                              <tr>
                                <td className="px-4 py-3 text-sm font-medium text-gray-900">Email</td>
                                <td className="px-4 py-3 text-sm text-gray-700">{subStage.questionnaire.email}</td>
                              </tr>
                              <tr>
                                <td className="px-4 py-3 text-sm font-medium text-gray-900">Phone</td>
                                <td className="px-4 py-3 text-sm text-gray-700">{subStage.questionnaire.phone}</td>
                              </tr>
                              <tr>
                                <td className="px-4 py-3 text-sm font-medium text-gray-900">Address</td>
                                <td className="px-4 py-3 text-sm text-gray-700">{subStage.questionnaire.address}</td>
                              </tr>
                              <tr>
                                <td className="px-4 py-3 text-sm font-medium text-gray-900">Practice Type</td>
                                <td className="px-4 py-3 text-sm text-gray-700">{subStage.questionnaire.practice_type}</td>
                              </tr>
                              <tr>
                                <td className="px-4 py-3 text-sm font-medium text-gray-900">Number of Providers</td>
                                <td className="px-4 py-3 text-sm text-gray-700">{subStage.questionnaire.number_of_providers}</td>
                              </tr>
                              <tr>
                                <td className="px-4 py-3 text-sm font-medium text-gray-900">Current System</td>
                                <td className="px-4 py-3 text-sm text-gray-700">{subStage.questionnaire.current_system}</td>
                              </tr>
                              {subStage.questionnaire.integration_requirements && (
                                <tr>
                                  <td className="px-4 py-3 text-sm font-medium text-gray-900">Integration Requirements</td>
                                  <td className="px-4 py-3 text-sm text-gray-700 whitespace-pre-wrap">{subStage.questionnaire.integration_requirements}</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* Form Link Display - Only show if not submitted */}
                        {subStage.form_link && !subStage.questionnaire?.submitted && (
                          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Form Link</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={subStage.form_link.replace(/^https?:\/\/[^\/]+/, '')}
                                readOnly
                                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md bg-white"
                              />
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(subStage.form_link)
                                  setModal({
                                    isOpen: true,
                                    title: 'Copied!',
                                    message: 'Form link copied to clipboard',
                                    type: 'success'
                                  })
                                }}
                                className="px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
                              >
                                Copy
                              </button>
                            </div>
                            <p className="text-xs text-gray-600 mt-2">
                              This link has been sent to the clinic's email. They can use it to fill out the questionnaire.
                            </p>
                          </div>
                        )}

                        {/* Generate Form Link Button - Only show if not submitted */}
                        {!subStage.questionnaire?.submitted && !isReadOnly && (
                          <button
                            onClick={async () => {
                              // Check access before making API call
                              if (!canAccessStage(selectedSubStage.stageId)) {
                                const responsibleTeam = stage.responsibleTeam || 'the assigned team'
                                setModal({
                                  isOpen: true,
                                  title: 'Access Restricted',
                                  message: `This stage (${stage.stageName}) will be updated by ${responsibleTeam}. You don't have permission to generate links for it.`,
                                  type: 'warning'
                                })
                                return
                              }

                              try {
                                const response = await apiRequest(`/api/update-substage/${selectedClinic.clinic_id}/2`, {
                                  method: 'PATCH',
                                  headers: {
                                    'Content-Type': 'application/json'
                                  },
                                  body: JSON.stringify({
                                    sub_stage_id: 2.1,
                                    action: 'generate_link'
                                  })
                                })

                                if (response.success) {
                                  // Update local state with form link
                                  setStages(prev => prev.map(stage =>
                                    stage.id === 2
                                      ? {
                                        ...stage,
                                        subStages: stage.subStages.map(sub =>
                                          sub.id === 2.1
                                            ? { ...sub, form_link: response.form_link }
                                            : sub
                                        )
                                      }
                                      : stage
                                  ))

                                  // Reload from backend
                                  await loadClinicStages()

                                  setModal({
                                    isOpen: true,
                                    title: response.email_sent ? 'Form Link Generated & Sent!' : 'Form Link Generated',
                                    message: response.email_sent
                                      ? `Form link has been generated and sent to:\n${response.doctor_email}\n\nForm Link: ${response.form_link}`
                                      : `Form link generated:\n${response.form_link}\n\n${response.email_error ? `Email failed: ${response.email_error}` : 'Email not sent - doctor email not found'}`,
                                    type: response.email_sent ? 'success' : 'warning'
                                  })
                                }
                              } catch (err) {
                                console.error('Error generating form link:', err)
                                // Show the actual error message from the API
                                const errorMessage = err.message || 'Failed to generate form link. Please try again.'
                                setModal({
                                  isOpen: true,
                                  title: 'Access Denied',
                                  message: errorMessage,
                                  type: 'warning'
                                })
                              }
                            }}
                            className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center justify-center gap-2"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                            </svg>
                            {subStage.form_link ? 'Regenerate & Send Form Link' : 'Generate & Send Form Link'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Combined BAA/MSA Documents Section (Stage 2, Sub-stages 2.2 and 2.3) */}
                {selectedSubStage.stageId === 2 && (selectedSubStage.subStageId === 2.2 || selectedSubStage.subStageId === 2.3) && (
                  <div className="border-t border-gray-200 pt-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Legal Documents (BAA & MSA)</h3>
                    <CombinedDocumentSection
                      clinicId={selectedClinic?.clinic_id}
                      stage={stage}
                      onUpdate={async (result) => {
                        if (result) {
                          setModal({
                            isOpen: true,
                            title: result.title || 'Success',
                            message: result.message,
                            type: result.type || 'success'
                          })
                        }
                      }}
                      onError={(error) => {
                        setModal({
                          isOpen: true,
                          title: 'Error',
                          message: error,
                          type: 'error'
                        })
                      }}
                      onRefresh={loadClinicStages}
                    />
                  </div>
                )}


                {/* Status Update - Hide for Legal Documents (BAA & MSA) */}
                {/* Show read-only status for completed stages without edit access */}
                {!(selectedSubStage.stageId === 2 && (selectedSubStage.subStageId === 2.2 || selectedSubStage.subStageId === 2.3)) && (
                  <>
                    <div className="border-t border-gray-200 pt-4">
                      <div className="flex items-center gap-3 mb-4">
                        <span className={`px-4 py-2 text-sm font-medium rounded-md border ${getStatusColor(subStage.status)}`}>
                          {subStage.status}
                        </span>
                        {subStage.completionDate && (
                          <span className="text-xs text-gray-500">
                            Completed: {new Date(subStage.completionDate).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}
                          </span>
                        )}
                      </div>

                      {!isReadOnly && (
                        <>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Update Status</label>
                          <div className="flex gap-2">
                            {['Not Started', 'In Progress', 'Completed'].map((status) => {
                              // Prevent backward status changes:
                              // 1. Cannot change from Completed to In Progress
                              // 2. Cannot change from In Progress to Not Started (only Request Demo button sets to In Progress)
                              // For Questionnaire (stage 2, sub-stage 2.1), disable completion if form not submitted
                              const questionnaireNotSubmitted = selectedSubStage.stageId === 2 &&
                                selectedSubStage.subStageId === 2.1 &&
                                status === 'Completed' &&
                                !subStage.questionnaire?.submitted

                              const isDisabled =
                                (subStage.status === 'Completed' && status === 'In Progress') ||
                                (subStage.status === 'In Progress' && status === 'Not Started') ||
                                (subStage.status === 'Completed' && status === 'Not Started') ||
                                questionnaireNotSubmitted

                              // Determine error message
                              let errorMessage = ''
                              if (questionnaireNotSubmitted) {
                                errorMessage = 'The questionnaire can only be marked as "Completed" after the clinic has submitted the form.\n\nPlease ensure the questionnaire form link has been sent to the clinic and they have completed it.\n\nThe status will automatically update to "Completed" once the form is submitted.'
                              } else if (subStage.status === 'Completed' && status === 'In Progress') {
                                errorMessage = 'Once a stage is marked as "Completed", it cannot be changed back to "In Progress".'
                              } else if (subStage.status === 'In Progress' && status === 'Not Started') {
                                errorMessage = 'Once "Request for Demo" is clicked, status changes to "In Progress" and cannot be changed back to "Not Started". You can only change it to "Completed".'
                              } else if (subStage.status === 'Completed' && status === 'Not Started') {
                                errorMessage = 'A completed stage cannot be changed back to "Not Started".'
                              }

                              return (
                                <button
                                  key={status}
                                  onClick={async () => {
                                    // Check access before allowing status update - must have edit access
                                    const access = canViewStage(selectedSubStage.stageId)
                                    if (!access.canEdit) {
                                      const responsibleTeam = stage.responsibleTeam || 'the assigned team'
                                      setModal({
                                        isOpen: true,
                                        title: 'Access Restricted',
                                        message: `This stage (${stage.stageName}) will be updated by ${responsibleTeam}. You don't have permission to modify it.`,
                                        type: 'warning'
                                      })
                                      return
                                    }

                                    // Double check with canAccessStage for backward compatibility
                                    if (!canAccessStage(selectedSubStage.stageId)) {
                                      const responsibleTeam = stage.responsibleTeam || 'the assigned team'
                                      setModal({
                                        isOpen: true,
                                        title: 'Access Restricted',
                                        message: `This stage (${stage.stageName}) will be updated by ${responsibleTeam}. You don't have permission to modify it.`,
                                        type: 'warning'
                                      })
                                      return
                                    }

                                    if (isDisabled) {
                                      setModal({
                                        isOpen: true,
                                        title: 'Cannot Change Status',
                                        message: errorMessage,
                                        type: 'warning'
                                      })
                                      return
                                    }

                                    // If clicking the same status, don't do anything
                                    if (subStage.status === status) {
                                      return
                                    }

                                    // For Questionnaire (stage 2, sub-stage 2.1), only allow completion if form is submitted
                                    // This check is also in isDisabled, but keeping here as double-check
                                    if (questionnaireNotSubmitted) {
                                      // Error message already shown by disabled check, but ensure modal is closed
                                      return
                                    }

                                    // Save to backend FIRST - don't update local state until API call succeeds
                                    if (selectedClinic) {
                                      try {
                                        await apiRequest(`/api/update-substage/${selectedClinic.clinic_id}/${selectedSubStage.stageId}`, {
                                          method: 'PATCH',
                                          headers: {
                                            'Content-Type': 'application/json'
                                          },
                                          body: JSON.stringify({
                                            sub_stage_id: selectedSubStage.subStageId,
                                            status: status,
                                            notes: subStage.notes || ''
                                          })
                                        })
                                        // Reload data from backend to ensure sync - this will update local state
                                        await loadClinicStages()

                                        // Check if the stage is fully completed and send email notification
                                        let emailSent = false
                                        let stageIsFullyCompleted = false
                                        if (status === 'Completed') {
                                          // Reload stages to get latest status after update
                                          await loadClinicStages()

                                          // Check if all sub-stages are completed (stage is fully done)
                                          const updatedStages = await apiRequest(`/api/clinic-stages/${selectedClinic.clinic_id}`)
                                          const currentStage = updatedStages.find(s => s.stage_id === selectedSubStage.stageId)

                                          // Check if stage is completed - either from status or all sub-stages completed
                                          const stageData = currentStage?.stage_data || {}
                                          // Get sub-stage keys (format: "3.1", "3.2", etc.)
                                          const subStageKeys = Object.keys(stageData).filter(key => key.match(/^\d+\.\d+$/))
                                          const allSubStagesCompleted = subStageKeys.length > 0 &&
                                            subStageKeys.every(key => {
                                              const sub = stageData[key]
                                              return sub && (sub.status === 'Completed' || (sub.questionnaire && sub.questionnaire.submitted))
                                            })

                                          stageIsFullyCompleted = currentStage?.status === 'Completed' || allSubStagesCompleted

                                          if (stageIsFullyCompleted) {
                                            // Stage is fully completed, send email notification
                                            try {
                                              const emailResponse = await apiRequest('/api/send-stage-completion-email', {
                                                method: 'POST',
                                                headers: {
                                                  'Content-Type': 'application/json'
                                                },
                                                body: JSON.stringify({
                                                  clinic_id: selectedClinic.clinic_id,
                                                  completed_stage_id: selectedSubStage.stageId
                                                })
                                              })

                                              if (emailResponse.email_sent) {
                                                emailSent = true
                                              }
                                              // Silently ignore email errors - don't show to user
                                            } catch (emailErr) {
                                              // Silently ignore email errors - don't show to user
                                              console.error('Email notification error (ignored):', emailErr)
                                            }
                                          }
                                        }

                                        // If marking as Completed, show next sub-stage or stage information
                                        let modalMessage = `Status updated to: ${status}`
                                        if (status === 'Completed') {
                                          // Reload to get latest stage data
                                          await loadClinicStages()

                                          const nextInfo = getNextSubStage(selectedSubStage.stageId, selectedSubStage.subStageId)
                                          if (nextInfo) {
                                            const nextStage = stages.find(s => s.id === nextInfo.stageId)
                                            const nextSubStage = nextStage?.subStages.find(s => s.id === nextInfo.subStageId)

                                            if (nextInfo.type === 'stage') {
                                              modalMessage = `Status updated to: ${status}\n\nNext Stage: ${nextStage?.stageName}\nSub-stage: ${nextSubStage?.task}`
                                            } else {
                                              modalMessage = `Status updated to: ${status}\n\nNext Sub-stage: ${nextSubStage?.task}`
                                            }
                                          } else {
                                            // Check if current stage is fully completed
                                            const currentStage = stages.find(s => s.id === selectedSubStage.stageId)
                                            const allCompleted = currentStage?.subStages.every(sub => sub.status === 'Completed')
                                            if (allCompleted) {
                                              modalMessage = `Status updated to: ${status}\n\nStage ${selectedSubStage.stageId} is now complete!`
                                            } else {
                                              modalMessage = `Status updated to: ${status}`
                                            }
                                          }

                                          // Show email notification success message only when stage is fully completed
                                          if (stageIsFullyCompleted && emailSent) {
                                            modalMessage += `\n\n✓ Email notification sent to next stage team.`
                                          }
                                        }

                                        // Store next sub-stage/stage info for navigation after modal close
                                        let nextStageInfo = null
                                        if (status === 'Completed') {
                                          nextStageInfo = getNextSubStage(selectedSubStage.stageId, selectedSubStage.subStageId)
                                          if (nextStageInfo) {
                                            nextStageInfo = { stageId: nextStageInfo.stageId, subStageId: nextStageInfo.subStageId }
                                          }
                                        }

                                        setModal({
                                          isOpen: true,
                                          title: 'Status Updated',
                                          message: modalMessage,
                                          type: 'success',
                                          onClose: () => {
                                            setModal({ ...modal, isOpen: false })
                                            // Close sub-stage modal
                                            setSelectedSubStage(null)
                                            // Navigate to next stage if available
                                            if (nextStageInfo) {
                                              setTimeout(() => {
                                                handleSubStageClick(nextStageInfo.stageId, nextStageInfo.subStageId)
                                              }, 300)
                                            }
                                          }
                                        })
                                      } catch (err) {
                                        console.error('Error updating status:', err)
                                        // Show the actual error message from the API
                                        const errorMessage = err.message || 'Failed to update status. Please try again.'
                                        setModal({
                                          isOpen: true,
                                          title: 'Access Denied',
                                          message: errorMessage,
                                          type: 'warning'
                                        })
                                        // Reload from backend to revert any local state changes
                                        await loadClinicStages()
                                        return // Exit early - don't show success message
                                      }
                                    } else {
                                      checkAndUpdateStageStatus(selectedSubStage.stageId)
                                    }
                                  }}
                                  disabled={isDisabled}
                                  className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${isDisabled
                                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-300'
                                    : subStage.status === status
                                      ? getStatusColor(status) + ' ring-2 ring-offset-1 ring-blue-400'
                                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
                                    }`}
                                >
                                  {status}
                                </button>
                              )
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  </>
                )}

                {/* Notes - Hide for Request for Demo (stage 1, sub-stage 1.1) and Legal Documents (BAA & MSA) */}
                {/* Show notes for all stages - read-only for completed stages without edit access */}
                {!(selectedSubStage.stageId === 1 && selectedSubStage.subStageId === 1.1) &&
                  !(selectedSubStage.stageId === 2 && (selectedSubStage.subStageId === 2.2 || selectedSubStage.subStageId === 2.3)) && (
                    <div className="border-t border-gray-200 pt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Notes
                        {(isReadOnly || (subStage.status === 'Completed' && !accessibleStageIds.includes(selectedSubStage.stageId))) && (
                          <span className="ml-2 text-xs text-gray-500 font-normal">(Read-only)</span>
                        )}
                      </label>
                      {(isReadOnly || (subStage.status === 'Completed' && !accessibleStageIds.includes(selectedSubStage.stageId))) ? (
                        // Show notes as read-only text for completed stages or read-only view
                        <div className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md bg-gray-50 text-gray-700 whitespace-pre-wrap min-h-[100px]">
                          {subStage.notes && typeof subStage.notes === 'string' ? subStage.notes :
                            (subStage.notes ? JSON.stringify(subStage.notes) : 'No notes available')}
                        </div>
                      ) : (
                        // Allow editing for non-completed stages or stages with edit access
                        <textarea
                          value={typeof subStage.notes === 'string' ? subStage.notes : (subStage.notes ? JSON.stringify(subStage.notes) : '')}
                          onChange={(e) => {
                            const notesValue = e.target.value
                            setStages(prev => prev.map(s =>
                              s.id === selectedSubStage.stageId
                                ? {
                                  ...s,
                                  subStages: s.subStages.map(sub =>
                                    sub.id === selectedSubStage.subStageId
                                      ? { ...sub, notes: notesValue }
                                      : sub
                                  )
                                }
                                : s
                            ))
                          }}
                          onBlur={async () => {
                            // Save notes to backend when user leaves the field
                            if (selectedClinic && subStage.notes) {
                              try {
                                await apiRequest(`/api/update-substage/${selectedClinic.clinic_id}/${selectedSubStage.stageId}`, {
                                  method: 'PATCH',
                                  headers: {
                                    'Content-Type': 'application/json'
                                  },
                                  body: JSON.stringify({
                                    sub_stage_id: selectedSubStage.subStageId,
                                    notes: typeof subStage.notes === 'string' ? subStage.notes : String(subStage.notes || '')
                                  })
                                })
                              } catch (err) {
                                console.error('Error saving notes:', err)
                              }
                            }
                          }}
                          placeholder="Add notes..."
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                          rows="4"
                        />
                      )}
                    </div>
                  )}
              </div>
            </div>
          </div>
        )
      })()}

      {/* Modal */}
      <Modal
        isOpen={modal.isOpen}
        onClose={modal.onClose || (() => {
          setModal({ ...modal, isOpen: false })
        })}
        title={modal.title}
        type={modal.type}
      >
        {modal.message}
      </Modal>
    </div>
  )
}

export default OnboardingDashboard

