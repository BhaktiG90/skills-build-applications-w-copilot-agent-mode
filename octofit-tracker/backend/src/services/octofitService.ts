import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function badRequest(message: string): never {
  throw Object.assign(new Error(message), { status: 400 });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') badRequest('Invalid activity');

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };

  if (typeof userId !== 'string' || !mongoose.Types.ObjectId.isValid(userId)) badRequest('Invalid userId');
  if (typeof teamId !== 'string' || !mongoose.Types.ObjectId.isValid(teamId)) badRequest('Invalid teamId');
  if (typeof type !== 'string' || type.trim() === '') badRequest('Invalid activity type');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) badRequest('Invalid minutes');

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user) badRequest('User not found');
  if (!team) badRequest('Team not found');

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') badRequest('Invalid team');

  const { name, mascot, members } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };

  if (typeof name !== 'string' || name.trim() === '') badRequest('Invalid team name');
  if (typeof mascot !== 'string' || mascot.trim() === '') badRequest('Invalid team mascot');
  if (!Array.isArray(members)) badRequest('Invalid team members');
  if (!members.every((member) => typeof member === 'string' && mongoose.Types.ObjectId.isValid(member))) {
    badRequest('Invalid member id');
  }

  const memberIds = [...new Set(members as string[])];
  const memberCount = await User.countDocuments({ _id: { $in: memberIds } });
  if (memberCount !== memberIds.length) badRequest('Member not found');

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });
  await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  return team;
}

export async function getLeaderboard() {
  const activities = await Activity.find().populate('team', 'name').lean();
  const totals = new Map<string, { teamName: string; totalPoints: number }>();

  for (const activity of activities) {
    const team = activity.team as unknown as { _id: mongoose.Types.ObjectId; name: string };
    if (!team?.name) continue;

    const key = team._id.toString();
    const current = totals.get(key);
    totals.set(key, {
      teamName: team.name,
      totalPoints: (current?.totalPoints ?? 0) + activity.points,
    });
  }

  return [...totals.values()]
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: decodeURIComponent(userEmail) }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  let focus = user.fitnessGoal;
  if (recentActivity?.type === 'run' || recentActivity?.type === 'cycle') {
    focus = 'endurance';
  } else if (recentActivity?.type === 'strength') {
    focus = 'strength';
  }

  const workouts = await Workout.find({ focus }).lean();
  return workouts.map((workout) => ({
    ...workout,
    reason: recentActivity
      ? `Matches your ${recentActivity.type} activity and ${focus} goal`
      : `Matches your ${focus} fitness goal`,
  }));
}

export { User };
