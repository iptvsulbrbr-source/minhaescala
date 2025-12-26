import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { X, Stethoscope, Calendar as CalendarIcon } from 'lucide-react';
import { saveMultipleDayEvents, getSavedEventColors } from '../services/storage';
import { DayEvent } from '../types';

interface SickNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

export const SickNoteModal: React.FC<SickNoteModalProps> = ({ isOpen, onClose, onSave }) => {
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [daysCount, setDaysCount] = useState('1');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#EF4444'); 

  useEffect(() => {
    if (isOpen) {
      const savedColors = getSavedEventColors();
      setColor(savedColors.SickNote);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const count = parseInt(daysCount);
    if (count < 1) return;

    const eventsToSave: DayEvent[] = [];
    const start = new Date(startDate + 'T12:00:00'); // Safe timezone

    for (let i = 0; i < count; i++) {
      const current = new Date(start);
      current.setDate(start.getDate() + i);
      const dateString = current.toISOString().split('T')[0];

      const event: DayEvent = {
        id: crypto.randomUUID(),
        date: dateString,
        type: 'SickNote',
        title: 'Atestado Médico',
        description: description || `Atestado de ${count} dia(s)`,
        color: color,
        isSystemGenerated: false, // Manual override
        startTime: undefined, // Clears work hours
        endTime: undefined
      };
      
      eventsToSave.push(event);
    }

    saveMultipleDayEvents(eventsToSave);
    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 w-full max-w-md rounded-2xl border border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-red-500/10 p-4 border-b border-red-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-red-500/20 rounded-lg text-red-500">
                <Stethoscope size={24} />
             </div>
             <div>
                <h2 className="text-lg font-bold text-white">Adicionar Atestado</h2>
                <p className="text-xs text-red-300">Justificativa médica</p>
             </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          
          <div className="grid grid-cols-2 gap-4">
            <Input 
                type="date" 
                label="Data de Início"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-slate-950"
                required
            />
            <Input 
                type="number" 
                label="Qtd. Dias"
                value={daysCount}
                onChange={(e) => setDaysCount(e.target.value)}
                min="1"
                className="bg-slate-950"
                required
            />
          </div>

          {/* Color Picker */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Cor de Destaque
            </label>
            <div className="flex items-center gap-3">
              <input 
                type="color" 
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-10 w-20 rounded cursor-pointer bg-transparent border-0 p-0"
              />
              <span className="text-xs text-slate-500">Clique na cor para alterar</span>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-300">
              Observação (Opcional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: CID J00..."
              rows={2}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all resize-none"
            />
          </div>

          <div className="pt-2 flex gap-3">
             <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
               Cancelar
             </Button>
             <Button type="submit" className="flex-1 bg-red-600 hover:bg-red-500 shadow-red-900/20">
               Salvar Atestado
             </Button>
          </div>

        </form>
      </div>
    </div>
  );
};