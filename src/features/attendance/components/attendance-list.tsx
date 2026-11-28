'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { CheckIcon, ListChecksIcon, Loader2Icon, MinusIcon, XIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { markAsRegistered, setPresence } from '../actions';
import { PRESENCE_LABEL, type PresenceStatus, type RosterRow } from '../lib';

const OPTIONS: { value: PresenceStatus; icon: typeof CheckIcon; active: string; hint: string }[] = [
  { value: 'present', icon: CheckIcon, active: 'border-success bg-success text-white hover:bg-success/90 hover:text-white', hint: 'war da' },
  { value: 'excused', icon: MinusIcon, active: 'border-warning bg-warning text-white hover:bg-warning/90 hover:text-white', hint: 'fehlt entschuldigt' },
  { value: 'absent', icon: XIcon, active: 'border-destructive bg-destructive text-white hover:bg-destructive/90 hover:text-white', hint: 'fehlt unentschuldigt' },
];

/**
 * An-/Abmeldungen und Anwesenheit. Pro Person: angemeldet/abgemeldet (von der Person)
 * und Da / Entschuldigt / Fehlt (von den Trainer:innen). Ein Klick auf die aktive Auswahl setzt sie zurück.
 */
export function AttendanceList({ sessionId, roster, canRecord }: { sessionId: string; roster: RosterRow[]; canRecord: boolean }) {
  const [rows, setRows] = useState(roster);
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const open = rows.filter((r) => r.presence === null).length;

  // Serverdaten übernehmen, wenn sie sich ändern
  const [prev, setPrev] = useState(roster);
  if (prev !== roster) {
    setPrev(roster);
    setRows(roster);
  }

  function choose(athlete: string, value: PresenceStatus) {
    const row = rows.find((r) => r.athlete === athlete)!;
    const next = row.presence === value ? null : value;
    setRows((rs) => rs.map((r) => (r.athlete === athlete ? { ...r, presence: next } : r)));
    setBusy(athlete);
    start(async () => {
      const res = await setPresence(sessionId, athlete, next);
      if (!res.ok) {
        toast.error(res.error);
        setRows((rs) => rs.map((r) => (r.athlete === athlete ? row : r)));
      }
      setBusy(null);
    });
  }

  function takeOver() {
    start(async () => {
      const res = await markAsRegistered(sessionId);
      if (res.ok) toast.success(res.data ? `${res.data} Personen erfasst.` : 'Alle sind schon erfasst.');
      else toast.error(res.error);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {canRecord && open > 0 && (
        <div className="flex flex-col gap-2 rounded-lg border border-dashed p-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Noch {open} {open === 1 ? 'Person' : 'Personen'} nicht erfasst. Tipp: Anmeldungen übernehmen (angemeldet = da, abgemeldet = entschuldigt), dann Abweichungen anpassen.
          </p>
          <Button variant="secondary" onClick={takeOver} disabled={pending} className="shrink-0">
            {pending && !busy ? <Loader2Icon className="animate-spin" /> : <ListChecksIcon />} Anmeldungen übernehmen
          </Button>
        </div>
      )}
      {!canRecord && <p className="text-sm text-muted-foreground">Die Anwesenheit kannst du ab dem Trainingstag erfassen.</p>}

      <ul className="divide-y rounded-lg border">
        {rows.map((r) => (
          <li key={r.athlete} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{r.athlete}</span>
                {r.rsvp === 'yes' ? <Badge variant="success">angemeldet</Badge> : <Badge variant="muted">abgemeldet</Badge>}
                {r.rsvp === 'yes' && r.presence === 'absent' && <Badge variant="destructive">nicht gekommen</Badge>}
                {r.rsvp === 'no' && r.presence === 'present' && <Badge variant="secondary">trotzdem gekommen</Badge>}
              </div>
              {r.reason && <p className="mt-0.5 text-sm text-muted-foreground">Grund: {r.reason}</p>}
            </div>
            {canRecord && (
              <div className="grid shrink-0 grid-cols-3 gap-1.5 sm:flex" role="group" aria-label={`Anwesenheit ${r.athlete}`}>
                {OPTIONS.map((o) => (
                  <Button
                    key={o.value}
                    size="sm"
                    variant="outline"
                    aria-pressed={r.presence === o.value}
                    title={o.hint}
                    disabled={busy === r.athlete}
                    onClick={() => choose(r.athlete, o.value)}
                    className={cn('sm:min-w-20', r.presence === o.value && o.active)}
                  >
                    <o.icon /> {PRESENCE_LABEL[o.value]}
                  </Button>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      {canRecord && (
        <p className="text-xs text-muted-foreground">Da = anwesend · Entschuldigt = fehlt mit Grund · Fehlt = unentschuldigt. Nochmals tippen setzt zurück.</p>
      )}
    </div>
  );
}
