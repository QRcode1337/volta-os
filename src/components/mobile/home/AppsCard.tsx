'use client';
// Apps launcher for the phone home: every micro app, grouped like the desktop launcher (APP_GROUPS). Without it the
// only route to apps such as Briefing or Music was the "More" sheet, so they looked missing on a phone.

import Link from 'next/link';
import { LayoutGrid } from 'lucide-react';
import { MicroAppIcon } from '@/components/dashboard/widgets/MicroAppIcon';
import { APP_GROUPS, MICRO_APPS } from '@/lib/mock-data';
import { Chip, MCard } from './parts';

/** "VOLTA Briefing" → "Briefing": the tile is too narrow for the prefix, and every app carries it. */
const shortName = (name: string) => name.replace(/^VOLTA\s+/, '');

export function AppsCard() {
  return (
    <MCard title="Apps" icon={<LayoutGrid size={14} strokeWidth={2.2} />} headerExtra={<Chip>{MICRO_APPS.length}</Chip>} bodyClassName="flex flex-col gap-3">
      {APP_GROUPS.map((group) => {
        const apps = MICRO_APPS.filter((a) => a.group === group.id);
        if (apps.length === 0) return null;
        return (
          <div key={group.id}>
            <h3 className="pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">{group.label}</h3>
            <ul className="grid grid-cols-4 gap-x-1 gap-y-2">
              {apps.map((app) => (
                <li key={app.id} className="min-w-0">
                  <Link
                    href={app.route}
                    title={app.subtitle}
                    className="flex min-h-[68px] flex-col items-center gap-1.5 rounded-lg px-0.5 py-1.5 outline-none active:bg-panel-hover/60 focus-visible:ring-2 focus-visible:ring-orange/50"
                  >
                    <MicroAppIcon type={app.iconType} color={app.accentColor} size={34} className={app.sample ? 'opacity-70 saturate-50' : undefined} />
                    <span className="w-full truncate text-center text-[11px] font-medium leading-tight text-paper">{shortName(app.name)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </MCard>
  );
}
