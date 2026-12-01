import { CapabilityCard } from './CapabilityCard.js';
export default function Teams() {
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      path="/api/teams"
      dataKey="teams"
      emptyText="No teams found."
      renderItem={(team) => {
        const members = Array.isArray(team.members) ? team.members : [];
        return (
          <span>
            <strong>{String(team.name ?? 'Team')}</strong>
            {members.length > 0 && ` — ${members.map((member) => String(member)).join(', ')}`}
          </span>
        );
      }}
    />
  );
}
