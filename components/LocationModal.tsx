import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Select } from './Select';
import { Input } from './Input';
import { X, MapPin, Loader2, CheckCircle2, Plus, Trash2, CalendarDays } from 'lucide-react';
import { fetchStates, fetchCities, fetchHolidays, IbgeState, IbgeCity } from '../services/brasilApi';
import { saveUserLocation, saveMunicipalHolidays, getUserLocation, getMunicipalHolidays } from '../services/storage';
import { MunicipalHoliday } from '../types';

interface LocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({ isOpen, onClose, onSave }) => {
  const [states, setStates] = useState<IbgeState[]>([]);
  const [cities, setCities] = useState<IbgeCity[]>([]);
  
  const [selectedState, setSelectedState] = useState('');
  const [selectedCityCode, setSelectedCityCode] = useState('');
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState('');

  // Manual Holiday State
  const [customHolidays, setCustomHolidays] = useState<MunicipalHoliday[]>([]);
  const [newHolidayName, setNewHolidayName] = useState('');
  const [newHolidayDay, setNewHolidayDay] = useState('1');
  const [newHolidayMonth, setNewHolidayMonth] = useState('0'); // 0 = Jan

  // Load States on Open
  useEffect(() => {
    if (isOpen) {
      setLoadingStates(true);
      fetchStates()
        .then(data => {
            const sorted = data.sort((a, b) => a.nome.localeCompare(b.nome));
            setStates(sorted);
        })
        .finally(() => setLoadingStates(false));

      // Load existing selection and custom holidays
      const current = getUserLocation();
      if (current) {
        setSelectedState(current.state);
        fetchCities(current.state).then(cData => {
            setCities(cData);
            setSelectedCityCode(current.ibgeCode);
        });
      }
      
      // Load current saved holidays to populate the list (filtering roughly for manual ones logic)
      const savedHolidays = getMunicipalHolidays();
      // We assume holidays with year "2000" are manual ones for UI separation purposes, 
      // or we just let user manage all. Let's filter those that look like manual entries (Generic Year)
      // For simplicity in this UX, we load what's in memory.
      // Ideally we'd separate them, but here we allow user to add new ones.
      setCustomHolidays(savedHolidays.filter(h => h.date.startsWith('2000-')));
    }
  }, [isOpen]);

  // Load Cities when State changes
  useEffect(() => {
    if (selectedState) {
      setLoadingCities(true);
      setCities([]);
      // Only reset city if it doesn't match the state (to avoid clearing on initial load)
      const currentCity = cities.find(c => c.codigo_ibge === selectedCityCode);
      if (!currentCity) setSelectedCityCode(''); 
      
      fetchCities(selectedState)
        .then(data => setCities(data))
        .finally(() => setLoadingCities(false));
    }
  }, [selectedState]);

  if (!isOpen) return null;

  const handleAddCustomHoliday = () => {
      if (!newHolidayName) return;
      
      // Format: 2000-MM-DD (Using 2000 as a leap year base to allow Feb 29, and as a marker for "recurring")
      const month = parseInt(newHolidayMonth) + 1;
      const day = parseInt(newHolidayDay);
      
      const dateStr = `2000-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
      
      const newHoliday: MunicipalHoliday = {
          date: dateStr,
          name: newHolidayName,
          type: 'Municipal'
      };

      setCustomHolidays([...customHolidays, newHoliday]);
      setNewHolidayName('');
  };

  const removeCustomHoliday = (index: number) => {
      const newList = [...customHolidays];
      newList.splice(index, 1);
      setCustomHolidays(newList);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedState || !selectedCityCode) return;

    setSaving(true);
    setProgress('Salvando local...');
    
    const cityObj = cities.find(c => c.codigo_ibge === selectedCityCode);
    const cityName = cityObj ? cityObj.nome : '';

    // 1. Save Location
    saveUserLocation({
      state: selectedState,
      city: cityName,
      ibgeCode: selectedCityCode
    });

    // 2. Fetch API Holidays
    const currentYear = new Date().getFullYear();
    const yearsToFetch = [];
    // Fetch last 5 years + next 2 years to be safe
    for (let i = 5; i >= -2; i--) {
        yearsToFetch.push(currentYear - i);
    }

    let apiHolidays: MunicipalHoliday[] = [];

    try {
        setProgress('Buscando na API...');
        
        // Execute fetches
        const promises = yearsToFetch.map(year => fetchHolidays(selectedCityCode, year.toString()));
        const results = await Promise.all(promises);
        apiHolidays = results.flat();
        
    } catch (err) {
        console.warn('BrasilAPI falhou ou cidade sem dados, usando apenas manuais.');
    }

    // 3. Merge API Holidays with Custom Holidays
    // We add Custom Holidays (year 2000) to the list. The getHolidayName logic handles recurrence.
    const allHolidays = [...apiHolidays, ...customHolidays];

    // Remove duplicates
    const uniqueHolidays = allHolidays.filter((v, i, a) => 
        a.findIndex(t => (t.date === v.date && t.name === v.name)) === i
    );

    saveMunicipalHolidays(uniqueHolidays);
    
    setSaving(false);
    setProgress('');
    onSave();
    onClose();
  };

  const stateOptions = states.map(s => ({ value: s.sigla, label: s.nome }));
  const cityOptions = cities.map(c => ({ value: c.codigo_ibge, label: c.nome }));

  const months = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 w-full max-w-lg rounded-2xl border border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="bg-emerald-500/10 p-4 border-b border-emerald-500/20 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-emerald-500/20 rounded-lg text-emerald-500">
                <MapPin size={24} />
             </div>
             <div>
                <h2 className="text-lg font-bold text-white">Localização e Feriados</h2>
                <p className="text-xs text-emerald-300">Configuração automática e manual</p>
             </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800">
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6 hide-scrollbar">
            {/* Location Select */}
            <div className="space-y-4">
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Definir Cidade</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Select 
                        label="Estado (UF)"
                        options={[{ value: '', label: loadingStates ? '...' : 'UF' }, ...stateOptions]}
                        value={selectedState}
                        onChange={(e) => setSelectedState(e.target.value)}
                        disabled={loadingStates}
                        className="bg-slate-950"
                    />
                    <Select 
                        label="Cidade"
                        options={[{ value: '', label: loadingCities ? '...' : 'Selecione...' }, ...cityOptions]}
                        value={selectedCityCode}
                        onChange={(e) => setSelectedCityCode(e.target.value)}
                        disabled={!selectedState || loadingCities}
                        className="bg-slate-950"
                    />
                </div>
                <p className="text-xs text-slate-500">
                    O app tentará buscar feriados oficiais automaticamente. Se a sua cidade não for encontrada, adicione abaixo.
                </p>
            </div>

            <hr className="border-slate-800" />

            {/* Manual Holidays */}
            <div className="space-y-4">
                 <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                        <CalendarDays size={16} /> Feriados Locais Manuais
                    </h3>
                 </div>
                 
                 <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 space-y-3">
                     <p className="text-xs text-slate-400 mb-2">
                         Adicione aqui Aniversário da Cidade, Padroeira, etc. Eles se repetirão todos os anos.
                     </p>
                     <div className="flex gap-2">
                         <div className="w-20 shrink-0">
                             <Select 
                                options={Array.from({length: 31}, (_, i) => ({ value: (i+1).toString(), label: (i+1).toString() }))}
                                value={newHolidayDay}
                                onChange={(e) => setNewHolidayDay(e.target.value)}
                                className="bg-slate-950 py-2 text-sm"
                             />
                         </div>
                         <div className="w-32 shrink-0">
                             <Select 
                                options={months.map((m, i) => ({ value: i.toString(), label: m }))}
                                value={newHolidayMonth}
                                onChange={(e) => setNewHolidayMonth(e.target.value)}
                                className="bg-slate-950 py-2 text-sm"
                             />
                         </div>
                         <div className="flex-1">
                             <Input 
                                placeholder="Nome (Ex: Aniversário)"
                                value={newHolidayName}
                                onChange={(e) => setNewHolidayName(e.target.value)}
                                className="bg-slate-950 py-2 text-sm"
                             />
                         </div>
                         <button 
                            type="button"
                            onClick={handleAddCustomHoliday}
                            disabled={!newHolidayName}
                            className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl px-3 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                         >
                             <Plus size={20} />
                         </button>
                     </div>

                     {/* List */}
                     {customHolidays.length > 0 && (
                         <div className="mt-3 space-y-2 max-h-40 overflow-y-auto pr-2 hide-scrollbar">
                             {customHolidays.map((h, idx) => {
                                 // Parse saved date to show readable
                                 const parts = h.date.split('-');
                                 const m = parseInt(parts[1]) - 1;
                                 const d = parseInt(parts[2]);
                                 return (
                                     <div key={idx} className="flex items-center justify-between bg-slate-900 p-2 rounded-lg border border-slate-800 text-sm">
                                         <div className="flex items-center gap-2">
                                             <span className="font-mono text-emerald-400 font-bold">{d}/{m+1}</span>
                                             <span className="text-slate-300">{h.name}</span>
                                         </div>
                                         <button onClick={() => removeCustomHoliday(idx)} className="text-slate-500 hover:text-red-400">
                                             <Trash2 size={16} />
                                         </button>
                                     </div>
                                 )
                             })}
                         </div>
                     )}
                 </div>
            </div>
        </div>

        <div className="p-4 border-t border-slate-800 shrink-0 bg-slate-900 flex gap-3">
             <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
               Cancelar
             </Button>
             <Button type="button" onClick={handleSave} className="flex-1 bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/20" disabled={saving || !selectedCityCode}>
               {saving ? (
                   <span className="flex items-center justify-center gap-2">
                       <Loader2 size={18} className="animate-spin" /> {progress}
                   </span>
               ) : 'Salvar e Aplicar'}
             </Button>
        </div>
      </div>
    </div>
  );
};