import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

interface Suggestion {
  title: string;
  reason: string;
}

interface SuggestionsResponse {
  suggestions: Suggestion[];
}

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getJson<SuggestionsResponse>('/api/workouts/suggestions/mona@example.com')
      .then(data => {
        setSuggestions(data.suggestions);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <p>Recommend workouts from activity patterns.</p>
        {loading && <p role="status">Loading workout suggestions...</p>}
        {error && <p role="alert">Unable to load suggestions: {error}</p>}
        {!loading && !error && (!suggestions || suggestions.length === 0) && (
          <p>No suggestions available yet. Try logging some activities first!</p>
        )}
        {!loading && !error && suggestions && suggestions.length > 0 && (
          <div>
            {suggestions.map((suggestion, index) => (
              <div key={index} className="mb-2">
                <strong>{suggestion.title}</strong>
                <p className="ms-2">{suggestion.reason}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
