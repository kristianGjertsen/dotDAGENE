/**
 * Alt om når og hvor dotDAGENE er. Endre her, så oppdateres nettsiden,
 * kalenderfilen og søketekstene.
 *
 * Må oppdateres for hånd: public/og-image.png, som har dato og sted i bildet.
 */

// Norsk tid. Bruk +01:00 om vinteren og +02:00 om sommeren.
const START = '2027-02-09T10:00:00+01:00';
const END = '2027-02-09T15:00:00+01:00';

export const venue = {
  building: 'Realfagbygget',
  room: 'U1',
  campus: 'Gløshaugen',
  city: 'Trondheim',
  mapUrl: 'https://link.mazemap.com/aev0cjsq',
};

const formatDate = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('nb-NO', {
    timeZone: 'Europe/Oslo',
    ...options,
  }).format(new Date(START));

/** Formatet kalendere bruker, for eksempel 20270209T090000Z. */
const toCalendarTime = (date: string) =>
  new Date(date).toISOString().replace(/[-:]|\.\d{3}/g, '');

export const event = {
  startsAt: new Date(START),
  /** 9. februar */
  dayAndMonth: formatDate({ day: 'numeric', month: 'long' }),
  /** 9. februar 2027 */
  date: formatDate({ day: 'numeric', month: 'long', year: 'numeric' }),
  /** 2027 */
  year: formatDate({ year: 'numeric' }),
};

export const calendarEvent = {
  title: 'dotDAGENE: Stands',
  description: 'Stands under dotDAGENE – velkommen!',
  location: `NTNU ${venue.building}, ${venue.room}`,
  start: toCalendarTime(START),
  end: toCalendarTime(END),
};

const placeholders: Record<string, string> = {
  date: event.date,
  building: venue.building,
  campus: venue.campus,
  city: venue.city,
};

/** Fyller inn {{date}}, {{building}} osv. i index.html og routes.json. */
export const fillEventPlaceholders = (text: string) =>
  text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    const value = placeholders[key];
    if (value === undefined) throw new Error(`Ukjent plassholder: ${match}`);
    return value;
  });
