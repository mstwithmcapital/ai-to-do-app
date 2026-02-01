import Groq from "groq-sdk";

export interface TaskAction {
    title: string;
    description: string;
    type: 'task' | 'reminder' | 'note';
    due_date?: string;
    priority?: 'low' | 'medium' | 'high';
    recurrence?: string | null;
}

export async function processVoiceInput(audioBlob: Blob, userApiKey?: string): Promise<TaskAction> {
    const apiKey = userApiKey;

    if (!apiKey) {
        throw new Error("No API Key provided. Please add your Groq API Key in Settings.");
    }

    const groq = new Groq({
        apiKey,
        dangerouslyAllowBrowser: true
    });

    // 1. Convert Blob to File
    const audioFile = new File([audioBlob], "input.webm", { type: "audio/webm" });

    try {
        // 2. Speech to Text (Whisper)
        const transcription = await groq.audio.transcriptions.create({
            file: audioFile,
            model: "whisper-large-v3",
            response_format: "json",
            language: "en",
            temperature: 0.0,
        });

        const text = transcription.text;
        console.log("Transcribed text:", text);

        if (!text || text.trim().length === 0) {
            throw new Error("No speech detected");
        }

        // 3. Text to Action (Llama)
        const completion = await groq.chat.completions.create({
            messages: [
                {
                    role: "system",
                    content: `You are an expert personal assistant. Your goal is to extract structured task data AND generate a detailed plan.

                    For the 'description' field:
                    1.  Analyze the user's intent.
                    2.  Generate a comprehensive, step-by-step guide or checklist on how to execute this task.
                    3.  Use Markdown formatting. Use **Bold** for headers. Use Numbered Lists (1. 2. 3.) for the steps.
                    4.  If the input is short (e.g., "Plan a party"), expand on it creatively (e.g., "1. Choose a venue... 2. Send invites...").
                    5.  Be helpful and proactive.

                    Reference Time (Now): ${new Date().toLocaleString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: 'numeric', timeZoneName: 'short' })}
                    User Timezone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}
                    
                    Return JSON ONLY. Format:
                    {
                        "title": "Short actionable title",
                        "description": "Detailed markdown description/checklist",
                        "type": "task" | "reminder" | "note",
                        "due_date": "ISO 8601 string or null",
                        "priority": "low" | "medium" | "high",
                        "recurrence": "text description or null"
                    }`
                },
                {
                    role: "user",
                    content: text
                }
            ],
            model: "llama-3.3-70b-versatile",
            temperature: 0.1,
            response_format: { type: "json_object" }
        });

        const result = completion.choices[0]?.message?.content;
        if (!result) throw new Error("Failed to generate task from text");

        return JSON.parse(result) as TaskAction;

    } catch (error) {
        console.error("AI Processing Error:", error);
        throw error;
    }
}
