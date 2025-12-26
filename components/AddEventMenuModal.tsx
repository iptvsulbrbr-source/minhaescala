import React, { useState } from 'react';
import { Button } from './Button';
import { X, StickyNote, PlusCircle, Check } from 'lucide-react';
import { DayEvent } from '../types';
import { Input } from './Input';

interface AddEventMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingEvents: DayEvent[];
  onAddManualEvent: () => void;
  onAddNote: (eventId: string, note: string) => void;
  getShiftName: (event: DayEvent) => string | null;
}

export const AddEventMenuModal: React.FC<AddEventMenuModalProps> = ({
  isOpen,
  onClose,
  existingEvents,
  onAddManualEvent,
  onAddNote,
  getShiftName
}) => {
  const [mode, setMode] = useState<'SELECT_TYPE' | 'SELECT_CARD' | 'WRITE_NOTE'>('SELECT_TYPE');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [noteContent, setNoteContent] = useState('');

  if (!isOpen) return null;

  const reset = () => {
      setMode('SELECT_TYPE');
      setSelectedEventId(null);
      setNoteContent('');
      onClose();
  };

  const handleSelectNoteOption = () => {
      if (existingEvents.length === 1) {
          // If only 1 event, skip selection and go to write
          setSelectedEventId(existingEvents[0].id);
          setMode('WRITE_NOTE');
      } else {
          setMode('SELECT_CARD');
      }
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (selectedEventId && noteContent.trim()) {
          onAddNote(selectedEventId, noteContent);
          reset();
      }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 w-full max-w-sm rounded-2xl border border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
           <h2 className="text-lg font-bold text-white">Adicionar</h2>
           <button onClick={reset} className="p-1 text-slate-400 hover:text-white rounded-full">
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
            
            {mode === 'SELECT_TYPE' && (
                <div className="space-y-4">
                    <button 
                        onClick={handleSelectNoteOption}
                        className="w-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 p-4 rounded-xl flex items-center gap-4 transition-all group"
                    >
                        <div className="bg-amber-500/20 p-3 rounded-lg text-amber-500 group-hover:text-amber-400">
                            <StickyNote size={24} />
                        </div>
                        <div className="text-left">
                            <h3 className="font-bold text-amber-500 group-hover:text-amber-400">Adicionar Nota</h3>
                            <p className="text-xs text-amber-200/70">Anexar observação a um card existente</p>
                        </div>
                    </button>

                    <button 
                        onClick={() => { onAddManualEvent(); reset(); }}
                        className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 p-4 rounded-xl flex items-center gap-4 transition-all group"
                    >
                        <div className="bg-slate-700 p-3 rounded-lg text-slate-300 group-hover:bg-slate-600 group-hover:text-white">
                            <PlusCircle size={24} />
                        </div>
                        <div className="text-left">
                            <h3 className="font-bold text-white">Novo Evento Manual</h3>
                            <p className="text-xs text-slate-400">Criar um novo card independente</p>
                        </div>
                    </button>
                </div>
            )}

            {mode === 'SELECT_CARD' && (
                <div className="space-y-3">
                    <p className="text-slate-300 text-sm text-center mb-2">
                        Selecione o card para adicionar a nota:
                    </p>
                    <div className="space-y-2 max-h-[300px] overflow-y-auto">
                        {existingEvents.map(evt => {
                            const shiftName = getShiftName(evt);
                            return (
                                <button
                                    key={evt.id}
                                    onClick={() => { setSelectedEventId(evt.id); setMode('WRITE_NOTE'); }}
                                    className="w-full flex items-center gap-3 p-3 bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700 transition-colors text-left"
                                    style={{ borderLeft: `4px solid ${evt.color}` }}
                                >
                                    <div>
                                        <div className="font-bold text-white text-sm">{evt.title}</div>
                                        <div className="text-xs text-slate-400">
                                            {shiftName || (evt.startTime ? `${evt.startTime} - ${evt.endTime}` : 'Evento Manual')}
                                        </div>
                                    </div>
                                </button>
                            )
                        })}
                    </div>
                    <Button variant="secondary" fullWidth onClick={() => setMode('SELECT_TYPE')} className="mt-2">Voltar</Button>
                </div>
            )}

            {mode === 'WRITE_NOTE' && (
                <form onSubmit={handleNoteSubmit} className="space-y-4">
                    <p className="text-slate-300 text-sm">Escreva sua nota:</p>
                    <textarea
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        placeholder="Ex: Troquei horário com fulano..."
                        rows={3}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent resize-none"
                        autoFocus
                    />
                    <div className="flex gap-2">
                        <Button type="button" variant="secondary" onClick={() => setMode('SELECT_TYPE')} className="flex-1">
                            Cancelar
                        </Button>
                        <Button type="submit" className="flex-1 bg-amber-600 hover:bg-amber-500 text-white" disabled={!noteContent.trim()}>
                            Salvar Nota
                        </Button>
                    </div>
                </form>
            )}

        </div>
      </div>
    </div>
  );
};
