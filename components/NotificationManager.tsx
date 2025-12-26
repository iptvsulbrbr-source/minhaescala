import React, { useEffect, useRef } from 'react';
import { getAppSettings, getEventForDate } from '../services/storage';
import { sendNotification } from '../services/notification';

export const NotificationManager: React.FC = () => {
  const lastCheckedMinute = useRef<number>(-1);
  const notifiedEvents = useRef<Set<string>>(new Set());

  useEffect(() => {
    // Check every 10 seconds (to be precise enough for minutes)
    const intervalId = setInterval(() => {
      const now = new Date();
      const currentMinute = now.getMinutes();
      
      // Only run logic once per minute to avoid spam
      if (currentMinute === lastCheckedMinute.current) return;
      lastCheckedMinute.current = currentMinute;

      const settings = getAppSettings();
      if (!settings.notification.enabled) return;

      const dateString = now.toISOString().split('T')[0];
      const event = getEventForDate(dateString);

      if (event && event.type === 'Work' && event.startTime) {
        // Parse start time (HH:MM)
        const [hours, minutes] = event.startTime.split(':').map(Number);
        
        const eventTime = new Date(now);
        eventTime.setHours(hours, minutes, 0, 0);

        // Calculate trigger time
        const triggerTime = new Date(eventTime.getTime() - (settings.notification.minutesBefore * 60000));

        // Check if we are in the minute of the trigger
        if (
            now.getHours() === triggerTime.getHours() && 
            now.getMinutes() === triggerTime.getMinutes()
        ) {
            const notificationId = `${event.id}-${dateString}-start`;
            
            if (!notifiedEvents.current.has(notificationId)) {
                const message = settings.notification.minutesBefore > 0 
                    ? `Seu turno começa em ${settings.notification.minutesBefore} minutos (${event.startTime}).`
                    : `Seu turno começa agora: ${event.startTime}!`;
                
                sendNotification(`Lembrete de Escala`, message);
                notifiedEvents.current.add(notificationId);
            }
        }
      }
    }, 10000); // 10s interval

    return () => clearInterval(intervalId);
  }, []);

  return null; // Headless component
};