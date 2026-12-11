import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  const body = input as Record<string, unknown>;
  const { userId, teamId, type, minutes } = body;

  // Validate required fields
  if (!userId || !teamId || !type || minutes === undefined) {
    const error = new Error('Missing required fields: userId, teamId, type, minutes');
    throw Object.assign(error, { status: 400 });
  }

  // Validate that userId and teamId are valid MongoDB ObjectIds
  if (!mongoose.Types.ObjectId.isValid(userId as string)) {
    const error = new Error('Invalid userId: not a valid MongoDB ObjectId');
    throw Object.assign(error, { status: 400 });
  }
  if (!mongoose.Types.ObjectId.isValid(teamId as string)) {
    const error = new Error('Invalid teamId: not a valid MongoDB ObjectId');
    throw Object.assign(error, { status: 400 });
  }

  // Verify user and team exist
  const user = await User.findById(userId);
  if (!user) {
    const error = new Error('User not found');
    throw Object.assign(error, { status: 400 });
  }

  const team = await Team.findById(teamId);
  if (!team) {
    const error = new Error('Team not found');
    throw Object.assign(error, { status: 400 });
  }

  // Compute points (simple formula: 1 point per minute)
  const points = Number(minutes);
  const occurredAt = new Date();

  const activity = await Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes,
    points,
    occurredAt,
  });

  return activity.toObject();
}

export async function listTeams() {
  const teams = await Team.find().populate('members').lean();
  
  // Convert member ObjectIds to strings for JSON serialization
  return teams.map(team => ({
    ...team,
    members: (team.members as any[]).map(member => member._id.toString()),
  }));
}

export async function createTeam(input: unknown) {
  const body = input as Record<string, unknown>;
  const { name, mascot, members } = body;

  // Validate required fields
  if (!name) {
    const error = new Error('Missing required field: name');
    throw Object.assign(error, { status: 400 });
  }

  const team = await Team.create({
    name,
    mascot,
    members: (members as string[]) || [],
  });

  return team.toObject();
}

export async function getLeaderboard() {
  const result = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    {
      $lookup: {
        from: 'teams',
        localField: '_id',
        foreignField: '_id',
        as: 'teamData',
      },
    },
    {
      $unwind: '$teamData',
    },
    {
      $sort: { totalPoints: -1 },
    },
    {
      $project: {
        _id: 0,
        teamName: '$teamData.name',
        totalPoints: 1,
      },
    },
  ]);

  // Add rank to each entry
  return result.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  // Decode URL-encoded email
  const decodedEmail = decodeURIComponent(userEmail);

  // Find user by email
  const user = await User.findOne({ email: decodedEmail });
  if (!user) {
    const error = new Error('User not found');
    throw Object.assign(error, { status: 404 });
  }

  // Get user's recent activity types (last 10 activities)
  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(10)
    .select('type')
    .lean();

  // Determine focus based on user's fitnessGoal or recent activity patterns
  let preferredFocus = user.fitnessGoal;

  // If no clear pattern, use fitnessGoal
  if (!preferredFocus) {
    preferredFocus = 'general';
  }

  // Find workouts matching the preferred focus
  const matchingWorkouts = await Workout.find({ focus: preferredFocus }).lean();

  if (matchingWorkouts.length === 0) {
    // Fallback: return any workout if none match the focus
    const workouts = await Workout.find().limit(1).lean();
    return workouts.map(w => ({
      ...w,
      reason: `Available workout matching general fitness`,
    }));
  }

  // Return first matching workout with reason
  const suggestion = matchingWorkouts[0];
  const recentActivityType = recentActivities.length > 0 ? recentActivities[0].type : 'activity';

  return [
    {
      ...suggestion,
      reason: `Your recent ${recentActivityType} activities suggest a focus on ${suggestion.focus}`,
    },
  ];
}

export { User };
