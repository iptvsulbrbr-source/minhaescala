import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { Select } from './Select';
import { X, Link as LinkIcon, AlertCircle } from 'lucide-react';
import { FinancialType, FinancialEntry, DayEvent } from '../types';
import { saveFinancialEntry, getAllEvents } from '../services/storage';

interface FinancialEntryModalProps {
  isOpen: boolean;
  type: FinancialType;
  onClose: () => void;
}

export const FinancialEntryModal: React.FC<FinancialEntryModalProps> = ({ isOpen, type, onClose }) => {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [isIndefinite, setIsIndefinite] = useState(true);
  
  const [linkedEventId, setLinkedEventId] = useState('');
  const [availableEvents, setAvailableEvents] = useState<DayEvent[]>([]);
  
  const [deductFromSalary, setDeductFromSalary] = useState(false);

  useEffect(() => {
    if (isOpen) {
        // Setup defaults
        if (type === 'Salary') {
            setDescription('Salário Mensal');
            setIsIndefinite(true);
        } else if (type === 'Vacation') {
            setDescription('Pagamento de Férias');
            // Load vacation events
            const all = getAllEvents();
            // Filter only Vacations
            const vacations = all.filter(e => e.type === 'Vacation').sort((a,b) => a.date.localeCompare(b.date));
            // Group by ranges could be complex, for now list individual days or try to find start days?
            // Better: List all Vacation events and let user pick one (presumably the start date)
            // Or just list events that look like the start of a vacation block?
            setAvailableEvents(vacations);
        } else {
            setDescription(getTypeLabel(type));
        }

        // Implicit deductions
        if (type === 'Advance') setDeductFromSalary(true);
    }
  }, [isOpen, type]);

  // When a linked event is selected, auto-fill dates
  useEffect(() => {
     if (linkedEventId && type === 'Vacation') {
         const evt = availableEvents.find(e => e.id === linkedEventId);
         if (evt) {
             setDate(evt.date);
             // Try to guess end date if it's a block?
             // Since our system stores individual days, this is tricky. 
             // We'll let user set dates manually for the financial record, or use the event just for reference.
             // But for Vacation Calculation logic, we NEED a start and end date for the financial record to calculate the deduction.
         }
     }
  }, [linkedEventId]);

  if (!isOpen) return null;

  const getTypeLabel = (t: FinancialType) => {
      const map: Record<string, string> = {
          'Salary': 'Salário',
          'Advance': 'Vale / Adiantamento',
          'Vacation': 'Férias',
          '13th': '13º Salário',
          'Allowance': 'Auxílio',
          'PIS': 'PIS',
          'Other': 'Outros'
      };
      return map[t] || t;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !date) return;

    const entry: FinancialEntry = {
        id: crypto.randomUUID(),
        type,
        description,
        amount: parseFloat(amount.replace(',', '.')), // Handle PT-BR decimal
        date,
        endDate: (type === 'Salary' && isIndefinite) ? undefined : endDate,
        isRecurring: type === 'Salary',
        deductFromSalary,
        linkedEventId: linkedEventId || undefined
    };

    saveFinancialEntry(entry);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 w-full max-w-md rounded-2xl border border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        <div className="bg-cyan-500/10 p-4 border-b border-cyan-500/20 flex items-center justify-between">
           <div>
               <h2 className="text-lg font-bold text-white">{getTypeLabel(type)}</h2>
               <p className="text-xs text-cyan-300">Novo Lançamento Financeiro</p>
           </div>
           <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
            
            <Input 
                label="Valor (R$)"
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                className="bg-slate-950 text-lg font-bold text-green-400"
                autoFocus
                required
            />

            <Input 
                label="Descrição"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="bg-slate-950"
            />

            {/* DATES LOGIC */}
            <div className="grid grid-cols-2 gap-4">
                <Input 
                    type="date"
                    label={type === 'Salary' ? "Data de Início" : "Data do Recebimento"}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="bg-slate-950"
                    required
                />
                
                {(type === 'Salary' || type === 'Vacation') && (
                     <Input 
                        type="date"
                        label={type === 'Salary' ? "Data Fim (Opcional)" : "Fim das Férias"}
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="bg-slate-950"
                        min={date}
                        required={type === 'Vacation'}
                        disabled={type === 'Salary' && isIndefinite}
                    />
                )}
            </div>

            {/* Salary Specific: Indefinite Toggle */}
            {type === 'Salary' && (
                <div className="flex items-center gap-2">
                    <input 
                        type="checkbox"
                        id="indefinite"
                        checked={isIndefinite}
                        onChange={(e) => setIsIndefinite(e.target.checked)}
                        className="w-4 h-4 rounded bg-slate-800 border-slate-600"
                    />
                    <label htmlFor="indefinite" className="text-sm text-slate-300">Sem data de término (Fixo Mensal)</label>
                </div>
            )}

            {/* Linkage Section (For Vacation) */}
            {type === 'Vacation' && (
                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                        <LinkIcon size={14} /> Vincular a Evento
                    </label>
                    {availableEvents.length > 0 ? (
                        <select 
                            value={linkedEventId}
                            onChange={(e) => setLinkedEventId(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white"
                        >
                            <option value="">-- Selecione (Opcional) --</option>
                            {availableEvents.map(evt => (
                                <option key={evt.id} value={evt.id}>
                                    {new Date(evt.date + 'T12:00:00').toLocaleDateString('pt-BR')} - {evt.title}
                                </option>
                            ))}
                        </select>
                    ) : (
                        <p className="text-xs text-slate-500 italic">Nenhum evento de férias encontrado no calendário.</p>
                    )}
                     <div className="bg-amber-500/10 p-3 rounded-lg border border-amber-500/20 text-xs text-amber-200 flex gap-2">
                         <AlertCircle size={16} className="shrink-0" />
                         <p>
                             Defina a Data Início e Fim acima para que o sistema calcule a dedução proporcional do salário corretamente.
                         </p>
                     </div>
                </div>
            )}

            {/* Deduction Toggle for Others */}
            {type === 'Other' && (
                <div className="bg-slate-800 p-3 rounded-xl border border-slate-700">
                    <div className="flex items-center gap-3">
                        <input 
                            type="checkbox"
                            id="deduct"
                            checked={deductFromSalary}
                            onChange={(e) => setDeductFromSalary(e.target.checked)}
                            className="w-5 h-5 rounded bg-slate-900 border-slate-600 text-red-500 focus:ring-red-500"
                        />
                        <label htmlFor="deduct" className="text-sm text-white font-medium">
                            Deduzir do Salário?
                        </label>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 pl-8">
                        Se marcado, funcionará como um Vale (reduz o líquido, mantém o bruto). Se desmarcado, soma como Renda Extra.
                    </p>
                </div>
            )}

            <div className="pt-4 flex gap-3">
                 <Button type="button" variant="secondary" onClick={onClose} className="flex-1">Cancelar</Button>
                 <Button type="submit" className="flex-1 bg-cyan-600 hover:bg-cyan-500">Salvar</Button>
            </div>
        </form>
      </div>
    </div>
  );
};
