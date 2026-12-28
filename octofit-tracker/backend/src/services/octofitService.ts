import { Activity, Team, User, Workout } from '../models/index.js';

type ApiError = Error & { status: number };

function apiError(message: string, status: number): ApiError {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requiredString(input: Record<string, unknown>, key: string): string {
  const value = input[key];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw apiError(`${key} is required`, 400);
  }
  return value.trim();
}

const objectIdPattern = /^[0-9a-f]{24}$/i;

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw apiError('Activity details are required', 400);

  const userId = requiredString(input, 'userId');
  const teamId = requiredString(input, 'teamId');
  const type = requiredString(input, 'type');
  const minutes = input.minutes;
  if (!objectIdPattern.test(userId) || !objectIdPattern.test(teamId)) {
    throw apiError('userId and teamId must be valid IDs', 400);
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw apiError('minutes must be a positive number', 400);
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id').lean(),
    Team.findById(teamId).select('_id').lean(),
  ]);
  if (!user || !team) throw apiError('User or team not found', 404);

  return Activity.create({
    user: user._id,
    team: team._id,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw apiError('Team details are required', 400);

  const name = requiredString(input, 'name');
  const mascot = requiredString(input, 'mascot');
  const rawMembers = input.members ?? [];
  if (!Array.isArray(rawMembers)) throw apiError('members must be an array of user IDs', 400);

  const memberIds = [...new Set(rawMembers)];
  if (memberIds.some((memberId) => typeof memberId !== 'string' || !objectIdPattern.test(memberId))) {
    throw apiError('members must contain valid user IDs', 400);
  }
  if (memberIds.length > 0) {
    const existingMembers = await User.find({ _id: { $in: memberIds } }).select('_id').lean();
    if (existingMembers.length !== memberIds.length) {
      throw apiError('One or more team members were not found', 404);
    }
  }

  return Team.create({ name, mascot, members: memberIds });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().select('_id name').lean(),
    Activity.aggregate<{ _id: string; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const totalsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: totalsByTeam.get(team._id.toString()) ?? 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

function activityFocus(type: string): string {
  const normalizedType = type.trim().toLowerCase();
  const focusByActivity: Record<string, string> = {
    run: 'endurance',
    running: 'endurance',
    cycle: 'endurance',
    cycling: 'endurance',
    bike: 'endurance',
    swim: 'endurance',
    swimming: 'endurance',
    strength: 'strength',
    weights: 'strength',
    yoga: 'mobility',
    stretching: 'mobility',
  };
  return focusByActivity[normalizedType] ?? normalizedType;
}

export async function suggestWorkouts(userEmail: string) {
  const normalizedEmail = userEmail.trim();
  if (!normalizedEmail) throw apiError('A user email is required', 400);

  const escapedEmail = normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const user = await User.findOne({ email: new RegExp(`^${escapedEmail}$`, 'i') }).lean();
  if (!user) throw apiError('User not found', 404);

  const [recentActivities, workouts] = await Promise.all([
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(5).select('type').lean(),
    Workout.find().lean(),
  ]);
  const fitnessGoal = user.fitnessGoal.trim().toLowerCase();

  return workouts
    .map((workout) => {
      const focus = workout.focus.trim().toLowerCase();
      if (focus === fitnessGoal) {
        return {
          workout,
          priority: 2,
          reason: `Recommended for your ${user.fitnessGoal} fitness goal.`,
        };
      }

      const matchingActivity = recentActivities.find((activity) => activityFocus(activity.type) === focus);
      if (matchingActivity) {
        return {
          workout,
          priority: 1,
          reason: `Suggested based on your recent ${matchingActivity.type} activity.`,
        };
      }
      return null;
    })
    .filter((recommendation): recommendation is NonNullable<typeof recommendation> => recommendation !== null)
    .sort((left, right) => right.priority - left.priority || left.workout.title.localeCompare(right.workout.title))
    .map(({ workout, reason }) => ({ ...workout, reason }));
}

export { User };
