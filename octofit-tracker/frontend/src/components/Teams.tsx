import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

interface Team {
  name: string;
  members: string[];
}

interface TeamsResponse {
  teams: Team[];
}

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getJson<TeamsResponse>('/api/teams')
      .then(data => {
        setTeams(data.teams);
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
        <h2 className="h4">Teams</h2>
        <p>Manage teams and members.</p>
        {loading && <p role="status">Loading teams...</p>}
        {error && <p role="alert">Unable to load teams: {error}</p>}
        {!loading && !error && (!teams || teams.length === 0) && (
          <p>No teams yet. Create one to get started!</p>
        )}
        {!loading && !error && teams && teams.length > 0 && (
          <div>
            {teams.map((team, index) => (
              <div key={index} className="mb-2">
                <strong>{team.name}</strong>
                <p className="ms-2">Members: {team.members.join(', ') || 'None'}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
