import React, { useState } from 'react'
import { apiRequest } from '../utils/api'

const DocumentUploadSection = ({ clinicId, stageId, subStageId, documentType, document, onUploadComplete, onError }) => {
  const [uploading, setUploading] = useState(false)
  const [sendingEmail, setSendingEmail] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [selectedSignedFile, setSelectedSignedFile] = useState(null)

  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (!file.name.endsWith('.pdf')) {
        onError('Only PDF files are allowed')
        return
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        onError('File size must be less than 10MB')
        return
      }
      setSelectedFile(file)
    }
  }

  const handleUploadAndSend = async (sendEmail = true) => {
    if (!selectedFile) {
      onError('Please select a file first')
      return
    }

    setUploading(true)
    setSendingEmail(sendEmail)

    try {
      const formData = new FormData()
      formData.append('clinic_id', clinicId)
      formData.append('stage_id', stageId)
      formData.append('sub_stage_id', subStageId)
      formData.append('document_type', documentType)
      formData.append('file', selectedFile)
      formData.append('send_email', sendEmail)

      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
      const response = await fetch(`${API_URL}/api/upload-and-send-document`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to upload document')
      }

      setSelectedFile(null)
      // Reset file input
      const fileInput = document.querySelector(`input[type="file"][data-doc-type="${documentType}"]`)
      if (fileInput) fileInput.value = ''

      await onUploadComplete()

      // Return success info for parent to show modal
      const emailStatus = data.email_sent
        ? `Email sent successfully to clinic`
        : data.email_error
        ? `Document uploaded but email failed: ${data.email_error}`
        : 'Document uploaded (email not sent - doctor email not found)'

      return {
        success: true,
        message: `Document uploaded successfully!\n\n${emailStatus}`,
        emailSent: data.email_sent
      }
    } catch (err) {
      onError(err.message || 'Failed to upload document')
      return { success: false }
    } finally {
      setUploading(false)
      setSendingEmail(false)
    }
  }

  const isCompleted = document?.verified || document?.status === 'verified'
  const hasOriginal = document?.original_url
  const hasSigned = document?.signed_url

  return (
    <div className="space-y-4">
      {/* Completed Status */}
      {isCompleted && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <p className="text-sm font-medium text-green-900">✅ Document Verified and Completed</p>
          </div>
        </div>
      )}

      {/* Document Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Original Document */}
        <div className={`p-4 border rounded-lg ${hasOriginal ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200'}`}>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-900">Original Document</p>
            {hasOriginal && (
              <a
                href={document.original_url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                View
              </a>
            )}
          </div>
          {hasOriginal ? (
            <p className="text-xs text-gray-600">
              Uploaded {document.uploaded_at ? new Date(document.uploaded_at).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : 'N/A'}
            </p>
          ) : (
            <p className="text-xs text-gray-500">Not uploaded</p>
          )}
        </div>

        {/* Signed Document */}
        <div className={`p-4 border rounded-lg ${hasSigned ? (document.verified ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200') : 'bg-gray-50 border-gray-200'}`}>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-900">Signed Document</p>
            {hasSigned && (
              <a
                href={document.signed_url}
                target="_blank"
                rel="noopener noreferrer"
                className={`px-2 py-1 text-xs rounded hover:opacity-90 ${document.verified ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-yellow-600 text-white hover:bg-yellow-700'}`}
              >
                View
              </a>
            )}
          </div>
          {hasSigned ? (
            <p className="text-xs text-gray-600">
              {document.verified_at 
                ? `Verified ${new Date(document.verified_at).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}`
                : document.signed_uploaded_at 
                ? `Uploaded ${new Date(document.signed_uploaded_at).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}`
                : 'Uploaded'}
            </p>
          ) : (
            <p className="text-xs text-gray-500">Not uploaded</p>
          )}
        </div>
      </div>

      {/* Upload Sections - Combined */}
      {!isCompleted && (
        <div className="space-y-4 pt-4 border-t border-gray-200">
          {/* Upload Original Document */}
          {!hasOriginal && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700">
                1. Upload Original {documentType.toUpperCase()} Document
              </label>
              <input
                type="file"
                accept=".pdf"
                onChange={handleFileSelect}
                data-doc-type={documentType}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              {selectedFile && (
                <button
                  onClick={async () => {
                    const result = await handleUploadAndSend(true)
                    if (result?.success) {
                      await onUploadComplete(result)
                    }
                  }}
                  disabled={uploading}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {sendingEmail ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Uploading & Sending...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      Upload & Send via Email
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {/* Upload Signed Document */}
          {hasOriginal && !hasSigned && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700">
                2. Upload Signed {documentType.toUpperCase()} Document (from DocuSign)
              </label>
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => {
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
                    setSelectedSignedFile(file)
                  }
                }}
                data-doc-type={`${documentType}-signed`}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
              />
              {selectedSignedFile && (
                <button
                  onClick={async () => {
                    if (!selectedSignedFile) {
                      onError('Please select a file first')
                      return
                    }

                    setUploading(true)

                    try {
                      const formData = new FormData()
                      formData.append('clinic_id', clinicId)
                      formData.append('stage_id', stageId)
                      formData.append('sub_stage_id', subStageId)
                      formData.append('document_type', documentType)
                      formData.append('file', selectedSignedFile)

                      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
                      const response = await fetch(`${API_URL}/api/upload-signed-document-by-admin`, {
                        method: 'POST',
                        headers: {
                          'Authorization': `Bearer ${localStorage.getItem('token')}`
                        },
                        body: formData
                      })

                      const data = await response.json()

                      if (!response.ok) {
                        throw new Error(data.detail || 'Failed to upload signed document')
                      }

                      setSelectedSignedFile(null)
                      const fileInput = document.querySelector(`input[type="file"][data-doc-type="${documentType}-signed"]`)
                      if (fileInput) fileInput.value = ''

                      await onUploadComplete({
                        success: true,
                        message: `Signed document uploaded and verified successfully!\n\nStatus updated to: Completed`,
                        verified: true
                      })
                    } catch (err) {
                      onError(err.message || 'Failed to upload signed document')
                    } finally {
                      setUploading(false)
                    }
                  }}
                  disabled={uploading || !selectedSignedFile}
                  className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Uploading & Verifying...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Upload & Verify
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default DocumentUploadSection

