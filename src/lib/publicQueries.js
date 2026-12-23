import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const ACADEMY_ID = "simon-academy";
const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);

export const getHome = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const b = context.getBase44();
  const [courses, events, tiers, media, lives] = await Promise.all([
    b.entities.Course.filter({ published: true }, { sort: "-students_count", limit: 24 }),
    b.entities.Event.list("-date", 6),
    b.entities.TicketTier.list(undefined, 200),
    b.entities.MediaItem.list("-created_date", 24),
    b.entities.LiveSession.list("starts_at", 12),
  ]);

  const eventList = page(events);
  const tierList = page(tiers);
  return {
    courses: page(courses),
    events: eventList.map((e) => ({
      ...e,
      tiers: tierList.filter((t) => t.event_id === e.id).sort((a, b2) => a.price_fcfa - b2.price_fcfa),
    })),
    media: page(media),
    lives: page(lives),
  };
});

export const getCatalog = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const b = context.getBase44();
  const courses = await b.entities.Course.filter({ published: true }, { sort: "-students_count", limit: 100 });
  return { courses: page(courses) };
});

export const getCourseDetail = createServerFn({ method: "POST" })
  .validator(z.object({ slug: z.string().min(1).max(120) }))
  .handler(async ({ data, context }) => {
    const b = context.getBase44();
    const found = page(await b.entities.Course.filter({ slug: data.slug }, { limit: 1 }));
    const course = found[0];
    if (!course) return null;
    const [modules, lessons] = await Promise.all([
      b.entities.Module.filter({ course_id: course.id }, { sort: "position", limit: 60 }),
      b.entities.Lesson.filter({ course_id: course.id }, { sort: "position", limit: 200 }),
    ]);
    return { course, modules: page(modules), lessons: page(lessons) };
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
    const tier = await service.entities.TicketTier.get(data.tierId);
    const event = await service.entities.Event.get(data.eventId);
    if (!tier || tier.event_id !== event.id) throw new Error("Billet introuvable");

    const remaining = (tier.quantity ?? 0) - (tier.sold ?? 0);
    if (remaining < data.quantity) throw new Error("Plus assez de places pour cette catégorie");

    const reference = `SA-${Date.now().toString(36).toUpperCase()}`;
    const code = `TKT-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;

    const reservation = await service.entities.Reservation.create({
      event_id: event.id,
      event_title: event.title,
      tier_id: tier.id,
      tier_name: tier.name,
      participant_name: data.participantName,
      email: data.email,
      phone: data.phone,
      quantity: data.quantity,
      amount_fcfa: (tier.price_fcfa ?? 0) * data.quantity,
      payment_method: data.paymentMethod,
      status: "confirmée",
      reference,
      code,
      checked_in: false,
    });

    await service.entities.TicketTier.update(tier.id, { sold: (tier.sold ?? 0) + data.quantity });
    await service.entities.Event.update(event.id, { seats_taken: (event.seats_taken ?? 0) + data.quantity });
    await service.entities.Payment.create({
      reference,
      kind: "billetterie",
      related_id: reservation.id,
      payer_name: data.participantName,
      amount_fcfa: (tier.price_fcfa ?? 0) * data.quantity,
      method: data.paymentMethod === "Paiement sur place" ? "Espèces" : data.paymentMethod,
      status: data.paymentMethod === "Paiement sur place" ? "en attente" : "payé",
      date: new Date().toISOString(),
    });

    return { reservation };
  });

export const getReservationByCode = createServerFn({ method: "POST" })
  .validator(z.object({ code: z.string().min(4).max(40) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const found = page(await service.entities.Reservation.filter({ code: data.code.trim().toUpperCase() }, { limit: 1 }));
    const r = found[0];
    if (!r) return null;
    return {
      id: r.id,
      event_title: r.event_title,
      tier_name: r.tier_name,
      participant_name: r.participant_name,
      quantity: r.quantity,
      amount_fcfa: r.amount_fcfa,
      status: r.status,
      reference: r.reference,
      code: r.code,
    };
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