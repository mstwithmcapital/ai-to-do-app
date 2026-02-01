import { Card, CardContent } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";

interface StatsCardProps {
    title: string;
    value: number;
    icon: LucideIcon;
    description: string;
    trend?: string;
    color?: string;
}

export function StatsCard({ title, value, icon: Icon, description, trend, color = "text-primary" }: StatsCardProps) {
    return (
        <Card className="glass border-0 overflow-hidden relative">
            <div className="absolute top-0 right-0 p-3 opacity-10">
                <Icon className={`w-16 h-16 ${color}`} />
            </div>
            <CardContent className="p-6">
                <div className="flex items-center gap-2 mb-2">
                    <div className={`p-2 rounded-lg bg-background/50 ${color}`}>
                        <Icon className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-medium text-muted-foreground">{title}</p>
                </div>
                <div className="flex items-baseline gap-2">
                    <h2 className="text-3xl font-bold">{value}</h2>
                    {trend && <span className="text-xs text-green-500 font-medium">{trend}</span>}
                </div>
                <p className="text-xs text-muted-foreground mt-1">{description}</p>
            </CardContent>
        </Card>
    );
}
