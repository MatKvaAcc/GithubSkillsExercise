import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

interface Activity {
  type: string;
  minutes: number;
  points: number;
}

interface ActivitiesResponse {
  activities: Activity[];
}

export default function Activities() {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getJson<ActivitiesResponse>('/api/activities')
      .then(data => {
        setActivities(data.activities);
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
        <h2 className="h4">Activities</h2>
        <p>Track student activity minutes and points.</p>
        {loading && <p role="status">Loading activities...</p>}
        {error && <p role="alert">Unable to load activities: {error}</p>}
        {!loading && !error && (!activities || activities.length === 0) && (
          <p>No activities yet. Start tracking!</p>
        )}
        {!loading && !error && activities && activities.length > 0 && (
          <div>
            {activities.map((activity, index) => (
              <div key={index} className="mb-2">
                <strong>{activity.type}</strong>: {activity.minutes} minutes ({activity.points} points)
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
