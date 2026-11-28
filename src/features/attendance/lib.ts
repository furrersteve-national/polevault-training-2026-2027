// An-/Abmeldung und Anwesenheit: reine Logik (Server und Browser)

export type RsvpStatus = 'yes' | 'no';
export type Rsvp = { session_id: string; athlete: string; status: RsvpStatus; reason: string; updated_at?: string };
/** Anwesenheit: da, entschuldigt oder fehlt (unentschuldigt) */
export type PresenceStatus = 'present' | 'excused' | 'absent';
export type Presence = { session_id: string; athlete: string; present: boolean; status?: PresenceStatus | null };

export const PRESENCE_LABEL: Record<PresenceStatus, string> = { present: 'Da', excused: 'Entschuldigt', absent: 'Fehlt' };

/** Ältere Einträge haben nur «present» */
export const statusOf = (p: Presence): PresenceStatus => p.status ?? (p.present ? 'present' : 'absent');

export type RosterRow = {
  athlete: string;
  rsvp: RsvpStatus; // ohne Eintrag: angemeldet (Standard)
  reason: string;
  presence: PresenceStatus | null; // null = noch nicht erfasst
};

export function buildRoster(sessionId: string, athletes: string[], rsvps: Rsvp[], presence: Presence[]): RosterRow[] {
  const names = new Set(athletes);
  // Auch inzwischen inaktive Personen anzeigen, wenn sie für dieses Training Daten haben
  rsvps.filter((r) => r.session_id === sessionId).forEach((r) => names.add(r.athlete));
  presence.filter((p) => p.session_id === sessionId).forEach((p) => names.add(p.athlete));
  return [...names]
    .sort((a, b) => a.localeCompare(b, 'de'))
    .map((athlete) => {
      const r = rsvps.find((x) => x.session_id === sessionId && x.athlete === athlete);
      const p = presence.find((x) => x.session_id === sessionId && x.athlete === athlete);
      return { athlete, rsvp: r?.status ?? 'yes', reason: r?.reason ?? '', presence: p ? statusOf(p) : null };
    });
}

export type RosterSummary = {
  total: number;
  registered: number;
  declined: number;
  recorded: boolean; // Anwesenheit wurde erfasst
  present: number;
  excused: number;
  absent: number; // fehlt unentschuldigt
  noShow: number; // angemeldet, aber unentschuldigt nicht gekommen
  cameAnyway: number; // abgemeldet, aber gekommen
};

export function summarize(roster: RosterRow[]): RosterSummary {
  const recorded = roster.some((r) => r.presence !== null);
  return {
    total: roster.length,
    registered: roster.filter((r) => r.rsvp === 'yes').length,
    declined: roster.filter((r) => r.rsvp === 'no').length,
    recorded,
    present: roster.filter((r) => r.presence === 'present').length,
    excused: roster.filter((r) => r.presence === 'excused').length,
    absent: roster.filter((r) => r.presence === 'absent').length,
    noShow: roster.filter((r) => r.rsvp === 'yes' && r.presence === 'absent').length,
    cameAnyway: roster.filter((r) => r.rsvp === 'no' && r.presence === 'present').length,
  };
}
