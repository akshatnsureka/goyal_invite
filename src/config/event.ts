export interface EventDetails {
  event: string;
  brand: string;
  dateLabel: string;
  weekday: string;
  monthYear: string;
  dayNumber: string;
  timeLabel: string;
  venue: string;
  city: string;
  dress: string;
  dressNote: string;
  hosts: string;
  phone: string;
  /** ISO timestamp for 31 Dec 2026 7:00 PM IST (+05:30) */
  startIso: string;
  /** ISO timestamp for 1 Jan 2027 1:00 AM IST (+05:30) */
  endIso: string;
}

export const EVENT: EventDetails = {
  event: "New Year’s Eve Party",
  brand: "Padharo Sa",
  dateLabel: "31st December 2026",
  weekday: "Thursday",
  monthYear: "December 2026",
  dayNumber: "31",
  timeLabel: "7:00 PM",
  venue: "Navgrah Colony, Ajmer",
  city: "Ajmer, Rajasthan",
  dress: "Elegant",
  dressNote: "Evening festive · Burgundy, black, ivory & gold welcomed",
  hosts: "Rajesh & Sangeeta Goyal",
  phone: "919425053093",
  startIso: "2026-12-31T19:00:00+05:30",
  endIso: "2027-01-01T01:00:00+05:30",
};

export const ARTWORK = {
  envelope: "/src/assets/images/royal_envelope_art_1798143323512.jpg",
  doorLeft: "/src/assets/images/haveli_door_left_1798143323660.jpg",
  elephant: "/src/assets/images/royal_elephant_guardian_1798143324252.jpg",
  welcomeHost: "/src/assets/images/rajasthani_musician_welcome_1798143324023.jpg",
  courtyard: "/src/assets/images/courtyard_glow_interior_1798143325797.jpg",
  crest: "/src/assets/images/ticket_crest_emblem_1798143325847.jpg",
  coffeeGlass: "/src/assets/images/celebration_glass_painted_1798145181321.jpg",
} as const;

export interface Personalization {
  guest: string;
  seats: string;
  note: string;
}

export function readPersonalization(): Personalization {
  if (typeof window === "undefined") {
    return { guest: "", seats: "2", note: "" };
  }
  const params = new URLSearchParams(window.location.search);
  const rawGuest = (params.get("guest") || "").trim().slice(0, 80);
  return {
    guest: rawGuest,
    seats: "2",
    note: "",
  };
}

export function buildPersonalizedUrl(p: Personalization): string {
  const cleanPath =
    window.location.pathname.replace(/\/host\/?$/i, "/") || "/";
  const url = new URL(window.location.origin + cleanPath);
  if (p.guest.trim()) url.searchParams.set("guest", p.guest.trim());
  return url.toString();
}

export function generateTicketId(name: string): string {
  const clean = name.trim() || "Guest";
  const hash = [...clean].reduce(
    (acc, ch) => (acc * 31 + (ch.codePointAt(0) || 0)) % 9000,
    7
  );
  return `PS-${1000 + hash}`;
}

export function getGoogleMapsUrl(): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${EVENT.venue}, ${EVENT.city}`
  )}`;
}

export function getWhatsAppRsvpUrl(
  name: string,
  guests: string,
  message: string,
  dietary?: string,
  songRequest?: string
): string {
  const lines = [
    "Padharo Sa RSVP",
    `Name: ${name.trim()}`,
    `Guests: ${guests}`,
  ];
  if (dietary && dietary !== "No preference") {
    lines.push(`Dietary preference: ${dietary}`);
  }
  if (songRequest?.trim()) {
    lines.push(`Song request: ${songRequest.trim()}`);
  }
  if (message.trim()) {
    lines.push(`Message: ${message.trim()}`);
  }
  lines.push("We’re in for 31st December!");
  return `https://wa.me/${EVENT.phone}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function getWhatsAppShareUrl(
  customUrl?: string,
  guestName?: string,
  customMessage?: string
): string {
  if (customMessage && customMessage.trim()) {
    return `https://wa.me/?text=${encodeURIComponent(customMessage.trim())}`;
  }
  const targetUrl = customUrl || (typeof window !== "undefined" ? window.location.href : "");
  const greeting = guestName?.trim()
    ? `Padharo Sa, ${guestName.trim()}!`
    : "Padharo Sa!";
  const text = `${greeting} You’re warmly invited to our New Year’s Eve celebration on ${EVENT.dateLabel} at ${EVENT.timeLabel}, ${EVENT.venue}.\n\nOpen your invitation:\n${targetUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function toIcsUtc(iso: string): string {
  return new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

export function downloadCalendarIcs(): void {
  const dtStart = toIcsUtc(EVENT.startIso);
  const dtEnd = toIcsUtc(EVENT.endIso);
  const dtStamp = toIcsUtc(new Date().toISOString());
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Padharo Sa//New Year Eve 2026//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:padharo-sa-2026-nye@ajmer`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${EVENT.brand}: ${EVENT.event}`,
    `LOCATION:${EVENT.venue}, ${EVENT.city}`,
    `DESCRIPTION:Hosted by ${EVENT.hosts}. Dress code: ${EVENT.dress} (${EVENT.dressNote}).`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "padharo-sa-nye-2026.ics";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function getGoogleCalendarUrl(): string {
  const dates = `${toIcsUtc(EVENT.startIso)}/${toIcsUtc(EVENT.endIso)}`;
  const details = `Hosted by ${EVENT.hosts}. Dress code: ${EVENT.dress} (${EVENT.dressNote}).`;
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    `${EVENT.brand}: ${EVENT.event}`
  )}&dates=${dates}&location=${encodeURIComponent(
    `${EVENT.venue}, ${EVENT.city}`
  )}&details=${encodeURIComponent(details)}`;
}
