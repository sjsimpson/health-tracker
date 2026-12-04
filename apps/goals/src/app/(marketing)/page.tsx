import Link from "next/link";

import { Button } from "@repo/ui/components/button";

const features = [
  {
    title: "Set Goals",
    description:
      "Track calories, protein, steps, water intake, and gym sessions with daily or weekly targets.",
  },
  {
    title: "Log Progress",
    description:
      "Check in daily with actual numbers. See your streaks build and stay motivated.",
  },
  {
    title: "Track Weight",
    description:
      "Log your weight daily and visualize trends over time. Share publicly or keep private.",
  },
  {
    title: "Stay Accountable",
    description:
      "Connect with friends, see their daily progress, and hold each other accountable.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="container mx-auto px-4 py-24 text-center">
        <h1 className="text-5xl font-bold tracking-tight">
          Your health goals,
          <br />
          <span className="text-primary">tracked and shared</span>
        </h1>
        <p className="text-muted-foreground mx-auto mt-6 max-w-2xl text-lg">
          Set daily and weekly goals for calories, protein, steps, water, and
          gym sessions. Track your progress, build streaks, and stay accountable
          with friends.
        </p>
        <div className="mt-10 flex justify-center gap-4">
          <Button size="lg" render={<Link href="/register" />}>
            Get started for free
          </Button>
          <Button size="lg" variant="outline" render={<Link href="/login" />}>
            Sign in
          </Button>
        </div>
      </section>

      <section className="container mx-auto px-4 py-16">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <div key={feature.title} className="rounded-lg border p-6">
              <h3 className="font-semibold">{feature.title}</h3>
              <p className="text-muted-foreground mt-2 text-sm">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
