import { LogOut, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';

interface HeaderProps {
    session: Session | null;
}

export function Header({ session }: HeaderProps) {
    const handleSignOut = async () => {
        await supabase.auth.signOut();
    };

    return (
        <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-white/50 dark:bg-black/50 backdrop-blur-xl supports-[backdrop-filter]:bg-white/10">
            <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                    <div className="bg-primary/10 p-2 rounded-xl">
                        <Sparkles className="w-5 h-5 text-primary animate-pulse" />
                    </div>
                    <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                        AI To-Do
                    </span>
                </div>

                <div className="flex items-center space-x-4">
                    {session && (
                        <div className="hidden md:flex flex-col items-end mr-2">
                            <span className="text-xs text-muted-foreground font-medium">
                                Signed in as
                            </span>
                            <span className="text-sm font-semibold truncate max-w-[150px]">
                                {session.user.email?.split('@')[0]}
                            </span>
                        </div>
                    )}

                    {/* ThemeToggle removed for Dark Mode enforcement */}

                    {session && (
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleSignOut}
                            className="text-muted-foreground hover:text-destructive transition-colors"
                            title="Sign Out"
                        >
                            <LogOut className="w-5 h-5" />
                        </Button>
                    )}
                </div>
            </div>
        </header>
    );
}
