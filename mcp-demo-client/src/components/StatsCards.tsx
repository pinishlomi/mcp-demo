import type { TaskStats } from "../types/task";

interface StatsCardsProps {
    stats: TaskStats;
}

export function StatsCards({ stats }: StatsCardsProps) {
    return (
        <section className="stats-grid">
            <div className="stat-card">
                <span className="stat-label">Total Tasks</span>
                <strong className="stat-value">{stats.total}</strong>
            </div>
            <div className="stat-card">
                <span className="stat-label">To Do</span>
                <strong className="stat-value text-slate">{stats.todo}</strong>
            </div>
            <div className="stat-card">
                <span className="stat-label">In Progress</span>
                <strong className="stat-value text-blue">{stats.in_progress}</strong>
            </div>
            <div className="stat-card">
                <span className="stat-label">Completed</span>
                <strong className="stat-value text-green">{stats.done}</strong>
            </div>
            <div className="stat-card stat-card-alert">
                <span className="stat-label">High Priority Open</span>
                <strong className="stat-value text-red">{stats.high_priority_open}</strong>
            </div>
        </section>
    );
}