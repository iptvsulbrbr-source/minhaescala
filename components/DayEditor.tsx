import React, { useState, useEffect } from 'react';
import { DayEvent, EventType } from '../types';
import { Button } from './Button';
import { Input } from './Input';
import { Select } from './Select';
import { X, Clock, ArrowRightLeft, CalendarDays, Stethoscope, Palmtree } from 'lucide-react';
import { saveDayEvent, saveMultipleDayEvents, getSavedEventColors, getEventsForDate, deleteDayEvent } from '../services/storage';

interface DayEditorProps {
  isOpen: boolean;
  onClose: () => void;
  date: Date;
  existingEvent?: DayEvent;
  onSave: () => void;
}

export const DayEditor: React.FC<DayEditorProps> = ({ 
  isOpen, 
  onClose, 
  date, 
  existingEvent, 
  onSave 
}) => {
  const [type, setType] = useState<EventType>('Work');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  
  // Work Hours
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  
  // Ranges (Vacation / License / Unemployment)
  const [rangeStartDate, setRangeStartDate] = useState('');
  const [rangeEndDate, setRangeEndDate] = useState('');

  // Sick Note Specific
  const [sickDays, setSickDays] = useState('1');

  // Swap Logic (Folga Trocada)
  const [isSwapMode, setIsSwapMode] = useState(false);
  const [swapTargetDate, setSwapTargetDate] = useState('');

  // Need to know current colors to save correct one
  const [colors, setColors] = useState<Record<EventType, string> | null>(null);

  // Initialize form when opening
  useEffect(() => {
    if (isOpen) {
      setColors(getSavedEventColors());
      const dateStr = date.toISOString().split('T')[0];
      setRangeStartDate(dateStr);
      setRangeEndDate(dateStr);
      setSwapTargetDate('');
      setIsSwapMode(false);
      setSickDays('1');

      if (existingEvent) {
        setType(existingEvent.type);
        setTitle(existingEvent.title || '');
        setDescription(existingEvent.description || '');
        setStartTime(existingEvent.startTime || '');
        setEndTime(existingEvent.endTime || '');
      } else {
        // Defaults for new event
        setType('Work');
        setTitle('Trabalho Extra');
        setDescription('');
        setStartTime('08:00');
        setEndTime('18:00');
      }
    }
  }, [isOpen, existingEvent, date]);

  // Update default title based on type selection
  useEffect(() => {
    if (!existingEvent && type) {
       const titles: Record<string, string> = {
         'Work': 'Trabalho',
         'DayOff': 'Folga',
         'Vacation': 'Férias',
         'SickNote': 'Atestado',
         'Holiday': 'Feriado',
         'Note': 'Nota',
         'License': 'Licença',
         'Unemployment': 'Seguro Desemprego'
       };
       
       const currentTitleIsDefault = !title || Object.values(titles).includes(title) || title === 'Evento' || title === 'Folga Trocada';
       
       if (currentTitleIsDefault) {
           if (isSwapMode && type === 'DayOff') {
               setTitle('Folga Trocada');
           } else {
               setTitle(titles[type] || 'Evento');
           }
       }
    }
  }, [type, isSwapMode]);

  if (!isOpen) return null;

  const eventTypes = [
    { value: 'Work', label: 'Trabalho / Extra' },
    { value: 'DayOff', label: 'Folga / Folga Trocada' },
    { value: 'Vacation', label: 'Férias' },
    { value: 'SickNote', label: 'Atestado Médico' },
    { value: 'License', label: 'Licença' },
    { value: 'Unemployment', label: 'Seguro Desemprego' },
    { value: 'Note', label: 'Apenas Observação' },
  ];

  // Helper to format original info string
  const getOriginalInfo = (evt?: DayEvent) => {
      if (!evt) return '';
      if (evt.type === 'Work') return `(Escala Original: Jornada ${evt.startTime} - ${evt.endTime})`;
      if (evt.type === 'DayOff') return `(Escala Original: Folga)`;
      return `(Original: ${evt.type})`;
  };

  // Helper to delete system events to prevent duplication and fix calendar colors
  const deleteSystemEventsForDate = (dateStr: string) => {
      const events = getEventsForDate(dateStr);
      events.forEach(e => {
          if (e.isSystemGenerated) {
              deleteDayEvent(e.date, e.id);
          }
      });
      // Return the first system event found to use its info, if needed
      return events.find(e => e.isSystemGenerated);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const currentColor = colors ? colors[type] : '#3B82F6';

    // --- LOGIC 1: SWAP DAY (Folga Trocada) ---
    if (type === 'DayOff' && isSwapMode && swapTargetDate) {
        const currentDateStr = date.toISOString().split('T')[0];
        const workColor = colors ? colors['Work'] : '#3B82F6';
        const offColor = colors ? colors['DayOff'] : '#10B981';

        // Pre-generate IDs so we can link them
        const currentEventId = existingEvent?.id || crypto.randomUUID();
        const targetEventId = crypto.randomUUID();

        // 1. Handle CURRENT DAY (Becomes Work/Trabalho Extra)
        const originalX = deleteSystemEventsForDate(currentDateStr);
        const infoX = getOriginalInfo(originalX);

        const currentDayEvent: DayEvent = {
            id: currentEventId,
            date: currentDateStr,
            type: 'DayOff', // Becomes Off
            title: title || 'Folga Trocada',
            description: `Trocada com dia ${new Date(swapTargetDate + 'T12:00:00').toLocaleDateString('pt-BR')}. ${description} ${infoX}`,
            color: offColor,
            isSystemGenerated: false,
            linkedEventId: targetEventId // Link to target
        };
        saveDayEvent(currentDayEvent);

        // 2. Handle TARGET DAY (Becomes Work)
        const originalY = deleteSystemEventsForDate(swapTargetDate);
        const infoY = getOriginalInfo(originalY);

        const targetDayEvent: DayEvent = {
            id: targetEventId,
            date: swapTargetDate,
            type: 'Work', // Becomes Work
            title: 'Trabalho (Troca)',
            description: `Dia assumido em troca com ${date.toLocaleDateString('pt-BR')}. ${infoY}`,
            startTime: startTime, 
            endTime: endTime,
            color: workColor,
            isSystemGenerated: false,
            linkedEventId: currentEventId // Link to current
        };
        saveDayEvent(targetDayEvent);

    }
    // --- LOGIC 2: SICK NOTE (Multi Day) ---
    else if (type === 'SickNote' && !existingEvent) {
        const days = parseInt(sickDays) || 1;
        const eventsToSave: DayEvent[] = [];
        const start = new Date(date.toISOString().split('T')[0] + 'T12:00:00');

        for (let i = 0; i < days; i++) {
            const current = new Date(start);
            current.setDate(start.getDate() + i);
            const dateString = current.toISOString().split('T')[0];
            
            // Cleanup existing system event and get its info
            const original = deleteSystemEventsForDate(dateString);
            const info = getOriginalInfo(original);

            eventsToSave.push({
                id: crypto.randomUUID(),
                date: dateString,
                type: 'SickNote',
                title: title,
                description: `${description || `Dia ${i+1} de ${days}`}. ${info}`,
                color: currentColor,
                isSystemGenerated: false
            });
        }
        saveMultipleDayEvents(eventsToSave);
    }
    // --- LOGIC 3: RANGE EVENTS (Vacation, License, Unemployment) ---
    else if ((type === 'Vacation' || type === 'License' || type === 'Unemployment') && !existingEvent && rangeEndDate && rangeEndDate >= rangeStartDate) {
        const start = new Date(rangeStartDate + 'T12:00:00');
        const end = new Date(rangeEndDate + 'T12:00:00');
        const eventsToSave: DayEvent[] = [];
        const current = new Date(start);

        while (current <= end) {
            const dateString = current.toISOString().split('T')[0];
            
            // Cleanup existing system event and get its info
            const original = deleteSystemEventsForDate(dateString);
            const info = getOriginalInfo(original);

            eventsToSave.push({
                id: crypto.randomUUID(),
                date: dateString,
                type,
                title,
                description: `${description}. ${info}`,
                color: currentColor,
                isSystemGenerated: false
            });
            current.setDate(current.getDate() + 1);
        }
        saveMultipleDayEvents(eventsToSave);
    }
    // --- LOGIC 4: STANDARD SINGLE EVENT (Overwrite) ---
    else {
        const dateString = existingEvent ? existingEvent.date : rangeStartDate;
        
        let originalInfoSuffix = '';
        if (!existingEvent) {
             const original = deleteSystemEventsForDate(dateString);
             originalInfoSuffix = getOriginalInfo(original);
        }

        const newEvent: DayEvent = {
            id: existingEvent?.id || crypto.randomUUID(),
            shiftId: existingEvent?.shiftId, 
            date: dateString,
            type,
            title,
            description: existingEvent ? description : `${description} ${originalInfoSuffix}`,
            startTime: (type === 'Work') ? startTime : undefined,
            endTime: (type === 'Work') ? endTime : undefined,
            color: currentColor, 
            isSystemGenerated: false, 
        };

        saveDayEvent(newEvent);
    }

    onSave();
    onClose();
  };

  const formattedDate = date.toLocaleDateString('pt-BR', { 
    weekday: 'long', 
    day: 'numeric', 
    month: 'long' 
  });

  const isRangeType = (type === 'Vacation' || type === 'License' || type === 'Unemployment');
  const isSickType = type === 'SickNote';
  const isDayOffType = type === 'DayOff';

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 w-full max-w-md rounded-2xl border border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-slate-800/50 p-4 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div>
             <h2 className="text-lg font-bold text-white">
                 {existingEvent ? 'Editar Evento' : 'Novo Evento Manual'}
             </h2>
             <p className="text-xs text-slate-400 capitalize">{formattedDate}</p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-700">
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-5">
            <form id="day-editor-form" onSubmit={handleSave} className="space-y-5">
            
            {/* Type Selector */}
            <Select 
                label="Tipo de Evento"
                options={eventTypes}
                value={type}
                onChange={(e) => setType(e.target.value as EventType)}
                className="bg-slate-950"
            />

            {/* --- CASE: SICK NOTE (Days Count) --- */}
            {isSickType && !existingEvent && (
                <div className="animate-in fade-in bg-red-500/10 border border-red-500/20 p-4 rounded-xl space-y-3">
                    <div className="flex items-center gap-2 text-red-400 mb-1">
                        <Stethoscope size={18} />
                        <span className="text-sm font-bold">Atestado Médico</span>
                    </div>
                    <Input 
                        type="number"
                        label="Quantos dias de atestado?"
                        value={sickDays}
                        onChange={(e) => setSickDays(e.target.value)}
                        min="1"
                        className="bg-slate-900 border-red-500/30"
                    />
                    <p className="text-xs text-slate-400">
                        Os eventos originais da escala serão substituídos.
                    </p>
                </div>
            )}

            {/* --- CASE: RANGE EVENTS (Vacation/License) --- */}
            {isRangeType && !existingEvent && (
                <div className="animate-in fade-in bg-slate-800/50 border border-slate-700 p-4 rounded-xl space-y-3">
                     <div className="flex items-center gap-2 text-amber-400 mb-1">
                        <CalendarDays size={18} />
                        <span className="text-sm font-bold">Período de {type === 'Vacation' ? 'Férias' : 'Afastamento'}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <Input 
                            type="date"
                            label="Data Início"
                            value={rangeStartDate}
                            onChange={(e) => setRangeStartDate(e.target.value)}
                            className="bg-slate-950"
                        />
                        <Input 
                            type="date"
                            label="Data Fim"
                            value={rangeEndDate}
                            onChange={(e) => setRangeEndDate(e.target.value)}
                            min={rangeStartDate}
                            className="bg-slate-950"
                        />
                    </div>
                </div>
            )}

            {/* --- CASE: DAY OFF (Check for Swap) --- */}
            {isDayOffType && !existingEvent && (
                <div className="animate-in fade-in space-y-3">
                    <div className="flex items-center gap-2">
                        <input 
                            type="checkbox"
                            id="swapToggle"
                            checked={isSwapMode}
                            onChange={(e) => setIsSwapMode(e.target.checked)}
                            className="w-5 h-5 rounded border-slate-600 bg-slate-800 text-blue-600 focus:ring-blue-500"
                        />
                        <label htmlFor="swapToggle" className="text-white text-sm cursor-pointer select-none">
                            Realizar Troca de Turno?
                        </label>
                    </div>

                    {isSwapMode && (
                        <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl space-y-4">
                            <div className="flex items-center gap-2 text-blue-400">
                                <ArrowRightLeft size={18} />
                                <span className="text-sm font-bold">Configurar Troca</span>
                            </div>
                            
                            <Input 
                                type="date"
                                label="Trocar com qual dia?"
                                value={swapTargetDate}
                                onChange={(e) => setSwapTargetDate(e.target.value)}
                                className="bg-slate-900 border-blue-500/30"
                                required={isSwapMode}
                            />

                            <div className="grid grid-cols-2 gap-4">
                                <Input 
                                    type="time" 
                                    label="Entrada (No dia trocado)"
                                    value={startTime}
                                    onChange={(e) => setStartTime(e.target.value)}
                                    className="bg-slate-900 border-blue-500/30"
                                    required={isSwapMode}
                                />
                                <Input 
                                    type="time" 
                                    label="Saída (No dia trocado)"
                                    value={endTime}
                                    onChange={(e) => setEndTime(e.target.value)}
                                    className="bg-slate-900 border-blue-500/30"
                                    required={isSwapMode}
                                />
                            </div>
                            <p className="text-xs text-blue-300/80">
                                1. O dia <strong>atual</strong> virará Folga.<br/>
                                2. O dia <strong>selecionado</strong> virará Trabalho (com o horário acima).
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* Title Input */}
            <Input 
                label="Título do Evento"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Folga Trocada"
                className="bg-slate-950"
            />

            {/* Standard Time Inputs (Only if Work OR Manual Type Work selected) */}
            {type === 'Work' && !isSwapMode && (
                <div className="grid grid-cols-2 gap-4 animate-in slide-in-from-top-2">
                <Input 
                    type="time" 
                    label="Entrada"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="bg-slate-950"
                />
                <Input 
                    type="time" 
                    label="Saída"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="bg-slate-950"
                />
                </div>
            )}

            {/* Description / Notes */}
            <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-300">
                Notas / Observações
                </label>
                <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Detalhes adicionais..."
                rows={3}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                />
            </div>
            </form>
        </div>

        <div className="p-4 border-t border-slate-800 shrink-0 flex gap-3">
             <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
               Cancelar
             </Button>
             <Button type="submit" form="day-editor-form" className="flex-1">
               Salvar
             </Button>
        </div>
      </div>
    </div>
  );
};