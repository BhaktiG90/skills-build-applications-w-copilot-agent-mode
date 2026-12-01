import { CapabilityCard } from './CapabilityCard.js';
export default function Leaderboard() {
  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      path="/api/leaderboard"
      dataKey="leaderboard"
      emptyText="No leaderboard rankings found."
      renderItem={(entry) => (
        <span>
          #{String(entry.rank ?? '')} <strong>{String(entry.teamName ?? 'Team')}</strong>
          {' — '}{String(entry.totalPoints ?? 0)} points
        </span>
      )}
    />
  );
}
