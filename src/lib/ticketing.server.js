// Core ticketing logic, executed server-side only. Every function receives a
// Base44 client (usually the service-role client) and validates its own inputs.

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function randomChars(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i += 1) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

export function newQrToken() {
  return `SA1-${randomChars(6)}-${randomChars(6)}-${randomChars(6)}`;
}

async function getOrNull(service, entity, id) {
  try {
    return await entity.get(id);
  } catch (error) {
    if (error?.status === 404) return null;
    throw error;
  }
}

export async function findReservationByCode(service, rawCode, academyId) {
  const code = String(rawCode ?? "").trim().toUpperCase();
  if (!code) return null;
  const scope = (query) => (academyId ? { ...query, academy_id: academyId } : query);
  const byToken = page(await service.entities.Reservation.filter(scope({ qr_token: code }), { limit: 1 }))[0];
  if (byToken) return byToken;
  return page(await service.entities.Reservation.filter(scope({ code }), { limit: 1 }))[0] ?? null;
}

export async function ensureQrToken(service, reservation) {
  if (!reservation || reservation.qr_token) return reservation;
  const qr_token = newQrToken();
  await service.entities.Reservation.update(reservation.id, { qr_token });
  return { ...reservation, qr_token };
}

// Creates a reservation from a public request. The price is always computed from
// the stored ticket tier, the payment is flagged as simulated.
export async function createReservationCore(service, data, academyId) {
  const event = await getOrNull(service, service.entities.Event, data.eventId);
  if (!event) throw new Error("Événement introuvable");
  // Isolation : un événement d'une autre académie est traité comme introuvable.
  if (academyId && event.academy_id !== academyId) throw new Error("Événement introuvable");
  if (event.status === "terminé") throw new Error("Cet événement est terminé");
  if (event.status === "complet") throw new Error("Cet événement est complet");

  const tier = await getOrNull(service, service.entities.TicketTier, data.tierId);
  if (!tier || tier.event_id !== event.id) throw new Error("Catégorie de billet invalide");
  if (tier.academy_id && tier.academy_id !== event.academy_id) throw new Error("Catégorie de billet invalide");
  const eventAcademyId = event.academy_id ?? academyId ?? null;

  const quantity = Number(data.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    throw new Error("Nombre de places invalide (1 à 10)");
  }

  // Anti-doublon : même participant, même événement, même catégorie, moins de 60 secondes.
  const recent = page(
    await service.entities.Reservation.filter(
      {
        academy_id: eventAcademyId,
        event_id: event.id,
        email: data.email.trim().toLowerCase(),
        tier_id: tier.id,
        quantity,
      },
      { sort: "-created_date", limit: 1 }
    )
  )[0];
  if (recent && Date.now() - new Date(recent.created_date).getTime() < 60000) {
    return { reservation: recent, duplicate: true };
  }

  const tierRemaining = (tier.quantity ?? 0) - (tier.sold ?? 0);
  if (tierRemaining < quantity) throw new Error("Plus assez de places pour cette catégorie");

  const eventRemaining = (event.capacity ?? 0) - (event.seats_taken ?? 0);
  if (eventRemaining < quantity) throw new Error("Plus assez de places disponibles pour cet événement");

  const amount = (tier.price_fcfa ?? 0) * quantity;
  const onSite = data.paymentMethod === "Paiement sur place";
  const reference = `SA-${Date.now().toString(36).toUpperCase()}-${randomChars(4)}`;
  const code = `TKT-${randomChars(4)}-${randomChars(4)}`;
  const qr_token = newQrToken();

  const reservation = await service.entities.Reservation.create({
    academy_id: eventAcademyId,
    event_id: event.id,
    event_title: event.title,
    tier_id: tier.id,
    tier_name: tier.name,
    participant_name: data.participantName.trim(),
    email: data.email.trim().toLowerCase(),
    phone: data.phone.trim(),
    quantity,
    amount_fcfa: amount,
    payment_method: data.paymentMethod,
    payment_simulated: true,
    status: onSite ? "en attente" : "confirmée",
    reference,
    code,
    qr_token,
    checked_in: false,
    entries_used: 0,
  });

  await service.entities.TicketTier.update(tier.id, { sold: (tier.sold ?? 0) + quantity });
  await service.entities.Event.update(event.id, { seats_taken: (event.seats_taken ?? 0) + quantity });
  await service.entities.Payment.create({
    academy_id: eventAcademyId,
    reference,
    kind: "billetterie",
    related_id: reservation.id,
    payer_name: reservation.participant_name,
    amount_fcfa: amount,
    method: onSite ? "Espèces" : data.paymentMethod,
    status: onSite ? "en attente" : "payé",
    simulated: true,
    date: new Date().toISOString(),
  });

  return { reservation, duplicate: false };
}

export function publicTicket(reservation) {
  if (!reservation) return null;
  return {
    id: reservation.id,
    event_id: reservation.event_id,
    event_title: reservation.event_title,
    tier_name: reservation.tier_name,
    participant_name: reservation.participant_name,
    quantity: reservation.quantity ?? 1,
    entries_used: reservation.entries_used ?? 0,
    amount_fcfa: reservation.amount_fcfa,
    payment_method: reservation.payment_method,
    payment_simulated: reservation.payment_simulated ?? true,
    status: reservation.status,
    reference: reservation.reference,
    code: reservation.code,
    qr_token: reservation.qr_token,
  };
}

// Validates one entry for a reservation. Each reservation holds `quantity` entries;
// each call consumes one entry until the reservation is fully used.
export async function checkInCore(service, { code, eventId, academyId }) {
  const reservation = await findReservationByCode(service, code, academyId);
  if (!reservation) return { result: "introuvable" };

  if (eventId && reservation.event_id !== eventId) {
    return {
      result: "mauvais événement",
      reservation: publicTicket(reservation),
    };
  }

  if (reservation.status === "annulée") {
    return { result: "annulé", reservation: publicTicket(reservation) };
  }

  const quantity = reservation.quantity ?? 1;
  const used = reservation.entries_used ?? 0;
  if (used >= quantity || reservation.checked_in) {
    return {
      result: "déjà utilisé",
      reservation: publicTicket(reservation),
      checked_in_at: reservation.checked_in_at ?? null,
    };
  }

  const now = new Date().toISOString();
  const nextUsed = used + 1;
  const complete = nextUsed >= quantity;
  await service.entities.Reservation.update(reservation.id, {
    entries_used: nextUsed,
    checked_in: complete,
    checked_in_at: now,
    status: complete ? "utilisée" : reservation.status,
  });

  // Re-read to detect a simultaneous validation that won the race.
  const fresh = await getOrNull(service, service.entities.Reservation, reservation.id);
  if (!fresh || (fresh.entries_used ?? 0) !== nextUsed || fresh.checked_in_at !== now) {
    return { result: "déjà utilisé", reservation: publicTicket(fresh ?? reservation) };
  }

  return {
    result: "validé",
    reservation: publicTicket(fresh),
    remaining: quantity - nextUsed,
    checked_in_at: now,
  };
}