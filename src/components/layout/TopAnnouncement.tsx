import React from 'react';
import { Clock, Phone, Sparkles } from 'lucide-react';
import { storeService } from '../../services/storeService';

export const TopAnnouncement: React.FC = () => {
  const settings = storeService.getSettings();

  return (
    <div className="hidden md:block bg-emerald-950 text-emerald-100 text-xs py-2 px-4 transition-colors border-b border-emerald-900/50">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-center md:text-left">
          <span className="inline-flex items-center gap-1 bg-emerald-800/80 text-emerald-200 text-[11px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider">
            <Sparkles className="w-3 h-3 text-amber-300" />
            Antar Kilat
          </span>
          <span className="truncate">
            {settings.announcementText}
          </span>
        </div>

        <div className="flex items-center gap-4 text-emerald-200 text-[11px] shrink-0">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-emerald-300" />
            <span>{settings.openingHours}</span>
          </div>
          <span className="hidden sm:inline text-emerald-700">•</span>
          <div className="flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-emerald-300" />
            <span>CS: {settings.whatsappNumber}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
