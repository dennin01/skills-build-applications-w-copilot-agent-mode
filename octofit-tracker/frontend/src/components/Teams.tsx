import { useApiData } from '../hooks/useApiData.js';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type TeamMember = string | { _id?: string; name?: string };
type Team = { _id?: string; name: string; mascot?: string; members?: TeamMember[] };
type TeamsResponse = { teams: Team[] };

export default function Teams() {
  const { data, loading, error } = useApiData<TeamsResponse>('/api/teams', getJson<TeamsResponse>);
  const teams = data?.teams ?? [];

  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      loading={loading}
      error={error}
      empty={teams.length === 0}
      emptyMessage="No teams yet."
    >
      <ul className="list-group">
        {teams.map((team, index) => (
          <li className="list-group-item" key={team._id ?? index}>
            <strong>{team.name}</strong>
            {team.mascot && <span> — Mascot: {team.mascot}</span>}
            <p className="mb-0">
              Members: {(team.members ?? []).map((member) => (
                typeof member === 'string' ? member : member.name ?? member._id ?? 'Member'
              )).join(', ') || 'None'}
            </p>
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
