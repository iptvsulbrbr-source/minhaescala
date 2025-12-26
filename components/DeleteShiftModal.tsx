import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { X, Trash2, CalendarDays, Repeat, StickyNote, ArrowLeft, RotateCcw, ArrowRightLeft } from 'lucide-react';
import { DayEvent, DayNote } from '../types';
import { removeNoteFromEvent } from '../services/storage';

interface DeleteShiftModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: DayEvent | null;
  shiftName?: string;
  selectedDate: Date;
  onDeleteSingle: () => void;
  onDeleteAll: () => void;
  onUndoSwap?: () => void; // New prop for undoing linked events
  onRefresh: () => void;
}

export const DeleteShiftModal: React.FC<DeleteShiftModalProps> = ({ 
    isOpen, 
    onClose, 
    event,
    shiftName,
    selectedDate,
    onDeleteSingle, 
    onDeleteAll,
    onUndoSwap,
    onRefresh
}) => {
  const [view, setView] = useState<'MAIN' | 'NOTES'>('MAIN');
  const [localNotes, setLocalNotes] = useState<DayNote[]>([]);

  // Sync local notes when event changes or modal opens
  useEffect(() => {
    if (event && event.notes) {
        setLocalNotes(event.notes);
    } else {
        setLocalNotes([]);
    }
  }, [event, isOpen]);

  if (!isOpen || !event) return null;

  const hasNotes = localNotes.length > 0;
  const isSwapEvent = !!event.linkedEventId;

  const handleNoteDelete = (noteId: string) => {
      // 1. Remove from storage
      removeNoteFromEvent(event.date, event.id, noteId);
      
      // 2. Remove visually immediately (Local State)
      setLocalNotes(prev => prev.filter(n => n.id !== noteId));
      
      // 3. Notify parent to refresh background data
      onRefresh();
  };

  const renderMainView = () => (
      <div className="p-6 space-y-4">
            <p className="text-slate-300 text-sm text-center mb-4">
                O que você deseja excluir?
            </p>

            {hasNotes && (
                <button 
                    onClick={() => setView('NOTES')}
                    className="w-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 p-4 rounded-xl flex items-center gap-4 transition-all group"
                >
                    <div className="bg-amber-500/20 p-3 rounded-lg text-amber-500 group-hover:text-amber-400">
                        <StickyNote size={24} />
                    </div>
                    <div className="text-left">
                        <h3 className="font-bold text-amber-500 group-hover:text-amber-400">Excluir Notas</h3>
                        <p className="text-xs text-amber-200/70">
                            Há {localNotes.length} nota(s) anexada(s)
                        </p>
                    </div>
                </button>
            )}

            {/* If it is a swap event, show specific swap options */}
            {isSwapEvent ? (
                <>
                    <button 
                        onClick={onDeleteSingle}
                        className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 p-4 rounded-xl flex items-center gap-4 transition-all group"
                    >
                        <div className="bg-slate-700 p-3 rounded-lg text-slate-300 group-hover:bg-slate-600 group-hover:text-white">
                            <RotateCcw size={24} />
                        </div>
                        <div className="text-left">
                            <h3 className="font-bold text-white">Restaurar Este Dia</h3>
                            <p className="text-xs text-slate-400">
                                Apaga a troca apenas no dia {selectedDate.toLocaleDateString('pt-BR')}
                            </p>
                        </div>
                    </button>

                    <button 
                        onClick={onUndoSwap}
                        className="w-full bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 p-4 rounded-xl flex items-center gap-4 transition-all group"
                    >
                        <div className="bg-blue-500/20 p-3 rounded-lg text-blue-500 group-hover:bg-blue-500 group-hover:text-white">
                            <ArrowRightLeft size={24} />
                        </div>
                        <div className="text-left">
                            <h3 className="font-bold text-blue-500 group-hover:text-blue-400">Desfazer Troca Completa</h3>
                            <p className="text-xs text-blue-300/70">
                                Restaura ambos os dias trocados
                            </p>
                        </div>
                    </button>
                </>
            ) : (
                <button 
                    onClick={onDeleteSingle}
                    className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 p-4 rounded-xl flex items-center gap-4 transition-all group"
                >
                    <div className="bg-slate-700 p-3 rounded-lg text-slate-300 group-hover:bg-slate-600 group-hover:text-white">
                        <CalendarDays size={24} />
                    </div>
                    <div className="text-left">
                        <h3 className="font-bold text-white">Apenas Este Evento</h3>
                        <p className="text-xs text-slate-400">
                            Excluir evento e restaurar escala original
                        </p>
                    </div>
                </button>
            )}

            {event.isSystemGenerated && !isSwapEvent && (
                <button 
                    onClick={onDeleteAll}
                    className="w-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 p-4 rounded-xl flex items-center gap-4 transition-all group"
                >
                    <div className="bg-red-500/20 p-3 rounded-lg text-red-500 group-hover:bg-red-500 group-hover:text-white">
                        <Repeat size={24} />
                    </div>
                    <div className="text-left">
                        <h3 className="font-bold text-red-500 group-hover:text-red-400">Toda a Escala</h3>
                        <p className="text-xs text-red-300/70">
                            {shiftName ? `Excluir "${shiftName}"` : 'Excluir escala completa'}
                        </p>
                    </div>
                </button>
            )}
      </div>
  );

  const renderNotesView = () => (
      <div className="p-6 space-y-4">
          <button onClick={() => setView('MAIN')} className="text-xs text-blue-400 flex items-center gap-1 hover:underline mb-2">
              <ArrowLeft size={12} /> Voltar
          </button>
          
          <h3 className="text-sm font-bold text-white text-center">Selecionar nota para excluir</h3>

          <div className="space-y-2 max-h-[250px] overflow-y-auto">
              {localNotes.map(note => (
                  <div key={note.id} className="flex items-center justify-between p-3 bg-slate-800 border border-slate-700 rounded-xl animate-in slide-in-from-right-2 fade-in duration-200">
                      <p className="text-sm text-slate-300 line-clamp-2">{note.content}</p>
                      <button 
                        onClick={() => handleNoteDelete(note.id)}
                        className="p-2 text-slate-500 hover:text-red-500 bg-slate-700 hover:bg-red-500/10 rounded-lg ml-2 transition-colors"
                      >
                          <Trash2 size={16} />
                      </button>
                  </div>
              ))}
              {localNotes.length === 0 && (
                  <div className="text-center py-4">
                      <p className="text-xs text-slate-500 mb-2">Nenhuma nota restante.</p>
                  </div>
              )}
          </div>
      </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 w-full max-w-sm rounded-2xl border border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
           <div className="flex items-center gap-2 text-red-500">
               <Trash2 size={20} />
               <span className="font-bold">Excluir</span>
           </div>
           <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-full">
            <X size={20} />
          </button>
        </div>

        {view === 'MAIN' ? renderMainView() : renderNotesView()}
        
        {view === 'MAIN' && (
            <div className="p-4 bg-slate-950 border-t border-slate-800">
                <Button variant="secondary" fullWidth onClick={onClose}>Cancelar</Button>
            </div>
        )}
      </div>
    </div>
  );
};
