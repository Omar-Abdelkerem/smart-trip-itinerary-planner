export const CATEGORY_TAGS = ['Transit', 'Food', 'Sightseeing', 'Hotel'];

export const CURRENCIES = {
  'L.E.': { label: 'L.E.', rate: 1 },
  USD: { label: 'USD', rate: 0.02 },
  EUR: { label: 'EUR', rate: 0.0185 },
};

export const OVERPACKED_MINUTES = 720; // 12 hours

export function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Simple UUID v4 fallback
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function formatDuration(totalMinutes) {
  const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
  const hours = Math.floor(mins / 60);
  const remaining = mins % 60;

  if (hours === 0) {
    return `${remaining}m`;
  }
  if (remaining === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${remaining}m`;
}

export function formatCurrency(amountInLE, currency = 'L.E.') {
  const config = CURRENCIES[currency] || CURRENCIES['L.E.'];
  const converted = (Number(amountInLE) || 0) * config.rate;
  const formatted = converted.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  if (currency === 'USD') {
    return `$${formatted}`;
  }
  if (currency === 'EUR') {
    return `€${formatted}`;
  }
  return `${formatted} L.E.`;
}

export function calculateDayRollup(dayActivities) {
  let totalDuration = 0;
  let totalCost = 0;

  for (const item of dayActivities) {
    totalDuration += Number(item.duration) || 0;
    totalCost += Number(item.cost) || 0;
  }

  return {
    totalDuration,
    totalCost,
    count: dayActivities.length,
    isOverpacked: totalDuration > OVERPACKED_MINUTES,
  };
}

export function calculateTripRollup(days, activities) {
  const activeDayIds = new Set(days.filter((d) => !d.archived).map((d) => d.id));
  let totalCost = 0;
  let totalDuration = 0;
  let totalActivities = 0;

  for (const act of activities) {
    if (activeDayIds.has(act.dayId)) {
      totalCost += Number(act.cost) || 0;
      totalDuration += Number(act.duration) || 0;
      totalActivities += 1;
    }
  }

  return {
    totalCost,
    totalDuration,
    totalActivities,
  };
}

export function filterActivities(activities, searchQuery, selectedTags) {
  const query = (searchQuery || '').trim().toLowerCase();
  const tags = selectedTags || [];

  return activities.filter((activity) => {
    const matchesQuery =
      query === '' ||
      activity.title.toLowerCase().includes(query) ||
      (activity.notes || '').toLowerCase().includes(query);

    const matchesTags =
      tags.length === 0 || tags.every((tag) => (activity.tags || []).includes(tag));

    return matchesQuery && matchesTags;
  });
}

export function createDefaultTripData() {
  const now = new Date().toISOString();
  const ideasId = generateId();
  const day1Id = generateId();
  const day2Id = generateId();

  return {
    trip: {
      title: 'Egypt Cultural Getaway',
      budget: 12000,
    },
    days: [
      {
        id: ideasId,
        title: 'Unscheduled Ideas',
        archived: false,
        version: 1,
        lastModifiedAt: now,
      },
      {
        id: day1Id,
        title: 'Day 1: Arrival & Downtown',
        archived: false,
        version: 1,
        lastModifiedAt: now,
      },
      {
        id: day2Id,
        title: 'Day 2: Pyramids & Museums',
        archived: false,
        version: 1,
        lastModifiedAt: now,
      },
    ],
    activities: [
      {
        id: generateId(),
        dayId: ideasId,
        order: 0,
        title: 'Felucca Sunset Ride on the Nile',
        notes: 'Check wind conditions in the afternoon and book near Zamalek.',
        duration: 90,
        cost: 350,
        tags: ['Sightseeing'],
        version: 1,
        lastModifiedAt: now,
      },
      {
        id: generateId(),
        dayId: day1Id,
        order: 0,
        title: 'Airport Pickup & Hotel Check-in',
        notes: 'Terminal 3 arrival, transfer to downtown hotel.',
        duration: 90,
        cost: 600,
        tags: ['Transit', 'Hotel'],
        version: 1,
        lastModifiedAt: now,
      },
      {
        id: generateId(),
        dayId: day1Id,
        order: 1,
        title: 'Traditional Koshary Lunch',
        notes: 'Try the classic downtown spot near Tahrir Square.',
        duration: 60,
        cost: 180,
        tags: ['Food'],
        version: 1,
        lastModifiedAt: now,
      },
      {
        id: generateId(),
        dayId: day2Id,
        order: 0,
        title: 'Grand Egyptian Museum Visit',
        notes: 'Book morning entry tickets online in advance.',
        duration: 180,
        cost: 1200,
        tags: ['Sightseeing'],
        version: 1,
        lastModifiedAt: now,
      },
      {
        id: generateId(),
        dayId: day2Id,
        order: 1,
        title: 'Giza Plateau & Sphinx Tour',
        notes: 'Bring water, sunscreen, and comfortable walking shoes.',
        duration: 210,
        cost: 950,
        tags: ['Sightseeing', 'Transit'],
        version: 1,
        lastModifiedAt: now,
      },
    ],
  };
}

export function createSeedDataset(totalCount = 520) {
  const now = new Date().toISOString();
  const days = [
    { id: generateId(), title: 'Unscheduled Ideas', archived: false, version: 1, lastModifiedAt: now },
    { id: generateId(), title: 'Day 1: Arrival & Old City', archived: false, version: 1, lastModifiedAt: now },
    { id: generateId(), title: 'Day 2: Museums & Heritage', archived: false, version: 1, lastModifiedAt: now },
    { id: generateId(), title: 'Day 3: Food & Markets', archived: false, version: 1, lastModifiedAt: now },
    { id: generateId(), title: 'Day 4: Coastal Excursion', archived: false, version: 1, lastModifiedAt: now },
  ];

  const sampleTitles = [
    'Guided Museum Tour',
    'Local Street Food Tasting',
    'Metro & Tram Transfer',
    'Boutique Hotel Check-in',
    'Historic Citadel Walk',
    'Coffee Roastery Stop',
    'Artisan Bazaar Visit',
    'Sunset Viewpoint Photo Stop',
    'Airport Shuttle Ride',
    'Seaside Seafood Dinner',
  ];

  const sampleNotes = [
    'Confirm opening hours one day ahead.',
    'Keep cash ready for small local vendors.',
    'Reserve tickets online to skip the queue.',
    'Great spot for photos during golden hour.',
    'Short walk from the main transit station.',
  ];

  const activities = [];
  const orderCounts = {};

  for (let i = 0; i < totalCount; i++) {
    const day = days[i % days.length];
    const order = orderCounts[day.id] || 0;
    orderCounts[day.id] = order + 1;

    const primaryTag = CATEGORY_TAGS[i % CATEGORY_TAGS.length];
    const extraTag = i % 3 === 0 ? [CATEGORY_TAGS[(i + 1) % CATEGORY_TAGS.length]] : [];

    activities.push({
      id: generateId(),
      dayId: day.id,
      order,
      title: `${sampleTitles[i % sampleTitles.length]} #${i + 1}`,
      notes: sampleNotes[i % sampleNotes.length],
      duration: 30 + (i % 5) * 30,
      cost: 100 + (i % 10) * 75,
      tags: [primaryTag, ...extraTag],
      version: 1,
      lastModifiedAt: now,
    });
  }

  return {
    trip: {
      title: 'Large Scale Stress-Test Trip (520 Activities)',
      budget: 250000,
    },
    days,
    activities,
  };
}
