import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Select } from './Select';
import { Input } from './Input';
import { X, Palette, Moon, Sun, Monitor, Bell, BellRing, Check, Trash2, AlertTriangle, CreditCard, Calendar, Eye, EyeOff, MousePointerClick, Type, Square, Sliders, RotateCcw } from 'lucide-react';
import { getAppSettings, saveAppSettings, updateAllEventColors, wipeAllData, resetAppSettingsToDefault } from '../services/storage';
import { requestNotificationPermission, sendNotification } from '../services/notification';
import { AppSettings, EventType, ThemeMode } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  onFullReset: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, onSave, onFullReset }) => {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(Notification.permission === 'granted');

  useEffect(() => {
    if (isOpen) {
      setSettings(getAppSettings());
      setPermissionGranted(Notification.permission === 'granted');
    }
  }, [isOpen]);

  if (!isOpen || !settings) return null;

  const handleColorChange = (type: EventType, color: string) => {
    if (!settings) return;
    setSettings({
      ...settings,
      colors: {
        ...settings.colors,
        [type]: color
      }
    });
  };

  // Specific handler for Holiday Colors
  const handleHolidayColorChange = (type: 'national' | 'municipal', color: string) => {
      if (!settings) return;
      if (type === 'national') {
          setSettings({ ...settings, nationalHoliday: { ...settings.nationalHoliday, color } });
      } else {
          setSettings({ ...settings, municipalHoliday: { ...settings.municipalHoliday, color } });
      }
  };

  // Specific handler for Holiday Style (Text vs Border)
  const handleHolidayStyleToggle = (type: 'national' | 'municipal') => {
      if (!settings) return;
      if (type === 'national') {
          const newStyle = settings.nationalHoliday.style === 'text' ? 'border' : 'text';
          setSettings({ ...settings, nationalHoliday: { ...settings.nationalHoliday, style: newStyle } });
      } else {
          const newStyle = settings.municipalHoliday.style === 'text' ? 'border' : 'text';
          setSettings({ ...settings, municipalHoliday: { ...settings.municipalHoliday, style: newStyle } });
      }
  };

  const handleSelectedDateColorChange = (color: string) => {
      if (!settings) return;
      setSettings({
          ...settings,
          selectedDateColor: color
      });
  };

  const handleColorVisibilityChange = (type: EventType) => {
      if (!settings) return;
      const current = settings.calendarColorsEnabled ? settings.calendarColorsEnabled[type] : true;
      setSettings({
          ...settings,
          calendarColorsEnabled: {
              ...settings.calendarColorsEnabled,
              [type]: !current
          }
      });
  };

  const handleCardStyleChange = (key: 'shiftBadgeBg' | 'shiftBadgeText', color: string) => {
      if (!settings) return;
      setSettings({
          ...settings,
          cardStyle: {
              ...settings.cardStyle,
              [key]: color
          }
      });
  };

  const handleThemeChange = (theme: ThemeMode) => {
    if (!settings) return;
    setSettings({ ...settings, theme });
  };
  
  const handleNotificationToggle = async (enabled: boolean) => {
      if (enabled && !permissionGranted) {
          const granted = await requestNotificationPermission();
          setPermissionGranted(granted);
          if (!granted) {
              alert('Permissão de notificação negada pelo navegador.');
              return;
          }
      }
      if (settings) {
          setSettings({ ...settings, notification: { ...settings.notification, enabled }});
      }
  };

  const handleMinutesChange = (minutes: string) => {
      if (settings) {
          setSettings({ ...settings, notification: { ...settings.notification, minutesBefore: parseInt(minutes) || 0 }});
      }
  };

  const testNotification = () => {
      sendNotification('Minha Escala', 'Esta é uma notificação de teste!');
  };

  const handleResetApp = () => {
    // 1. Confirmação
    const confirmed = window.confirm(
        'ATENÇÃO: Você tem certeza que deseja RESETAR TUDO?\n\nIsso apagará suas escalas, eventos, financeiro e configurações. O aplicativo voltará para a tela inicial de cadastro.'
    );

    if (confirmed) {
        // 2. Executa o reset (que recarrega a página no App.tsx)
        onFullReset();
        onClose();
    }
  };

  const handleRestoreDefaults = () => {
      if (window.confirm("Deseja restaurar as configurações visuais para o padrão original?\nIsso não apaga suas escalas ou eventos.")) {
          resetAppSettingsToDefault();
          setSettings(getAppSettings()); // Reload local state to reflect changes immediately
      }
  };

  const handleSave = () => {
    if (!settings) return;
    saveAppSettings(settings);
    (Object.keys(settings.colors) as EventType[]).forEach(type => {
       updateAllEventColors(type, settings.colors[type]);
    });
    onSave();
    onClose();
  };

  const eventTypeLabels: Record<EventType, string> = {
    Work: 'Dias de Trabalho',
    DayOff: 'Dias de Folga',
    Vacation: 'Férias',
    SickNote: 'Atestados',
    Holiday: 'Eventos de Feriado',
    Note: 'Notas / Eventos',
    License: 'Licença / Afastamento',
    Unemployment: 'Seguro Desemprego'
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col transition-colors duration-300">
        
        {/* Header */}
        <div className="bg-slate-100 dark:bg-slate-800/50 p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-slate-200 dark:bg-slate-700/50 rounded-lg text-slate-600 dark:text-slate-300">
                <Palette size={24} />
             </div>
             <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Configurações</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Personalize sua experiência</p>
             </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full hover:bg-slate-200 dark:hover:bg-slate-700">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-8 overflow-y-auto hide-scrollbar bg-white dark:bg-slate-900">
          
          {/* Notifications Section */}
          <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-blue-600 dark:text-blue-500 uppercase tracking-wider flex items-center gap-2">
                    <Bell size={16} /> Notificações
                </h3>
                {settings.notification.enabled && (
                    <button 
                        onClick={testNotification}
                        className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-500 underline"
                    >
                        Testar
                    </button>
                )}
              </div>
              
              <div className="bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                      <span className="text-slate-900 dark:text-white font-medium">Habilitar Alertas</span>
                      <button 
                        onClick={() => handleNotificationToggle(!settings.notification.enabled)}
                        className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${settings.notification.enabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'}`}
                      >
                          <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${settings.notification.enabled ? 'translate-x-6' : 'translate-x-0'}`} />
                      </button>
                  </div>
                  
                  {settings.notification.enabled && (
                      <div className="pt-2 animate-in slide-in-from-top-2">
                          <Input 
                            type="number"
                            label="Minutos antes do turno"
                            value={settings.notification.minutesBefore}
                            onChange={(e) => handleMinutesChange(e.target.value)}
                            min="0"
                            placeholder="Ex: 30"
                          />
                          <p className="text-xs text-slate-500 mt-2">
                              O navegador deve estar aberto para receber notificações.
                          </p>
                      </div>
                  )}
              </div>
          </section>

          {/* Theme Section */}
          <section className="space-y-4">
             <h3 className="text-sm font-semibold text-blue-600 dark:text-blue-500 uppercase tracking-wider">Aparência</h3>
             <div className="grid grid-cols-3 gap-3">
                <button 
                  onClick={() => handleThemeChange('light')}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${settings.theme === 'light' ? 'bg-blue-100 dark:bg-blue-500/20 border-blue-500 text-blue-700 dark:text-white' : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                >
                   <Sun size={24} className="mb-2" />
                   <span className="text-xs font-medium">Claro</span>
                </button>
                <button 
                  onClick={() => handleThemeChange('dark')}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${settings.theme === 'dark' ? 'bg-blue-100 dark:bg-blue-500/20 border-blue-500 text-blue-700 dark:text-white' : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                >
                   <Moon size={24} className="mb-2" />
                   <span className="text-xs font-medium">Escuro</span>
                </button>
                <button 
                  onClick={() => handleThemeChange('system')}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${settings.theme === 'system' ? 'bg-blue-100 dark:bg-blue-500/20 border-blue-500 text-blue-700 dark:text-white' : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                >
                   <Monitor size={24} className="mb-2" />
                   <span className="text-xs font-medium">Sistema</span>
                </button>
             </div>
          </section>

          {/* New Section: Card Colors */}
          <section className="space-y-4">
              <h3 className="text-sm font-semibold text-blue-600 dark:text-blue-500 uppercase tracking-wider flex items-center gap-2">
                 <CreditCard size={16} /> Cores do Card
              </h3>
              <div className="space-y-3 bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                     <span className="text-slate-700 dark:text-slate-300 text-sm font-medium">Fundo do Nome do Turno</span>
                     <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-500 uppercase font-mono">{settings.cardStyle.shiftBadgeBg}</span>
                        <div className="h-8 w-12 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-600 relative">
                           <input 
                              type="color" 
                              value={settings.cardStyle.shiftBadgeBg}
                              onChange={(e) => handleCardStyleChange('shiftBadgeBg', e.target.value)}
                              className="absolute -top-2 -left-2 w-[200%] h-[200%] cursor-pointer p-0 m-0 opacity-100"
                           />
                        </div>
                     </div>
                  </div>
                  <div className="flex items-center justify-between">
                     <span className="text-slate-700 dark:text-slate-300 text-sm font-medium">Texto do Nome do Turno</span>
                     <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-500 uppercase font-mono">{settings.cardStyle.shiftBadgeText}</span>
                        <div className="h-8 w-12 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-600 relative">
                           <input 
                              type="color" 
                              value={settings.cardStyle.shiftBadgeText}
                              onChange={(e) => handleCardStyleChange('shiftBadgeText', e.target.value)}
                              className="absolute -top-2 -left-2 w-[200%] h-[200%] cursor-pointer p-0 m-0 opacity-100"
                           />
                        </div>
                     </div>
                  </div>
              </div>
          </section>

          {/* Colors Section */}
          <section className="space-y-4">
             <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-blue-600 dark:text-blue-500 uppercase tracking-wider">Cores e Calendário</h3>
             </div>
             <p className="text-[10px] text-slate-500">
                Ative o interruptor para preencher o fundo do dia no calendário com a cor do evento.
             </p>

             <div className="space-y-3 bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                {(Object.keys(settings.colors) as EventType[]).filter(t => t !== 'Holiday').map((type) => {
                  const isEnabled = settings.calendarColorsEnabled ? settings.calendarColorsEnabled[type] : true;
                  
                  return (
                    <div key={type} className="flex items-center justify-between">
                       <span className="text-slate-700 dark:text-slate-300 text-sm font-medium">{eventTypeLabels[type]}</span>
                       <div className="flex items-center gap-4">
                          {/* Toggle for Calendar Visibility */}
                          <button 
                              onClick={() => handleColorVisibilityChange(type)}
                              className={`w-10 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${isEnabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'}`}
                              title={isEnabled ? "Fundo colorido ativado" : "Fundo colorido desativado"}
                          >
                              <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 flex items-center justify-center ${isEnabled ? 'translate-x-4' : 'translate-x-0'}`}>
                                  {isEnabled ? <Eye size={10} className="text-blue-600" /> : <EyeOff size={10} className="text-slate-400" />}
                              </div>
                          </button>

                          {/* Color Picker */}
                          <div className="flex items-center gap-3">
                              <div className="h-8 w-12 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-600 relative">
                                <input 
                                    type="color" 
                                    value={settings.colors[type]}
                                    onChange={(e) => handleColorChange(type, e.target.value)}
                                    className="absolute -top-2 -left-2 w-[200%] h-[200%] cursor-pointer p-0 m-0 opacity-100"
                                />
                              </div>
                          </div>
                       </div>
                    </div>
                  );
                })}

                {/* Separator */}
                <hr className="border-slate-200 dark:border-slate-700 my-2" />

                {/* --- SPECIFIC HOLIDAY SECTION --- */}
                <div className="space-y-3">
                   <h4 className="text-xs font-bold text-slate-500 uppercase">Feriados Automáticos</h4>

                   {/* National */}
                   <div className="flex items-center justify-between">
                       <span className="text-slate-700 dark:text-slate-300 text-sm font-medium">Feriados Nacionais</span>
                       <div className="flex items-center gap-4">
                          {/* Style Toggle: Text vs Border */}
                          <button 
                              onClick={() => handleHolidayStyleToggle('national')}
                              className={`w-10 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${settings.nationalHoliday.style === 'border' ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'}`}
                              title={settings.nationalHoliday.style === 'border' ? "Borda Colorida" : "Texto Colorido"}
                          >
                              <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 flex items-center justify-center ${settings.nationalHoliday.style === 'border' ? 'translate-x-4' : 'translate-x-0'}`}>
                                  {settings.nationalHoliday.style === 'border' ? <Square size={10} className="text-blue-600" /> : <Type size={10} className="text-slate-400" />}
                              </div>
                          </button>

                          <div className="flex items-center gap-3">
                              <div className="h-8 w-12 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-600 relative">
                                <input 
                                    type="color" 
                                    value={settings.nationalHoliday.color}
                                    onChange={(e) => handleHolidayColorChange('national', e.target.value)}
                                    className="absolute -top-2 -left-2 w-[200%] h-[200%] cursor-pointer p-0 m-0 opacity-100"
                                />
                              </div>
                          </div>
                       </div>
                    </div>

                    {/* Municipal */}
                    <div className="flex items-center justify-between">
                       <span className="text-slate-700 dark:text-slate-300 text-sm font-medium">Feriados Municipais</span>
                       <div className="flex items-center gap-4">
                          {/* Style Toggle: Text vs Border */}
                          <button 
                              onClick={() => handleHolidayStyleToggle('municipal')}
                              className={`w-10 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${settings.municipalHoliday.style === 'border' ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'}`}
                              title={settings.municipalHoliday.style === 'border' ? "Borda Colorida" : "Texto Colorido"}
                          >
                              <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 flex items-center justify-center ${settings.municipalHoliday.style === 'border' ? 'translate-x-4' : 'translate-x-0'}`}>
                                  {settings.municipalHoliday.style === 'border' ? <Square size={10} className="text-blue-600" /> : <Type size={10} className="text-slate-400" />}
                              </div>
                          </button>

                          <div className="flex items-center gap-3">
                              <div className="h-8 w-12 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-600 relative">
                                <input 
                                    type="color" 
                                    value={settings.municipalHoliday.color}
                                    onChange={(e) => handleHolidayColorChange('municipal', e.target.value)}
                                    className="absolute -top-2 -left-2 w-[200%] h-[200%] cursor-pointer p-0 m-0 opacity-100"
                                />
                              </div>
                          </div>
                       </div>
                    </div>
                </div>

                {/* Separator */}
                <hr className="border-slate-200 dark:border-slate-700 my-2" />

                {/* Selected Day Option - Always Active */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <MousePointerClick size={16} className="text-slate-500" />
                        <span className="text-slate-700 dark:text-slate-300 text-sm font-bold">Dia Selecionado</span>
                    </div>
                    
                    <div className="flex items-center gap-4">
                        {/* Fake Toggle (Always On/Disabled visually) */}
                        <div 
                            className="w-10 h-6 rounded-full p-1 bg-slate-400/50 cursor-not-allowed opacity-50"
                            title="Sempre ativo"
                        >
                            <div className="bg-white w-4 h-4 rounded-full shadow-md transform translate-x-4 flex items-center justify-center">
                                <Check size={10} className="text-slate-600" />
                            </div>
                        </div>

                        {/* Color Picker */}
                        <div className="flex items-center gap-3">
                            <div className="h-8 w-12 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-600 relative">
                            <input 
                                type="color" 
                                value={settings.selectedDateColor}
                                onChange={(e) => handleSelectedDateColorChange(e.target.value)}
                                className="absolute -top-2 -left-2 w-[200%] h-[200%] cursor-pointer p-0 m-0 opacity-100"
                            />
                            </div>
                        </div>
                    </div>
                </div>

             </div>
          </section>

          {/* Reset Settings Section */}
          <section className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
             <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                 <Sliders size={16} /> Padrões
             </h3>
             <button 
                onClick={handleRestoreDefaults}
                className="w-full p-3 border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl flex items-center justify-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-700/80 transition-colors"
             >
                <RotateCcw size={18} />
                <span className="font-semibold text-sm">Restaurar Configurações Padrão</span>
             </button>
             <p className="text-[10px] text-center text-slate-500">
                Restaura cores, temas e notificações para o original. Seus dados permanecem salvos.
             </p>
          </section>

          {/* Danger Zone */}
          <section className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
             <h3 className="text-sm font-semibold text-red-600 dark:text-red-500 uppercase tracking-wider flex items-center gap-2">
                 <AlertTriangle size={16} /> Zona de Perigo
             </h3>
             <button 
                onClick={handleResetApp}
                className="w-full p-4 border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-500 rounded-xl flex items-center justify-center gap-2 transition-colors"
             >
                <Trash2 size={20} />
                <span className="font-semibold">Resetar e Apagar Tudo</span>
             </button>
             <p className="text-[10px] text-center text-slate-500">
                Esta ação é irreversível. Todos os dados serão perdidos.
             </p>
          </section>

        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 shrink-0 bg-white dark:bg-slate-900">
           <div className="flex gap-3">
             <Button type="button" variant="secondary" onClick={onClose} className="flex-1 bg-slate-200 text-slate-800 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600">
               Cancelar
             </Button>
             <Button type="button" onClick={handleSave} className="flex-1">
               Salvar Preferências
             </Button>
          </div>
        </div>
      </div>
    </div>
  );
};