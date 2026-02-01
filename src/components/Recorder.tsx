import { useEffect } from 'react';
import { Mic, Square, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRecorder } from '@/hooks/useRecorder';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface RecorderProps {
    onRecordingComplete: (blob: Blob) => void;
    isProcessing?: boolean;
}

export function Recorder({ onRecordingComplete, isProcessing = false }: RecorderProps) {
    const { isRecording, stopRecording, startRecording, audioBlob, clearAudio } = useRecorder();

    useEffect(() => {
        if (audioBlob && !isRecording && !isProcessing) {
            onRecordingComplete(audioBlob);
            clearAudio();
        }
    }, [audioBlob, isRecording, isProcessing, onRecordingComplete, clearAudio]);

    return (
        <div className="relative flex flex-col items-center justify-center space-y-8 py-4">

            {/* Background Glow Effect */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <AnimatePresence>
                    {isRecording && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: [0.4, 0.8, 0.4], scale: [1, 1.5, 1] }}
                            exit={{ opacity: 0, scale: 0.5 }}
                            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                            className="w-48 h-48 rounded-full bg-gradient-to-r from-red-500/30 to-orange-500/30 blur-3xl"
                        />
                    )}
                    {!isRecording && !isProcessing && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 0.3 }}
                            className="w-32 h-32 rounded-full bg-primary/20 blur-2xl"
                        />
                    )}
                </AnimatePresence>
            </div>

            <div className="relative z-10 group">
                <Button
                    size="icon"
                    className={cn(
                        "w-24 h-24 rounded-full shadow-2xl transition-all duration-500 relative overflow-hidden",
                        isRecording
                            ? "bg-gradient-to-br from-red-500 to-orange-600 hover:scale-105 border-0"
                            : "bg-white dark:bg-black border border-white/20 dark:border-white/10 hover:border-primary/50 text-foreground hover:scale-105"
                    )}
                    onClick={isRecording ? stopRecording : startRecording}
                    disabled={isProcessing}
                >
                    {/* Inner Glow for active state */}
                    {isRecording && (
                        <div className="absolute inset-0 bg-white/20 animate-pulse rounded-full" />
                    )}

                    <AnimatePresence mode='wait'>
                        {isProcessing ? (
                            <motion.div
                                key="processing"
                                initial={{ opacity: 0, rotate: -90 }}
                                animate={{ opacity: 1, rotate: 0 }}
                                exit={{ opacity: 0, rotate: 90 }}
                            >
                                <Loader2 className="w-10 h-10 animate-spin text-white" />
                            </motion.div>
                        ) : isRecording ? (
                            <motion.div
                                key="recording"
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                exit={{ scale: 0 }}
                            >
                                <Square className="w-8 h-8 fill-current text-white" />
                            </motion.div>
                        ) : (
                            <motion.div
                                key="idle"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="relative"
                            >
                                <Mic className="w-10 h-10 text-primary group-hover:text-primary/80 transition-colors" />
                                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-sky-500"></span>
                                </span>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </Button>
            </div>

            <div className="text-center space-y-2 relative z-10">
                <motion.h3
                    layout
                    className="text-2xl font-bold tracking-tight text-zinc-800 dark:text-zinc-100"
                >
                    {isProcessing ? "Processing..." : isRecording ? "Listening..." : "Tap to Speak"}
                </motion.h3>
                <motion.p
                    layout
                    className="text-sm font-medium text-zinc-600 dark:text-zinc-400 max-w-[200px]"
                >
                    {isProcessing
                        ? "Converting your thoughts to actions"
                        : isRecording
                            ? "Say 'Remind me to call John tomorrow'..."
                            : "Ready to capture your tasks"}
                </motion.p>
            </div>
        </div>
    );
}
