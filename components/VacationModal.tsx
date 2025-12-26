import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { X, Palmtree, Calendar as CalendarIcon } from 'lucide-react';
import { saveMultipleDayEvents, getSavedEventColors } from '../services/storage';
import { DayEvent } from '../types';

interface VacationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

export const VacationModal: React.FC<VacationModalProps> = ({ isOpen, onClose, onSave }) => {
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#F59E0B');

  useEffect(() => {
    if (isOpen) {
        const savedColors = getSavedEventColors();
        setColor(savedColors.Vacation);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!endDate) return;

    const start = new Date(startDate + 'T12:00:00');
    const end = new Date(endDate + 'T12:00:00');

    if (end < start) {
      alert('A data de término deve ser posterior à data de início.');
      return;
    }

    const eventsToSave: DayEvent[] = [];
    const current = new Date(start);

    while (current <= end) {
      const dateString = current.toISOString().split('T')[0];

      const event: DayEvent = {
        id: crypto.randomUUID(),
        date: dateString,
        type: 'Vacation',
        title: 'Férias',
        description: description || 'Período de Férias',
        color: color,
        isSystemGenerated: false, // Manual override
        startTime: undefined,
        endTime: undefined
      };
      
      eventsToSave.push(event);
      current.setDate(current.getDate() + 1);
    }

    saveMultipleDayEvents(eventsToSave);
    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 w-full max-w-md rounded-2xl border border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-amber-500/10 p-4 border-b border-amber-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-amber-500/20 rounded-lg text-amber-500">
                <Palmtree size={24} />
             </div>
             <div>
                <h2 className="text-lg font-bold text-white">Agendar Férias</h2>
                <p className="text-xs text-amber-300">Descanso merecido</p>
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
                type="date" 
                label="Data de Término"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate}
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
              placeholder="Ex: Férias 2024..."
              rows={2}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all resize-none"
            />
          </div>

          <div className="pt-2 flex gap-3">
             <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
               Cancelar
             </Button>
             <Button type="submit" className="flex-1 bg-amber-600 hover:bg-amber-500 shadow-amber-900/20">
               Confirmar Férias
             </Button>
          </div>

        </form>
      </div>
    </div>
  );
};