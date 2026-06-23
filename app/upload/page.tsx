"use client"

import type React from "react"

import { useState, useCallback, useEffect } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Upload, ArrowLeft, CheckCircle, AlertCircle, FileVideo, X, RotateCcw, Clock3 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/use-auth"
import { AuthModal } from "@/components/auth-modal"

export default function UploadPage() {
  const router = useRouter()
  const { isLoggedIn } = useAuth()
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "processing" | "complete" | "error">("idle")
  const [videoPreview, setVideoPreview] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [analysisRequestId, setAnalysisRequestId] = useState<string | null>(null)

  useEffect(() => {
    if (!isLoggedIn) {
      setShowAuthModal(true)
    }
  }, [isLoggedIn])

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }, [])

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0])
    }
  }

  const handleFile = (file: File) => {
    if (!file.type.startsWith("video/")) {
      setUploadStatus("error")
      setErrorMessage("Please upload a valid video file.")
      return
    }

    if (file.size > 100 * 1024 * 1024) {
      setUploadStatus("error")
      setErrorMessage("Please keep the video under 100MB.")
      return
    }

    setUploadedFile(file)
    setVideoPreview(URL.createObjectURL(file))
    setUploadStatus("idle")
    setUploadProgress(0)
    setErrorMessage(null)
    setAnalysisRequestId(null)
  }

  const startUpload = async () => {
    if (!uploadedFile) return

    setUploadStatus("uploading")
    setUploadProgress(0)

    try {
      const uploadInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 100) {
            clearInterval(uploadInterval)
            setUploadStatus("idle")
            return 100
          }
          return prev + Math.random() * 15
        })
      }, 200)

      await new Promise((resolve) => setTimeout(resolve, 2000))
    } catch (error) {
      console.error("Upload error:", error)
      setUploadStatus("error")
      setUploadProgress(0)
      setErrorMessage("Upload failed. Please try again.")
    }
  }

  const pollForCompletedAnalysis = useCallback(
    (requestId: string, fallbackVideoName: string) => {
      let pollCount = 0
      const maxPolls = 60

      const pollInterval = setInterval(async () => {
        pollCount++

        try {
          const pollResponse = await fetch("/api/check-analysis-status", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              requestId,
              videoFileName: fallbackVideoName,
            }),
          })

          const pollResult = await pollResponse.json()

          if (pollResult.success && pollResult.completed && pollResult.data) {
            clearInterval(pollInterval)
            localStorage.setItem("videoAnalysisResult", JSON.stringify(pollResult.data))
            setUploadProgress(100)
            setUploadStatus("complete")
            setErrorMessage(null)

            setTimeout(() => {
              router.push("/dashboard")
            }, 2000)
            return
          }

          if (pollResult.failed) {
            clearInterval(pollInterval)
            setUploadStatus("error")
            setUploadProgress(0)
            setErrorMessage(pollResult.message || "Analysis failed before completion.")
            return
          }

          if (pollCount >= maxPolls) {
            clearInterval(pollInterval)
            setErrorMessage(
              "This analysis is still running or waiting on the backend. Your request is tracked, so you can revisit the dashboard and check again later.",
            )
          }
        } catch (pollError) {
          console.error("[Polling] Error checking status:", pollError)
        }
      }, 5000)
    },
    [router],
  )

  const startAnalysis = async () => {
    if (!uploadedFile) return

    setUploadStatus("processing")
    setUploadProgress(0)
    setErrorMessage(null)

    const requestId = crypto.randomUUID()
    setAnalysisRequestId(requestId)

    const formData = new FormData()
    formData.append("file", uploadedFile)
    formData.append("requestId", requestId)

    let progressInterval: NodeJS.Timeout | null = null

    try {
      progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 95) return 95
          return prev + Math.random() * 3
        })
      }, 500)

      const controller = new AbortController()
      const timeoutId = setTimeout(() => {
        controller.abort()
      }, 7200000)

      let response: Response
      try {
        response = await fetch("/api/analyze-video", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        })
        clearTimeout(timeoutId)
      } catch (fetchError) {
        clearTimeout(timeoutId)

        if (fetchError instanceof Error && fetchError.name === "AbortError") {
          throw new Error("Tracked analysis is still running. Checking for completion now.")
        }

        if (fetchError instanceof Error && (fetchError.message.includes("Failed to fetch") || fetchError.message.includes("network"))) {
          throw new Error("Connection dropped while analysis was running. Checking whether the tracked request completes.")
        }

        throw fetchError
      }

      const result = await response.json()

      if (!response.ok) {
        if (response.status === 401) {
          router.push("/auth/login?callbackUrl=/upload")
          return
        }

        if (response.status === 504) {
          throw new Error(result.error || "Analysis is still running. Checking tracked request status now.")
        }

        if (response.status === 503) {
          throw new Error(`${result.error || "Analysis service is unavailable."} Please start the Python backend on port 8000.`)
        }

        throw new Error(result.error || result.detail || "Analysis failed. Please try again.")
      }

      if (!result.data) {
        throw new Error("No analysis data was returned from the server.")
      }

      if (progressInterval) {
        clearInterval(progressInterval)
      }

      localStorage.setItem("videoAnalysisResult", JSON.stringify(result.data))
      setUploadProgress(100)
      setUploadStatus("complete")

      setTimeout(() => {
        fetch("/api/auth/session")
          .then((res) => res.json())
          .then((session) => {
            if (session?.user) {
              router.push("/dashboard")
            } else {
              router.push("/auth/login?callbackUrl=/dashboard")
            }
          })
          .catch(() => {
            router.push("/auth/login?callbackUrl=/dashboard")
          })
      }, 2000)
    } catch (error) {
      console.error("Analysis error:", error)

      if (progressInterval) {
        clearInterval(progressInterval)
      }

      if (
        error instanceof Error &&
        (error.message.includes("Tracked analysis") ||
          error.message.includes("Checking for completion") ||
          error.message.includes("Connection dropped") ||
          error.message.includes("still running"))
      ) {
        setUploadStatus("processing")
        setUploadProgress(95)
        setErrorMessage("Analysis is taking longer than usual. This request is tracked, and the app is checking for completion.")
        pollForCompletedAnalysis(requestId, uploadedFile.name)
        return
      }

      setUploadStatus("error")
      setUploadProgress(0)
      setErrorMessage(error instanceof Error ? error.message : "Analysis failed. Please try again.")
    }
  }

  const resetUpload = () => {
    setUploadedFile(null)
    setUploadProgress(0)
    setUploadStatus("idle")
    setErrorMessage(null)
    setAnalysisRequestId(null)
    if (videoPreview) {
      URL.revokeObjectURL(videoPreview)
      setVideoPreview(null)
    }
  }

  const getStatusMessage = () => {
    if (errorMessage) {
      return errorMessage
    }

    switch (uploadStatus) {
      case "uploading":
        return "Uploading your video..."
      case "processing":
        return "AI is analyzing your interview gestures. This gesture-first pipeline can take several minutes for long videos, and tracked requests can continue syncing results if the live response is interrupted."
      case "complete":
        return "Analysis complete! Redirecting to your dashboard..."
      case "error":
        return "Analysis failed. Please try again."
      default:
        return ""
    }
  }

  const getStatusIcon = () => {
    switch (uploadStatus) {
      case "complete":
        return <CheckCircle className="w-5 h-5 text-green-400" />
      case "error":
        return <AlertCircle className="w-5 h-5 text-red-400" />
      default:
        return null
    }
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-gray-800 text-white flex items-center justify-center p-6">
        <Card className="bg-gray-900/50 border-gray-700/50 backdrop-blur-sm max-w-md w-full">
          <CardHeader className="text-center">
            <CardTitle className="text-white">Authentication Required</CardTitle>
            <CardDescription className="text-gray-400">
              Please sign in to upload and analyze your interview videos.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={() => setShowAuthModal(true)}
              className="w-full bg-gradient-to-r from-gray-700 to-gray-900 hover:from-gray-600 hover:to-gray-800"
            >
              Sign In
            </Button>
            <Link href="/">
              <Button variant="outline" className="w-full border-gray-600 text-white hover:bg-gray-800/50 bg-transparent">
                Back to Home
              </Button>
            </Link>
          </CardContent>
        </Card>
        <AuthModal open={showAuthModal} onOpenChange={setShowAuthModal} />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-gray-800 text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-gray-900/30 via-transparent to-gray-800/30 animate-gradient opacity-50"></div>
      <div className="absolute top-20 left-10 w-32 h-32 bg-gray-700/10 rounded-full blur-xl animate-pulse"></div>
      <div className="absolute bottom-20 right-10 w-48 h-48 bg-gray-600/10 rounded-full blur-xl animate-pulse delay-1000"></div>

      <nav className="p-6 border-b border-gray-800/50 backdrop-blur-sm relative z-10">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 border border-gray-700/50 hover:border-gray-600">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <div className="text-2xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              Upload Interview Video
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto p-6 relative z-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
            Upload Your Interview Video
          </h1>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            Upload a 30-60 second interview answer to receive gesture-focused feedback with clearer progress tracking for longer analyses.
          </p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mb-8">
          <Card className="bg-gray-900/50 border-gray-700/50 backdrop-blur-sm shadow-2xl">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Video Upload
              </CardTitle>
              <CardDescription className="text-gray-400">
                Supported formats: MP4, MOV, AVI. Maximum size: 100MB. Stable production output: gesture analysis.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!uploadedFile ? (
                <div
                  className={`border-2 border-dashed rounded-lg p-12 text-center transition-all duration-300 cursor-pointer ${
                    dragActive ? "border-gray-400 bg-gray-800/50" : "border-gray-600 hover:border-gray-500 hover:bg-gray-800/30"
                  }`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById("file-input")?.click()}
                >
                  <Upload className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-xl font-semibold text-white mb-2">
                    {dragActive ? "Drop your video here" : "Upload your interview video"}
                  </h3>
                  <p className="text-gray-400 mb-4">Drag and drop your video file here, or click to browse.</p>
                  <Button variant="outline" className="border-gray-600 text-white hover:bg-gray-800/50 bg-transparent">
                    Choose File
                  </Button>
                  <input id="file-input" type="file" accept="video/*" onChange={handleFileInput} className="hidden" />
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center gap-4 p-4 bg-gray-800/30 rounded-lg">
                    <FileVideo className="w-8 h-8 text-gray-400" />
                    <div className="flex-1">
                      <div className="text-white font-medium">{uploadedFile.name}</div>
                      <div className="text-sm text-gray-400">{(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB</div>
                      {analysisRequestId && (
                        <div className="text-xs text-gray-500 mt-1">Tracked request ID: {analysisRequestId}</div>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={resetUpload}
                      className="text-gray-400 hover:text-white"
                      disabled={uploadStatus === "uploading" || uploadStatus === "processing"}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>

                  {videoPreview && (
                    <div className="relative">
                      <video src={videoPreview} controls className="w-full max-h-64 rounded-lg bg-black" preload="metadata">
                        Your browser does not support the video tag.
                      </video>
                    </div>
                  )}

                  {(uploadStatus === "uploading" || uploadStatus === "processing") && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-white font-medium">{getStatusMessage()}</span>
                        <span className="text-gray-400">{Math.round(uploadProgress)}%</span>
                      </div>
                      <Progress value={uploadProgress} className="h-2" />
                    </div>
                  )}

                  {(uploadStatus === "complete" || uploadStatus === "error" || errorMessage) && (
                    <div
                      className={`flex items-start gap-2 p-4 rounded-lg ${
                        uploadStatus === "error"
                          ? "bg-red-900/30 border border-red-800/50"
                          : errorMessage
                            ? "bg-yellow-900/30 border border-yellow-800/50"
                            : "bg-gray-800/30"
                      }`}
                    >
                      {getStatusIcon() || <Clock3 className="w-5 h-5 text-yellow-300 mt-0.5" />}
                      <span
                        className={`text-sm ${
                          uploadStatus === "error" ? "text-red-300" : errorMessage ? "text-yellow-300" : "text-white"
                        }`}
                      >
                        {getStatusMessage()}
                      </span>
                    </div>
                  )}

                  {uploadStatus === "idle" && uploadProgress === 0 && (
                    <div className="flex gap-4">
                      <Button onClick={startUpload} className="flex-1 bg-gradient-to-r from-blue-600 to-blue-800 hover:from-blue-500 hover:to-blue-700">
                        Upload Video
                      </Button>
                      <Button variant="outline" onClick={resetUpload} className="border-gray-600 text-white hover:bg-gray-800/50 bg-transparent">
                        <RotateCcw className="w-4 h-4 mr-2" />
                        Reset
                      </Button>
                    </div>
                  )}

                  {uploadStatus === "idle" && uploadProgress === 100 && (
                    <div className="flex gap-4">
                      <Button onClick={startAnalysis} className="flex-1 bg-gradient-to-r from-green-600 to-green-800 hover:from-green-500 hover:to-green-700">
                        Analyze Gesture Performance
                      </Button>
                      <Button variant="outline" onClick={resetUpload} className="border-gray-600 text-white hover:bg-gray-800/50 bg-transparent">
                        <RotateCcw className="w-4 h-4 mr-2" />
                        Reset
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="bg-gray-900/50 border-gray-700/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white">Tips for Best Results</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h4 className="text-white font-medium">Video Quality</h4>
                  <ul className="space-y-2 text-gray-300 text-sm">
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 flex-shrink-0" />
                      Ensure good lighting on your upper body and hands.
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 flex-shrink-0" />
                      Position the camera at eye level with your table area visible.
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 flex-shrink-0" />
                      Use a stable surface or tripod to reduce motion blur.
                    </li>
                  </ul>
                </div>
                <div className="space-y-3">
                  <h4 className="text-white font-medium">Current Analysis Scope</h4>
                  <ul className="space-y-2 text-gray-300 text-sm">
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 flex-shrink-0" />
                      The stable pipeline scores gesture and hand-visibility behaviors.
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 flex-shrink-0" />
                      Facial and voice analysis are not part of the primary production flow right now.
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 flex-shrink-0" />
                      If a long request loses its live response, the tracked request ID helps recover results later.
                    </li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <AuthModal open={showAuthModal} onOpenChange={setShowAuthModal} />
    </div>
  )
}
