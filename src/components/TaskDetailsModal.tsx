import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Calendar, Clock } from "lucide-react"
import ReactMarkdown from 'react-markdown'

interface TaskDetailsModalProps {
    task: any // Replace with proper type later
    isOpen: boolean
    onClose: () => void
}

export function TaskDetailsModal({ task, isOpen, onClose }: TaskDetailsModalProps) {
    if (!task) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md bg-background/80 backdrop-blur-xl border-white/20">
                <DialogDescription className="sr-only">Task detailed view</DialogDescription>
                <DialogHeader>
                    <DialogTitle className="text-2xl font-bold flex items-center gap-2">
                        {task.title}
                    </DialogTitle>
                    <div className="flex gap-2 mt-2">
                        <Badge variant={task.priority === 'high' ? 'destructive' : 'secondary'}>
                            {task.priority}
                        </Badge>
                        <Badge variant="outline">{task.type}</Badge>
                    </div>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* Description */}
                    <div className="bg-white/5 dark:bg-black/20 p-4 rounded-lg">
                        <h4 className="text-sm font-semibold mb-2 text-muted-foreground uppercase tracking-wider">Description</h4>
                        <div className="prose dark:prose-invert text-sm leading-relaxed text-foreground/90">
                            <ReactMarkdown
                                components={{
                                    ul: ({ node, ...props }) => <ul className="list-disc pl-5 space-y-1 my-2" {...props} />,
                                    ol: ({ node, ...props }) => <ol className="list-decimal pl-5 space-y-1 my-2" {...props} />,
                                    li: ({ node, ...props }) => <li className="pl-1" {...props} />,
                                    strong: ({ node, ...props }) => <span className="font-bold text-primary" {...props} />,
                                    p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />
                                }}
                            >
                                {task.description || "No detailed description provided."}
                            </ReactMarkdown>
                        </div>
                    </div>

                    {/* Metadata */}
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                        {task.due_date && (
                            <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-primary" />
                                <span>{new Date(task.due_date).toLocaleString()}</span>
                            </div>
                        )}
                        <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            <span>Created: {new Date(task.created_at).toLocaleDateString()}</span>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
