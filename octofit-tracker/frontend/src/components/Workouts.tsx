import { useApiData } from '../hooks/useApiData.js';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Suggestion = {
  _id?: string;
  title: string;
  focus?: string;
  minutes?: number;
  difficulty?: string;
  reason?: string;
};
type SuggestionsResponse = { suggestions: Suggestion[] };

const userEmail = 'mona@example.com';

export default function Workouts() {
  const path = `/api/workouts/suggestions/${encodeURIComponent(userEmail)}`;
  const { data, loading, error } = useApiData<SuggestionsResponse>(path, getJson<SuggestionsResponse>);
  const suggestions = data?.suggestions ?? [];

  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      loading={loading}
      error={error}
      empty={suggestions.length === 0}
      emptyMessage="No workout suggestions available."
    >
      <ul className="list-group">
        {suggestions.map((suggestion, index) => (
          <li className="list-group-item" key={suggestion._id ?? index}>
            <strong>{suggestion.title}</strong>
            {suggestion.focus && <span> — Focus: {suggestion.focus}</span>}
            {suggestion.minutes !== undefined && <span> ({suggestion.minutes} minutes)</span>}
            {suggestion.difficulty && <span> · {suggestion.difficulty}</span>}
            {suggestion.reason && <p className="mb-0">{suggestion.reason}</p>}
          </li>
        ))}
      </ul>
    </CapabilityCard>
  );
}
