import { lazy, Suspense } from "react";
import { priorities, statuses } from "@/api/types";
import { ButtonLink } from "@/components/ButtonLink";
import { Logo } from "@/components/Logo";
import SplitFlapText from "@/components/reactbits/SplitFlapText";
import { SignalLamps } from "@/components/SignalLamps";
import { StatusGlyph } from "@/components/StatusGlyph";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DemoSignIn } from "@/features/auth/DemoSignIn";
import { priorityLabels, statusLabels } from "@/lib/domain";
import { useDemoYard } from "./useDemoYard";

const YardCanvas = lazy(() => import("@/features/yard/YardCanvas"));

const TITLE_LENGTH = 20;
const STATUS_LENGTH = 11;

export function LandingPage() {
  const { wagons, latestTitle, latestStatus } = useDemoYard();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center justify-between px-4 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-1">
          <ThemeToggle />
          <ButtonLink to="/login" variant="ghost">
            Sign in
          </ButtonLink>
        </nav>
      </header>

      <main className="flex flex-1 flex-col">
        <section className="grid items-end gap-x-12 gap-y-8 px-4 pt-6 sm:px-8 sm:pt-10 lg:grid-cols-[1.15fr_1fr]">
          <h1 className="rise-in max-w-[13ch] text-[clamp(2.75rem,7.2vw,6.25rem)] leading-[0.97] font-black tracking-[-0.035em]">
            Get every task on the right track.
          </h1>
          <div className="rise-in grid max-w-md gap-6 pb-2 [animation-delay:90ms]">
            <p className="text-lg leading-relaxed">
              Switchyard is a project board you can watch. Each task is a wagon,
              each status is a track, and when a teammate moves something you
              see it roll.
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink to="/register" size="lg">
                Create an account
              </ButtonLink>
              <DemoSignIn variant="outline" />
            </div>
          </div>
        </section>

        <section
          aria-label="Example project"
          className="relative mt-8 min-h-[22rem] flex-1 overflow-hidden border-t bg-(--yard-ground)"
        >
          <Suspense fallback={null}>
            <YardCanvas wagons={wagons} />
          </Suspense>

          <div
            className="absolute top-4 left-4 grid gap-2 rounded-lg bg-board p-3 text-board-text sm:top-6 sm:left-8 sm:p-4"
            aria-hidden="true"
          >
            <FlapLine text={latestTitle} length={TITLE_LENGTH} />
            <FlapLine text={latestStatus} length={STATUS_LENGTH} />
          </div>
        </section>

        <section className="grid gap-8 border-t bg-card px-4 py-10 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1.3fr_1fr_1fr]">
          <div className="max-w-md">
            <h2 className="mb-2 text-2xl font-extrabold tracking-tight">
              How to read the yard
            </h2>
            <p className="text-muted-foreground">
              Work arrives on track 1 and leaves on track 4. The colour of a
              wagon is its priority. The same tasks are also there as a board
              and as a list.
            </p>
          </div>
          <dl className="grid content-start gap-2.5">
            {statuses.map((status, i) => (
              <div key={status} className="flex items-center gap-3">
                <dt className="flex w-20 items-center gap-2 font-mono text-sm text-muted-foreground">
                  Track {i + 1}
                </dt>
                <dd className="flex items-center gap-2 font-semibold">
                  <StatusGlyph status={status} />
                  {statusLabels[status]}
                </dd>
              </div>
            ))}
          </dl>
          <ul className="grid content-start gap-2">
            {priorities.map((priority) => (
              <li key={priority} className="flex items-center gap-3">
                <SignalLamps priority={priority} decorative className="h-6" />
                <span className="font-semibold">
                  {priorityLabels[priority]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}

function FlapLine({ text, length }: { text: string; length: number }) {
  return (
    <SplitFlapText
      text={text.toUpperCase().slice(0, length)}
      padTo={length}
      align="left"
      charset="alpha"
      flipsPerChar={3}
      flipDuration={90}
      stagger={14}
      loop={false}
      intro={false}
      fontSize="clamp(0.8rem, 1.5vw, 1.3rem)"
      gap={3}
      tileRadius={2}
      tileColor="var(--board-raised)"
      textColor="var(--board-text)"
    />
  );
}
