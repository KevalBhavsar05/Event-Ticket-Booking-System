import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase, prisma } from '../src/config/prisma';

function daysFromNow(days: number, hourUtc = 18): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date;
}

const SAMPLE_EVENTS = [
  {
    eventCode: 'CONC-2027-01',
    name: 'Neon Pulse World Tour',
    venue: 'Madison Square Arena',
    venueLink: 'https://www.google.com/maps/search/?api=1&query=Madison+Square+Garden+New+York',
    category: 'concert',
    eventDate: daysFromNow(5, 19),
    ticketPrice: 89.5,
    seatsAvailable: 120,
  },
  {
    eventCode: 'CONF-2027-02',
    name: 'Global Cloud & AI Summit',
    venue: 'Silicon Valley Convention Center',
    venueLink: 'https://www.google.com/maps/search/?api=1&query=San+Jose+McEnery+Convention+Center',
    category: 'conference',
    eventDate: daysFromNow(10, 9),
    ticketPrice: 249.0,
    seatsAvailable: 350,
  },
  {
    eventCode: 'SPRT-2027-03',
    name: 'Premier League Exhibition Final',
    venue: 'MetLife National Stadium',
    venueLink: 'https://www.google.com/maps/search/?api=1&query=MetLife+Stadium+East+Rutherford',
    category: 'sports',
    eventDate: daysFromNow(14, 17),
    ticketPrice: 115.0,
    seatsAvailable: 500,
  },
  {
    eventCode: 'THTR-2027-04',
    name: 'The Phantom Symphony',
    venue: 'Royal Grand Opera House',
    venueLink: 'https://www.google.com/maps/search/?api=1&query=Royal+Opera+House+London',
    category: 'theatre',
    eventDate: daysFromNow(18, 20),
    ticketPrice: 74.99,
    seatsAvailable: 65,
  },
  {
    eventCode: 'CONC-2027-05',
    name: 'Midnight Acoustic Jazz Sessions',
    venue: 'Blue Note Heritage Lounge',
    venueLink: 'https://www.google.com/maps/search/?api=1&query=Blue+Note+Jazz+Club+New+York',
    category: 'concert',
    eventDate: daysFromNow(25, 21),
    ticketPrice: 42.0,
    seatsAvailable: 40,
  },
  {
    eventCode: 'CONF-2027-06',
    name: 'Clean Code & TDD Craftsmanship Conf',
    venue: 'Downtown Innovation Hub',
    venueLink:
      'https://www.google.com/maps/search/?api=1&query=Bengaluru+International+Exhibition+Centre',
    category: 'conference',
    eventDate: daysFromNow(32, 10),
    ticketPrice: 149.0,
    seatsAvailable: 180,
  },
  {
    eventCode: 'SPRT-2027-07',
    name: 'City Basketball All-Star Showcase',
    venue: 'Madison Square Arena',
    venueLink: 'https://www.google.com/maps/search/?api=1&query=Madison+Square+Garden+New+York',
    category: 'sports',
    eventDate: daysFromNow(40, 18),
    ticketPrice: 65.0,
    seatsAvailable: 0, // Sold-out event for testing disabled Book UI state
  },
  {
    eventCode: 'THTR-2027-08',
    name: 'Hamlet: Modern Revival',
    venue: 'Civic Repertory Theatre',
    venueLink:
      'https://www.google.com/maps/search/?api=1&query=National+Centre+for+the+Performing+Arts+Mumbai',
    category: 'theatre',
    eventDate: daysFromNow(50, 19),
    ticketPrice: 55.0,
    seatsAvailable: 95,
  },
];

async function seed(): Promise<void> {
  await connectDatabase();

  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const userPasswordHash = await bcrypt.hash('User@123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@eventbooking.com' },
    update: {
      name: 'System Admin',
      role: 'ADMIN',
    },
    create: {
      name: 'System Admin',
      email: 'admin@eventbooking.com',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  const demoUser = await prisma.user.upsert({
    where: { email: 'user@eventbooking.com' },
    update: {
      name: 'Alex Rivera',
      role: 'USER',
    },
    create: {
      name: 'Alex Rivera',
      email: 'user@eventbooking.com',
      passwordHash: userPasswordHash,
      role: 'USER',
    },
  });

  for (const eventData of SAMPLE_EVENTS) {
    await prisma.event.upsert({
      where: { eventCode: eventData.eventCode },
      update: {
        name: eventData.name,
        venue: eventData.venue,
        venueLink: eventData.venueLink,
        category: eventData.category,
        eventDate: eventData.eventDate,
        ticketPrice: eventData.ticketPrice,
        seatsAvailable: eventData.seatsAvailable,
      },
      create: eventData,
    });
  }

  console.log(`Seeded admin: ${admin.email} (Admin@123)`);
  console.log(`Seeded user:  ${demoUser.email} (User@123)`);
  console.log(`Seeded ${SAMPLE_EVENTS.length} sample upcoming events.`);
}

seed()
  .catch((error) => {
    console.error('Failed to seed database:', error);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectDatabase();
  });
