import bcrypt from "bcrypt";
import { env } from "../src/config/env";
import { prisma } from "../src/lib/prisma";
import type { Prisma } from "./generated/client";
import type { Priority, Role, Status } from "./generated/enums";

/*
 * Adds a demo account with an invented team and two projects. It only ever
 * creates data, and does nothing when the demo account already exists.
 */
const DEMO_EMAIL = "demo@example.com";
const DEMO_PASSWORD = "switchyard-demo";
const DAY = 24 * 60 * 60 * 1000;

const people = {
  demo: { name: "Robin Vale", email: DEMO_EMAIL },
  mika: { name: "Mika Thorsen", email: "mika@example.com" },
  ines: { name: "Inês Quarto", email: "ines@example.com" },
  jun: { name: "Jun Abara", email: "jun@example.com" },
  sol: { name: "Sol Pereira", email: "sol@example.com" },
};
type Person = keyof typeof people;

type SeedTask = {
  title: string;
  status: Status;
  priority: Priority;
  assignee?: Person;
  dueInDays?: number;
  tags?: string[];
  description?: string;
  comments?: [author: Person, content: string][];
};

type SeedProject = {
  name: string;
  description: string;
  owner: Person;
  members: Partial<Record<Person, Exclude<Role, "OWNER">>>;
  tags: Record<string, string>;
  tasks: SeedTask[];
};

const projects: SeedProject[] = [
  {
    name: "Harbour ticketing",
    description: "Online tickets for the island ferries, in time for summer.",
    owner: "demo",
    members: { mika: "ADMIN", ines: "MEMBER", jun: "MEMBER", sol: "VIEWER" },
    tags: {
      payments: "#2456C8",
      mobile: "#0F7C8A",
      bug: "#C8102E",
      design: "#B0307A",
      research: "#B08900",
    },
    tasks: [
      {
        title: "Card payments fail when the session expires mid-checkout",
        status: "IN_PROGRESS",
        priority: "URGENT",
        assignee: "mika",
        dueInDays: 1,
        tags: ["bug", "payments"],
        description:
          "Passengers who leave the checkout open for **30 minutes** are charged, but receive no ticket.\n\n1. Open the checkout and wait\n2. Pay\n3. The confirmation page shows an error\n\nLooks like `confirmBooking` runs with an expired cart.",
        comments: [
          ["ines", "Happened to two people on Saturday. Both were refunded."],
          [
            "mika",
            "Reproduced. The cart is deleted before the payment returns.",
          ],
          ["demo", "Can we keep the cart until the payment has a final state?"],
        ],
      },
      {
        title: "Show remaining seats on the timetable",
        status: "IN_PROGRESS",
        priority: "HIGH",
        assignee: "demo",
        dueInDays: 4,
        tags: ["mobile"],
        comments: [
          ["jun", "The API already returns the capacity per sailing."],
        ],
      },
      {
        title: "Offline ticket in the phone wallet",
        status: "TODO",
        priority: "HIGH",
        assignee: "jun",
        dueInDays: 9,
        tags: ["mobile"],
        description:
          "There is no reception on the pier. The ticket has to open without a connection.",
      },
      {
        title: "Family fares: two adults and up to three children",
        status: "TODO",
        priority: "MEDIUM",
        dueInDays: 14,
        tags: ["payments"],
      },
      {
        title: "Interview harbour staff about boarding queues",
        status: "TODO",
        priority: "LOW",
        assignee: "ines",
        tags: ["research"],
      },
      {
        title: "Refund page for cancelled sailings",
        status: "TODO",
        priority: "URGENT",
        dueInDays: -1,
        tags: ["payments"],
      },
      {
        title: "Translate the timetable into Portuguese",
        status: "TODO",
        priority: "LOW",
      },
      {
        title: "Larger touch targets in the date picker",
        status: "IN_REVIEW",
        priority: "MEDIUM",
        assignee: "ines",
        dueInDays: 2,
        tags: ["design", "mobile"],
      },
      {
        title: "Scan tickets with the deckhand's phone",
        status: "IN_REVIEW",
        priority: "HIGH",
        assignee: "jun",
        dueInDays: 3,
        tags: ["mobile"],
        comments: [["sol", "Tested on the morning ferry, works in sunlight."]],
      },
      {
        title: "Choose a payment provider",
        status: "DONE",
        priority: "HIGH",
        assignee: "demo",
        tags: ["payments", "research"],
      },
      {
        title: "Timetable for the winter season",
        status: "DONE",
        priority: "MEDIUM",
        assignee: "ines",
      },
      {
        title: "Wrong price for bicycles on return trips",
        status: "DONE",
        priority: "URGENT",
        assignee: "mika",
        tags: ["bug"],
      },
      {
        title: "Colour and type for the ticket",
        status: "DONE",
        priority: "LOW",
        assignee: "ines",
        tags: ["design"],
      },
    ],
  },
  {
    name: "Rooftop garden",
    description: "Turn the flat roof of the workshop into a shared garden.",
    owner: "sol",
    members: { demo: "MEMBER", jun: "MEMBER" },
    tags: { building: "#D9730D", plants: "#2E7D4F" },
    tasks: [
      {
        title: "Ask an engineer how much weight the roof can carry",
        status: "DONE",
        priority: "URGENT",
        assignee: "sol",
        tags: ["building"],
      },
      {
        title: "Build six raised beds",
        status: "IN_PROGRESS",
        priority: "HIGH",
        assignee: "demo",
        dueInDays: 6,
        tags: ["building"],
      },
      {
        title: "Rainwater barrel and drip hoses",
        status: "TODO",
        priority: "MEDIUM",
        assignee: "jun",
        dueInDays: 12,
        tags: ["building"],
      },
      {
        title: "Order seedlings: tomatoes, chard, thyme",
        status: "TODO",
        priority: "LOW",
        tags: ["plants"],
      },
    ],
  },
];

async function createPeople() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, env.BCRYPT_ROUNDS);
  const ids = {} as Record<Person, string>;
  for (const [key, person] of Object.entries(people)) {
    const user = await prisma.user.create({
      data: { ...person, passwordHash },
    });
    ids[key as Person] = user.id;
  }
  return ids;
}

async function createProject(
  project: SeedProject,
  userIds: Record<Person, string>,
) {
  const memberships: Prisma.ProjectMemberUncheckedCreateWithoutProjectInput[] =
    Object.entries({
      [project.owner]: "OWNER" as Role,
      ...project.members,
    }).map(([person, role]) => ({ userId: userIds[person as Person], role }));
  const { id: projectId, tags } = await prisma.project.create({
    data: {
      name: project.name,
      description: project.description,
      ownerId: userIds[project.owner],
      projectMembers: { create: memberships },
      tags: {
        create: Object.entries(project.tags).map(([name, color]) => ({
          name,
          color,
        })),
      },
    },
    include: { tags: true },
  });
  const tagIds = new Map(tags.map((tag) => [tag.name, tag.id]));

  for (const [i, task] of project.tasks.entries()) {
    const createdAt = new Date(Date.now() - (project.tasks.length - i) * DAY);
    await prisma.task.create({
      data: {
        projectId,
        title: task.title,
        description: task.description,
        status: task.status,
        priority: task.priority,
        createdAt,
        createdById: userIds[project.owner],
        assigneeId: task.assignee && userIds[task.assignee],
        dueDate:
          task.dueInDays === undefined
            ? null
            : new Date(Date.now() + task.dueInDays * DAY),
        taskTags: {
          create: task.tags?.flatMap((name) => {
            const tagId = tagIds.get(name);
            return tagId ? [{ tagId }] : [];
          }),
        },
        comments: {
          create: task.comments?.map(([author, content], position) => {
            const writtenAt = new Date(
              createdAt.getTime() + (position + 1) * 3_600_000,
            );
            return {
              authorId: userIds[author],
              content,
              createdAt: writtenAt,
              updatedAt: writtenAt,
            };
          }),
        },
      },
    });
  }
}

async function seed() {
  const exists = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
  if (exists) {
    console.log("The demo account already exists, nothing to do.");
    return;
  }
  const userIds = await createPeople();
  for (const project of projects) await createProject(project, userIds);
  console.log(`Demo data created. Sign in as ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

try {
  await seed();
} finally {
  await prisma.$disconnect();
}
