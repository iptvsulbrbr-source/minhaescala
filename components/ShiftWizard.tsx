import React, { useState, useEffect } from 'react';
import { ShiftType, RotationCriterion, ShiftConfig } from '../types';
import { Button } from './Button';
import { Input } from './Input';
import { Select } from './Select';
import { X, RotateCcw, Repeat } from 'lucide-react';

interface ShiftWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => void;
  editConfig?: ShiftConfig | null; // Allow editing existing config
}

export const ShiftWizard: React.FC<ShiftWizardProps> = ({ isOpen, onClose, onSave, editConfig }) => {
  // Form State
  const [shiftName, setShiftName] = useState('');
  const [shiftType, setShiftType] = useState<ShiftType>('6x1');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [isIndefinite, setIsIndefinite] = useState(true);
  const [endDate, setEndDate] = useState('');
  
  const [startTime, setStartTime] = useState('07:00');
  const [endTime, setEndTime] = useState('15:00');

  // Rotation Logic State
  const [rotationEnabled, setRotationEnabled] = useState(false);
  const [rotationCriterion, setRotationCriterion] = useState<RotationCriterion>('hours_increment');
  const [rotationValue, setRotationValue] = useState('8');
  
  const [altStartTime, setAltStartTime] = useState('15:00');
  const [altEndTime, setAltEndTime] = useState('23:00');

  useEffect(() => {
      if (isOpen) {
          if (editConfig) {
              setShiftName(editConfig.name || '');
              setShiftType(editConfig.type);
              setStartDate(editConfig.startDate);
              setEndDate(editConfig.endDate || '');
              setIsIndefinite(!editConfig.endDate);
              setStartTime(editConfig.startTime || '07:00');
              setEndTime(editConfig.endTime || '15:00');
              
              if (editConfig.rotation) {
                  setRotationEnabled(editConfig.rotation.enabled);
                  setRotationCriterion(editConfig.rotation.criterion);
                  setRotationValue(editConfig.rotation.value || '');
                  setAltStartTime(editConfig.rotation.altStartTime || '15:00');
                  setAltEndTime(editConfig.rotation.altEndTime || '23:00');
              }
          } else {
              // Reset for New
              setShiftName('');
              setShiftType('6x1');
              setStartDate(new Date().toISOString().split('T')[0]);
              setIsIndefinite(true);
              setEndDate('');
              setStartTime('07:00');
              setEndTime('15:00');
              setRotationEnabled(false);
          }
      }
  }, [isOpen, editConfig]);

  if (!isOpen) return null;

  const shiftOptions = [
    { value: '6x1', label: '6x1 (Trabalha 6, Folga 1)' },
    { value: '6x2', label: '6x2 (Trabalha 6, Folga 2)' },
    { value: '5x1', label: '5x1 (Trabalha 5, Folga 1)' },
    { value: '5x2', label: '5x2 (Trabalha 5, Folga 2)' },
    { value: '4x1', label: '4x1 (Trabalha 4, Folga 1)' },
    { value: '12x36', label: '12x36 (Trabalha 12h, Folga 36h)' },
    { value: '24x48', label: '24x48 (Trabalha 24h, Folga 48h)' },
  ];

  const rotationCriteriaOptions = [
    { value: 'hours_increment', label: 'Adicionar Horas (Ciclo Contínuo)' },
    { value: 'always', label: 'Alternar Fixo (Padrão A/B)' },
    { value: 'x_offs', label: 'Alternar a cada X folgas' },
    { value: 'x_months', label: 'Alternar a cada X meses' },
    { value: 'date', label: 'Mudar em Data Específica' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const config = {
      shiftName,
      shiftType,
      startDate,
      endDate: isIndefinite ? null : endDate,
      startTime,
      endTime,
      rotation: {
          enabled: rotationEnabled,
          criterion: rotationEnabled ? rotationCriterion : 'none',
          value: rotationEnabled ? rotationValue : undefined,
          altStartTime,
          altEndTime
      }
    };
    onSave(config);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 p-4 flex items-center justify-between z-10">
        <h2 className="text-xl font-bold text-white">{editConfig ? 'Editar Escala' : 'Nova Escala'}</h2>
        <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800">
          <X size={24} />
        </button>
      </div>

      <div className="max-w-2xl mx-auto p-4 pb-24 space-y-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* Section 1: Basic Info */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-blue-500 uppercase tracking-wider flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-xs">1</span>
              Informações Gerais
            </h3>
            <div className="space-y-4">
              <Input 
                label="Nome do Turno (Opcional)" 
                placeholder="Ex: Turno Manhã"
                value={shiftName}
                onChange={e => setShiftName(e.target.value)}
              />
              <Select 
                label="Tipo de Escala" 
                options={shiftOptions}
                value={shiftType}
                onChange={e => setShiftType(e.target.value as ShiftType)}
              />
            </div>
          </section>

          {/* Section 2: Duration */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-blue-500 uppercase tracking-wider flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-xs">2</span>
              Duração
            </h3>
            <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50 space-y-4">
              <Input 
                type="date" 
                label="Data de Início"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                required
              />
              
              <div className="flex items-center gap-3 py-2">
                <input 
                  type="checkbox" 
                  id="indefinite"
                  checked={isIndefinite}
                  onChange={e => setIsIndefinite(e.target.checked)}
                  className="w-5 h-5 rounded border-slate-600 bg-slate-700 text-blue-600 focus:ring-blue-500 focus:ring-offset-slate-900"
                />
                <label htmlFor="indefinite" className="text-white select-none">
                  Sem data de término (Indeterminado)
                </label>
              </div>

              {!isIndefinite && (
                <Input 
                  type="date" 
                  label="Data de Término"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  min={startDate}
                  required={!isIndefinite}
                />
              )}
            </div>
          </section>

          {/* Section 3: Standard Schedule */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-blue-500 uppercase tracking-wider flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-xs">3</span>
              Horário de Jornada (Inicial)
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Input 
                type="time" 
                label="Entrada"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
                required
              />
              <Input 
                type="time" 
                label="Saída"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
                required
              />
            </div>
          </section>

          {/* Section 4: Advanced Rotation Logic */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-blue-500 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-xs">4</span>
                  Regras de Rotação (Troca de Turno)
                </h3>
                <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-400">{rotationEnabled ? 'Ativado' : 'Desativado'}</span>
                    <button 
                        type="button"
                        onClick={() => setRotationEnabled(!rotationEnabled)}
                        className={`w-10 h-5 rounded-full p-1 transition-colors duration-200 ease-in-out ${rotationEnabled ? 'bg-blue-600' : 'bg-slate-600'}`}
                    >
                        <div className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform duration-200 ${rotationEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                </div>
            </div>
            
            {rotationEnabled && (
                <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 animate-in fade-in slide-in-from-top-2 space-y-5">
                    
                    {/* Criteria Selector */}
                    <Select 
                        label="Critério de Rotação (Quando ocorre a troca?)"
                        options={rotationCriteriaOptions}
                        value={rotationCriterion}
                        onChange={(e) => {
                            setRotationCriterion(e.target.value as RotationCriterion);
                            // Reset value based on type
                            if (e.target.value === 'hours_increment') setRotationValue('8');
                            else setRotationValue('');
                        }}
                        className="bg-slate-900"
                    />

                    {/* Logic for Continuous Increment */}
                    {rotationCriterion === 'hours_increment' && (
                        <div className="animate-in fade-in p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-lg space-y-3">
                           <div className="flex gap-2 text-indigo-300 items-start">
                              <Repeat size={18} className="mt-1 shrink-0" />
                              <p className="text-sm">
                                <strong>Ciclo Contínuo:</strong> A cada retorno de folga, o horário de entrada será somado ao valor abaixo.
                                <br/><span className="text-xs opacity-70">Ex: 07h -> (+8h) -> 15h -> (+8h) -> 23h -> (+8h) -> 07h...</span>
                              </p>
                           </div>
                           <Input 
                                type="number"
                                label="Quantas horas adicionar após a folga?"
                                placeholder="Ex: 8"
                                value={rotationValue}
                                onChange={e => setRotationValue(e.target.value)}
                                min="1"
                                max="24"
                                className="bg-slate-900"
                            />
                        </div>
                    )}

                    {/* Logic for Fixed Alternation (A/B) */}
                    {rotationCriterion !== 'hours_increment' && (
                         <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                            <div className="flex items-center gap-2 mb-3 text-blue-300">
                                <RotateCcw size={18} />
                                <span className="font-medium text-sm">Horário Alternativo (Troca Fixa A/B)</span>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <Input 
                                    type="time" 
                                    label="Nova Entrada"
                                    value={altStartTime}
                                    onChange={e => setAltStartTime(e.target.value)}
                                    className="bg-slate-900 border-slate-600"
                                />
                                <Input 
                                    type="time" 
                                    label="Nova Saída"
                                    value={altEndTime}
                                    onChange={e => setAltEndTime(e.target.value)}
                                    className="bg-slate-900 border-slate-600"
                                />
                            </div>
                        </div>
                    )}

                    {/* Dynamic Inputs for Fixed Alternation Criteria */}
                    {rotationCriterion === 'x_offs' && (
                        <div className="animate-in fade-in">
                            <Input 
                                type="number"
                                label="A cada quantas folgas alternar?"
                                placeholder="Ex: 3"
                                value={rotationValue}
                                onChange={e => setRotationValue(e.target.value)}
                                min="1"
                                className="bg-slate-900"
                            />
                        </div>
                    )}

                    {rotationCriterion === 'x_months' && (
                        <div className="animate-in fade-in">
                            <Input 
                                type="number"
                                label="A cada quantos meses alternar?"
                                placeholder="Ex: 1"
                                value={rotationValue}
                                onChange={e => setRotationValue(e.target.value)}
                                min="1"
                                className="bg-slate-900"
                            />
                        </div>
                    )}

                    {rotationCriterion === 'date' && (
                        <div className="animate-in fade-in">
                            <Input 
                                type="date"
                                label="Em qual data mudar o horário?"
                                value={rotationValue}
                                onChange={e => setRotationValue(e.target.value)}
                                className="bg-slate-900"
                            />
                        </div>
                    )}
                </div>
            )}
          </section>

          <div className="pt-4 pb-8">
            <Button type="submit" fullWidth>
              Salvar Escala
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};