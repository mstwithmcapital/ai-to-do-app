import { StatsCard } from "./StatsCard";
import { AnalyticsCharts } from "./AnalyticsCharts";
import { CheckCircle2, Clock, Trash2, ListTodo } from "lucide-react";

interface DashboardProps {
    tasks: any[];
}

export function Dashboard({ tasks }: DashboardProps) {
    // 1. Calculate Stats
    const totalTasks = tasks.filter(t => !t.deleted_at).length;
    const completedTasks = tasks.filter(t => t.is_completed && !t.deleted_at).length;
    const pendingTasks = tasks.filter(t => !t.is_completed && !t.deleted_at).length;
    const deletedTasks = tasks.filter(t => t.deleted_at).length;

    // 2. Prepare Chart Data
    const priorityCounts = { high: 0, medium: 0, low: 0 };
    tasks.filter(t => !t.deleted_at).forEach(t => {
        if (t.priority === 'high') priorityCounts.high++;
        else if (t.priority === 'medium') priorityCounts.medium++;
        else if (t.priority === 'low') priorityCounts.low++;
    });

    const priorityData = [
        { name: 'High', value: priorityCounts.high, color: '#ef4444' },   // Red-500
        { name: 'Medium', value: priorityCounts.medium, color: '#eab308' }, // Yellow-500
        { name: 'Low', value: priorityCounts.low, color: '#22c55e' },      // Green-500
    ];

    const statusData = [
        { name: 'Completed', value: completedTasks, color: '#3b82f6' }, // Blue-500
        { name: 'Pending', value: pendingTasks, color: '#a855f7' },     // Purple-500
    ];

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatsCard
                    title="Total Tasks"
                    value={totalTasks}
                    icon={ListTodo}
                    description="Active tasks in your list"
                    color="text-blue-500"
                />
                <StatsCard
                    title="Completed"
                    value={completedTasks}
                    icon={CheckCircle2}
                    description="Tasks finished successfully"
                    color="text-green-500"
                />
                <StatsCard
                    title="Pending"
                    value={pendingTasks}
                    icon={Clock}
                    description="Tasks waiting for action"
                    color="text-yellow-500"
                />
                <StatsCard
                    title="In Trash"
                    value={deletedTasks}
                    icon={Trash2}
                    description="Deleted tasks (Recoverable)"
                    color="text-red-500"
                />
            </div>

            <AnalyticsCharts priorityData={priorityData} statusData={statusData} />
        </div>
    );
}
