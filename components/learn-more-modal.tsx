"use client"

import { motion } from "framer-motion"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Brain, Eye, Zap, Shield, Target, CheckCircle } from "lucide-react"

interface LearnMoreModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function LearnMoreModal({ open, onOpenChange }: LearnMoreModalProps) {
  const features = [
    {
      icon: Brain,
      title: "Gesture-First AI Analysis",
      description: "The stable production pipeline analyzes visible hand behavior, table positioning, and confidence-related movement patterns.",
      color: "from-gray-600 to-gray-800",
    },
    {
      icon: Eye,
      title: "Computer Vision Tracking",
      description: "Computer vision extracts nonverbal interview signals and converts them into interpretable scores instead of opaque raw outputs.",
      color: "from-gray-700 to-gray-900",
    },
    {
      icon: Target,
      title: "Coaching-Oriented Feedback",
      description: "Scores are translated into practical guidance so users can improve specific habits between interview practice sessions.",
      color: "from-gray-800 to-black",
    },
  ]

  const benefits = [
    "Instant feedback on gesture-related interview performance",
    "Personalized improvement recommendations",
    "Request tracking for longer-running analyses",
    "Progress history inside the dashboard",
    "Research-aligned scoring explanations",
    "Clearer product scope and expectations",
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-gray-900 border-gray-700 text-white">
        <DialogHeader>
          <DialogTitle className="text-3xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent text-center">
            How The Current System Works
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center space-y-4">
            <div className="w-20 h-20 mx-auto bg-gradient-to-r from-gray-600 to-gray-800 rounded-full flex items-center justify-center">
              <Zap className="w-10 h-10 text-white" />
            </div>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              This platform currently emphasizes the part of the project that is most stable today: gesture-focused computer vision with actionable interview coaching.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + index * 0.1 }}
              >
                <Card className="bg-gray-800/50 border-gray-700/50 hover:bg-gray-800/70 transition-all duration-300 h-full backdrop-blur-sm">
                  <CardHeader>
                    <div className={`w-12 h-12 rounded-lg bg-gradient-to-r ${feature.color} flex items-center justify-center mb-4`}>
                      <feature.icon className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="text-white">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-300">{feature.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          <Card className="bg-gray-800/50 border-gray-700/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white text-2xl text-center">The Current Analysis Flow</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                  { step: "1", title: "Upload Video", desc: "Upload your interview recording securely" },
                  { step: "2", title: "Gesture Processing", desc: "The backend analyzes hand visibility and movement patterns" },
                  { step: "3", title: "Tracked Request", desc: "Long analyses are tracked so results can be recovered later" },
                  { step: "4", title: "Get Coaching", desc: "Receive actionable feedback and interview practice guidance" },
                ].map((item, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 + index * 0.1 }}
                    className="text-center"
                  >
                    <div className="w-12 h-12 mx-auto bg-gradient-to-r from-gray-600 to-gray-800 rounded-full flex items-center justify-center mb-4">
                      <span className="text-white font-bold">{item.step}</span>
                    </div>
                    <h3 className="text-white font-semibold mb-2">{item.title}</h3>
                    <p className="text-gray-400 text-sm">{item.desc}</p>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.8 }}>
              <Card className="bg-gray-800/50 border-gray-700/50 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Target className="w-5 h-5" />
                    Key Benefits
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {benefits.map((benefit, index) => (
                      <motion.li
                        key={index}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 1 + index * 0.1 }}
                        className="flex items-center gap-3 text-gray-300"
                      >
                        <CheckCircle className="w-5 h-5 text-gray-400 flex-shrink-0" />
                        {benefit}
                      </motion.li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.9 }}>
              <Card className="bg-gray-800/50 border-gray-700/50 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Scope & Trust
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-gray-300">
                    The product now describes the stable supported pipeline directly instead of implying full multimodal analysis when some models are still being iterated on.
                  </p>
                  <ul className="space-y-2 text-sm text-gray-400">
                    <li>• Authenticated uploads only</li>
                    <li>• Analysis history stays scoped to the signed-in user</li>
                    <li>• Request tracking reduces lost-result scenarios for long videos</li>
                    <li>• Gesture analysis is the primary supported production output</li>
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }} className="text-center space-y-4">
            <h3 className="text-2xl font-bold text-white">Ready to practice more intentionally?</h3>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                className="bg-gradient-to-r from-gray-700 to-gray-900 hover:from-gray-600 hover:to-gray-800 hover:scale-105 transition-all duration-300 border border-gray-600"
                onClick={() => onOpenChange(false)}
              >
                Try Demo Now
              </Button>
              <Button
                variant="outline"
                className="border-gray-600 text-white hover:bg-gray-700 hover:scale-105 transition-all duration-300 bg-transparent"
                onClick={() => onOpenChange(false)}
              >
                Close
              </Button>
            </div>
          </motion.div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
