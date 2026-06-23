import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/db"

const UNIFIED_API_URL = process.env.UNIFIED_API_URL || "http://localhost:8001"

export const maxDuration = 3600
export const dynamic = "force-dynamic"
export const runtime = "nodejs"

type StoredAnalysis = {
  requestId: string
  videoName: string
  handsOnTable: number | null
  hiddenHands: number | null
  gestureOnTable: number | null
  selfTouch: number | null
  smileScore: number | null
  finalScore: number | null
  gestureFrames: number | null
  facialFrames: number | null
  processingTime: number | null
  gestureSuccess: boolean
  facialSuccess: boolean
}

function buildFrontendResult(result: any, fileName: string, requestId: string) {
  return {
    request_id: requestId,
    video_name: result.video_name || fileName,
    analysis_capabilities: {
      gesture: true,
      facial: Boolean(result.smile_analysis?.success),
      voice: false,
      primaryMode: "gesture",
      note:
        result.smile_analysis?.success
          ? "Gesture analysis completed. Supplemental facial analysis is available for this run."
          : "Gesture analysis is the stable production path. Facial and voice analysis are not part of the primary pipeline right now.",
    },
    gesture_analysis: result.gesture_analysis?.success
      ? {
          success: true,
          gesture_scores: result.gesture_analysis.scores || {},
          gesture_rates: {},
          frame_count: result.gesture_analysis.frames_processed || 0,
          overall_score: result.gesture_analysis.overall_score || null,
          message: "Gesture analysis completed successfully",
          scores: result.gesture_analysis.scores || {},
          frames_processed: result.gesture_analysis.frames_processed || 0,
          total_predictions: result.gesture_analysis.total_predictions || 0,
        }
      : null,
    facial_analysis: result.smile_analysis?.success
      ? {
          success: true,
          smile_score: result.smile_analysis.smile_score || 0,
          processing_time: result.total_processing_time_seconds || 0,
          video_name: result.smile_analysis.video_name || fileName,
          interpretation: result.smile_analysis.interpretation || "Unknown",
          frames_processed: result.smile_analysis.frames_processed || 0,
          video_duration_seconds: result.smile_analysis.video_duration_seconds || 0,
        }
      : null,
    smile_analysis: result.smile_analysis?.success
      ? {
          success: true,
          smile_score: result.smile_analysis.smile_score || 0,
          interpretation: result.smile_analysis.interpretation || "Unknown",
          frames_processed: result.smile_analysis.frames_processed || 0,
          video_duration_seconds: result.smile_analysis.video_duration_seconds || 0,
          processing_time_seconds: result.total_processing_time_seconds || 0,
        }
      : null,
    total_processing_time_seconds: result.total_processing_time_seconds || 0,
  }
}

function buildResultFromStoredAnalysis(analysis: StoredAnalysis) {
  return {
    request_id: analysis.requestId,
    video_name: analysis.videoName,
    analysis_capabilities: {
      gesture: analysis.gestureSuccess,
      facial: analysis.facialSuccess && analysis.smileScore !== null,
      voice: false,
      primaryMode: "gesture",
      note:
        analysis.facialSuccess && analysis.smileScore !== null
          ? "Stored results include gesture analysis with supplemental facial scoring."
          : "Stored results reflect the stable gesture-analysis path.",
    },
    gesture_analysis: analysis.gestureSuccess
      ? {
          success: true,
          gesture_scores: {
            hands_on_table: analysis.handsOnTable,
            hidden_hands: analysis.hiddenHands,
            gestures_on_table: analysis.gestureOnTable,
            self_touch: analysis.selfTouch,
          },
          gesture_rates: {},
          frame_count: analysis.gestureFrames || 0,
          overall_score: analysis.finalScore,
          message: "Gesture analysis completed successfully",
          scores: {
            hands_on_table: analysis.handsOnTable,
            hidden_hands: analysis.hiddenHands,
            gestures_on_table: analysis.gestureOnTable,
            self_touch: analysis.selfTouch,
          },
          frames_processed: analysis.gestureFrames || 0,
          total_predictions: 0,
        }
      : null,
    facial_analysis:
      analysis.facialSuccess && analysis.smileScore !== null
        ? {
            success: true,
            smile_score: analysis.smileScore,
            processing_time: analysis.processingTime || 0,
            video_name: analysis.videoName,
            interpretation: "Unknown",
            frames_processed: analysis.facialFrames || 0,
            video_duration_seconds: 0,
          }
        : null,
    smile_analysis:
      analysis.facialSuccess && analysis.smileScore !== null
        ? {
            success: true,
            smile_score: analysis.smileScore,
            interpretation: "Unknown",
            frames_processed: analysis.facialFrames || 0,
            video_duration_seconds: 0,
            processing_time_seconds: analysis.processingTime || 0,
          }
        : null,
    total_processing_time_seconds: analysis.processingTime || 0,
  }
}

export async function POST(request: NextRequest) {
  const startTime = Date.now()
  const analysisHistory = prisma.analysis_history as any
  let sessionUserId = ""
  let parsedRequestId = ""

  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Authentication required. Please sign in again." }, { status: 401 })
    }
    sessionUserId = session.user.id

    const formData = await request.formData()
    const file = formData.get("file") as File | null
    const requestId = String(formData.get("requestId") || crypto.randomUUID())
    parsedRequestId = requestId

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    if (!file.type.startsWith("video/")) {
      return NextResponse.json({ error: "File must be a video" }, { status: 400 })
    }

    if (file.size > 500 * 1024 * 1024) {
      return NextResponse.json({ error: "Video must be smaller than 500MB" }, { status: 400 })
    }

    const existingAnalysis = await analysisHistory.findFirst({
      where: {
        requestId,
        userId: sessionUserId,
      },
    })

    if (!existingAnalysis) {
      await analysisHistory.create({
        data: {
          id: crypto.randomUUID(),
          requestId,
          userId: sessionUserId,
          videoName: file.name,
          videoFileName: file.name,
          processingStatus: "PROCESSING",
          startedAt: new Date(),
        } as any,
      })
    }

    const unifiedFormData = new FormData()
    unifiedFormData.append("file", file)

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 7200000)

    let response: Response
    try {
      const fetchOptions: any = {
        method: "POST",
        body: unifiedFormData,
        signal: controller.signal,
      }

      try {
        const undici = require("undici")
        fetchOptions.dispatcher = new undici.Agent({
          headersTimeout: 7200000,
          bodyTimeout: 7200000,
          keepAliveTimeout: 7200000,
        })
      } catch {
        console.log("[Analyze Video] Extended undici timeouts unavailable, using default dispatcher")
      }

      response = await fetch(`${UNIFIED_API_URL}/api/analyze-all`, fetchOptions)
      clearTimeout(timeoutId)
    } catch (fetchError) {
      clearTimeout(timeoutId)
      throw fetchError
    }

    if (!response.ok) {
      let errorMessage = "Failed to process video"
      try {
        const errorData = await response.json()
        errorMessage = errorData.detail || errorData.error || errorMessage
      } catch {
        errorMessage = (await response.text()) || errorMessage
      }

      await analysisHistory.updateMany({
        where: { requestId, userId: sessionUserId },
        data: {
          processingStatus: "FAILED",
          processingError: errorMessage,
          completedAt: new Date(),
        } as any,
      })

      return NextResponse.json({ error: errorMessage, requestId }, { status: response.status })
    }

    const result = await response.json()
    const transformedResult = buildFrontendResult(result, file.name, requestId)
    const gestureScores = transformedResult.gesture_analysis?.gesture_scores || {}

    await analysisHistory.updateMany({
      where: { requestId, userId: sessionUserId },
      data: {
        videoName: result.video_name || file.name,
        videoFileName: file.name,
        handsOnTable: gestureScores.hands_on_table ?? null,
        hiddenHands: gestureScores.hidden_hands ?? null,
        gestureOnTable: gestureScores.gestures_on_table ?? null,
        selfTouch: gestureScores.self_touch ?? null,
        smileScore: transformedResult.facial_analysis?.smile_score ?? null,
        gestureFrames: transformedResult.gesture_analysis?.frame_count ?? null,
        facialFrames: transformedResult.facial_analysis?.frames_processed ?? null,
        processingTime: result.total_processing_time_seconds || null,
        gestureSuccess: transformedResult.gesture_analysis?.success || false,
        facialSuccess: transformedResult.facial_analysis?.success || false,
        finalScore: result.gesture_analysis?.overall_score || transformedResult.gesture_analysis?.overall_score || null,
        processingStatus: transformedResult.gesture_analysis?.success ? "COMPLETED" : "FAILED",
        processingError: transformedResult.gesture_analysis?.success ? null : "Gesture analysis did not complete successfully.",
        completedAt: new Date(),
      } as any,
    })

    return NextResponse.json({
      success: true,
      requestId,
      data: transformedResult,
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error"

    console.error("[Analyze Video] Fatal error:", error)

    if (sessionUserId && parsedRequestId) {
      await analysisHistory.updateMany({
        where: { requestId: parsedRequestId, userId: sessionUserId },
        data: {
          processingStatus: "FAILED",
          processingError: errorMessage,
          completedAt: new Date(),
        } as any,
      })

      const storedAnalysis = await analysisHistory.findFirst({
        where: { requestId: parsedRequestId, userId: sessionUserId, gestureSuccess: true },
      })

      if (storedAnalysis) {
        return NextResponse.json({
          success: true,
          requestId: parsedRequestId,
          data: buildResultFromStoredAnalysis(storedAnalysis as StoredAnalysis),
          recovered_from_database: true,
        })
      }
    }

    if (error instanceof Error && (error.message.includes("ECONNREFUSED") || error.message.includes("fetch failed"))) {
      return NextResponse.json(
        {
          error: "Unified API server is not running. Please start the Python analysis server on port 8000.",
        },
        { status: 503 },
      )
    }

    if (error instanceof Error && (error.message.includes("timeout") || error.message.includes("AbortError"))) {
      return NextResponse.json(
        {
          error:
            "Analysis is taking longer than expected. Your upload remains tracked, and the app can keep checking for completion while the server request is still active.",
        },
        { status: 504 },
      )
    }

    console.error("[Analyze Video] Request failed after", ((Date.now() - startTime) / 1000).toFixed(2), "seconds")
    return NextResponse.json({ error: `Internal server error: ${errorMessage}` }, { status: 500 })
  }
}

export async function GET() {
  try {
    const response = await fetch(`${UNIFIED_API_URL}/api/health`)

    if (!response.ok) {
      return NextResponse.json({ error: "Unified API is not available" }, { status: 503 })
    }

    const healthData = await response.json()

    return NextResponse.json({
      success: true,
      data: {
        ...healthData,
        product_mode: "gesture-first",
        supported_features: {
          gesture: true,
          facial: Boolean(healthData?.models?.smile?.loaded),
          voice: false,
        },
      },
    })
  } catch (error) {
    console.error("Error checking Unified API health:", error)
    return NextResponse.json({ error: "Unified API is not available" }, { status: 503 })
  }
}
