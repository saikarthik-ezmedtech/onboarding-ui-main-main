import React, { useState, useEffect } from 'react'
import { apiRequest } from '../utils/api'

const CombinedDocumentSection = ({ clinicId, stage, onUpdate, onError, onRefresh }) => {
  const [uploading, setUploading] = useState({})
  const [selectedFiles, setSelectedFiles] = useState({})
  const [loadingUrls, setLoadingUrls] = useState({})
  const [verifying, setVerifying] = useState({})
  const [recipientInfo, setRecipientInfo] = useState({
    email: '',
    name: ''
  })
  // doctorTitle removed - now collected in questionnaire
  const [selectedDocuments, setSelectedDocuments] = useState({
    baa: false,
    msa: false
  })
  const [documentUrls, setDocumentUrls] = useState({
    baa: { original: null, signed: null },
    msa: { original: null, signed: null }
  })
  const [uploadingSigned, setUploadingSigned] = useState({
    baa: false,
    msa: false
  })
  
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

  // Get BAA and MSA sub-stages
  const baaSubStage = stage?.subStages.find(s => s.id === 2.2)
  const msaSubStage = stage?.subStages.find(s => s.id === 2.3)
  const questionnaireSubStage = stage?.subStages.find(s => s.id === 2.1)
  
  const baaDocument = baaSubStage?.document
  const msaDocument = msaSubStage?.document
  
  // Get doctor info from questionnaire for placeholders
  const questionnaireData = questionnaireSubStage?.questionnaire || {}
  const doctorEmail = questionnaireData.email || ''
  const doctorName = questionnaireData.doctor_name || ''
  const questionnaireSubmitted = questionnaireData.submitted === true

  // Load document URLs from stage data on mount or when stage updates
  useEffect(() => {
    if (baaDocument) {
      setDocumentUrls(prev => ({
        ...prev,
        baa: {
          original: baaDocument.original_url || null,
          signed: baaDocument.signed_url || null
        }
      }))
    }
    if (msaDocument) {
      setDocumentUrls(prev => ({
        ...prev,
        msa: {
          original: msaDocument.original_url || null,
          signed: msaDocument.signed_url || null
        }
      }))
    }
  }, [baaDocument, msaDocument])

  // Clear selected documents if questionnaire is not submitted
  useEffect(() => {
    if (!questionnaireSubmitted) {
      setSelectedDocuments({ baa: false, msa: false })
      setRecipientInfo({ email: '', name: '' })
    }
  }, [questionnaireSubmitted])

  const handleUploadAndSend = async (docType) => {
    // Check if questionnaire is completed
    if (!questionnaireSubmitted) {
      onError('Please complete the questionnaire (Sub-stage 2.1) before sending documents.')
      return
    }

    // For both BAA and MSA, use template endpoint (no file upload needed)
    if (docType === 'baa') {
      await handleCreateBAAFromTemplate()
      return
    }
    
    if (docType === 'msa') {
      await handleCreateMSAFromTemplate()
      return
    }

    // Fallback for other document types (shouldn't happen in this component)
    onError('Unsupported document type')
  }

  const handleSendSelectedDocuments = async () => {
    // Check if questionnaire is completed
    if (!questionnaireSubmitted) {
      onError('Please complete the questionnaire (Sub-stage 2.1) before sending documents.')
      return
    }

    // Double-check that documents haven't been sent (prevent duplicate sends)
    if (baaSent && selectedDocuments.baa) {
      onError('BAA document has already been sent. Please check the status section below.')
      setSelectedDocuments(prev => ({ ...prev, baa: false }))
      return
    }
    if (msaSent && selectedDocuments.msa) {
      onError('MSA document has already been sent. Please check the status section below.')
      setSelectedDocuments(prev => ({ ...prev, msa: false }))
      return
    }

    const toSend = []
    if (selectedDocuments.baa && !baaSent) {
      toSend.push('baa')
    }
    if (selectedDocuments.msa && !msaSent) {
      toSend.push('msa')
    }

    if (toSend.length === 0) {
      onError('Please select at least one document to send')
      return
    }

    // Validate shared recipient info
    if (!recipientInfo.email || !recipientInfo.name) {
      onError('Please fill in recipient email and name')
      return
    }

    // Set uploading state for all selected documents
    const uploadingState = {}
    toSend.forEach(doc => {
      uploadingState[doc] = true
    })
    setUploading(prev => ({ ...prev, ...uploadingState }))

    try {
      // Send all selected documents sequentially to avoid database race conditions
      for (const docType of toSend) {
        if (docType === 'baa') {
          await handleCreateBAAFromTemplate()
        } else {
          await handleCreateMSAFromTemplate()
        }
      }

      // Clear checkboxes and recipient info after successful send
      setSelectedDocuments({ baa: false, msa: false })
      setRecipientInfo({ email: '', name: '' })
      // doctorTitle removed - now in questionnaire
      
      // Show success message
      const docNames = toSend.map(d => d.toUpperCase()).join(' and ')
      await onUpdate({
        title: 'Documents Sent for Signature!',
        message: `${docNames} document(s) created from template and sent for signature.`,
        type: 'success'
      })
    } catch (err) {
      console.error('Error sending documents:', err)
      onError(err.message || 'Failed to send documents. Please try again.')
    } finally {
      // Clear uploading state
      const uploadingState = {}
      toSend.forEach(doc => {
        uploadingState[doc] = false
      })
      setUploading(prev => ({ ...prev, ...uploadingState }))
    }
  }

  const handleCreateBAAFromTemplate = async () => {
    // Check if questionnaire is completed
    if (!questionnaireSubmitted) {
      onError('Please complete the questionnaire (Sub-stage 2.1) before sending BAA document.')
      return
    }

    // Prevent duplicate sends
    if (baaSent) {
      onError('BAA document has already been sent. Please check the status section.')
      return
    }

    if (!recipientInfo.email || !recipientInfo.name) {
      onError('Please fill in recipient email and name')
      return
    }

    setUploading(prev => ({ ...prev, baa: true }))

    try {
      const formData = new FormData()
      formData.append('clinic_id', clinicId)
      formData.append('stage_id', 2)
      formData.append('sub_stage_id', 2.2)
      formData.append('recipient_email', recipientInfo.email)
      formData.append('recipient_name', recipientInfo.name)
      // doctor_title now comes from questionnaire data
      // Optional: allow custom effective date and services description
      // formData.append('effective_date', '01/01/2024') // MM/DD/YYYY format
      // formData.append('services_description', 'Custom services description')

      formData.append('document_type', 'baa')
      
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`${API_URL}/api/create-document-from-template`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      })

      const data = await response.json()

      if (!response.ok) {
        // Extract error message from response
        const errorMessage = data.detail || data.message || data.error || 'Failed to create BAA from template'
        console.error('BAA creation failed:', errorMessage)
        throw new Error(errorMessage)
      }

      // Don't clear recipient info here - it will be cleared after all documents are sent

      // Refresh data to get updated stage status (only if user has access)
      if (onRefresh) {
        try {
          await onRefresh()
        } catch (err) {
          // If refresh fails (e.g., no access), log but don't fail the operation
          console.warn('Could not refresh stage data after BAA creation:', err)
        }
      }

      await onUpdate({
        title: 'HIPAA BAA Sent for Signature!',
        message: `HIPAA BAA document created from template and sent to ${recipientInfo.email} for signature.`,
        type: 'success'
      })
    } catch (err) {
      console.error('Error creating BAA from template:', err)
      const errorMessage = err.message || 'Failed to create BAA from template. Please try again.'
      onError(errorMessage)
      // Re-throw the error so handleSendSelectedDocuments can catch it and not show success
      throw err
    } finally {
      setUploading(prev => ({ ...prev, baa: false }))
    }
  }

  const handleCreateMSAFromTemplate = async () => {
    // Check if questionnaire is completed
    if (!questionnaireSubmitted) {
      onError('Please complete the questionnaire (Sub-stage 2.1) before sending MSA document.')
      return
    }

    // Prevent duplicate sends
    if (msaSent) {
      onError('MSA document has already been sent. Please check the status section.')
      return
    }

    if (!recipientInfo.email || !recipientInfo.name) {
      onError('Please fill in recipient email and name')
      return
    }

    setUploading(prev => ({ ...prev, msa: true }))

    try {
      const formData = new FormData()
      formData.append('clinic_id', clinicId)
      formData.append('stage_id', 2)
      formData.append('sub_stage_id', 2.3)
      formData.append('recipient_email', recipientInfo.email)
      formData.append('recipient_name', recipientInfo.name)
      // Optional: allow custom effective date and services description
      // formData.append('effective_date', '01/01/2024') // MM/DD/YYYY format
      // formData.append('clinic_name', 'Custom Clinic Name')
      // formData.append('services_description', 'Custom services description')

      formData.append('document_type', 'msa')
      
      const token = localStorage.getItem('auth_token')
      const response = await fetch(`${API_URL}/api/create-document-from-template`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to create MSA from template')
      }

      // Don't clear recipient info here - it will be cleared after all documents are sent

      // Refresh data to get updated stage status (only if user has access)
      if (onRefresh) {
        try {
          await onRefresh()
        } catch (err) {
          // If refresh fails (e.g., no access), log but don't fail the operation
          console.warn('Could not refresh stage data after MSA creation:', err)
        }
      }

      await onUpdate({
        title: 'MSA Sent for Signature!',
        message: `MSA document created from template and sent to ${recipientInfo.email} for signature.`,
        type: 'success'
      })
    } catch (err) {
      console.error('Error creating MSA from template:', err)
      onError(err.message || 'Failed to create MSA from template. Please try again.')
      // Re-throw the error so handleSendSelectedDocuments can catch it and not show success
      throw err
    } finally {
      setUploading(prev => ({ ...prev, msa: false }))
    }
  }

  const handleFileSelect = (docType, e) => {
    const file = e.target.files[0]
    if (file) {
      if (!file.name.endsWith('.pdf')) {
        onError('Only PDF files are allowed')
        return
      }
      if (file.size > 10 * 1024 * 1024) {
        onError('File size must be less than 10MB')
        return
      }
      setSelectedFiles(prev => ({ ...prev, [docType]: file }))
    }
  }

  const handleUploadSignedDocument = async (docType) => {
    const file = selectedFiles[docType]
    if (!file) {
      onError('Please select a file first')
      return
    }

    setUploadingSigned(prev => ({ ...prev, [docType]: true }))

    try {
      const formData = new FormData()
      formData.append('clinic_id', clinicId)
      formData.append('stage_id', 2)
      formData.append('sub_stage_id', docType === 'baa' ? 2.2 : 2.3)
      formData.append('document_type', docType)
      formData.append('file', file)

      const token = localStorage.getItem('auth_token')
      const response = await fetch(`${API_URL}/api/upload-signed-document`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to upload signed document')
      }

      // Clear selected file
      setSelectedFiles(prev => ({ ...prev, [docType]: null }))
      const fileInput = document.querySelector(`input[type="file"][data-doc-type="${docType}"]`)
      if (fileInput) fileInput.value = ''

      // Refresh data
      if (onRefresh) {
        try {
          await onRefresh()
        } catch (err) {
          console.warn('Could not refresh stage data after upload:', err)
        }
      }

      await onUpdate({
        title: 'Signed Document Uploaded!',
        message: `Signed ${docType.toUpperCase()} document uploaded successfully.`,
        type: 'success'
      })
    } catch (err) {
      console.error('Error uploading signed document:', err)
      onError(err.message || 'Failed to upload signed document. Please try again.')
    } finally {
      setUploadingSigned(prev => ({ ...prev, [docType]: false }))
    }
  }

  const handleViewDocument = async (docType) => {
    const docKey = `${docType}_status`
    if (loadingUrls[docKey]) return
    
    setLoadingUrls(prev => ({ ...prev, [docKey]: true }))
    
    try {
      const subStageId = docType === 'baa' ? 2.2 : 2.3
      const token = localStorage.getItem('auth_token')
      const response = await fetch(
        `${API_URL}/api/document-status/${clinicId}/2/${subStageId}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      )
      
      const data = await response.json()
      
      if (response.ok) {
        // Update SignNow status in state
        setSignnowStatus(prev => ({
          ...prev,
          [docType]: data.signnow_status || data.status || 'unknown'
        }))
        
        // Update document URLs
        setDocumentUrls(prev => ({
          ...prev,
          [docType]: {
            original: data.original_url || null,
            signed: data.signed_url || null
          }
        }))
        
        // Refresh to get updated status from backend (only if user has access)
        if (onRefresh) {
          try {
            await onRefresh()
          } catch (err) {
            // If refresh fails (e.g., no access), log but don't fail the operation
            console.warn('Could not refresh stage data after viewing document:', err)
          }
        }
        
        // Show appropriate message based on status
        if (data.signnow_status === 'completed' || data.status === 'completed') {
          if (data.can_verify) {
            await onUpdate({
              title: 'Document Signed!',
              message: `${docType.toUpperCase()} document has been signed via SignNow. Click "Verify & Complete" to download and store it.`,
              type: 'success'
            })
          } else {
            await onUpdate({
              title: 'Document Signed',
              message: `${docType.toUpperCase()} document has been signed via SignNow.`,
              type: 'success'
            })
          }
        } else if (data.signnow_status === 'pending' || data.status === 'pending') {
          await onUpdate({
            title: 'Document Status',
            message: `${docType.toUpperCase()} document is pending signature. The recipient needs to sign the document.`,
            type: 'info'
          })
        } else {
          await onUpdate({
            title: 'Document Status',
            message: `${docType.toUpperCase()} document status: ${data.signnow_status || data.status || 'unknown'}. Waiting for signature...`,
            type: 'info'
          })
        }
      } else {
        onError(data.message || 'Failed to get document status')
      }
    } catch (err) {
      console.error('Error getting document status:', err)
      onError('Failed to view document status. Please try again.')
    } finally {
      setLoadingUrls(prev => ({ ...prev, [docKey]: false }))
    }
  }

  const handleVerifyAndComplete = async (docType) => {
    setVerifying(prev => ({ ...prev, [docType]: true }))
    
    try {
      const subStageId = docType === 'baa' ? 2.2 : 2.3
      const token = localStorage.getItem('auth_token')
      const response = await fetch(
        `${API_URL}/api/verify-and-complete/${clinicId}/2/${subStageId}`,
        {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to verify and complete document')
      }

      // Update document URLs with signed document
      if (data.signed_url || data.s3_url) {
        setDocumentUrls(prev => ({
          ...prev,
          [docType]: {
            original: data.original_url || prev[docType].original,
            signed: data.signed_url || data.s3_url
          }
        }))
      }

      // Refresh data to get updated stage status (only if user has access)
      if (onRefresh) {
        try {
          await onRefresh()
        } catch (err) {
          // If refresh fails (e.g., no access), log but don't fail the operation
          console.warn('Could not refresh stage data after verification:', err)
        }
      }

      await onUpdate({
        title: 'Document Verified!',
        message: `Signed ${docType.toUpperCase()} document downloaded from SignNow, stored in S3, and marked as completed!`,
        type: 'success'
      })
    } catch (err) {
      console.error('Error verifying document:', err)
      onError(err.message || 'Failed to verify and complete document. Please try again.')
    } finally {
      setVerifying(prev => ({ ...prev, [docType]: false }))
    }
  }

  // Check if documents have been sent (from database)
  const baaSent = baaDocument && (
    baaDocument.signnow_document_id || 
    baaDocument.status === 'sent' || 
    baaDocument.status === 'signed' ||
    baaDocument.status === 'verified' || 
    baaDocument.status === 'completed' ||
    baaDocument.sent_at
  )
  const msaSent = msaDocument && (
    msaDocument.signnow_document_id || 
    msaDocument.status === 'sent' || 
    msaDocument.status === 'signed' ||
    msaDocument.status === 'verified' || 
    msaDocument.status === 'completed' ||
    msaDocument.sent_at
  )
  const baaVerified = baaDocument?.verified || baaDocument?.status === 'verified' || baaDocument?.verified_at
  const msaVerified = msaDocument?.verified || msaDocument?.status === 'verified' || msaDocument?.verified_at
  const bothSent = baaSent && msaSent
  const bothVerified = baaVerified && msaVerified

  // Reset checkboxes if documents are sent (prevent stale state)
  useEffect(() => {
    if (baaSent && selectedDocuments.baa) {
      setSelectedDocuments(prev => ({ ...prev, baa: false }))
    }
    if (msaSent && selectedDocuments.msa) {
      setSelectedDocuments(prev => ({ ...prev, msa: false }))
    }
  }, [baaSent, msaSent, selectedDocuments.baa, selectedDocuments.msa])

  // Debug logging
  useEffect(() => {
    console.log('CombinedDocumentSection - Document Status:', {
      baaDocument: baaDocument ? {
        id: baaDocument.id,
        signnow_document_id: baaDocument.signnow_document_id,
        status: baaDocument.status,
        sent_at: baaDocument.sent_at
      } : null,
      msaDocument: msaDocument ? {
        id: msaDocument.id,
        signnow_document_id: msaDocument.signnow_document_id,
        status: msaDocument.status,
        sent_at: msaDocument.sent_at
      } : null,
      baaSent,
      msaSent
    })
  }, [baaDocument, msaDocument, baaSent, msaSent])

  // State to track SignNow status for each document
  const [signnowStatus, setSignnowStatus] = useState({
    baa: null,
    msa: null
  })

  return (
    <div className="space-y-6">
      {/* Upload and Send via SignNow Section - Only show if documents haven't been sent */}
      {(!baaSent || !msaSent) && (
        <div className="space-y-6">
          {/* Questionnaire Required Message */}
          {!questionnaireSubmitted && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <div>
                  <h4 className="text-sm font-medium text-yellow-900 mb-1">Questionnaire Required</h4>
                  <p className="text-xs text-yellow-800">
                    Please complete the questionnaire (Sub-stage 2.1) before sending BAA or MSA documents. The questionnaire provides required information for document prefilling.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className={`p-4 border rounded-lg ${questionnaireSubmitted ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200 opacity-60'}`}>
            <h4 className="text-sm font-medium text-gray-900 mb-2">Upload and Send Documents via SignNow</h4>
            <p className="text-xs text-gray-600 mb-4">
              Select one or both documents to send. The system automatically creates the documents from SignNow templates, fills clinic information, and sends them for signature.
            </p>
          </div>

          {/* Document Selection Checkboxes - Only show checkboxes for documents that haven't been sent */}
          {(!baaSent || !msaSent) && (
            <div className={`p-4 border rounded-lg space-y-3 ${questionnaireSubmitted ? 'bg-white border-gray-200' : 'bg-gray-50 border-gray-200 opacity-60'}`}>
              <h5 className="text-sm font-semibold text-gray-900 mb-3">Select Documents to Send</h5>
              <div className="space-y-2">
                {/* Only show BAA checkbox if BAA hasn't been sent */}
                {!baaSent && (
                  <label className={`flex items-center space-x-3 ${questionnaireSubmitted ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
                    <input
                      type="checkbox"
                      checked={selectedDocuments.baa}
                      onChange={(e) => {
                        if (questionnaireSubmitted) {
                          setSelectedDocuments(prev => ({
                            ...prev,
                            baa: e.target.checked
                          }))
                        }
                      }}
                      disabled={!questionnaireSubmitted}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    <span className={`text-sm font-medium ${questionnaireSubmitted ? 'text-gray-700' : 'text-gray-400'}`}>HIPAA BAA</span>
                  </label>
                )}
                {/* Only show MSA checkbox if MSA hasn't been sent */}
                {!msaSent && (
                  <label className={`flex items-center space-x-3 ${questionnaireSubmitted ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
                    <input
                      type="checkbox"
                      checked={selectedDocuments.msa}
                      onChange={(e) => {
                        if (questionnaireSubmitted) {
                          setSelectedDocuments(prev => ({
                            ...prev,
                            msa: e.target.checked
                          }))
                        }
                      }}
                      disabled={!questionnaireSubmitted}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    <span className={`text-sm font-medium ${questionnaireSubmitted ? 'text-gray-700' : 'text-gray-400'}`}>MSA</span>
                  </label>
                )}
              </div>
            </div>
          )}

          {/* Shared Recipient Form - Show when any document is selected */}
          {(selectedDocuments.baa || selectedDocuments.msa) && questionnaireSubmitted && (
            <div className="p-4 bg-white border border-gray-200 rounded-lg space-y-4">
              <h5 className="text-sm font-semibold text-gray-900">
                Recipient Information
                {(selectedDocuments.baa && selectedDocuments.msa) && (
                  <span className="text-xs font-normal text-gray-500 ml-2">(Shared for both documents)</span>
                )}
              </h5>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Recipient Email *</label>
                  <input
                    type="email"
                    value={recipientInfo.email}
                    onChange={(e) => setRecipientInfo(prev => ({
                      ...prev,
                      email: e.target.value
                    }))}
                    placeholder={doctorEmail || "doctor@example.com"}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  {doctorEmail && (
                    <p className="text-xs text-gray-500 mt-1">From questionnaire: {doctorEmail}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Recipient Name *</label>
                  <input
                    type="text"
                    value={recipientInfo.name}
                    onChange={(e) => setRecipientInfo(prev => ({
                      ...prev,
                      name: e.target.value
                    }))}
                    placeholder={doctorName || "Dr. John Doe"}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  {doctorName && (
                    <p className="text-xs text-gray-500 mt-1">From questionnaire: {doctorName}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Doctor Title removed from UI - now collected in questionnaire */}


          {/* Send Button */}
          {(selectedDocuments.baa || selectedDocuments.msa) && questionnaireSubmitted && (
            <div className="p-4 bg-white border border-gray-200 rounded-lg">
              <button
                onClick={handleSendSelectedDocuments}
                disabled={
                  (uploading.baa || uploading.msa) ||
                  !recipientInfo.email ||
                  !recipientInfo.name ||
                  !questionnaireSubmitted
                }
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {(uploading.baa || uploading.msa) ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Creating & Sending Documents...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Send Selected Documents for Signature
                  </>
                )}
              </button>
              <p className="text-xs text-gray-500 mt-2 text-center">
                The system will automatically create the selected document(s) from SignNow templates and send them to the recipients for signature.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Documents Status - Only show if at least one document has been sent */}
      {(baaSent || msaSent) && (
        <div className="space-y-4">
          {/* Status message */}
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <p className="text-sm font-medium text-green-900">Documents Sent via SignNow</p>
            </div>
            <p className="text-xs text-green-700">
              {baaSent && msaSent 
                ? 'BAA and MSA documents have been sent via SignNow. Recipients will receive an email from SignNow to sign the documents.'
                : `${baaSent ? 'BAA' : 'MSA'} document has been sent via SignNow. Recipient will receive an email from SignNow to sign the document.`
              }
            </p>
          </div>

          {/* Document Status Cards - Only show for sent documents */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* BAA Status - Only show if BAA has been sent */}
            {baaSent && (
            <div className={`p-4 border rounded-lg ${baaVerified ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}`}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-gray-900">BAA Document</p>
                  <div className="flex gap-2 flex-wrap">
                    {/* View Button */}
                    {(documentUrls.baa.original || documentUrls.baa.signed) ? (
                      <button
                        onClick={async () => {
                          try {
                            const token = localStorage.getItem('auth_token')
                            const docType = documentUrls.baa.signed ? 'signed' : 'original'
                            const response = await fetch(
                              `${API_URL}/api/document-url/${clinicId}/2/2.2?document_type=${docType}`,
                              {
                                headers: {
                                  'Authorization': `Bearer ${token}`
                                }
                              }
                            )
                            const data = await response.json()
                            if (data.url) {
                              window.open(data.url, '_blank', 'noopener,noreferrer')
                            } else {
                              onError('Failed to get document URL')
                            }
                          } catch (err) {
                            onError('Failed to open document')
                          }
                        }}
                        className="px-3 py-1.5 text-xs rounded hover:opacity-90 bg-blue-600 text-white hover:bg-blue-700 font-medium flex items-center gap-1"
                        title={documentUrls.baa.signed ? 'View Signed Document' : 'View Original Document'}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        View
                      </button>
                    ) : (
                      <button
                        onClick={() => handleViewDocument('baa')}
                        disabled={loadingUrls['baa_status']}
                        className="px-3 py-1.5 text-xs rounded hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed bg-blue-600 text-white hover:bg-blue-700 font-medium"
                      >
                        {loadingUrls['baa_status'] ? 'Checking...' : 'View Status'}
                      </button>
                    )}
                    {/* Show Verify & Complete only if not verified */}
                    {baaDocument?.signnow_document_id && !baaVerified && signnowStatus.baa === 'completed' && (
                      <button
                        onClick={() => handleVerifyAndComplete('baa')}
                        disabled={verifying.baa}
                        className="px-3 py-1.5 text-xs rounded hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed bg-green-600 text-white hover:bg-green-700 font-medium"
                      >
                        {verifying.baa ? 'Verifying...' : 'Verify & Complete'}
                  </button>
                )}
                  </div>
              </div>
              {(baaVerified || signnowStatus.baa === 'completed') ? (
                  <p className="text-xs text-green-700 font-medium">✓ Complete</p>
              ) : (
                  <p className="text-xs text-yellow-700 font-medium"> In Progress</p>
              )}
                {baaDocument?.recipient_email && (
                  <p className="text-xs text-gray-500 mt-1">To: {baaDocument.recipient_email}</p>
                )}
                {baaDocument?.sent_at && (
                  <p className="text-xs text-gray-400 mt-1">Sent: {new Date(baaDocument.sent_at).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}</p>
              )}
                {selectedFiles.baa && (
                  <p className="text-xs text-blue-600 mt-1 font-medium">Selected: {selectedFiles.baa.name}</p>
                )}
            </div>
            )}

            {/* MSA Status - Only show if MSA has been sent */}
            {msaSent && (
            <div className={`p-4 border rounded-lg ${msaVerified ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}`}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-gray-900">MSA Document</p>
                  <div className="flex gap-2 flex-wrap">
                    {/* View Button */}
                    {(documentUrls.msa.original || documentUrls.msa.signed) ? (
                      <button
                        onClick={async () => {
                          try {
                            const token = localStorage.getItem('auth_token')
                            const docType = documentUrls.msa.signed ? 'signed' : 'original'
                            const response = await fetch(
                              `${API_URL}/api/document-url/${clinicId}/2/2.3?document_type=${docType}`,
                              {
                                headers: {
                                  'Authorization': `Bearer ${token}`
                                }
                              }
                            )
                            const data = await response.json()
                            if (data.url) {
                              window.open(data.url, '_blank', 'noopener,noreferrer')
                            } else {
                              onError('Failed to get document URL')
                            }
                          } catch (err) {
                            onError('Failed to open document')
                          }
                        }}
                        className="px-3 py-1.5 text-xs rounded hover:opacity-90 bg-blue-600 text-white hover:bg-blue-700 font-medium flex items-center gap-1"
                        title={documentUrls.msa.signed ? 'View Signed Document' : 'View Original Document'}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        View
                      </button>
                    ) : (
                      <button
                        onClick={() => handleViewDocument('msa')}
                        disabled={loadingUrls['msa_status']}
                        className="px-3 py-1.5 text-xs rounded hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed bg-blue-600 text-white hover:bg-blue-700 font-medium"
                      >
                        {loadingUrls['msa_status'] ? 'Checking...' : 'View Status'}
                      </button>
                    )}
                    {/* Show Verify & Complete only if not verified */}
                    {msaDocument?.signnow_document_id && !msaVerified && signnowStatus.msa === 'completed' && (
                      <button
                        onClick={() => handleVerifyAndComplete('msa')}
                        disabled={verifying.msa}
                        className="px-3 py-1.5 text-xs rounded hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed bg-green-600 text-white hover:bg-green-700 font-medium"
                      >
                        {verifying.msa ? 'Verifying...' : 'Verify & Complete'}
                  </button>
                )}
                  </div>
              </div>
              {(msaVerified || signnowStatus.msa === 'completed') ? (
                  <p className="text-xs text-green-700 font-medium">✓ Complete</p>
              ) : (
                  <p className="text-xs text-yellow-700 font-medium"> In Progress</p>
              )}
                {msaDocument?.recipient_email && (
                  <p className="text-xs text-gray-500 mt-1">To: {msaDocument.recipient_email}</p>
                )}
                {msaDocument?.sent_at && (
                  <p className="text-xs text-gray-400 mt-1">Sent: {new Date(msaDocument.sent_at).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}</p>
                  )}
                {selectedFiles.msa && (
                  <p className="text-xs text-blue-600 mt-1 font-medium">Selected: {selectedFiles.msa.name}</p>
                )}
                </div>
              )}
            </div>

          {/* Both Verified */}
          {bothVerified && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <p className="text-sm font-medium text-green-900">All Documents Verified and Completed</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default CombinedDocumentSection

