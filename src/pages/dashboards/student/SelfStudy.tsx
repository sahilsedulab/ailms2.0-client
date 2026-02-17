import React, { useState, useEffect } from 'react';
import {
  uploadNote,
  getMyNotes,
  processOcr,
  updateExtractedText,
  deleteNote,
  downloadExtractedText,
  getFileUrl,
  type StudentNote,
} from '../../../api/selfStudyApi';
import { getAuthToken } from '../../../api/config';
import socketService from '../../../services/socketService';
import AlertModal from '../../../components/AlertModal';
import ConfirmModal from '../../../components/ConfirmModal';

const SelfStudy: React.FC = () => {
  const [notes, setNotes] = useState<StudentNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedNote, setSelectedNote] = useState<StudentNote | null>(null);
  const [extractedText, setExtractedText] = useState('');
  const [processing, setProcessing] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadSubject, setUploadSubject] = useState('');
  const [showComparison, setShowComparison] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  // New features state
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredNotes, setFilteredNotes] = useState<StudentNote[]>([]);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<{[key: string]: boolean}>({});
  
  // Modal states
  const [alertModal, setAlertModal] = useState<{
    isOpen: boolean;
    type: 'success' | 'error' | 'warning' | 'info';
    title?: string;
    message: string;
  }>({
    isOpen: false,
    type: 'info',
    message: ''
  });
  
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    message: '',
    onConfirm: () => {}
  });

  // Fetch notes on mount
  useEffect(() => {
    fetchNotes();
  }, []);

  // Smart text formatting function
  const formatText = (text: string): string => {
    if (!text) return text;
    
    let formatted = text;
    
    // Format headings (lines that are all caps or start with numbers/letters followed by periods)
    formatted = formatted.replace(/^([A-Z\s]{3,}|[0-9]+\.\s*[A-Z][^.]*|[A-Z]\.\s*[A-Z][^.]*)$/gm, '**$1**');
    
    // Format bullet points
    formatted = formatted.replace(/^[-•*]\s+(.+)$/gm, '• $1');
    formatted = formatted.replace(/^([0-9]+)\.\s+(.+)$/gm, '$1. $2');
    
    // Format mathematical expressions (basic)
    formatted = formatted.replace(/([a-z])(\d+)/g, '$1^$2'); // x2 -> x^2
    formatted = formatted.replace(/\b(sin|cos|tan|log|ln)\b/g, '**$1**');
    
    // Format formulas (text between = signs or containing mathematical symbols)
    formatted = formatted.replace(/(.*[=+\-*/^√∑∏∫].*)/g, '`$1`');
    
    return formatted;
  };

  // Search functionality
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredNotes(notes);
    } else {
      const filtered = notes.filter(note => 
        note.originalFilename.toLowerCase().includes(searchQuery.toLowerCase()) ||
        note.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        note.extractedText?.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredNotes(filtered);
    }
  }, [notes, searchQuery]);

  // Camera upload function
  const handleCameraUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*'; // Camera only for images
    input.capture = 'environment'; // Use back camera on mobile
    input.multiple = true; // Allow multiple files
    input.onchange = (e) => {
      const files = Array.from((e.target as HTMLInputElement).files || []);
      if (files.length > 0) {
        processFiles(files);
      }
    };
    input.click();
  };

  // Set up WebSocket listeners for real-time OCR updates
  useEffect(() => {
    const socket = socketService.getSocket();
    
    if (!socket) {
      console.warn('[SelfStudy] Socket not connected, real-time updates disabled');
      return;
    }

    // Listen for OCR completion
    const handleOcrCompleted = (data: { noteId: string; extractedText: string; isProcessed: boolean }) => {
      console.log('[SelfStudy] 🎉 OCR completed event received:', {
        noteId: data.noteId,
        isProcessed: data.isProcessed,
        textLength: data.extractedText?.length,
        currentSelectedNoteId: selectedNote?.id
      });
      
      // Update the note in the list
      setNotes(prevNotes => {
        const updated = prevNotes.map(note => 
          note.id === data.noteId 
            ? { ...note, extractedText: data.extractedText, isProcessed: data.isProcessed }
            : note
        );
        console.log('[SelfStudy] Notes list updated');
        return updated;
      });

      // Update selected note if it's the one that was processed
      setSelectedNote(prevSelected => {
        if (prevSelected?.id === data.noteId) {
          console.log('[SelfStudy] ✅ Updating currently selected note with extracted text');
          
          // Update the extracted text state
          setExtractedText(data.extractedText);
          
          // Stop auto-refresh since we got the update
          setAutoRefresh(false);
          
          return { ...prevSelected, extractedText: data.extractedText, isProcessed: data.isProcessed };
        }
        console.log('[SelfStudy] Selected note is different, not updating viewer');
        return prevSelected;
      });
    };

    // Listen for OCR failure
    const handleOcrFailed = (data: { noteId: string; error: string }) => {
      console.error('[SelfStudy] OCR failed event received:', data);
      
      const errorMessage = `OCR Failed: ${data.error}`;
      
      // Update the note with error message
      setNotes(prevNotes => 
        prevNotes.map(note => 
          note.id === data.noteId 
            ? { ...note, extractedText: errorMessage, isProcessed: false }
            : note
        )
      );

      // Update selected note if it's the one that failed
      setSelectedNote(prevSelected => {
        if (prevSelected?.id === data.noteId) {
          setExtractedText(errorMessage);
          return { ...prevSelected, extractedText: errorMessage, isProcessed: false };
        }
        return prevSelected;
      });

      // Stop auto-refresh
      setAutoRefresh(false);
    };

    socket.on('ocr:completed', handleOcrCompleted);
    socket.on('ocr:failed', handleOcrFailed);

    console.log('[SelfStudy] WebSocket listeners registered for OCR events');

    // Cleanup listeners on unmount
    return () => {
      socket.off('ocr:completed', handleOcrCompleted);
      socket.off('ocr:failed', handleOcrFailed);
      console.log('[SelfStudy] WebSocket listeners removed');
    };
  }, [selectedNote]); // Add selectedNote as dependency to capture current value

  // Auto-refresh when processing
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(async () => {
      // Fetch updated notes
      const response = await getMyNotes();
      if (response.success && response.data) {
        setNotes(response.data);
        
        // If we have a selected note, update it with fresh data
        if (selectedNote) {
          const updatedNote = response.data.find(n => n.id === selectedNote.id);
          if (updatedNote) {
            setSelectedNote(updatedNote);
            setExtractedText(updatedNote.extractedText || '');
            
            // If the note is now processed, stop auto-refresh
            if (updatedNote.isProcessed) {
              setAutoRefresh(false);
            }
          }
        }
        
        // Check if all notes are processed
        const hasUnprocessed = response.data.some(n => !n.isProcessed);
        if (!hasUnprocessed) {
          setAutoRefresh(false);
        }
      }
    }, 3000); // Refresh every 3 seconds

    return () => clearInterval(interval);
  }, [autoRefresh, selectedNote]);

  const fetchNotes = async () => {
    try {
      setLoading(true);
      const response = await getMyNotes();
      if (response.success && response.data) {
        setNotes(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch notes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      processFiles(files);
    }
  };

  const processFiles = (files: File[]) => {
    const validFiles: File[] = [];
    
    for (const file of files) {
      // Check file size (50MB limit)
      if (file.size > 50 * 1024 * 1024) {
        setAlertModal({
          isOpen: true,
          type: 'error',
          title: 'File Too Large',
          message: `File ${file.name} exceeds the 50MB size limit. Please choose a smaller file.`
        });
        continue;
      }

      // Check file type (images only)
      if (!file.type.startsWith('image/')) {
        setAlertModal({
          isOpen: true,
          type: 'error',
          title: 'Invalid File Type',
          message: `File ${file.name} is not supported. Only image files (JPG, PNG, GIF, WebP) are allowed.`
        });
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length > 0) {
      setUploadFiles(validFiles);
      
      // Create preview for first file (images only)
      const firstFile = validFiles[0];
      if (firstFile.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setImagePreview(reader.result as string);
        };
        reader.readAsDataURL(firstFile);
      } else {
        setImagePreview(null);
      }
      
      setShowUploadModal(true);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      processFiles(files);
    }
  };

  const handleUpload = async () => {
    if (uploadFiles.length === 0) return;

    try {
      setUploading(true);
      const uploadPromises = uploadFiles.map(async (file, index) => {
        try {
          setUploadProgress(prev => ({ ...prev, [file.name]: false }));
          
          const response = await uploadNote(file, uploadSubject);
          
          if (response.success && response.data) {
            setUploadProgress(prev => ({ ...prev, [file.name]: true }));
            
            // Auto-select the first uploaded note
            if (index === 0) {
              setSelectedNote(response.data);
              setExtractedText(response.data.extractedText || '');
              setShowComparison(false);
            }
            
            return response.data;
          }
        } catch (error: any) {
          console.error(`Failed to upload ${file.name}:`, error);
          setUploadProgress(prev => ({ ...prev, [file.name]: false }));
          return null;
        }
      });

      await Promise.all(uploadPromises);
      
      // Close modal and reset
      setShowUploadModal(false);
      setUploadFiles([]);
      setUploadSubject('');
      setImagePreview(null);
      setUploadProgress({});
      
      // Refresh notes list
      fetchNotes();
      
      // Start auto-refresh for OCR progress
      setAutoRefresh(true);
      
    } catch (error: any) {
      setAlertModal({
        isOpen: true,
        type: 'error',
        title: 'Upload Failed',
        message: error.message || 'Failed to upload notes. Please try again.'
      });
    } finally {
      setUploading(false);
    }
  };

  const handleProcessOcr = async (noteId: string) => {
    try {
      setProcessing(true);
      const response = await processOcr(noteId);
      if (response.success && response.data) {
        setExtractedText(response.data.extractedText);
        // Update the note in the list
        setNotes(notes.map(n => 
          n.id === noteId 
            ? { ...n, extractedText: response.data!.extractedText, isProcessed: true }
            : n
        ));
      }
    } catch (error: any) {
      setAlertModal({
        isOpen: true,
        type: 'error',
        title: 'OCR Failed',
        message: error.message || 'Failed to extract text from the image. Please try again.'
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleSaveText = async () => {
    if (!selectedNote) return;

    try {
      const response = await updateExtractedText(selectedNote.id, extractedText);
      if (response.success) {
        setEditMode(false);
        // Update the note in the list
        setNotes(notes.map(n => 
          n.id === selectedNote.id 
            ? { ...n, extractedText }
            : n
        ));
        setAlertModal({
          isOpen: true,
          type: 'success',
          title: 'Saved Successfully',
          message: 'Your changes have been saved successfully.'
        });
      }
    } catch (error: any) {
      setAlertModal({
        isOpen: true,
        type: 'error',
        title: 'Save Failed',
        message: error.message || 'Failed to save text. Please try again.'
      });
    }
  };

  const handleDelete = async (noteId: string) => {
    setConfirmModal({
      isOpen: true,
      message: 'Are you sure you want to delete this note? This action cannot be undone.',
      onConfirm: async () => {
        setConfirmModal({ isOpen: false, message: '', onConfirm: () => {} });
        
        try {
          const response = await deleteNote(noteId);
          if (response.success) {
            setNotes(notes.filter(n => n.id !== noteId));
            if (selectedNote?.id === noteId) {
              setSelectedNote(null);
              setExtractedText('');
            }
            setAlertModal({
              isOpen: true,
              type: 'success',
              title: 'Deleted Successfully',
              message: 'Note has been deleted successfully.'
            });
          }
        } catch (error: any) {
          setAlertModal({
            isOpen: true,
            type: 'error',
            title: 'Delete Failed',
            message: error.message || 'Failed to delete note. Please try again.'
          });
        }
      }
    });
  };

  const handleNoteClick = (note: StudentNote) => {
    console.log('[SelfStudy] Note clicked:', { 
      id: note.id, 
      isProcessed: note.isProcessed, 
      hasText: !!note.extractedText,
      textLength: note.extractedText?.length 
    });
    
    setSelectedNote(note);
    setExtractedText(note.extractedText || '');
    setEditMode(false);
    
    // If note is still processing, start auto-refresh
    if (!note.isProcessed) {
      setAutoRefresh(true);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) {
      return (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      );
    }
    return (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
      </svg>
    );
  };

  return (
    <div 
      className="p-6 bg-white dark:bg-gray-900 min-h-screen"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="fixed inset-0 bg-purple-500/20 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 shadow-2xl border-4 border-dashed border-purple-500">
            <svg className="w-24 h-24 mx-auto mb-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <p className="text-2xl font-bold text-gray-900 dark:text-white text-center">
              Drop your images here
            </p>
            <p className="text-gray-500 dark:text-gray-400 text-center mt-2">
              Release to upload multiple images and start OCR
            </p>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              📚 Self Study
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Upload your notes and use AI-powered OCR to extract text from handwritten or scanned documents
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* Camera Upload Button (Mobile) */}
            <button
              onClick={handleCameraUpload}
              className="lg:hidden px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all duration-300 flex items-center gap-2"
              title="Take Photo"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              📷
            </button>
            
            {/* Regular Upload Button */}
            <button
              onClick={() => setShowUploadModal(true)}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-xl hover:shadow-lg transition-all duration-300 flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Upload Note
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Search notes by filename, subject, or content..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
              >
                <svg className="h-5 w-5 text-gray-400 hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
          {searchQuery && (
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Found {filteredNotes.length} note{filteredNotes.length !== 1 ? 's' : ''} matching "{searchQuery}"
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Notes List - 20% */}
          <div 
            className="lg:col-span-1 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4"
          >
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              My Notes ({filteredNotes.length}{searchQuery ? ` of ${notes.length}` : ''})
            </h2>
            
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
              </div>
            ) : filteredNotes.length === 0 ? (
              <div className="text-center py-8">
                <svg className="w-16 h-16 mx-auto mb-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-gray-500 dark:text-gray-400">
                  {searchQuery ? 'No notes found' : 'No notes yet'}
                </p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                  {searchQuery ? 'Try a different search term' : 'Upload your first note to get started'}
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[calc(100vh-300px)] overflow-y-auto">
                {filteredNotes.map((note) => (
                  <div
                    key={note.id}
                    onClick={() => handleNoteClick(note)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all duration-200 ${
                      selectedNote?.id === note.id
                        ? 'bg-purple-50 dark:bg-purple-900/20 border-purple-500'
                        : 'bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600 hover:border-purple-400'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="text-purple-600 dark:text-purple-400 mt-1">
                        {getFileIcon(note.mimeType)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {note.originalFilename}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {formatFileSize(note.fileSize)}
                        </p>
                        {note.subject && (
                          <span className="inline-block mt-1 px-2 py-0.5 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded">
                            {note.subject}
                          </span>
                        )}
                        {note.isProcessed ? (
                          <span className="inline-block mt-1 ml-1 px-2 py-0.5 text-xs bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded">
                            ✓ Processed
                          </span>
                        ) : (
                          <span className="inline-block mt-1 ml-1 px-2 py-0.5 text-xs bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400 rounded animate-pulse">
                            ⏳ Processing...
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Note Viewer - 80% */}
          <div 
            className="lg:col-span-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
          >
            {!selectedNote ? (
              <div className="flex items-center justify-center h-full text-gray-400 dark:text-gray-500">
                <div className="text-center">
                  <svg className="w-20 h-20 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p>Select a note to view</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Note Header */}
                <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-700">
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                      {selectedNote.originalFilename}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      Uploaded {new Date(selectedNote.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(selectedNote.id)}
                    className="px-4 py-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  >
                    Delete
                  </button>
                </div>

                {/* OCR Actions */}
                {!selectedNote.isProcessed ? (
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                      <div>
                        <p className="text-sm font-medium text-blue-800 dark:text-blue-300">
                          Processing OCR...
                        </p>
                        <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                          Extracting text from your image. This may take a few moments.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : selectedNote.extractedText?.startsWith('OCR Failed:') ? (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                    <p className="text-sm font-medium text-red-800 dark:text-red-300 mb-2">
                      ❌ OCR Processing Failed
                    </p>
                    <p className="text-xs text-red-600 dark:text-red-400">
                      {selectedNote.extractedText}
                    </p>
                    <button
                      onClick={() => handleProcessOcr(selectedNote.id)}
                      disabled={processing}
                      className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 text-sm"
                    >
                      Retry OCR
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {!editMode ? (
                        <>
                          <button
                            onClick={() => setShowComparison(!showComparison)}
                            className="px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors flex items-center gap-2"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
                            </svg>
                            {showComparison ? 'Hide' : 'Compare'} Original
                          </button>
                          <button
                            onClick={() => setEditMode(true)}
                            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            Edit
                          </button>
                          <button
                            onClick={() => downloadExtractedText(extractedText, selectedNote.originalFilename)}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            Download TXT
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={handleSaveText}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => {
                              setEditMode(false);
                              setExtractedText(selectedNote.extractedText || '');
                            }}
                            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>

                    {/* Comparison View or Text Only */}
                    {showComparison ? (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Original File */}
                        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            Original File:
                          </h4>
                          <div className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
                            <img
                              src={getFileUrl(selectedNote.id)}
                              alt={selectedNote.originalFilename}
                              className="w-full h-auto max-h-[70vh] object-contain"
                              onError={(e) => {
                                // If image fails to load, try with auth header via fetch
                                const img = e.target as HTMLImageElement;
                                fetch(getFileUrl(selectedNote.id), {
                                  headers: {
                                    'Authorization': `Bearer ${getAuthToken()}`,
                                  },
                                })
                                  .then(res => res.blob())
                                  .then(blob => {
                                    img.src = URL.createObjectURL(blob);
                                  })
                                  .catch(err => console.error('Failed to load image:', err));
                              }}
                            />
                          </div>
                        </div>

                        {/* Extracted Text */}
                        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            Extracted Text:
                          </h4>
                          {editMode ? (
                            <textarea
                              value={extractedText}
                              onChange={(e) => setExtractedText(e.target.value)}
                              className="w-full h-[70vh] p-4 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none font-mono text-sm leading-relaxed"
                              placeholder="Extracted text will appear here..."
                            />
                          ) : (
                            <div className="w-full h-[70vh] p-4 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white overflow-y-auto whitespace-pre-wrap font-mono text-sm leading-relaxed">
                              <div 
                                dangerouslySetInnerHTML={{ 
                                  __html: formatText(extractedText || 'No text extracted yet')
                                    .replace(/\*\*(.*?)\*\*/g, '<strong class="text-purple-600 dark:text-purple-400">$1</strong>')
                                    .replace(/`(.*?)`/g, '<code class="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 px-1 rounded">$1</code>')
                                    .replace(/•/g, '<span class="text-blue-600 dark:text-blue-400">•</span>')
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      /* Text Only View - Full Width */
                      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                        <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          Extracted Text:
                        </h4>
                        {editMode ? (
                          <textarea
                            value={extractedText}
                            onChange={(e) => setExtractedText(e.target.value)}
                            className="w-full h-[calc(100vh-350px)] min-h-[500px] p-4 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none font-mono text-sm leading-relaxed"
                            placeholder="Extracted text will appear here..."
                          />
                        ) : (
                          <div className="w-full h-[calc(100vh-350px)] min-h-[500px] p-4 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white overflow-y-auto whitespace-pre-wrap font-mono text-sm leading-relaxed">
                            <div 
                              dangerouslySetInnerHTML={{ 
                                __html: formatText(extractedText || 'No text extracted yet')
                                  .replace(/\*\*(.*?)\*\*/g, '<strong class="text-purple-600 dark:text-purple-400">$1</strong>')
                                  .replace(/`(.*?)`/g, '<code class="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 px-1 rounded">$1</code>')
                                  .replace(/•/g, '<span class="text-blue-600 dark:text-blue-400">•</span>')
                              }}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Upload {uploadFiles.length > 1 ? `${uploadFiles.length} Notes` : 'Note'}
            </h3>
            
            <div className="space-y-4">
              {/* Multiple Files Preview */}
              {uploadFiles.length > 1 ? (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Selected Files ({uploadFiles.length}):
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-48 overflow-y-auto">
                    {uploadFiles.map((file, index) => (
                      <div key={index} className="relative">
                        <div className="aspect-square bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 truncate">
                          {file.name}
                        </p>
                        <button
                          onClick={() => {
                            const newFiles = uploadFiles.filter((_, i) => i !== index);
                            setUploadFiles(newFiles);
                            if (newFiles.length === 0) {
                              setShowUploadModal(false);
                              setImagePreview(null);
                            }
                          }}
                          className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 text-xs"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                /* Single Image Preview */
                imagePreview && (
                  <div className="relative">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-48 object-contain bg-gray-100 dark:bg-gray-700 rounded-lg"
                    />
                    <button
                      onClick={() => {
                        setUploadFiles([]);
                        setImagePreview(null);
                        setShowUploadModal(false);
                      }}
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                )
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Select Files (Max 50MB each)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileSelect}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Supported: Images (JPG, PNG, GIF, WebP). You can select multiple files.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Subject (Optional)
                </label>
                <input
                  type="text"
                  value={uploadSubject}
                  onChange={(e) => setUploadSubject(e.target.value)}
                  placeholder="e.g., Mathematics, Physics"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  This subject will be applied to all uploaded files.
                </p>
              </div>

              {/* Upload Progress */}
              {uploading && Object.keys(uploadProgress).length > 0 && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                  <h4 className="text-sm font-medium text-blue-800 dark:text-blue-300 mb-2">
                    Upload Progress:
                  </h4>
                  <div className="space-y-1">
                    {Object.entries(uploadProgress).map(([fileName, completed]) => (
                      <div key={fileName} className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full flex items-center justify-center ${completed ? 'bg-green-500' : 'bg-yellow-500'}`}>
                          {completed ? (
                            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          ) : (
                            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                          )}
                        </div>
                        <span className="text-xs text-blue-700 dark:text-blue-300 truncate">
                          {fileName} {completed ? '✓' : '⏳'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleUpload}
                  disabled={uploadFiles.length === 0 || uploading}
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {uploading ? `Uploading ${uploadFiles.length} file${uploadFiles.length > 1 ? 's' : ''}...` : `Upload ${uploadFiles.length} file${uploadFiles.length > 1 ? 's' : ''}`}
                </button>
                <button
                  onClick={() => {
                    setShowUploadModal(false);
                    setUploadFiles([]);
                    setUploadSubject('');
                    setImagePreview(null);
                    setUploadProgress({});
                  }}
                  disabled={uploading}
                  className="flex-1 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Alert Modal */}
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        type={alertModal.type}
        title={alertModal.title}
        message={alertModal.message}
      />
      
      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal({ isOpen: false, message: '', onConfirm: () => {} })}
        message={confirmModal.message}
        type="danger"
        confirmText="Delete"
        cancelText="Cancel"
      />
    </div>
  );
};

export default SelfStudy;
