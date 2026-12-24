import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  createReservationCore,
  ensureQrToken,
  findReservationByCode,
  publicTicket,
} from "@/lib/ticketing.server";

const ACADEMY_ID = "simon-academy";
const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);

// Home page: every section is fed by the published database content.
export const getHome = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const b = context.getBase44();
  const [courses, events, media, paths] = await Promise.all([
    b.entities.Course.filter({ published: true }, { sort: "-students_count", limit: 6 }),
    b.entities.Event.list("date", 20),
    b.entities.MediaItem.list("-created_date", 100),
    b.entities.LearningPath.list(undefined, 4),
  ]);

  const eventList = page(events);
  const now = Date.now();
  const upcoming = eventList
    .filter((e) => e.status !== "terminé" && new Date(e.date).getTime() >= now)
    .sort((a, c) => new Date(a.date) - new Date(c.date));
  const nextEvent = upcoming[0] ?? null;

  const mediaList = page(media);
  const books = mediaList.filter((m) => m.type === "livre" || m.type === "livre_audio").slice(0, 6);
  const podcasts = mediaList.filter((m) => m.type === "podcast").slice(0, 6);

  return {
    courses: page(courses),
    nextEvent,
    books,
    podcasts,
    paths: page(paths).map((p) => ({
      ...p,
      duration: p.duration_label,
      steps: p.steps_count,
    })),
  };
});

export const getCatalog = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const b = context.getBase44();
  const courses = await b.entities.Course.filter({ published: true }, { sort: "-students_count", limit: 100 });
  return { courses: page(courses) };
});

// Public commercial information only: lesson content, videos and resources are
// never returned here (lessons are read server-side with the service role).
export const getCourseDetail = createServerFn({ method: "POST" })
  .validator(z.object({ slug: z.string().min(1).max(120) }))
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const found = page(await b.entities.Course.filter({ slug: data.slug }, { limit: 1 }));
    const course = found[0];
    if (!course) return null;
    const service = b.asServiceRole;
    const [modules, lessons] = await Promise.all([
      b.entities.Module.filter({ course_id: course.id }, { sort: "position", limit: 60 }),
      service.entities.Lesson.filter({ course_id: course.id }, { sort: "position", limit: 200 }),
    ]);
    const publicLessons = page(lessons).map((l) => ({
      id: l.id,
      module_id: l.module_id,
      title: l.title,
      position: l.position,
      duration_min: l.duration_min,
      resources: l.resources ?? [],
    }));
    return { course, modules: page(modules), lessons: publicLessons };
  });

export const getEvents = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const b = context.getBase44();
  const [events, tiers] = await Promise.all([
    b.entities.Event.list("date", 40),
    b.entities.TicketTier.list(undefined, 300),
  ]);
  const tierList = page(tiers);
  return {
    events: page(events).map((e) => ({
      ...e,
      tiers: tierList.filter((t) => t.event_id === e.id).sort((a, b2) => a.price_fcfa - b2.price_fcfa),
    })),
  };
});

export const getEventDetail = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    let event = null;
    try {
      event = await b.entities.Event.get(data.id);
    } catch {
      event = null;
    }
    if (!event) return null;
    const tiers = page(await b.entities.TicketTier.filter({ event_id: event.id }, { sort: "price_fcfa", limit: 20 }));
    return { event, tiers };
  });

// Public booking: the server validates the event, the tier, availability, the
// quantity and computes the amount from the stored tier price. Payment stays simulated.
export const createReservation = createServerFn({ method: "POST" })
  .validator(
    z.object({
      eventId: z.string().min(1).max(80),
      tierId: z.string().min(1).max(80),
      participantName: z.string().min(2).max(80),
      email: z.string().email().max(120),
      phone: z.string().min(6).max(30),
      quantity: z.number().int().min(1).max(10),
      paymentMethod: z.enum(["Orange Money", "Moov Money", "Carte bancaire", "Paiement sur place"]),
    })
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    return createReservationCore(service, data);
  });

export const getReservationByCode = createServerFn({ method: "POST" })
  .validator(z.object({ code: z.string().min(4).max(40) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const found = await findReservationByCode(service, data.code);
    if (!found) return null;
    const withToken = await ensureQrToken(service, found);
    return publicTicket(withToken);
  });

export const getLibrary = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const b = context.getBase44();
  const items = await b.entities.MediaItem.list("-created_date", 100);
  return { items: page(items) };
});

export const getLiveSpace = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const b = context.getBase44();
  const lives = await b.entities.LiveSession.list("starts_at", 30);
  return { lives: page(lives) };
});

export const getPaths = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const b = context.getBase44();
  const [paths, courses] = await Promise.all([
    b.entities.LearningPath.list(undefined, 20),
    b.entities.Course.filter({ published: true }, { limit: 60 }),
  ]);
  return { paths: page(paths), courses: page(courses) };
});

export const getAgents = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const b = context.getBase44();
  const agents = await b.entities.AIAgent.list("order", 30);
  return { agents: page(agents), academyId: ACADEMY_ID };
});