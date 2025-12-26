import React from 'react';
import { X, Clock, Calendar as CalendarIcon, StickyNote, Info } from 'lucide-react';
import { DayEvent, DayNote } from '../types';

interface EventDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: DayEvent | null;
  shiftName?: string | null;
}

export const EventDetailsModal: React.FC<EventDetailsModalProps> = ({
  isOpen,
  onClose,
  event,
  shiftName
}) => {
  if (!isOpen || !event) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 w-full max-w-sm rounded-2xl border border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header with Card Color */}
        <div 
            className="p-4 border-b border-slate-800 flex items-center justify-between"
            style={{ backgroundColor: `${event.color}15`, borderColor: `${event.color}30` }}
        >
           <div className="flex items-center gap-2" style={{ color: event.color }}>
               <Info size={20} />
               <span className="font-bold">Detalhes do Evento</span>
           </div>
           <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-full">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
            
            {/* Main Info */}
            <div>
                <div className="flex items-center gap-2 mb-1">
                    <span 
                        className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider text-white"
                        style={{ backgroundColor: event.color }}
                    >
                        {event.type === 'Work' ? 'Jornada' : 
                         event.type === 'DayOff' ? 'Folga' : 
                         event.type === 'Vacation' ? 'Férias' : 
                         event.type === 'License' ? 'Licença' :
                         event.type === 'Unemployment' ? 'Seguro Desemprego' : 'Outro'}
                    </span>
                    {shiftName && (
                        <span className="text-xs text-slate-400 border border-slate-700 px-2 rounded-md">
                            {shiftName}
                        </span>
                    )}
                </div>
                <h2 className="text-2xl font-bold text-white">{event.title}</h2>
                <div className="flex items-center gap-2 text-slate-400 text-sm mt-2">
                    <CalendarIcon size={14} />
                    {new Date(event.date + 'T12:00:00').toLocaleDateString('pt-BR', { dateStyle: 'full' })}
                </div>
                {event.startTime && (
                    <div className="flex items-center gap-2 text-blue-400 text-sm font-mono mt-1">
                        <Clock size={14} />
                        {event.startTime} - {event.endTime}
                    </div>
                )}
            </div>

            {/* Description if any */}
            {event.description && (
                <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
                    <p className="text-sm text-slate-300 italic">"{event.description}"</p>
                </div>
            )}

            {/* Notes Section */}
            {event.notes && event.notes.length > 0 && (
                <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                        <StickyNote size={16} /> Notas Adicionadas
                    </h3>
                    <div className="space-y-2 max-h-[200px] overflow-y-auto">
                        {event.notes.map((note) => (
                            <div key={note.id} className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-lg">
                                <p className="text-sm text-amber-100">{note.content}</p>
                                <p className="text-[10px] text-amber-500/60 mt-1 text-right">
                                    {new Date(note.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {(!event.notes || event.notes.length === 0) && (
                <p className="text-center text-xs text-slate-600 py-4">Nenhuma nota anexada.</p>
            )}

        </div>
      </div>
    </div>
  );
};
