import React, { useState, useEffect } from 'react';
import { UserProfile, ShiftConfig, DayEvent } from '../types';
import { Bell, Menu, Trash2, Clock, Calendar as CalendarIcon, Edit2, PlusCircle, PartyPopper, Plus, Briefcase, Info, StickyNote, ArrowRight } from 'lucide-react';
import { CalendarWidget } from './CalendarWidget';
import { Drawer } from './Drawer';
import { ShiftWizard } from './ShiftWizard';
import { ShiftManagerModal } from './ShiftManagerModal';
import { DayEditor } from './DayEditor';
import { SickNoteModal } from './SickNoteModal';
import { VacationModal } from './VacationModal';
import { LocationModal } from './LocationModal';
import { SettingsModal } from './SettingsModal';
import { BackupModal } from './BackupModal';
import { SummaryModal } from './SummaryModal';
import { DeleteShiftModal } from './DeleteShiftModal';
import { AddEventMenuModal } from './AddEventMenuModal';
import { EventDetailsModal } from './EventDetailsModal';
import { Button } from './Button';
import { saveShiftConfig, saveMultipleDayEvents, getEventsForDate, deleteDayEvent, getShiftConfigs, deleteShiftConfigAndEvents, getAppSettings, addNoteToEvent, getNextWorkEvent, saveDayEvent, getAllEvents } from '../services/storage';
import { generateShiftEvents } from '../utils/shiftGenerator';
import { getHolidayName } from '../utils/holidays';

interface HomeScreenProps {
  user: UserProfile;
  onResetShift: () => void;
  onFullReset: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ user, onResetShift, onFullReset }) => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  
  // Modals state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [isManagerModalOpen, setIsManagerModalOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isSickNoteOpen, setIsSickNoteOpen] = useState(false);
  const [isVacationOpen, setIsVacationOpen] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  
  // Data state
  const [currentEvents, setCurrentEvents] = useState<DayEvent[]>([]);
  const [holidayName, setHolidayName] = useState<string | null>(null);
  const [shiftConfigs, setShiftConfigs] = useState<ShiftConfig[]>([]);
  
  // Edit/View State
  const [editingShiftConfig, setEditingShiftConfig] = useState<ShiftConfig | null>(null);
  const [editingDayEvent, setEditingDayEvent] = useState<DayEvent | undefined>(undefined);
  const [eventToDelete, setEventToDelete] = useState<DayEvent | null>(null);
  const [eventForDetails, setEventForDetails] = useState<DayEvent | null>(null);

  // Settings state
  const [appSettings, setAppSettings] = useState(getAppSettings());

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const dateString = selectedDate.toISOString().split('T')[0];
    const evts = getEventsForDate(dateString);
    const holiday = getHolidayName(selectedDate);
    const cfgs = getShiftConfigs();
    
    // Update settings incase they changed via modal
    setAppSettings(getAppSettings());

    setCurrentEvents(evts);
    setHolidayName(holiday);
    setShiftConfigs(cfgs);
  }, [selectedDate, refreshKey]);

  const handleSaveShift = (data: any) => {
    // Determine if we are updating or creating
    const isUpdate = !!editingShiftConfig;
    const shiftId = isUpdate ? editingShiftConfig!.id : crypto.randomUUID();

    const newConfig: ShiftConfig = {
      id: shiftId,
      name: data.shiftName, 
      type: data.shiftType,
      startDate: data.startDate,
      endDate: data.endDate,
      startTime: data.startTime,
      endTime: data.endTime,
      rotation: data.rotation,
      createdAt: isUpdate ? editingShiftConfig!.createdAt : Date.now(),
    };

    saveShiftConfig(newConfig);
    const generatedEvents = generateShiftEvents(newConfig);
    saveMultipleDayEvents(generatedEvents);
    setRefreshKey(prev => prev + 1);
    
    setEditingShiftConfig(null);
  };
  
  // Triggered when Trash icon is clicked on a card
  const handleDeleteRequest = (event: DayEvent) => {
      setEventToDelete(event);
      setIsDeleteModalOpen(true);
  };

  // Helper function to restore system event for a specific date
  const restoreSystemEventForDate = (dateStr: string) => {
      // Find valid shift configs for this date
      const configs = getShiftConfigs();
      // We accept the first config that covers this date for simplicity
      // (If multiple overlapping shifts, this logic might need refinement, but usually users have 1 active shift)
      const activeConfig = configs.find(c => {
          const start = new Date(c.startDate);
          const end = c.endDate ? new Date(c.endDate) : new Date(c.startDate);
          if (!c.endDate) end.setFullYear(end.getFullYear() + 20); // Far future
          
          const current = new Date(dateStr);
          return current >= start && current <= end;
      });

      if (activeConfig) {
          const generatedEvents = generateShiftEvents(activeConfig);
          const restoredEvent = generatedEvents.find(e => e.date === dateStr);
          if (restoredEvent) {
              saveDayEvent(restoredEvent);
          }
      }
  };

  const handleDeleteSingleDay = () => {
      if (eventToDelete) {
        // 1. Delete manual event
        deleteDayEvent(eventToDelete.date, eventToDelete.id);
        
        // 2. Try to restore system event for this day
        restoreSystemEventForDate(eventToDelete.date);

        setRefreshKey(prev => prev + 1);
        setIsDeleteModalOpen(false);
        setEventToDelete(null);
      }
  };

  const handleUndoSwap = () => {
      if (eventToDelete && eventToDelete.linkedEventId) {
          // 1. Find the linked event
          const allEvents = getAllEvents();
          const linkedEvent = allEvents.find(e => e.id === eventToDelete.linkedEventId);

          // 2. Delete Current
          deleteDayEvent(eventToDelete.date, eventToDelete.id);
          restoreSystemEventForDate(eventToDelete.date);

          // 3. Delete Linked (if exists)
          if (linkedEvent) {
              deleteDayEvent(linkedEvent.date, linkedEvent.id);
              restoreSystemEventForDate(linkedEvent.date);
          }

          setRefreshKey(prev => prev + 1);
          setIsDeleteModalOpen(false);
          setEventToDelete(null);
      }
  };

  const handleDeleteAllShift = () => {
      // Logic for deleting entire shift configuration and its events
      deleteShiftConfigAndEvents(eventToDelete?.shiftId);
      
      setRefreshKey(prev => prev + 1);
      setIsDeleteModalOpen(false);
      setEventToDelete(null);
  };

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  const handlePlusClick = () => {
      const configs = getShiftConfigs();
      if (configs.length > 0) {
          setIsManagerModalOpen(true);
      } else {
          // If no shifts, go straight to Create
          setEditingShiftConfig(null);
          setIsWizardOpen(true);
      }
  };

  const handleCreateNew = () => {
      setIsManagerModalOpen(false);
      setEditingShiftConfig(null);
      setIsWizardOpen(true);
  };

  const handleEditShift = (config: ShiftConfig) => {
      setIsManagerModalOpen(false);
      setEditingShiftConfig(config);
      setIsWizardOpen(true);
  };

  const handleEditDayEvent = (event: DayEvent) => {
      setEditingDayEvent(event);
      setIsEditorOpen(true);
  };

  const handleAddManualEvent = () => {
      setEditingDayEvent(undefined);
      setIsEditorOpen(true);
  };

  const handleAddButton = () => {
      if (currentEvents.length > 0) {
          setIsAddMenuOpen(true);
      } else {
          // If no events, standard manual add
          handleAddManualEvent();
      }
  };

  const handleAddNoteToEvent = (eventId: string, note: string) => {
      addNoteToEvent(selectedDate.toISOString().split('T')[0], eventId, note);
      handleRefresh();
  };

  const handleShowDetails = (event: DayEvent) => {
      setEventForDetails(event);
      setIsDetailsOpen(true);
  };

  // Find the name of the shift for a specific event
  const getShiftNameForEvent = (event: DayEvent) => {
      if (!event.shiftId) return null;
      const config = shiftConfigs.find(c => c.id === event.shiftId);
      return config ? config.name : null;
  };

  // Helper to get Next Shift text
  const getNextShiftText = (event: DayEvent) => {
      if (event.type !== 'DayOff') return null;
      
      const nextWork = getNextWorkEvent(event.date, event.shiftId);
      if (!nextWork) return null;

      const dateObj = new Date(nextWork.date + 'T12:00:00');
      const weekday = dateObj.toLocaleDateString('pt-BR', { weekday: 'long' });
      const day = dateObj.getDate();
      const month = dateObj.toLocaleDateString('pt-BR', { month: 'long' });
      
      // Capitalize first letters
      const wCap = weekday.charAt(0).toUpperCase() + weekday.slice(1);
      const mCap = month.charAt(0).toUpperCase() + month.slice(1);

      return `Próxima Escala: ${wCap}, ${day} de ${mCap} às ${nextWork.startTime}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20 relative transition-colors duration-300">
      <Drawer 
        isOpen={isDrawerOpen} 
        onClose={() => setIsDrawerOpen(false)} 
        user={user} 
        onAddSickNote={() => setIsSickNoteOpen(true)}
        onAddVacation={() => setIsVacationOpen(true)}
        onOpenLocation={() => setIsLocationOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenBackup={() => setIsBackupOpen(true)}
        onOpenSummary={() => setIsSummaryOpen(true)}
        onResetShift={onResetShift}
      />

      <ShiftManagerModal 
        isOpen={isManagerModalOpen}
        onClose={() => setIsManagerModalOpen(false)}
        existingShifts={shiftConfigs}
        onNew={handleCreateNew}
        onEdit={handleEditShift}
      />

      <AddEventMenuModal 
          isOpen={isAddMenuOpen}
          onClose={() => setIsAddMenuOpen(false)}
          existingEvents={currentEvents}
          onAddManualEvent={handleAddManualEvent}
          onAddNote={handleAddNoteToEvent}
          getShiftName={getShiftNameForEvent}
      />

      <ShiftWizard 
        isOpen={isWizardOpen} 
        onClose={() => setIsWizardOpen(false)} 
        onSave={handleSaveShift} 
        editConfig={editingShiftConfig}
      />
      
      <SickNoteModal isOpen={isSickNoteOpen} onClose={() => setIsSickNoteOpen(false)} onSave={handleRefresh} />
      <VacationModal isOpen={isVacationOpen} onClose={() => setIsVacationOpen(false)} onSave={handleRefresh} />
      <LocationModal isOpen={isLocationOpen} onClose={() => setIsLocationOpen(false)} onSave={handleRefresh} />
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        onSave={handleRefresh} 
        onFullReset={onFullReset}
      />
      <BackupModal isOpen={isBackupOpen} onClose={() => setIsBackupOpen(false)} />
      <SummaryModal isOpen={isSummaryOpen} onClose={() => setIsSummaryOpen(false)} />
      
      {/* DayEditor handles both creating new manual events and editing existing ones */}
      <DayEditor 
        isOpen={isEditorOpen} 
        onClose={() => setIsEditorOpen(false)} 
        date={selectedDate} 
        existingEvent={editingDayEvent} 
        onSave={handleRefresh} 
      />
      
      <DeleteShiftModal 
        isOpen={isDeleteModalOpen} 
        onClose={() => setIsDeleteModalOpen(false)} 
        event={eventToDelete}
        selectedDate={selectedDate}
        shiftName={eventToDelete ? getShiftNameForEvent(eventToDelete) || undefined : undefined}
        onDeleteSingle={handleDeleteSingleDay}
        onDeleteAll={handleDeleteAllShift}
        onUndoSwap={handleUndoSwap}
        onRefresh={handleRefresh}
      />

      <EventDetailsModal 
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        event={eventForDetails}
        shiftName={eventForDetails ? getShiftNameForEvent(eventForDetails) : null}
      />

      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 p-4 transition-colors duration-300">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsDrawerOpen(true)}
              className="p-2 -ml-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              <Menu size={24} />
            </button>
            <div className="flex flex-col">
               <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Olá,</p>
               <h1 className="text-lg font-bold text-slate-900 dark:text-white truncate max-w-[150px] leading-tight">
                   {user.name}
               </h1>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <Bell size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-6">
        
        <CalendarWidget 
          selectedDate={selectedDate} 
          onSelectDate={setSelectedDate} 
          key={refreshKey} 
        />

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider pl-1">
            Detalhes do Dia
          </h3>
          
          {holidayName && (
             <div className="bg-violet-500/10 border border-violet-500/20 rounded-xl p-3 flex items-center gap-3 text-violet-600 dark:text-violet-300 animate-in fade-in slide-in-from-left-2">
               <PartyPopper size={20} className="text-violet-500 dark:text-violet-400" />
               <span className="font-medium">{holidayName}</span>
             </div>
          )}

          {/* Cards Render Loop */}
          {currentEvents.length > 0 ? (
             <div className="space-y-4">
                 {currentEvents.map((event, idx) => {
                     const shiftName = getShiftNameForEvent(event);
                     const hasNotes = event.notes && event.notes.length > 0;
                     const nextShiftText = getNextShiftText(event);

                     // Logic for Badges
                     const isManual = !event.isSystemGenerated && !event.shiftId;
                     const isEditedShift = !event.isSystemGenerated && event.shiftId;
                     
                     let typeBadgeText = 'Jornada';
                     if (event.type === 'Work') typeBadgeText = isManual ? 'Evento Manual' : 'Jornada';
                     else if (event.type === 'DayOff') typeBadgeText = 'Folga';
                     else if (event.type === 'Vacation') typeBadgeText = 'Férias';
                     else if (event.type === 'SickNote') typeBadgeText = 'Atestado';
                     else if (event.type === 'License') typeBadgeText = 'Licença';
                     else if (event.type === 'Unemployment') typeBadgeText = 'Seg. Desemprego';
                     else typeBadgeText = 'Nota';
                     
                     return (
                         <div 
                           key={event.id + idx}
                           className="rounded-2xl p-6 border flex flex-col items-start justify-center shadow-lg relative overflow-hidden transition-all duration-300 animate-in slide-in-from-bottom-2"
                           style={{ 
                             backgroundColor: `${event.color}15`, 
                             borderColor: `${event.color}40`,
                             animationDelay: `${idx * 100}ms`
                           }}
                         >
                            {/* Left Colored Stripe */}
                            <div 
                              className="absolute left-0 top-0 bottom-0 w-1.5"
                              style={{ backgroundColor: event.color }}
                            />
                            
                            <div className="flex justify-between w-full items-start pl-2">
                                <div className="space-y-3 flex-1 mr-2">
                                    <div>
                                        <div className="flex items-center flex-wrap gap-2 gap-y-2 mb-1">
                                            <span 
                                                className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider text-white"
                                                style={{ backgroundColor: event.color }}
                                            >
                                                {typeBadgeText}
                                            </span>

                                            {/* SHIFT NAME BADGE */}
                                            {event.type === 'Work' && shiftName && (
                                                <span 
                                                    className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider"
                                                    style={{ 
                                                        backgroundColor: appSettings.cardStyle.shiftBadgeBg,
                                                        color: appSettings.cardStyle.shiftBadgeText
                                                    }}
                                                >
                                                    {shiftName}
                                                </span>
                                            )}

                                            {/* EDITED BADGE - Only show if it's an edited shift event */}
                                            {isEditedShift && (
                                              <span className="px-2 py-0.5 rounded text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-600">
                                                Editado
                                              </span>
                                            )}
                                        </div>
                                        <h4 className="text-2xl font-bold text-slate-900 dark:text-white leading-tight break-words">{event.title}</h4>
                                        <p className="text-slate-500 dark:text-slate-400 text-sm flex items-center gap-2 mt-1">
                                            <CalendarIcon size={14} />
                                            {selectedDate.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
                                        </p>
                                    </div>

                                    {event.startTime && event.endTime && (
                                        <div className="inline-flex items-center gap-2 bg-white/60 dark:bg-slate-800/60 rounded-lg px-3 py-2 border border-slate-200 dark:border-slate-700/50">
                                            <Clock size={16} className="text-blue-500 dark:text-blue-400" />
                                            <span className="text-slate-900 dark:text-white font-mono font-medium tracking-wide">
                                                {event.startTime} - {event.endTime}
                                            </span>
                                        </div>
                                    )}

                                    {event.description && !event.startTime && (
                                         <p className="text-slate-600 dark:text-slate-400 text-sm italic bg-white/40 dark:bg-slate-800/40 p-2 rounded-lg border border-slate-200 dark:border-slate-700/30">
                                            "{event.description}"
                                         </p>
                                    )}
                                    
                                    {/* Next Shift info for DayOff */}
                                    {nextShiftText && (
                                        <div className="mt-2 flex items-start gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-black/5 dark:bg-white/5 p-2 rounded-lg border border-black/5 dark:border-white/5">
                                            <ArrowRight size={14} className="mt-0.5 shrink-0" />
                                            <span>{nextShiftText}</span>
                                        </div>
                                    )}
                                    
                                    {event.description && event.startTime && (
                                        <div className="flex items-center gap-3 mt-1">
                                             <p className="text-slate-500 dark:text-slate-400 text-sm italic">
                                                Escala: {event.description}
                                             </p>
                                             {hasNotes && (
                                                 <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-700/50">
                                                    <StickyNote size={10} />
                                                    {event.notes!.length} {event.notes!.length === 1 ? 'Nota' : 'Notas'}
                                                 </span>
                                             )}
                                        </div>
                                    )}
                                </div>
                                
                                <div className="flex flex-col gap-2">
                                    <button 
                                        onClick={() => handleEditDayEvent(event)}
                                        className="p-3 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-blue-500 dark:text-blue-400 rounded-xl transition-colors shadow-sm border border-slate-200 dark:border-slate-700"
                                        title="Editar Dia"
                                    >
                                        <Edit2 size={20} />
                                    </button>
                                    
                                    <button 
                                        onClick={() => handleDeleteRequest(event)}
                                        className="p-3 bg-white hover:bg-red-50 dark:bg-slate-800 dark:hover:bg-red-500/20 text-slate-400 hover:text-red-500 dark:hover:text-red-400 rounded-xl transition-colors shadow-sm border border-slate-200 dark:border-slate-700"
                                        title="Remover evento"
                                    >
                                        <Trash2 size={20} />
                                    </button>

                                    <button 
                                        onClick={() => handleShowDetails(event)}
                                        className={`p-3 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors shadow-sm border border-slate-200 dark:border-slate-700 ${hasNotes ? 'text-amber-500 dark:text-amber-500' : 'text-slate-300 dark:text-slate-600'}`}
                                        title="Ver detalhes e notas"
                                    >
                                        <Info size={20} fill={hasNotes ? "currentColor" : "none"} />
                                    </button>
                                </div>
                            </div>
                         </div>
                     );
                 })}
                 
                 {/* Smart Button */}
                 <Button 
                   variant="secondary" 
                   onClick={handleAddButton}
                   className="w-full py-3 border border-dashed border-slate-300 dark:border-slate-700 bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                 >
                   <PlusCircle size={16} className="mr-2 inline" /> Adicionar Nota / Evento Manual
                 </Button>
             </div>
          ) : (
            <div className="bg-white dark:bg-slate-800/50 rounded-2xl p-6 border border-slate-200 dark:border-slate-700/50 flex flex-col items-center justify-center text-center min-h-[150px] space-y-4 shadow-sm">
                <div>
                  <p className="text-slate-800 dark:text-slate-300 font-medium mb-1">
                  {selectedDate.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
                  </p>
                  <p className="text-slate-500 text-sm">
                    Livre (Nenhum evento)
                  </p>
                </div>
                
                <Button 
                   variant="secondary" 
                   onClick={handleAddManualEvent}
                   className="flex items-center gap-2 text-sm py-2 px-4 bg-slate-200 text-slate-800 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
                >
                  <PlusCircle size={16} />
                  Adicionar Evento Manual
                </Button>
            </div>
          )}
        </div>

      </main>

      <button 
        onClick={handlePlusClick}
        className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 hover:bg-blue-500 rounded-full shadow-lg shadow-blue-900/50 flex items-center justify-center text-white transition-all duration-200 active:scale-95 z-30"
        aria-label="Gerenciar Escala"
      >
        <Plus size={28} strokeWidth={2.5} />
      </button>
    </div>
  );
};
