import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Auth } from '@/components/Auth';
import { Recorder } from '@/components/Recorder';
import { Card } from '@/components/ui/card';
import { Loader2, CheckCircle2, Circle, Calendar, Flag, Trash2 } from 'lucide-react';
import { processVoiceInput } from '@/lib/ai';
import { ThemeProvider } from '@/components/ThemeProvider';
import { Header } from '@/components/Header';
import type { Session } from '@supabase/supabase-js';
import { Toaster, toast } from 'sonner';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'framer-motion';
import { TaskDetailsModal } from '@/components/TaskDetailsModal';
import { Dashboard } from '@/components/dashboard/Dashboard';
import { LayoutDashboard, List, Settings } from 'lucide-react';
import { SettingsModal } from '@/components/SettingsModal';

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [tasks, setTasks] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'pending' | 'completed' | 'trash'>('pending');
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [showDashboard, setShowDashboard] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [userApiKey, setUserApiKey] = useState<string>("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchTasks();
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchTasks();
      else setTasks([]);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) {
      setLoading(true); // Ensure checking state
      // Fetch User Settings
      const fetchSettings = async () => {
        setLoading(true);
        try {
          const { data } = await supabase
            .from('user_settings' as any)
            .select('groq_api_key')
            .eq('user_id', session.user.id)
            .single() as any;

          if (data?.groq_api_key) {
            setUserApiKey(data.groq_api_key);
          } else {
            setShowSettings(true);
          }
        } catch (err) {
          console.error("Error fetching settings:", err);
          setShowSettings(true);
        } finally {
          setLoading(false);
        }
      };

      fetchSettings();
    }
  }, [session]);

  const fetchTasks = async () => {
    const { data, error } = await (supabase
      .from('tasks') as any)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) console.error('Error fetching tasks:', error);
    else setTasks(data || []);
  };

  // Browser Notifications & In-App Alerts Logic
  useEffect(() => {
    if ('Notification' in window) {
      Notification.requestPermission();
    }
  }, []);

  const playNotification = (title: string) => {
    // 1. Fireworks
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval: any = setInterval(function () {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 250);

    // 2. Sound (Text to Speech)
    const utterance = new SpeechSynthesisUtterance(`Reminder: ${title}`);
    utterance.rate = 1;
    utterance.pitch = 1.1; // Slightly happy pitch
    window.speechSynthesis.speak(utterance);

    // 3. Popup / Toast
    toast("⏰ Reminder!", {
      description: `It's time for: ${title}`,
      duration: 8000,
      action: {
        label: "Done",
        onClick: () => console.log("Acknowledged")
      },
      className: "bg-primary text-primary-foreground border-2 border-primary"
    });
  };

  useEffect(() => {
    // Web Worker for background timer (prevents throttling)
    const worker = new Worker(new URL('./timer.worker.js', import.meta.url));

    worker.postMessage('start');

    worker.onmessage = (e) => {
      if (e.data === 'tick') {
        checkDueTasks();
      }
    };

    return () => worker.terminate();
  }, [tasks]);

  const checkDueTasks = () => {
    const now = new Date();
    tasks.forEach(task => {
      if (!task.due_date || task.is_completed || task.deleted_at) return;

      const dueDate = new Date(task.due_date);
      const diff = now.getTime() - dueDate.getTime();

      // Trigger if due within the last 15 seconds
      if (diff >= 0 && diff < 15000) {
        console.log("Triggering reminder from worker tick for", task.title);
        playNotification(task.title);

        if (Notification.permission === 'granted') {
          new Notification(`Reminder: ${task.title}`);
        }
      }
    });
  };

  const handleRecordingComplete = async (audioBlob: Blob) => {
    if (!session?.user) return;
    setIsProcessing(true);

    try {
      const action = await processVoiceInput(audioBlob, userApiKey);

      const tempId = Date.now().toString();
      const newTask = {
        id: tempId,
        user_id: session.user.id,
        ...action,
        is_completed: false,
        created_at: new Date().toISOString(),
        deleted_at: null
      };

      setTasks(prev => [newTask, ...prev]);
      toast.success(`Task created: ${action.title}`);

      const { data, error } = await (supabase
        .from('tasks') as any)
        .insert({
          user_id: session.user.id,
          title: action.title,
          description: action.description,
          type: action.type,
          priority: action.priority,
          due_date: action.due_date,
          recurrence: action.recurrence
        })
        .select()
        .single();

      if (error) throw error;
      setTasks(prev => prev.map(t => t.id === tempId ? data : t));

    } catch (error: any) {
      console.error("Failed to process voice:", error);
      if (error.message.includes("No API Key provided")) {
        // If the error is specifically about the missing key, force open settings
        setShowSettings(true);
        toast.error("Please add your API Key to continue.");
      } else {
        toast.error("Failed to process voice. Please try again.");
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const deleteTask = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();

    // Soft Delete
    const taskToDelete = tasks.find(t => t.id === id);
    setTasks(prev => prev.map(t => t.id === id ? { ...t, deleted_at: new Date().toISOString() } : t));
    toast.info("Moved to Trash");

    const { error } = await (supabase
      .from('tasks') as any)
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      toast.error("Failed to delete task");
      if (taskToDelete) setTasks(prev => prev.map(t => t.id === id ? taskToDelete : t));
    }
  };

  const restoreTask = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTasks(prev => prev.map(t => t.id === id ? { ...t, deleted_at: null } : t));
    toast.success("Task restored");

    const { error } = await (supabase.from('tasks') as any).update({ deleted_at: null }).eq('id', id);
    if (error) toast.error("Failed to restore task");
  };

  const permanentDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTasks(prev => prev.filter(t => t.id !== id));
    toast.warning("Permanently deleted");
    const { error } = await (supabase.from('tasks') as any).delete().eq('id', id);
    if (error) toast.error("Failed to delete forever");
  }

  const toggleTask = async (id: string, currentStatus: boolean) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, is_completed: !currentStatus } : t));
    const { error } = await (supabase.from('tasks') as any).update({ is_completed: !currentStatus }).eq('id', id);
    if (error) toast.error("Failed to update task");
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null;
    try {
      const date = new Date(dateString);
      const isToday = new Date().toDateString() === date.toDateString();
      const isTomorrow = new Date(Date.now() + 86400000).toDateString() === date.toDateString();

      const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const dayStr = isToday ? 'Today' : isTomorrow ? 'Tomorrow' : date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

      return `${dayStr} • ${timeStr}`;
    } catch (e) { return dateString; }
  };

  const filteredTasks = tasks.filter(task => {
    if (activeTab === 'trash') return task.deleted_at !== null;
    if (task.deleted_at !== null) return false;
    if (activeTab === 'completed') return task.is_completed;
    return !task.is_completed; // pending
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!session) return <Auth />;

  return (
    <ThemeProvider defaultTheme="dark" storageKey="ai-todo-theme">
      <div className="min-h-screen bg-aurora text-foreground selection:bg-primary/20 relative">
        {/* Settings Trigger */}
        <div className="absolute top-4 right-4 z-50 flex gap-2">
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 rounded-full bg-background/20 backdrop-blur-md hover:bg-background/40 transition-colors text-foreground"
            title="Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>

        <Header session={session} />
        <Toaster position="top-center" richColors />
        <SettingsModal
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          userId={session?.user?.id || ""}
          onKeySave={setUserApiKey}
        />

        <main className="container max-w-2xl mx-auto px-4 py-8 space-y-8">

          {/* View Toggle */}
          <div className="flex justify-center mb-6">
            <div className="bg-secondary/50 backdrop-blur-md p-1 rounded-full flex gap-1">
              <button
                onClick={() => setShowDashboard(false)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${!showDashboard ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground/80'}`}
              >
                <List className="w-4 h-4" />
                Tasks
              </button>
              <button
                onClick={() => setShowDashboard(true)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${showDashboard ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground/80'}`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Analytics
              </button>
            </div>
          </div>

          {showDashboard ? (
            <Dashboard tasks={tasks} />
          ) : (
            <>
              {/* Recorder only visible in Pending tab */}
              {activeTab === 'pending' && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-center py-8"
                >
                  <Recorder onRecordingComplete={handleRecordingComplete} isProcessing={isProcessing} />
                </motion.div>
              )}

              {/* Tabs Navigation */}
              <div className="flex justify-center p-1 bg-secondary/50 backdrop-blur-md rounded-full max-w-fit mx-auto mb-8">
                {['pending', 'completed', 'trash'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab as any)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${activeTab === tab
                      ? 'bg-background shadow-sm text-foreground'
                      : 'text-muted-foreground hover:text-foreground/80'
                      }`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)} ({
                      tasks.filter(t => {
                        if (tab === 'trash') return t.deleted_at !== null;
                        if (t.deleted_at !== null) return false;
                        if (tab === 'completed') return t.is_completed;
                        return !t.is_completed;
                      }).length
                    })
                  </button>
                ))}
              </div>

              {/* Task List */}
              <div className="space-y-4 pb-20">
                <AnimatePresence mode='popLayout'>
                  {filteredTasks.length === 0 && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-center text-muted-foreground py-12 glass rounded-2xl"
                    >
                      <p>No {activeTab} tasks.</p>
                    </motion.div>
                  )}

                  {filteredTasks.map((task) => (
                    <motion.div
                      key={task.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Card
                        className={`glass border-0 overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl hover:bg-white/40 dark:hover:bg-black/40 cursor-pointer ${task.is_completed ? 'opacity-50 grayscale' : ''}`}
                        onClick={() => setSelectedTask(task)}
                      >
                        <div className="p-4 flex items-center gap-4">

                          {activeTab !== 'trash' && (
                            <button
                              onClick={(e) => { e.stopPropagation(); toggleTask(task.id, task.is_completed); }}
                              className="flex-shrink-0 text-muted-foreground hover:text-primary transition-colors"
                            >
                              {task.is_completed
                                ? <CheckCircle2 className="w-6 h-6 text-green-500" />
                                : <Circle className="w-6 h-6" />
                              }
                            </button>
                          )}

                          <div className="flex-1 min-w-0">
                            <p className={`font-medium text-lg leading-none truncate mb-1 ${task.is_completed ? 'line-through decoration-muted-foreground/50' : ''}`}>
                              {task.title}
                            </p>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                              {task.due_date && (
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  <span>{formatDate(task.due_date)}</span>
                                </div>
                              )}
                              <div className="flex items-center gap-1">
                                <Flag className={`w-3 h-3 ${task.priority === 'high' ? 'text-red-500 fill-red-500' :
                                  task.priority === 'medium' ? 'text-yellow-500 fill-yellow-500' : 'text-green-500'
                                  }`} />
                                <span className="capitalize">{task.priority}</span>
                              </div>
                            </div>
                          </div>

                          {activeTab === 'trash' ? (
                            <div className="flex gap-2">
                              <button onClick={(e) => { e.stopPropagation(); restoreTask(task.id, e); }} className="p-2 text-green-500 hover:bg-green-500/10 rounded-full" title="Restore">
                                <CheckCircle2 className="w-5 h-5" />
                              </button>
                              <button onClick={(e) => { e.stopPropagation(); permanentDelete(task.id, e); }} className="p-2 text-red-500 hover:bg-red-500/10 rounded-full" title="Delete Forever">
                                <Trash2 className="w-5 h-5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={(e) => { e.stopPropagation(); deleteTask(task.id, e); }}
                              className="p-2 text-zinc-500 hover:text-red-500 transition-colors"
                              title="Move to Trash"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          )}

                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </>
          )}

          <TaskDetailsModal
            task={selectedTask}
            isOpen={!!selectedTask}
            onClose={() => setSelectedTask(null)}
          />

        </main>
      </div>
    </ThemeProvider>
  );
}

export default App;
