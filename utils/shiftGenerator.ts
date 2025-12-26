import { ShiftConfig, DayEvent, ShiftType, EventType } from '../types';
import { getSavedEventColors } from '../services/storage';

// 1 = Work, 0 = DayOff
const SHIFT_PATTERNS: Record<string, number[]> = {
  '6x1': [1, 1, 1, 1, 1, 1, 0],
  '6x2': [1, 1, 1, 1, 1, 1, 0, 0],
  '5x1': [1, 1, 1, 1, 1, 0],
  '5x2': [1, 1, 1, 1, 1, 0, 0],
  '4x1': [1, 1, 1, 1, 0],
  '12x36': [1, 0], 
  '24x48': [1, 0, 0],
};

// Helper: Add hours to HH:MM and return new HH:MM
const addHoursToTime = (time: string, hoursToAdd: number): string => {
    if (!time) return time;
    const [h, m] = time.split(':').map(Number);
    const totalMinutes = h * 60 + m;
    const addedMinutes = hoursToAdd * 60;
    
    // Normalize to 24h
    let newTotal = (totalMinutes + addedMinutes) % (24 * 60);
    if (newTotal < 0) newTotal += 24 * 60; // Handle negative if needed

    const newH = Math.floor(newTotal / 60);
    const newM = newTotal % 60;
    
    return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
};

export const generateShiftEvents = (config: ShiftConfig): DayEvent[] => {
  const events: DayEvent[] = [];
  const pattern = SHIFT_PATTERNS[config.type];
  const colors = getSavedEventColors();

  if (!pattern) {
    console.warn(`Pattern ${config.type} not implemented yet.`);
    return [];
  }

  const start = new Date(`${config.startDate}T12:00:00`);
  
  let end: Date;
  if (config.endDate) {
    end = new Date(`${config.endDate}T12:00:00`);
  } else {
    end = new Date(start);
    end.setFullYear(end.getFullYear() + 1);
  }

  const currentDate = new Date(start);
  let patternIndex = 0;

  // --- STATE FOR ROTATION ---
  let activeStartTime = config.startTime || '00:00';
  let activeEndTime = config.endTime || '00:00';

  // Trackers
  let offCyclesCompleted = 0;
  
  // For 'date' criteria
  const rotationTargetDate = config.rotation?.criterion === 'date' && config.rotation.value 
     ? new Date(`${config.rotation.value}T12:00:00`) 
     : null;

  // Helper: Toggle Schedule (A/B)
  const toggleFixedSchedule = () => {
     if (!config.rotation || !config.rotation.enabled) return;
     
     const isPrimary = activeStartTime === config.startTime;
     
     if (isPrimary) {
        activeStartTime = config.rotation.altStartTime;
        activeEndTime = config.rotation.altEndTime;
     } else {
        activeStartTime = config.startTime;
        activeEndTime = config.endTime;
     }
  };
  
  // Helper: Increment Schedule (Continuous)
  const incrementSchedule = () => {
      if (!config.rotation || !config.rotation.enabled || !config.rotation.value) return;
      
      const hoursToAdd = parseInt(config.rotation.value);
      if (isNaN(hoursToAdd)) return;

      activeStartTime = addHoursToTime(activeStartTime, hoursToAdd);
      activeEndTime = addHoursToTime(activeEndTime, hoursToAdd);
  };

  // Helper: Calculate Month Diff
  const monthDiff = (d1: Date, d2: Date) => {
    let months;
    months = (d2.getFullYear() - d1.getFullYear()) * 12;
    months -= d1.getMonth();
    months += d2.getMonth();
    return months <= 0 ? 0 : months;
  };
  
  const yearDiff = (d1: Date, d2: Date) => {
      return d2.getFullYear() - d1.getFullYear();
  };

  while (currentDate <= end) {
    const isWorkDay = pattern[patternIndex] === 1;
    const type: EventType = isWorkDay ? 'Work' : 'DayOff';
    const dateString = currentDate.toISOString().split('T')[0];

    // --- CHECK FOR ROTATION ON RETURN DAY ---
    // Defined as: Current is Work, Previous was Off
    const prevPatternIndex = (patternIndex - 1 + pattern.length) % pattern.length;
    const isReturnDay = isWorkDay && pattern[prevPatternIndex] === 0;

    // RULE: We only rotate if it's NOT the first day generated, 
    // ensuring the startDate always uses the user's initial input.
    if (isReturnDay && config.rotation && config.rotation.enabled && currentDate.getTime() > start.getTime()) {
        let shouldRotate = false;
        
        switch (config.rotation.criterion) {
            case 'hours_increment':
                // Continuous Cycle: ALWAYS increment on return day
                incrementSchedule(); 
                break;
            
            case 'always':
                shouldRotate = true;
                break;
            
            case 'x_offs':
                offCyclesCompleted++;
                const requiredOffs = parseInt(config.rotation.value || '1');
                if (offCyclesCompleted > 0 && offCyclesCompleted % requiredOffs === 0) {
                    shouldRotate = true;
                }
                break;

            case 'x_months':
                const mDiff = monthDiff(start, currentDate);
                const reqMonths = parseInt(config.rotation.value || '1');
                const phaseM = Math.floor(mDiff / reqMonths);
                const targetStartM = (phaseM % 2 === 0) ? config.startTime : config.rotation.altStartTime;
                
                if (activeStartTime !== targetStartM && targetStartM) {
                   activeStartTime = targetStartM;
                   activeEndTime = (phaseM % 2 === 0) ? config.endTime : config.rotation.altEndTime;
                }
                break;

            case 'x_years':
                const yDiff = yearDiff(start, currentDate);
                const reqYears = parseInt(config.rotation.value || '1');
                const phaseY = Math.floor(yDiff / reqYears);
                const targetStartY = (phaseY % 2 === 0) ? config.startTime : config.rotation.altStartTime;
                
                if (activeStartTime !== targetStartY && targetStartY) {
                    activeStartTime = targetStartY;
                    activeEndTime = (phaseY % 2 === 0) ? config.endTime : config.rotation.altEndTime;
                }
                break;

            case 'date':
                if (rotationTargetDate && currentDate >= rotationTargetDate) {
                    activeStartTime = config.rotation.altStartTime;
                    activeEndTime = config.rotation.altEndTime;
                }
                break;
        }

        if (shouldRotate) {
            toggleFixedSchedule();
        }
    }

    // Determine times (using current active schedule)
    let startTime = isWorkDay ? activeStartTime : undefined;
    let endTime = isWorkDay ? activeEndTime : undefined;

    // Determine description
    let description = isWorkDay ? config.type : 'Descanso';
    if (isWorkDay && isReturnDay && config.rotation?.enabled && config.rotation.criterion === 'hours_increment') {
        description = `${config.type} (Retorno +${config.rotation.value}h)`;
    }

    const event: DayEvent = {
      id: crypto.randomUUID(),
      shiftId: config.id, // CRITICAL: Link event to Shift Config
      date: dateString,
      type: type,
      title: isWorkDay ? (config.type === '12x36' || config.type === '24x48' ? 'Plantão' : 'Trabalho') : 'Folga',
      description: description,
      startTime,
      endTime,
      color: colors[type],
      isSystemGenerated: true,
    };

    events.push(event);

    currentDate.setDate(currentDate.getDate() + 1);
    patternIndex = (patternIndex + 1) % pattern.length;
  }

  return events;
};
