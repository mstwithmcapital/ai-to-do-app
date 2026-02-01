import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Lock, Key, Loader2 } from "lucide-react";

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    userId: string;
    onKeySave: (key: string) => void;
    forceOpen?: boolean;
}

export function SettingsModal({ isOpen, onClose, userId, onKeySave, forceOpen = false }: SettingsModalProps) {
    const [apiKey, setApiKey] = useState("");
    const [saving, setSaving] = useState(false);

    // ... existing useEffect ...

    // Prevent closing if forced and no key
    const handleOpenChange = (open: boolean) => {
        if (forceOpen && !apiKey && !open) {
            return; // Block closing
        }
        onClose();
    };

    useEffect(() => {
        if (isOpen && userId) {
            fetchSettings();
        }
    }, [isOpen, userId]);

    const fetchSettings = async () => {
        // cast to any to bypass strict type check
        const { data } = await supabase
            .from('user_settings' as any)
            .select('groq_api_key')
            .eq('user_id', userId)
            .single() as any;

        if (data?.groq_api_key) {
            setApiKey(data.groq_api_key);
        }
    };

    const handleSave = async () => {
        setSaving(true);

        // Upsert settings
        const { error } = await supabase
            .from('user_settings' as any)
            .upsert({
                user_id: userId,
                groq_api_key: apiKey,
                updated_at: new Date().toISOString()
            } as any);

        if (error) {
            toast.error("Failed to save settings");
            console.error(error);
        } else {
            toast.success("API Key saved successfully!");
            onKeySave(apiKey);
            onClose();
        }
        setSaving(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleOpenChange}>
            <DialogContent className="sm:max-w-md glass border-0 text-foreground" onInteractOutside={(e) => {
                if (forceOpen && !apiKey) e.preventDefault();
            }}>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Key className="w-5 h-5 text-primary" />
                        {forceOpen ? "Setup Your AI Assistant" : "API Settings"}
                    </DialogTitle>
                    <DialogDescription>
                        {forceOpen
                            ? "To get started, you need to provide your own Groq API Key. This ensures you have full control over your usage."
                            : "Enter your Groq API Key to power the AI features. This key is stored securely."
                        }
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="bg-secondary/30 p-4 rounded-lg text-sm space-y-2">
                        <p className="font-semibold">How to get a key:</p>
                        <ol className="list-decimal pl-4 space-y-1 text-muted-foreground">
                            <li>Go to <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">console.groq.com/keys</a></li>
                            <li>Log in or Sign up.</li>
                            <li>Click "Create API Key".</li>
                            <li>Copy and paste it below.</li>
                        </ol>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                            Groq API Key
                        </label>
                        <div className="relative">
                            <Input
                                type="password"
                                placeholder="gsk_..."
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                                className="pl-9 bg-background/50 border-input/50 focus:border-primary/50 transition-colors"
                            />
                            <Lock className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                        </div>
                    </div>
                </div>

                <DialogFooter className="sm:justify-end">
                    {!forceOpen && (
                        <Button variant="ghost" onClick={onClose} disabled={saving}>
                            Cancel
                        </Button>
                    )}
                    <Button onClick={handleSave} disabled={saving || !apiKey}>
                        {saving ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Saving...
                            </>
                        ) : (
                            "Save & Continue"
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
