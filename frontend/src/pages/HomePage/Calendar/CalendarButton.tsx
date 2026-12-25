import { useState } from 'react';
import type { color } from '../../../lib/colors';
import { calendarEvent } from '../../../lib/event';
import { Button } from '../../../components/Elements/Button';

const ICS_URL = 'https://dotdagene.no/event.ics';

const googleCalendarUrl = `https://calendar.google.com/calendar/render?${new URLSearchParams(
  {
    action: 'TEMPLATE',
    text: calendarEvent.title,
    details: calendarEvent.description,
    location: calendarEvent.location,
    dates: `${calendarEvent.start}/${calendarEvent.end}`,
  },
)}`;

export const CalendarButton = ({ color }: { color: color }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      {/* Main Button */}
      <div>
        <Button href={googleCalendarUrl} size="md" color={color}>
          Legg til i kalender
        </Button>
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="gap[3px] absolute bottom-full left-1/2 flex min-w-[200px] -translate-x-1/2 flex-col border-2 border-black bg-white shadow-lg">
          <a
            href={googleCalendarUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full border-1 px-6 py-3 text-left text-xl font-medium text-black transition-colors hover:bg-gray-200"
          >
            Google Calendar
          </a>
          <a
            href={ICS_URL}
            download
            className="block w-full border-1 px-6 py-3 text-left text-xl font-medium text-black transition-colors hover:bg-gray-200"
          >
            Andre Kalendere
          </a>
        </div>
      )}
    </div>
  );
};
