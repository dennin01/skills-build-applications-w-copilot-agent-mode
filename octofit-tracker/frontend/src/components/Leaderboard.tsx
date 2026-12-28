import { useApiData } from '../hooks/useApiData.js';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };
type LeaderboardResponse = { leaderboard: LeaderboardEntry[] };

export default function Leaderboard() {
  const { data, loading, error } = useApiData<LeaderboardResponse>('/api/leaderboard', getJson<LeaderboardResponse>);
  const entries = data?.leaderboard ?? [];

  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      loading={loading}
      error={error}
      empty={entries.length === 0}
      emptyMessage="No leaderboard rankings yet."
    >
      <ol className="list-group">
        {entries.map((entry) => (
          <li className="list-group-item d-flex justify-content-between" key={entry.rank}>
            <span>Rank {entry.rank}: {entry.teamName}</span>
            <span>{entry.totalPoints} points</span>
          </li>
        ))}
      </ol>
    </CapabilityCard>
  );
}
