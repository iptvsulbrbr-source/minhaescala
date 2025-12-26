import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Stethoscope, Palmtree, StickyNote } from 'lucide-react';
import { getDaysInMonth, getFirstDayOfMonth, getMonthName, isSameDay, isToday } from '../utils/dateUtils';
import { getEventsForDate, getAppSettings } from '../services/storage';
import { isHoliday, getHolidayType } from '../utils/holidays';

interface CalendarWidgetProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
}

export const CalendarWidget: React.FC<CalendarWidgetProps> = ({ selectedDate, onSelectDate }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  
  // Get settings to check color visibility
  const settings = getAppSettings();

  const daysInMonth = getDaysInMonth(currentMonth.getFullYear(), currentMonth.getMonth());
  const firstDay = getFirstDayOfMonth(currentMonth.getFullYear(), currentMonth.getMonth());

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const days = [];
  // Empty slots for previous month
  for (let i = 0; i < firstDay; i++) {
    days.push(<div key={`empty-${i}`} className="h-10 w-full" />);
  }

  // Days of current month
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), d);
    const dateString = date.toISOString().split('T')[0];
    const events = getEventsForDate(dateString); // Returns array
    
    // Holiday Logic
    const holidayType = getHolidayType(date); // 'National' | 'Municipal' | null
    const hConfig = holidayType === 'National' ? settings.nationalHoliday : 
                    holidayType === 'Municipal' ? settings.municipalHoliday : null;
    
    // Check if the primary event (first found) is enabled in settings
    const firstEvent = events.length > 0 ? events[0] : null;
    const isColorEnabled = firstEvent && settings.calendarColorsEnabled && settings.calendarColorsEnabled[firstEvent.type];

    // Check for notes in ANY event of the day OR if there is a Manual Event
    const hasNotes = events.some(e => e.notes && e.notes.length > 0);
    const hasManualEvent = events.some(e => !e.isSystemGenerated);
    
    const showExtraDot = hasNotes || hasManualEvent;
    
    const noteColor = settings.colors.Note || '#64748B';

    const isSelected = isSameDay(date, selectedDate);
    const isCurrentDay = isToday(date);
    
    // Icon Logic
    const isSickNote = events.some(e => e.type === 'SickNote'); 
    const isVacation = events.some(e => e.type === 'Vacation');
    
    // --- STYLE LOGIC ---
    let buttonStyle: React.CSSProperties = {};
    let textColorClass = '';
    
    // 1. BASE BACKGROUND & TEXT COLOR (Priority: Selected > Event Enabled > Default)
    if (isSelected) {
        // Priority 1: Selected Day
        buttonStyle = { backgroundColor: settings.selectedDateColor };
        textColorClass = 'text-white shadow-lg scale-105 z-10'; 
    } 
    else if (isColorEnabled && firstEvent) {
        // Priority 2: Event Enabled (Fill Background)
        buttonStyle = { backgroundColor: firstEvent.color };
        textColorClass = 'text-white font-medium opacity-90'; 
    }
    else {
        // Priority 3: Default Transparent
        textColorClass = 'text-slate-700 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700';
        if (events.length > 0) {
            textColorClass = 'text-slate-900 dark:text-slate-200 font-semibold';
        }
    }

    // 2. HOLIDAY STYLING OVERRIDE (Apply regardless of background, unless Selected)
    if (hConfig && !isSelected) {
        if (hConfig.style === 'text') {
             // OPTION A: Text Color Only
             // We apply the color directly to style, overriding class colors
             buttonStyle.color = hConfig.color;
             buttonStyle.fontWeight = 'bold';
             
             // Important: Clear conflict classes so inline style takes precedence
             if (!isColorEnabled) {
                // If transparent background, just use the color
                textColorClass = ''; 
             } else {
                 // If background is filled (e.g. Blue Work Day), user still requested Text Color override (e.g. Black).
                 // It might look weird (Black on Blue), but it's what was requested.
                 textColorClass = 'font-bold'; // Remove 'text-white'
             }
        } 
        else if (hConfig.style === 'border') {
             // OPTION B: Border Only
             // Use box-shadow to create a border without layout shifts
             buttonStyle.boxShadow = `inset 0 0 0 3px ${hConfig.color}`;
             buttonStyle.fontWeight = 'bold';
             
             // We DO NOT change the text color here. 
             // It remains White (if filled) or Slate (if transparent).
        }
    }

    // Border for "Today" if not selected/colored
    const borderClass = (isCurrentDay && !isSelected && !isColorEnabled && !buttonStyle.boxShadow) 
        ? 'border border-blue-500/50 text-blue-600 dark:text-blue-400' 
        : '';

    days.push(
      <button
        key={d}
        onClick={() => onSelectDate(date)}
        style={buttonStyle}
        className={`
          h-10 w-full flex flex-col items-center justify-center rounded-lg text-sm transition-all duration-200 relative
          ${textColorClass}
          ${borderClass}
        `}
      >
        <span className="z-10 relative">{d}</span>
        
        {/* DOTS INDICATORS */}
        <div className="absolute bottom-1 flex gap-0.5 justify-center z-20">
            {/* Event Dots: Show if NOT Selected AND NOT Colored Background (Toggle OFF) */}
            {!isSelected && !isColorEnabled && events.slice(0, 3).map((ev, idx) => (
                  <span 
                    key={idx} 
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: ev.color }}
                  />
            ))}

            {/* Note/Manual Dot */}
            {showExtraDot && (
                <span 
                    className="w-1.5 h-1.5 rounded-full ring-1 ring-white/30 dark:ring-black/20"
                    style={{ backgroundColor: noteColor }}
                    title="Possui nota ou evento manual"
                />
            )}
        </div>

        {/* Icons (Always show white if background is filled, colored if background is empty) */}
        {isSickNote && (
          <span className={`absolute top-0.5 right-0.5 opacity-90`}>
             <Stethoscope size={10} color={(isSelected || isColorEnabled) ? 'white' : '#EF4444'} />
          </span>
        )}

        {isVacation && (
          <span className={`absolute top-0.5 right-0.5 opacity-90`}>
             <Palmtree size={10} color={(isSelected || isColorEnabled) ? 'white' : '#F59E0B'} />
          </span>
        )}

      </button>
    );
  }

  const weekDays = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xl transition-colors duration-300">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button 
          onClick={handlePrevMonth}
          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ChevronLeft size={20} />
        </button>
        
        <h2 className="text-lg font-bold capitalize text-slate-900 dark:text-white">
          {getMonthName(currentMonth.getMonth())} <span className="text-slate-400 dark:text-slate-500 text-sm ml-1 font-normal">{currentMonth.getFullYear()}</span>
        </h2>
        
        <button 
          onClick={handleNextMonth}
          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Days Header */}
      <div className="grid grid-cols-7 mb-2">
        {weekDays.map((day, i) => (
          <div key={i} className="text-center text-xs font-semibold text-slate-400 dark:text-slate-500 py-2">
            {day}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-y-2 gap-x-1">
        {days}
      </div>
    </div>
  );
};