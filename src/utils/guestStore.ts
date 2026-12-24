import { EVENT, buildPersonalizedUrl } from "../config/event";

export type InviteStatus = "pending" | "sent";

export interface GuestInviteRecord {
  id: string;
  name: string;
  seats: string;
  note: string;
  status: InviteStatus;
  createdAt: number;
}

export interface ParsedBulkGuest {
  name: string;
  seats: string;
  note: string;
}

const STORAGE_KEY = "padharo_sa_host_guests_v1";
const TEMPLATE_KEY = "padharo_sa_wa_template_v1";

export const DEFAULT_WHATSAPP_TEMPLATE = `Padharo Sa, {guest}! You’re warmly invited to our New Year’s Eve celebration on {date} at {time}, {venue}.{note}\n\nOpen your invitation:\n{link}`;

export const TEMPLATE_TOKENS = [
  "{guest}",
  "{seats}",
  "{note}",
  "{date}",
  "{time}",
  "{venue}",
  "{link}",
] as const;

export function loadWhatsAppTemplate(): string {
  if (typeof window === "undefined") return DEFAULT_WHATSAPP_TEMPLATE;
  try {
    const saved = window.localStorage.getItem(TEMPLATE_KEY);
    return saved && saved.trim() ? saved : DEFAULT_WHATSAPP_TEMPLATE;
  } catch {
    return DEFAULT_WHATSAPP_TEMPLATE;
  }
}

export function saveWhatsAppTemplate(template: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TEMPLATE_KEY, template);
  } catch {
    // storage quota or private mode
  }
}

export function renderWhatsAppMessage(
  template: string,
  data: { guest: string; seats: string; note: string; link: string }
): string {
  const safeTemplate = template.trim() ? template : DEFAULT_WHATSAPP_TEMPLATE;
  const noteBlock = data.note.trim() ? `\n\n${data.note.trim()}` : "";
  return safeTemplate
    .replaceAll("{guest}", data.guest.trim() || "Friends & Family")
    .replaceAll("{seats}", data.seats)
    .replaceAll("{note}", noteBlock)
    .replaceAll("{date}", EVENT.dateLabel)
    .replaceAll("{time}", EVENT.timeLabel)
    .replaceAll("{venue}", EVENT.venue)
    .replaceAll("{link}", data.link)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeSeats(raw: string | undefined): string {
  if (!raw) return "2";
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === "6+" || cleaned.startsWith("6 or")) return "6 or more";
  const match = cleaned.match(/^([1-6])/);
  if (match) {
    const num = parseInt(match[1], 10);
    return num >= 6 ? "6 or more" : String(num);
  }
  const bigNum = parseInt(cleaned, 10);
  if (Number.isFinite(bigNum) && bigNum >= 6) return "6 or more";
  return "2";
}

/**
 * Parses pasted lines like:
 *  - Sharma Family
 *  - Mehta Family, 4
 *  - Verma Family - 3 | Coming from Jaipur
 *  - Kapoor Family, 6+
 */
export function parseBulkGuestInput(rawText: string): ParsedBulkGuest[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: ParsedBulkGuest[] = [];
  for (const line of lines) {
    // Split optional trailing note after "|"
    const [mainPart, ...noteParts] = line.split("|");
    const note = noteParts.join("|").trim().slice(0, 180);

    // Strip leading numbering like "1. " or "- "
    const cleanedMain = mainPart.replace(/^(\d+[.)]\s*|[-•*]\s*)/, "").trim();
    if (!cleanedMain) continue;

    // Detect trailing seat count separated by comma, tab, hyphen, or colon
    const seatMatch = cleanedMain.match(
      /^(.+?)(?:[,\t:]|\s+-\s+)\s*(\d+\s*\+?|\b6 or more\b)(?:\s*guests?|\s*seats?)?$/i
    );
    if (seatMatch) {
      const name = seatMatch[1].trim().slice(0, 80);
      if (name) {
        parsed.push({
          name,
          seats: normalizeSeats(seatMatch[2]),
          note,
        });
      }
    } else {
      parsed.push({
        name: cleanedMain.slice(0, 80),
        seats: "2",
        note,
      });
    }
  }
  return parsed;
}

export function loadGuestInvites(): GuestInviteRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is GuestInviteRecord =>
        item &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        typeof item.seats === "string" &&
        (item.status === "pending" || item.status === "sent")
    );
  } catch {
    return [];
  }
}

export function saveGuestInvites(list: GuestInviteRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // storage quota or private mode
  }
}

export function createInviteId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `g_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function computeExpectedSeats(list: GuestInviteRecord[]): {
  total: number;
  hasPlus: boolean;
} {
  let total = 0;
  let hasPlus = false;
  for (const item of list) {
    if (item.seats === "6 or more") {
      total += 6;
      hasPlus = true;
    } else {
      const n = parseInt(item.seats, 10);
      total += Number.isFinite(n) && n > 0 ? n : 1;
    }
  }
  return { total, hasPlus };
}

function escapeCsvCell(value: string): string {
  const needsQuotes = /[",\n\r]/.test(value);
  const safe = value.replace(/"/g, '""');
  return needsQuotes ? `"${safe}"` : safe;
}

export function exportGuestListCsv(list: GuestInviteRecord[]): void {
  const headers = ["Family / Guest Name", "Seats", "Status", "Personal Note", "Invite Link"];
  const rows = list.map((g) => {
    const link = buildPersonalizedUrl({
      guest: g.name,
      seats: g.seats,
      note: g.note,
    });
    return [g.name, g.seats, g.status === "sent" ? "Sent" : "Pending", g.note, link]
      .map(escapeCsvCell)
      .join(",");
  });
  const csv = [headers.join(","), ...rows].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "padharo-sa-guest-list.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
