import React from 'react';
import { Button } from './Button';
import { X, Plus, Edit3, Layers, Briefcase } from 'lucide-react';
import { ShiftConfig } from '../types';

interface ShiftManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingShifts: ShiftConfig[];
  onNew: () => void;
  onEdit: (config: ShiftConfig) => void;
}

export const ShiftManagerModal: React.FC<ShiftManagerModalProps> = ({ 
    isOpen, 
    onClose, 
    existingShifts,
    onNew,
    onEdit
}) => {
  const [mode, setMode] = React.useState<'main' | 'list'>('main');

  if (!isOpen) return null;

  // If selecting "Edit" but only 1 shift exists, skip list and go directly to edit
  const handleEditClick = () => {
      if (existingShifts.length === 1) {
          onEdit(existingShifts[0]);
      } else if (existingShifts.length === 0) {
          alert("Nenhuma escala para editar.");
      } else {
          setMode('list');
      }
  };

  const reset = () => {
      setMode('main');
      onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 w-full max-w-sm rounded-2xl border border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
           <div className="flex items-center gap-2 text-blue-500">
               <Layers size={20} />
               <span className="font-bold">Gerenciar Escalas</span>
           </div>
           <button onClick={reset} className="p-1 text-slate-400 hover:text-white rounded-full">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-4">
            
            {mode === 'main' ? (
                <>
                    <p className="text-slate-300 text-sm text-center mb-4">
                        O que você deseja fazer?
                    </p>

                    <button 
                        onClick={onNew}
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white p-4 rounded-xl flex items-center gap-4 transition-all shadow-lg shadow-blue-900/20 group"
                    >
                        <div className="bg-white/20 p-3 rounded-lg text-white">
                            <Plus size={24} />
                        </div>
                        <div className="text-left">
                            <h3 className="font-bold text-white">Criar Nova Escala</h3>
                            <p className="text-xs text-blue-100">Adicionar um novo cartão de turno</p>
                        </div>
                    </button>

                    <button 
                        onClick={handleEditClick}
                        className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 p-4 rounded-xl flex items-center gap-4 transition-all group"
                        disabled={existingShifts.length === 0}
                    >
                        <div className="bg-slate-700 p-3 rounded-lg text-slate-300 group-hover:bg-slate-600 group-hover:text-white">
                            <Edit3 size={24} />
                        </div>
                        <div className="text-left">
                            <h3 className="font-bold text-white">Editar Escala Existente</h3>
                            <p className="text-xs text-slate-400">
                                {existingShifts.length === 0 ? 'Nenhuma escala cadastrada' : 'Alterar configurações atuais'}
                            </p>
                        </div>
                    </button>
                </>
            ) : (
                <div className="space-y-3">
                     <p className="text-slate-300 text-sm text-center mb-2">
                        Selecione qual escala editar:
                    </p>
                    <div className="max-h-[300px] overflow-y-auto space-y-2">
                        {existingShifts.map(shift => (
                            <button
                                key={shift.id}
                                onClick={() => onEdit(shift)}
                                className="w-full flex items-center justify-between p-3 bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700 transition-colors"
                            >
                                <div className="flex items-center gap-3">
                                    <Briefcase size={18} className="text-blue-500" />
                                    <div className="text-left">
                                        <div className="font-bold text-white text-sm">{shift.name || 'Sem Nome'}</div>
                                        <div className="text-xs text-slate-500">{shift.type}</div>
                                    </div>
                                </div>
                                <Edit3 size={16} className="text-slate-500" />
                            </button>
                        ))}
                    </div>
                     <Button variant="secondary" fullWidth onClick={() => setMode('main')} className="mt-2">Voltar</Button>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
