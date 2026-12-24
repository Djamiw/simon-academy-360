import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  createReservationCore,
  ensureQrToken,
  findReservationByCode,
  publicTicket,
} from "@/lib/ticketing.server";
import {
  getDefaultAcademy,
  getPublicAcademyBySlug,
  moduleEnabled,
  publicAcademy,
} from "@/lib/tenant.server";

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const byAcademy = (academyId, query = {}) => ({ ...query, academy_id: academyId });

// Identité publique de l'académie par défaut (marque blanche).
export const getAcademyPublic = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const service = context.getBase44().asServiceRole;
  const academy = await getDefaultAcademy(service);
  return { academy: publicAcademy(academy) };
});

// Résolution publique par slug (/a/<slug>) — académies actives uniquement.
export const getAcademyBySlug = createServerFn({ method: "POST" })
  .validator(z.object({ slug: z.string().min(2).max(60) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const academy = await getPublicAcademyBySlug(service, data.slug);
    if (!academy) return null;
    return { academy: publicAcademy(academy) };
  });

// Vitrine publique d'une académie : mêmes contenus que l'accueil de référence
// (formations, événements, livres, podcasts, parcours), strictement limités à
// cette académie. Aucune donnée d'une autre académie n'est renvoyée.
export const getAcademyShowcase = createServerFn({ method: "POST" })
  .validator(z.object({ slug: z.string().min(2).max(60) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const academy = await getPublicAcademyBySlug(service, data.slug);
    if (!academy) return null;
    const [courses, events, media, paths] = await Promise.all([
      moduleEnabled(academy, "formations")
        ? service.entities.Course.filter(byAcademy(academy.id, { published: true }), { sort: "-students_count", limit: 12 })
        : [],
      moduleEnabled(academy, "conferences")
        ? service.entities.Event.filter(byAcademy(academy.id), { sort: "date", limit: 12 })
        : [],
      moduleEnabled(academy, "bibliotheque")
        ? service.entities.MediaItem.filter(byAcademy(academy.id), { sort: "-created_date", limit: 60 })
        : [],
      moduleEnabled(academy, "formations")
        ? service.entities.LearningPath.filter(byAcademy(academy.id), { limit: 6 })
        : [],
    ]);
    const now = Date.now();
    const upcoming = page(events)
      .filter((e) => e.status !== "terminé" && new Date(e.date).getTime() >= now)
      .sort((a, c) => new Date(a.date) - new Date(c.date))
      .slice(0, 3);
    const mediaList = page(media);
    return {
      academy: publicAcademy(academy),
      courses: page(courses),
      events: upcoming,
      books: mediaList.filter((m) => m.type === "livre" || m.type === "livre_audio").slice(0, 6),
      podcasts: mediaList.filter((m) => m.type === "podcast").slice(0, 6),
      paths: page(paths).map((p) => ({ ...p, duration: p.duration_label, steps: p.steps_count })),
    };
  });

// Home page: every section is fed by the published content of the default academy.
export const getHome = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const service = context.getBase44().asServiceRole;
  const academy = await getDefaultAcademy(service);
  const id = academy.id;
  const [courses, events, media, paths] = await Promise.all([
    moduleEnabled(academy, "formations")
      ? service.entities.Course.filter(byAcademy(id, { published: true }), { sort: "-students_count", limit: 6 })
      : [],
    moduleEnabled(academy, "conferences")
      ? service.entities.Event.filter(byAcademy(id), { sort: "date", limit: 20 })
      : [],
    moduleEnabled(academy, "bibliotheque")
      ? service.entities.MediaItem.filter(byAcademy(id), { sort: "-created_date", limit: 100 })
      : [],
    moduleEnabled(academy, "formations")
      ? service.entities.LearningPath.filter(byAcademy(id), { limit: 4 })
      : [],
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
    academy: publicAcademy(academy),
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
  const service = context.getBase44().asServiceRole;
  const academy = await getDefaultAcademy(service);
  if (!moduleEnabled(academy, "formations")) return { courses: [] };
  const courses = await service.entities.Course.filter(
    byAcademy(academy.id, { published: true }),
    { sort: "-students_count", limit: 100 }
  );
  return { courses: page(courses) };
});

// Public commercial information only: lesson content, videos and resources are
// never returned here (lessons are read server-side with the service role).
export const getCourseDetail = createServerFn({ method: "POST" })
  .validator(z.object({ slug: z.string().min(1).max(120) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const academy = await getDefaultAcademy(service);
    if (!moduleEnabled(academy, "formations")) return null;
    const found = page(
      await service.entities.Course.filter(
        byAcademy(academy.id, { slug: data.slug, published: true }),
        { limit: 1 }
      )
    );
    const course = found[0];
    if (!course) return null;
    const [modules, lessons] = await Promise.all([
      service.entities.Module.filter(byAcademy(academy.id, { course_id: course.id }), { sort: "position", limit: 60 }),
      service.entities.Lesson.filter(byAcademy(academy.id, { course_id: course.id }), { sort: "position", limit: 200 }),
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
  const service = context.getBase44().asServiceRole;
  const academy = await getDefaultAcademy(service);
  if (!moduleEnabled(academy, "conferences")) return { events: [] };
  const [events, tiers] = await Promise.all([
    service.entities.Event.filter(byAcademy(academy.id), { sort: "date", limit: 40 }),
    service.entities.TicketTier.filter(byAcademy(academy.id), { limit: 300 }),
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
    const service = context.getBase44().asServiceRole;
    const academy = await getDefaultAcademy(service);
    if (!moduleEnabled(academy, "conferences")) return null;
    let event = null;
    try {
      event = await service.entities.Event.get(data.id);
    } catch {
      event = null;
    }
    if (!event || event.academy_id !== academy.id) return null;
    const tiers = page(
      await service.entities.TicketTier.filter(
        byAcademy(academy.id, { event_id: event.id }),
        { sort: "price_fcfa", limit: 20 }
      )
    );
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
    const academy = await getDefaultAcademy(service);
    return createReservationCore(service, data, academy.id);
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
  const service = context.getBase44().asServiceRole;
  const academy = await getDefaultAcademy(service);
  if (!moduleEnabled(academy, "bibliotheque")) return { items: [] };
  const items = await service.entities.MediaItem.filter(byAcademy(academy.id), {
    sort: "-created_date",
    limit: 100,
  });
  return { items: page(items) };
});

export const getLiveSpace = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const service = context.getBase44().asServiceRole;
  const academy = await getDefaultAcademy(service);
  if (!moduleEnabled(academy, "lives")) return { lives: [] };
  const lives = await service.entities.LiveSession.filter(byAcademy(academy.id), {
    sort: "starts_at",
    limit: 30,
  });
  return { lives: page(lives) };
});

export const getPaths = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const service = context.getBase44().asServiceRole;
  const academy = await getDefaultAcademy(service);
  if (!moduleEnabled(academy, "formations")) return { paths: [], courses: [] };
  const [paths, courses] = await Promise.all([
    service.entities.LearningPath.filter(byAcademy(academy.id), { limit: 20 }),
    service.entities.Course.filter(byAcademy(academy.id, { published: true }), { limit: 60 }),
  ]);
  return { paths: page(paths), courses: page(courses) };
});

export const getAgents = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const service = context.getBase44().asServiceRole;
  const academy = await getDefaultAcademy(service);
  if (!moduleEnabled(academy, "agents")) return { agents: [], academyId: academy.id };
  const agents = await service.entities.AIAgent.filter(byAcademy(academy.id), { sort: "order", limit: 30 });
  return { agents: page(agents), academyId: academy.id };
});