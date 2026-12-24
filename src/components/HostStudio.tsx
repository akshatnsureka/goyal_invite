import { useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  ListPlus,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  EVENT,
  buildPersonalizedUrl,
  getWhatsAppShareUrl,
  type Personalization,
} from "../config/event";
import {
  DEFAULT_WHATSAPP_TEMPLATE,
  TEMPLATE_TOKENS,
  computeExpectedSeats,
  createInviteId,
  exportGuestListCsv,
  loadGuestInvites,
  loadWhatsAppTemplate,
  parseBulkGuestInput,
  renderWhatsAppMessage,
  saveGuestInvites,
  saveWhatsAppTemplate,
  type GuestInviteRecord,
  type InviteStatus,
} from "../utils/guestStore";

interface HostStudioProps {
  onPreviewGuest: (p: Personalization) => void;
  onExitToInvite: () => void;
}

type FilterTab = "all" | InviteStatus;
type StudioToolTab = "single" | "bulk" | "template";

export function HostStudio({
  onPreviewGuest,
  onExitToInvite,
}: HostStudioProps) {
  const [guests, setGuests] = useState<GuestInviteRecord[]>(() =>
    loadGuestInvites()
  );
  const [waTemplate, setWaTemplate] = useState<string>(() =>
    loadWhatsAppTemplate()
  );
  const [templateSaved, setTemplateSaved] = useState(false);

  const [toolTab, setToolTab] = useState<StudioToolTab>("single");

  // Single add/edit form
  const [name, setName] = useState("");
  const [seats, setSeats] = useState("2");
  const [note, setNote] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");

  // Bulk import form
  const [bulkText, setBulkText] = useState("");
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [bulkNotice, setBulkNotice] = useState("");

  // Guest list filters & actions
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const templateRef = useRef<HTMLTextAreaElement | null>(null);

  const persist = (next: GuestInviteRecord[]) => {
    setGuests(next);
    saveGuestInvites(next);
  };

  const seatStats = useMemo(() => computeExpectedSeats(guests), [guests]);
  const sentCount = useMemo(
    () => guests.filter((g) => g.status === "sent").length,
    [guests]
  );

  const filteredGuests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return guests.filter((g) => {
      if (filterTab !== "all" && g.status !== filterTab) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) || g.note.toLowerCase().includes(q)
      );
    });
  }, [guests, filterTab, searchQuery]);

  const draftUrl = useMemo(
    () =>
      buildPersonalizedUrl({
        guest: name.trim(),
        seats,
        note: note.trim(),
      }),
    [name, seats, note]
  );

  const parsedBulk = useMemo(() => parseBulkGuestInput(bulkText), [bulkText]);
  const existingNamesSet = useMemo(
    () => new Set(guests.map((g) => g.name.trim().toLowerCase())),
    [guests]
  );
  const bulkToImport = useMemo(() => {
    if (!skipDuplicates) return parsedBulk;
    const seen = new Set<string>(existingNamesSet);
    return parsedBulk.filter((entry) => {
      const key = entry.name.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [parsedBulk, skipDuplicates, existingNamesSet]);

  const skippedCount = parsedBulk.length - bulkToImport.length;

  const sampleGuest = guests[0] || {
    name: "Sharma Family",
    seats: "4",
    note: "Looking forward to celebrating together!",
  };
  const sampleLink = useMemo(
    () =>
      buildPersonalizedUrl({
        guest: sampleGuest.name,
        seats: sampleGuest.seats,
        note: sampleGuest.note,
      }),
    [sampleGuest.name, sampleGuest.seats, sampleGuest.note]
  );
  const liveTemplatePreview = useMemo(
    () =>
      renderWhatsAppMessage(waTemplate, {
        guest: sampleGuest.name,
        seats: sampleGuest.seats,
        note: sampleGuest.note,
        link: sampleLink,
      }),
    [waTemplate, sampleGuest.name, sampleGuest.seats, sampleGuest.note, sampleLink]
  );

  const resetForm = () => {
    setName("");
    setSeats("2");
    setNote("");
    setEditingId(null);
    setFormError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError("Enter a guest or family name to create an invite link.");
      nameInputRef.current?.focus();
      return;
    }

    if (editingId) {
      const updated = guests.map((g) =>
        g.id === editingId
          ? { ...g, name: trimmed, seats, note: note.trim() }
          : g
      );
      persist(updated);
      resetForm();
      return;
    }

    const record: GuestInviteRecord = {
      id: createInviteId(),
      name: trimmed,
      seats,
      note: note.trim(),
      status: "pending",
      createdAt: Date.now(),
    };
    persist([record, ...guests]);
    resetForm();
  };

  const handleBulkImport = () => {
    if (bulkToImport.length === 0) return;
    const now = Date.now();
    const newRecords: GuestInviteRecord[] = bulkToImport.map((entry, idx) => ({
      id: createInviteId(),
      name: entry.name,
      seats: entry.seats,
      note: entry.note,
      status: "pending",
      createdAt: now - idx,
    }));
    persist([...newRecords, ...guests]);
    setBulkNotice(
      `Imported ${newRecords.length} ${newRecords.length === 1 ? "guest" : "guests"}${
        skippedCount > 0 ? ` (${skippedCount} duplicate skipped)` : ""
      }.`
    );
    setBulkText("");
    window.setTimeout(() => setBulkNotice(""), 4000);
  };

  const handleTemplateChange = (next: string) => {
    setWaTemplate(next);
    saveWhatsAppTemplate(next);
    setTemplateSaved(true);
    window.setTimeout(() => setTemplateSaved(false), 1600);
  };

  const handleInsertToken = (token: string) => {
    const el = templateRef.current;
    if (!el) {
      handleTemplateChange(`${waTemplate}${token}`);
      return;
    }
    const start = el.selectionStart ?? waTemplate.length;
    const end = el.selectionEnd ?? waTemplate.length;
    const next = `${waTemplate.slice(0, start)}${token}${waTemplate.slice(end)}`;
    handleTemplateChange(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + token.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleEdit = (record: GuestInviteRecord) => {
    setToolTab("single");
    setEditingId(record.id);
    setName(record.name);
    setSeats(record.seats);
    setNote(record.note);
    setFormError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => nameInputRef.current?.focus(), 120);
  };

  const handleToggleStatus = (id: string) => {
    const updated = guests.map((g) =>
      g.id === id
        ? {
            ...g,
            status: g.status === "sent" ? ("pending" as const) : ("sent" as const),
          }
        : g
    );
    persist(updated);
  };

  const handleMarkSent = (id: string) => {
    const updated = guests.map((g) =>
      g.id === id ? { ...g, status: "sent" as const } : g
    );
    persist(updated);
  };

  const handleCopy = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1800);
  };

  const handleDeleteClick = (id: string) => {
    if (confirmDeleteId === id) {
      persist(guests.filter((g) => g.id !== id));
      setConfirmDeleteId(null);
      if (editingId === id) resetForm();
      return;
    }
    setConfirmDeleteId(id);
    window.setTimeout(() => {
      setConfirmDeleteId((prev) => (prev === id ? null : prev));
    }, 3500);
  };

  return (
    <div className="min-h-screen bg-[#0a0406] text-[#f5ecda] text-left">
      {/* Top Bar Contract */}
      <header className="sticky top-0 z-20 bg-[#0a0406]/92 backdrop-blur-md border-b border-[#d8b978]/20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-xl sm:text-2xl text-[#d8b978] whitespace-nowrap shrink-0">
              {EVENT.brand}
            </span>
            <span className="text-[#d8b978]/35 select-none" aria-hidden="true">
              /
            </span>
            <span className="font-ui text-xs sm:text-sm text-[#f5ecda]/75 truncate">
              Host Studio
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => exportGuestListCsv(guests)}
              disabled={guests.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#d8b978]/40 px-4 py-2 font-ui text-xs font-medium text-[#f5ecda] hover:border-[#f4dda4] hover:text-[#f4dda4] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Export CSV</span>
              <span className="sm:hidden">CSV</span>
            </button>
            <button
              type="button"
              onClick={onExitToInvite}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#d8b978] text-[#120307] px-4 py-2 font-ui text-xs font-medium hover:bg-[#f4dda4] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>View invitation</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
        {/* Intro Heading */}
        <section>
          <p className="font-ui text-[11px] tracking-[0.2em] uppercase text-[#d8b978]/85">
            Private link manager · {EVENT.dateLabel}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl text-[#f5ecda] mt-1">
            Guest Invitations
          </h1>
          <p className="font-serif-editorial text-lg sm:text-xl text-[#f5ecda]/75 mt-1 max-w-2xl">
            Create single or bulk personalized links, customize your WhatsApp message template, and track every family invited.
          </p>
        </section>

        {/* Summary Metrics Strip */}
        <section
          aria-label="Invitation summary"
          className="grid grid-cols-3 gap-4 sm:gap-8 border-y border-[#d8b978]/25 py-5"
        >
          <div>
            <p className="font-ui text-[11px] tracking-[0.16em] uppercase text-[#d8b978]/80">
              Families
            </p>
            <p className="font-display text-3xl sm:text-4xl text-[#f5ecda] mt-1 tabular-nums">
              {guests.length}
            </p>
          </div>
          <div>
            <p className="font-ui text-[11px] tracking-[0.16em] uppercase text-[#d8b978]/80">
              Expected seats
            </p>
            <p className="font-display text-3xl sm:text-4xl text-[#f5ecda] mt-1 tabular-nums">
              {seatStats.total}
              {seatStats.hasPlus ? "+" : ""}
            </p>
          </div>
          <div>
            <p className="font-ui text-[11px] tracking-[0.16em] uppercase text-[#d8b978]/80">
              Invites sent
            </p>
            <p className="font-display text-3xl sm:text-4xl text-[#f5ecda] mt-1 tabular-nums">
              {sentCount}
            </p>
          </div>
        </section>

        {/* Studio Tool Panel (Single | Bulk Paste | WhatsApp Template) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#16060b] border border-[#d8b978]/20 w-fit">
            <button
              type="button"
              onClick={() => setToolTab("single")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md font-ui text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                toolTab === "single"
                  ? "bg-[#d8b978] text-[#120307]"
                  : "text-[#f5ecda]/75 hover:text-[#f5ecda]"
              }`}
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              {editingId ? "Edit guest" : "Add guest"}
            </button>
            <button
              type="button"
              onClick={() => setToolTab("bulk")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md font-ui text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                toolTab === "bulk"
                  ? "bg-[#d8b978] text-[#120307]"
                  : "text-[#f5ecda]/75 hover:text-[#f5ecda]"
              }`}
            >
              <ListPlus className="w-3.5 h-3.5 shrink-0" />
              Paste list
            </button>
            <button
              type="button"
              onClick={() => setToolTab("template")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md font-ui text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                toolTab === "template"
                  ? "bg-[#d8b978] text-[#120307]"
                  : "text-[#f5ecda]/75 hover:text-[#f5ecda]"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              Message template
            </button>
          </div>

          <div className="rounded-xl bg-[#16060b] border border-[#d8b978]/25 p-5 sm:p-7">
            {toolTab === "single" && (
              <>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <h2 className="font-serif-editorial text-2xl font-semibold text-[#f5ecda]">
                    {editingId ? "Edit guest invite" : "Add a guest or family"}
                  </h2>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="inline-flex items-center gap-1 font-ui text-xs text-[#d8b978] hover:text-[#f4dda4] cursor-pointer whitespace-nowrap"
                    >
                      <X className="w-3.5 h-3.5" />
                      Cancel edit
                    </button>
                  )}
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-[1fr_180px] gap-4">
                    <label className="block">
                      <span className="font-ui text-[11px] tracking-[0.16em] uppercase text-[#d8b978]/85">
                        Guest or family name
                      </span>
                      <input
                        ref={nameInputRef}
                        type="text"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (formError) setFormError("");
                        }}
                        placeholder="e.g. Sharma Family"
                        className="mt-1.5 w-full rounded-lg border border-[#d8b978]/35 bg-[#0e0306] px-3.5 py-2.5 font-serif-editorial text-xl text-[#f5ecda] placeholder:text-[#f5ecda]/30 focus:outline-none focus:border-[#d8b978]"
                      />
                    </label>

                    <label className="block">
                      <span className="font-ui text-[11px] tracking-[0.16em] uppercase text-[#d8b978]/85">
                        Seats
                      </span>
                      <select
                        value={seats}
                        onChange={(e) => setSeats(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-[#d8b978]/35 bg-[#0e0306] px-3.5 py-2.5 font-serif-editorial text-xl text-[#f5ecda] focus:outline-none focus:border-[#d8b978]"
                      >
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4</option>
                        <option value="5">5</option>
                        <option value="6 or more">6 or more</option>
                      </select>
                    </label>
                  </div>

                  <label className="block">
                    <span className="font-ui text-[11px] tracking-[0.16em] uppercase text-[#d8b978]/85">
                      Personal note (optional)
                    </span>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g. Can’t wait to celebrate together over dinner!"
                      className="mt-1.5 w-full rounded-lg border border-[#d8b978]/35 bg-[#0e0306] px-3.5 py-2.5 font-serif-editorial text-lg text-[#f5ecda] placeholder:text-[#f5ecda]/30 focus:outline-none focus:border-[#d8b978]"
                    />
                  </label>

                  {formError && (
                    <p role="alert" className="font-ui text-xs text-[#ff8b94]">
                      {formError}
                    </p>
                  )}

                  {name.trim() && (
                    <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-ui text-[#f5ecda]/70">
                      <span className="truncate select-all">{draftUrl}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy("draft", draftUrl)}
                        className="inline-flex items-center gap-1.5 text-[#d8b978] hover:text-[#f4dda4] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {copiedId === "draft" ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy preview link
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-full bg-[#d8b978] text-[#120307] px-6 py-2.5 font-ui text-sm font-medium hover:bg-[#f4dda4] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      {editingId ? "Save changes" : "Save guest & link"}
                    </button>
                    {name.trim() && (
                      <button
                        type="button"
                        onClick={() =>
                          onPreviewGuest({
                            guest: name.trim(),
                            seats,
                            note: note.trim(),
                          })
                        }
                        className="inline-flex items-center gap-2 rounded-full border border-[#d8b978]/40 px-5 py-2.5 font-ui text-sm text-[#f5ecda] hover:border-[#f4dda4] hover:text-[#f4dda4] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ExternalLink className="w-4 h-4 shrink-0" />
                        Preview envelope
                      </button>
                    )}
                  </div>
                </form>
              </>
            )}

            {toolTab === "bulk" && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-serif-editorial text-2xl font-semibold text-[#f5ecda]">
                    Paste a list of guests
                  </h2>
                  <p className="font-ui text-xs text-[#f5ecda]/65 mt-1">
                    One family per line. Optionally add seats and a note: <span className="text-[#d8b978]">Sharma Family, 4 | Coming from Jaipur</span>
                  </p>
                </div>

                <textarea
                  rows={5}
                  value={bulkText}
                  onChange={(e) => {
                    setBulkText(e.target.value);
                    setBulkNotice("");
                  }}
                  placeholder={`Sharma Family, 4\nMehta Family - 3 | So glad you can make it!\nVerma Family\nKapoor Family, 6+`}
                  className="w-full rounded-lg border border-[#d8b978]/35 bg-[#0e0306] px-3.5 py-3 font-ui text-sm text-[#f5ecda] placeholder:text-[#f5ecda]/30 focus:outline-none focus:border-[#d8b978]"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 font-ui text-xs text-[#f5ecda]/80 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={skipDuplicates}
                      onChange={(e) => setSkipDuplicates(e.target.checked)}
                      className="accent-[#d8b978]"
                    />
                    Skip names already in my list
                  </label>

                  <span className="font-ui text-xs text-[#d8b978] tabular-nums">
                    {parsedBulk.length === 0
                      ? "Nothing parsed yet"
                      : `${bulkToImport.length} ready to import${
                          skippedCount > 0 ? ` · ${skippedCount} duplicate skipped` : ""
                        }`}
                  </span>
                </div>

                {bulkToImport.length > 0 && (
                  <div className="divide-y divide-[#d8b978]/15 border-y border-[#d8b978]/15 max-h-48 overflow-y-auto">
                    {bulkToImport.slice(0, 20).map((entry, idx) => (
                      <div
                        key={`${entry.name}-${idx}`}
                        className="py-2 flex items-center justify-between gap-4 font-ui text-xs"
                      >
                        <div className="min-w-0">
                          <span className="text-[#f5ecda] font-medium truncate block">
                            {entry.name}
                          </span>
                          {entry.note && (
                            <span className="text-[#f5ecda]/55 truncate block">
                              {entry.note}
                            </span>
                          )}
                        </div>
                        <span className="text-[#d8b978]/85 tabular-nums whitespace-nowrap shrink-0">
                          {entry.seats === "1" ? "1 seat" : `${entry.seats} seats`}
                        </span>
                      </div>
                    ))}
                    {bulkToImport.length > 20 && (
                      <p className="py-2 font-ui text-xs text-[#f5ecda]/55">
                        +{bulkToImport.length - 20} more families…
                      </p>
                    )}
                  </div>
                )}

                {bulkNotice && (
                  <p role="status" className="font-ui text-xs text-[#7ad19a]">
                    {bulkNotice}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleBulkImport}
                    disabled={bulkToImport.length === 0}
                    className="inline-flex items-center gap-2 rounded-full bg-[#d8b978] text-[#120307] px-6 py-2.5 font-ui text-sm font-medium hover:bg-[#f4dda4] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <ListPlus className="w-4 h-4 shrink-0" />
                    Import {bulkToImport.length > 0 ? bulkToImport.length : ""} {bulkToImport.length === 1 ? "guest" : "guests"}
                  </button>
                  {bulkText && (
                    <button
                      type="button"
                      onClick={() => setBulkText("")}
                      className="font-ui text-xs text-[#f5ecda]/65 hover:text-[#f5ecda] cursor-pointer whitespace-nowrap"
                    >
                      Clear text
                    </button>
                  )}
                </div>
              </div>
            )}

            {toolTab === "template" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif-editorial text-2xl font-semibold text-[#f5ecda]">
                      WhatsApp message template
                    </h2>
                    <p className="font-ui text-xs text-[#f5ecda]/65 mt-1">
                      Every WhatsApp button below uses this message with each family’s details filled in automatically.
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {templateSaved && (
                      <span className="font-ui text-xs text-[#7ad19a]">
                        Saved
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleTemplateChange(DEFAULT_WHATSAPP_TEMPLATE)}
                      className="inline-flex items-center gap-1.5 font-ui text-xs text-[#d8b978] hover:text-[#f4dda4] cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      Reset default
                    </button>
                  </div>
                </div>

                {/* Clickable placeholder tokens */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-ui text-[11px] text-[#f5ecda]/55 mr-1">
                    Insert:
                  </span>
                  {TEMPLATE_TOKENS.map((token) => (
                    <button
                      key={token}
                      type="button"
                      onClick={() => handleInsertToken(token)}
                      className="rounded-md border border-[#d8b978]/30 bg-[#0e0306] px-2.5 py-1 font-ui text-xs text-[#d8b978] hover:border-[#f4dda4] hover:text-[#f4dda4] transition-colors cursor-pointer"
                    >
                      {token}
                    </button>
                  ))}
                </div>

                <textarea
                  ref={templateRef}
                  rows={5}
                  value={waTemplate}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                  className="w-full rounded-lg border border-[#d8b978]/35 bg-[#0e0306] px-3.5 py-3 font-ui text-sm text-[#f5ecda] leading-relaxed focus:outline-none focus:border-[#d8b978]"
                />

                <div className="border-t border-[#d8b978]/20 pt-4">
                  <p className="font-ui text-[11px] tracking-[0.16em] uppercase text-[#d8b978]/80 mb-2">
                    Live preview ({sampleGuest.name})
                  </p>
                  <p className="font-ui text-sm text-[#f5ecda]/85 whitespace-pre-wrap leading-relaxed bg-[#0e0306]/70 border border-[#d8b978]/15 rounded-lg p-3.5">
                    {liveTemplatePreview}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Saved Guest List */}
        <section aria-label="Saved guest list" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#16060b] border border-[#d8b978]/20 w-fit">
              {(["all", "pending", "sent"] as FilterTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterTab(tab)}
                  className={`px-3.5 py-1.5 rounded-md font-ui text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    filterTab === tab
                      ? "bg-[#d8b978] text-[#120307]"
                      : "text-[#f5ecda]/70 hover:text-[#f5ecda]"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#d8b978]/65 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search guests…"
                className="w-full rounded-lg border border-[#d8b978]/25 bg-[#16060b] pl-9 pr-3 py-2 font-ui text-sm text-[#f5ecda] placeholder:text-[#f5ecda]/35 focus:outline-none focus:border-[#d8b978]"
              />
            </div>
          </div>

          {guests.length === 0 ? (
            <div className="border-y border-[#d8b978]/20 py-14 text-center">
              <p className="font-serif-editorial text-2xl text-[#f5ecda]">
                No guest links saved yet
              </p>
              <p className="font-ui text-sm text-[#f5ecda]/65 mt-1">
                Add a single family or paste a whole list above to generate personalized links.
              </p>
              <button
                type="button"
                onClick={() => {
                  setToolTab("single");
                  window.setTimeout(() => nameInputRef.current?.focus(), 60);
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#d8b978] text-[#120307] px-5 py-2 font-ui text-xs font-medium hover:bg-[#f4dda4] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add first guest
              </button>
            </div>
          ) : filteredGuests.length === 0 ? (
            <div className="border-y border-[#d8b978]/20 py-10 text-center">
              <p className="font-ui text-sm text-[#f5ecda]/70">
                No guests match the current filter.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#d8b978]/20 border-y border-[#d8b978]/20">
              {filteredGuests.map((item) => {
                const url = buildPersonalizedUrl({
                  guest: item.name,
                  seats: item.seats,
                  note: item.note,
                });
                const renderedMsg = renderWhatsAppMessage(waTemplate, {
                  guest: item.name,
                  seats: item.seats,
                  note: item.note,
                  link: url,
                });
                const isCopied = copiedId === item.id;
                const isConfirmingDelete = confirmDeleteId === item.id;

                return (
                  <div
                    key={item.id}
                    className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-[#16060b]/70 transition-colors px-2 -mx-2 rounded-lg"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <span className="font-serif-editorial text-2xl font-semibold text-[#f5ecda] truncate">
                          {item.name}
                        </span>
                        <span className="text-[#d8b978]/40" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-ui text-xs text-[#f5ecda]/75 tabular-nums whitespace-nowrap">
                          {item.seats === "1"
                            ? "1 seat"
                            : `${item.seats} seats`}
                        </span>
                        <span className="text-[#d8b978]/40" aria-hidden="true">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(item.id)}
                          title="Click to toggle sent status"
                          className={`font-ui text-xs font-medium cursor-pointer underline-offset-4 hover:underline whitespace-nowrap ${
                            item.status === "sent"
                              ? "text-[#7ad19a]"
                              : "text-[#e9bf72]"
                          }`}
                        >
                          {item.status === "sent" ? "Sent" : "Pending"}
                        </button>
                      </div>
                      {item.note && (
                        <p className="font-serif-editorial italic text-base text-[#f5ecda]/65 truncate mt-0.5">
                          “{item.note}”
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, url)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#d8b978]/35 px-3.5 py-1.5 font-ui text-xs text-[#f5ecda] hover:border-[#f4dda4] hover:text-[#f4dda4] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 shrink-0" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 shrink-0" />
                            Copy link
                          </>
                        )}
                      </button>

                      <a
                        href={getWhatsAppShareUrl(url, item.name, renderedMsg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => handleMarkSent(item.id)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#d8b978] text-[#120307] px-3.5 py-1.5 font-ui text-xs font-medium hover:bg-[#f4dda4] transition-colors whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5 shrink-0" />
                        WhatsApp
                      </a>

                      <button
                        type="button"
                        onClick={() =>
                          onPreviewGuest({
                            guest: item.name,
                            seats: item.seats,
                            note: item.note,
                          })
                        }
                        aria-label={`Preview invitation for ${item.name}`}
                        title="Preview envelope"
                        className="p-2 rounded-full text-[#f5ecda]/70 hover:text-[#f4dda4] hover:bg-[#d8b978]/10 transition-colors cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleEdit(item)}
                        aria-label={`Edit ${item.name}`}
                        title="Edit guest"
                        className="p-2 rounded-full text-[#f5ecda]/70 hover:text-[#f4dda4] hover:bg-[#d8b978]/10 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteClick(item.id)}
                        aria-label={`Delete ${item.name}`}
                        title={isConfirmingDelete ? "Click again to confirm delete" : "Delete guest"}
                        className={`inline-flex items-center gap-1 rounded-full transition-colors cursor-pointer font-ui text-xs whitespace-nowrap ${
                          isConfirmingDelete
                            ? "bg-[#8f162c] text-[#f5ecda] px-3 py-1.5"
                            : "p-2 text-[#f5ecda]/60 hover:text-[#ff8b94] hover:bg-[#8f162c]/20"
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        {isConfirmingDelete && <span>Confirm</span>}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <p className="font-ui text-xs text-[#f5ecda]/50 pt-2">
            Saved privately in this browser’s local storage. Use Export CSV to keep a backup or share the list with your other devices.
          </p>
        </section>
      </main>
    </div>
  );
}
