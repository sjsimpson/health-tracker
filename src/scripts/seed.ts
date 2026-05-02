// prettier-ignore
import "./env";

import { auth } from "../lib/auth";
import { db } from "../lib/db";
import { friendships } from "../lib/db/schema/friends";
import { goalEntries, goals, goalStreaks } from "../lib/db/schema/goals";
import { userProfiles } from "../lib/db/schema/profiles";
import { weightEntries } from "../lib/db/schema/weight";

async function seed() {
  console.log("Seeding...");

  // Create users via BetterAuth so passwords hash correctly
  const spencer = await auth.api.signUpEmail({
    body: {
      name: "Spencer",
      email: "spencer@test.com",
      password: "testtest",
    },
  });
  const alex = await auth.api.signUpEmail({
    body: { name: "Alex", email: "alex@test.com", password: "testtest" },
  });
  const jordan = await auth.api.signUpEmail({
    body: { name: "Jordan", email: "jordan@test.com", password: "testtest" },
  });

  const spencerId = spencer.user.id;
  const alexId = alex.user.id;
  const jordanId = jordan.user.id;

  console.log("Users created");

  // Profiles
  await db.insert(userProfiles).values([
    { userId: spencerId, displayName: "Spencer", timezone: "America/New_York", weightVisibility: "public" as const },
    { userId: alexId, displayName: "Alex", timezone: "America/Chicago", weightVisibility: "public" as const },
    {
      userId: jordanId,
      displayName: "Jordan",
      timezone: "America/Los_Angeles",
      weightVisibility: "private" as const,
    },
  ]);

  console.log("Profiles created");

  const today = new Date();
  const DAYS = 84;
  const goalsCreatedAt = new Date(today.getTime() - DAYS * 24 * 60 * 60 * 1000);

  // Goals for Spencer
  const spencerGoals = await db
    .insert(goals)
    .values([
      { userId: spencerId, type: "Calories", targetValue: "2000", targetDirection: "under", unit: "kcal", daysPerWeek: 7, createdAt: goalsCreatedAt },
      { userId: spencerId, type: "Protein", targetValue: "150", targetDirection: "over", unit: "g", daysPerWeek: 7, createdAt: goalsCreatedAt },
      { userId: spencerId, type: "Steps", targetValue: "10000", targetDirection: "over", unit: "steps", daysPerWeek: 5, createdAt: goalsCreatedAt },
      { userId: spencerId, type: "Water", daysPerWeek: 7, createdAt: goalsCreatedAt },
      { userId: spencerId, type: "Gym", daysPerWeek: 4, createdAt: goalsCreatedAt },
    ])
    .returning();

  // Goals for Alex
  const alexGoals = await db
    .insert(goals)
    .values([
      { userId: alexId, type: "Calories", targetValue: "1800", targetDirection: "under", unit: "kcal", daysPerWeek: 6, visibility: "public" as const, createdAt: goalsCreatedAt },
      { userId: alexId, type: "Gym", daysPerWeek: 3, visibility: "public" as const, createdAt: goalsCreatedAt },
      { userId: alexId, type: "Water", daysPerWeek: 7, visibility: "public" as const, createdAt: goalsCreatedAt },
      { userId: alexId, type: "Steps", targetValue: "8000", targetDirection: "over", unit: "steps", daysPerWeek: 5, visibility: "public" as const, createdAt: goalsCreatedAt },
      { userId: alexId, type: "Sleep", targetValue: "7", targetDirection: "over", unit: "hours", daysPerWeek: 7, visibility: "public" as const, createdAt: goalsCreatedAt },
    ])
    .returning();

  // Goals for Jordan
  const jordanGoals = await db
    .insert(goals)
    .values([
      { userId: jordanId, type: "Steps", targetValue: "8000", targetDirection: "over", unit: "steps", daysPerWeek: 5, visibility: "public" as const, createdAt: goalsCreatedAt },
      { userId: jordanId, type: "Protein", targetValue: "120", targetDirection: "over", unit: "g", daysPerWeek: 6, visibility: "public" as const, createdAt: goalsCreatedAt },
      { userId: jordanId, type: "Gym", daysPerWeek: 4, visibility: "public" as const, createdAt: goalsCreatedAt },
      { userId: jordanId, type: "Meditation", targetValue: "15", unit: "minutes", daysPerWeek: 5, visibility: "public" as const, createdAt: goalsCreatedAt },
      { userId: jordanId, type: "Reading", targetValue: "30", unit: "minutes", daysPerWeek: 6, visibility: "public" as const, createdAt: goalsCreatedAt },
    ])
    .returning();

  console.log("Goals created");

  // Create streak rows
  const allGoals = [...spencerGoals, ...alexGoals, ...jordanGoals];
  await db.insert(goalStreaks).values(allGoals.map((g) => ({ goalId: g.id })));

  // Generate check-in entries for the past 12 weeks (84 days)

  type Entry = {
    goalId: string;
    userId: string;
    value: string | null;
    completed: boolean;
    date: string;
  };
  const entries: Entry[] = [];

  function addEntries(
    goalList: typeof spencerGoals,
    userId: string,
    hitRate: number
  ) {
    for (const goal of goalList) {
      const isNumeric = goal.targetValue !== null;
      const target = isNumeric ? Number(goal.targetValue) : 0;

      for (let daysAgo = 0; daysAgo < DAYS; daysAgo++) {
        if (Math.random() < hitRate) {
          const d = new Date(today);
          d.setDate(today.getDate() - daysAgo);

          let value: string | null = null;
          if (isNumeric) {
            // Generate value around the target — sometimes above, sometimes below
            const variance = 0.3; // ±30%
            const raw = target * (1 + (Math.random() - 0.45) * variance);
            value = String(Math.round(raw));
          }

          const completed = isNumeric
            ? value !== null &&
              (goal.targetDirection === "under"
                ? Number(value) <= target
                : Number(value) >= target)
            : true;

          entries.push({
            goalId: goal.id,
            userId,
            value,
            completed,
            date: d.toISOString().split("T")[0],
          });
        }
      }
    }
  }

  addEntries(spencerGoals, spencerId, 0.75);
  addEntries(alexGoals, alexId, 0.6);
  addEntries(jordanGoals, jordanId, 0.8);

  // Deduplicate (goalId+date)
  const seen = new Set<string>();
  const uniqueEntries = entries.filter((e) => {
    const key = `${e.goalId}:${e.date}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Insert in batches
  for (let i = 0; i < uniqueEntries.length; i += 100) {
    await db.insert(goalEntries).values(uniqueEntries.slice(i, i + 100));
  }

  console.log(`${uniqueEntries.length} goal entries created`);

  // Weight entries for Spencer (past 90 days, slight downtrend)
  const weightData: {
    userId: string;
    weight: string;
    date: string;
  }[] = [];
  let currentWeight = 195;
  for (let daysAgo = 90; daysAgo >= 0; daysAgo--) {
    if (Math.random() < 0.8) {
      currentWeight += (Math.random() - 0.55) * 1.5;
      const d = new Date(today);
      d.setDate(today.getDate() - daysAgo);
      weightData.push({
        userId: spencerId,
        weight: currentWeight.toFixed(1),
        date: d.toISOString().split("T")[0],
      });
    }
  }

  // Weight entries for Alex
  let alexWeight = 170;
  for (let daysAgo = 90; daysAgo >= 0; daysAgo--) {
    if (Math.random() < 0.7) {
      alexWeight += (Math.random() - 0.5) * 1.2;
      const d = new Date(today);
      d.setDate(today.getDate() - daysAgo);
      weightData.push({
        userId: alexId,
        weight: alexWeight.toFixed(1),
        date: d.toISOString().split("T")[0],
      });
    }
  }

  await db.insert(weightEntries).values(weightData);
  console.log(`${weightData.length} weight entries created`);

  // Friendships: Spencer <-> Alex (accepted), Spencer <-> Jordan (accepted)
  await db.insert(friendships).values([
    {
      requesterId: spencerId,
      addresseeId: alexId,
      status: "accepted" as const,
    },
    {
      requesterId: jordanId,
      addresseeId: spencerId,
      status: "accepted" as const,
    },
    { requesterId: alexId, addresseeId: jordanId, status: "pending" as const },
  ]);

  console.log("Friendships created");
  console.log("Done! Login with spencer@test.com / testtest");

  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
