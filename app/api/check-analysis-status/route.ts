import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/db"

function buildStoredResult(recentAnalysis: any) {
  return {
    request_id: recentAnalysis.requestId,
    video_name: recentAnalysis.videoName,
    analysis_capabilities: {
      gesture: recentAnalysis.gestureSuccess,
      facial: recentAnalysis.facialSuccess && recentAnalysis.smileScore !== null,
      voice: false,
      primaryMode: "gesture",
      note:
        recentAnalysis.facialSuccess && recentAnalysis.smileScore !== null
          ? "Gesture analysis completed with supplemental facial scoring."
          : "Gesture analysis is the primary supported output for this run.",
    },
    gesture_analysis: recentAnalysis.gestureSuccess
      ? {
          success: true,
          gesture_scores: {
            hands_on_table: recentAnalysis.handsOnTable,
            hidden_hands: recentAnalysis.hiddenHands,
            gestures_on_table: recentAnalysis.gestureOnTable,
            self_touch: recentAnalysis.selfTouch,
          },
          gesture_rates: {},
          frame_count: recentAnalysis.gestureFrames || 0,
          overall_score: recentAnalysis.finalScore,
          message: "Gesture analysis completed successfully",
          scores: {
            hands_on_table: recentAnalysis.handsOnTable,
            hidden_hands: recentAnalysis.hiddenHands,
            gestures_on_table: recentAnalysis.gestureOnTable,
            self_touch: recentAnalysis.selfTouch,
          },
          frames_processed: recentAnalysis.gestureFrames || 0,
          total_predictions: 0,
        }
      : null,
    facial_analysis:
      recentAnalysis.facialSuccess && recentAnalysis.smileScore !== null
        ? {
            success: true,
            smile_score: recentAnalysis.smileScore,
            processing_time: recentAnalysis.processingTime || 0,
            video_name: recentAnalysis.videoName,
            interpretation: "Unknown",
            frames_processed: recentAnalysis.facialFrames || 0,
            video_duration_seconds: 0,
          }
        : null,
    smile_analysis:
      recentAnalysis.facialSuccess && recentAnalysis.smileScore !== null
        ? {
            success: true,
            smile_score: recentAnalysis.smileScore,
            interpretation: "Unknown",
            frames_processed: recentAnalysis.facialFrames || 0,
            video_duration_seconds: 0,
            processing_time_seconds: recentAnalysis.processingTime || 0,
          }
        : null,
    total_processing_time_seconds: recentAnalysis.processingTime || 0,
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    const body = await request.json()
    const requestId = typeof body.requestId === "string" ? body.requestId : ""
    const videoFileName = typeof body.videoFileName === "string" ? body.videoFileName : ""

    if (!requestId && !videoFileName) {
      return NextResponse.json({ error: "requestId or videoFileName is required" }, { status: 400 })
    }

    const analysisHistory = prisma.analysis_history as any
    const recentAnalysis = await analysisHistory.findFirst({
      where: {
        userId: session.user.id,
        ...(requestId ? { requestId } : { videoFileName }),
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    if (!recentAnalysis) {
      return NextResponse.json({
        success: true,
        completed: false,
        status: "NOT_FOUND",
        message: "No matching analysis request found yet.",
      })
    }

    if (recentAnalysis.processingStatus === "COMPLETED" && recentAnalysis.gestureSuccess) {
      return NextResponse.json({
        success: true,
        completed: true,
        status: recentAnalysis.processingStatus,
        data: buildStoredResult(recentAnalysis),
        recovered_from_database: true,
      })
    }

    if (recentAnalysis.processingStatus === "FAILED") {
      return NextResponse.json({
        success: true,
        completed: false,
        failed: true,
        status: recentAnalysis.processingStatus,
        message: recentAnalysis.processingError || "Analysis failed before completion.",
      })
    }

    return NextResponse.json({
      success: true,
      completed: false,
      status: recentAnalysis.processingStatus || "PROCESSING",
      message: "Analysis is still processing.",
    })
  } catch (error) {
    console.error("[Check Analysis Status] Error:", error)
    return NextResponse.json(
      { error: `Internal server error: ${error instanceof Error ? error.message : "Unknown error"}` },
      { status: 500 },
    )
  }
}
