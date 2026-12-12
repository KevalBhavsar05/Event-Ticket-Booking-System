# User Prompts Log

## Prompt 1

I am making TDD Kata: Event Ticket Booking System.
Tech stack :
Backend: Nodejs, Express(Typescript), postgresql(neondb), jest+supertest for testing, zod for validation.
Frontend: Vite+React(typescipt), Shadcn ui, tailwindcss, tanstack query, tanstack table, lucid react for icons.


Note: 
- I want to folllow the folder structure mentioned in pdf.
- I have to follow the Process & Technical Guidelines:3. Git & Version Control
  Use Git for version control. Commit your changes frequently with clear, descriptive messages that narrate your development journey.
  4. AI Usage Policy (Important)
  We believe AI is a critical tool in the modern software development lifecycle. You are encouraged and expected to use AI tools. However, you must be transparent about it.
  1. Test-Driven Development (TDD)
  Write tests before implementing functionality. We expect to see a clear "Red-Green-Refactor" pattern in your commit history, especially for the backend logic. Aim for high test coverage with meaningful test cases.
  2. Clean Coding Practices
  Write clean, readable, and maintainable code. Follow SOLID principles and other best practices in software design. Your code should be well-documented with meaningful comments and clear naming conventions. 
- Also want to maintain deliverables..
So I will start building it from backend first. And will do backend setup first.
Keep prompt folder/file uptodate(Only prompts i give you have to be there).

## Prompt 2

Now setup db config and initialize folder structure of backend

## Prompt 3

i have added .env file and added its value

## Prompt 4

I have replaced databse url and test url with prisma 

## Prompt 5

Now I we create User Authentication (POST /api/auth/register first.

## Prompt 6

Now build
POST /api/auth/login endpoint 

## Prompt 7

Now build
JWT & Admin auth middlewares (authenticate + requireRole('ADMIN')) end point

## Prompt 8

commit current changes

## Prompt 9

Build API ENDPOINT: POST /api/events, GET /api/events

## Prompt 10

Now build GET /api/events/search Api End Point

## Prompt 11

BUild PUT /api/events/:id api end point

## Prompt 12

Build DELETE /api/events/:id api end point

## Prompt 13

Build POST /api/events/:id/add-seats 

## Prompt 14

Build POST /api/events/:id/book

## Prompt 15

GET /api/bookings/me

## Prompt 16

POST /api/bookings/:id/cancel

## Prompt 17

Add a Prisma seed script (server/prisma/seed.ts) to create a default Admin account and sample upcoming events for easy testing and demoing.

## Prompt 18

Setup Frontend

## Prompt 19

I have updated shadcn ui configuration according to my preset.
Now  we can start Frontend from Authentication UI.

## Prompt 20

Why am i not seeing any color in ui components since i have configured for personalized preset of shadcn ui

## Prompt 21

Now we can proceed to build Events Dashboard & Booking UI: Upcoming events grid, multi-criteria Search & Filter bar, and "Book" modal with ticket selector (disabled when sold out or already started).

## Prompt 22

Now Build My Bookings UI: TanStack Table listing user bookings with status badges and "Cancel" confirmation for cancellable bookings.

## Prompt 23

Now Build Admin Panel UI: TanStack Table + modals to Add, Edit, Delete events and Add Seats.

## Prompt 24

Put Confirmation Box At Every high value actions like Confirm book tickets,  Cancel Ticket, Add/Update Events, Sign out etc.

## Prompt 25

Dont Allow Admin to Create an event for past date. so in create event model disable past dates to be entered while creating/updating

## Prompt 26

Initialize nodemailer config for email sending.
create two configurations one is for testing and one is for actual sending.

## Prompt 27

add reset passwrd functionality backend with email.
add otp and otpexpiry field in user schema.

## Prompt 28

Build Frontend Forgot Password & Reset Password UI

## Prompt 29

I am not recienving email.

## Prompt 30

add light grid pattern as global background.

## Prompt 31

I want Grid to be light up behind the card when i hover on card. 

## Prompt 32

remove grid from black cards

## Prompt 33

Make Event Code to be auto generated and it should be unique. and do same for booking code for each of the bookings.

## Prompt 34

Price must be INR

## Prompt 35

Allow Admin To Add Location(Venue) Link.

## Prompt 36

Seed Venulink.

## Prompt 37

- Provide Booking Details to Admin like Matrics(Toatl bookings, Event wise Toal booking, Total Cancel Booking, Total Completd Events).
- Also Provide Page of Event About Booking Details which contains booking details of each booking particularly

## Prompt 38

- Make event markedAsDelete when admin delete/cancel the event because. We have to maintain data of who booked it, for refund in future. show it as Canceled in UI.

## Prompt 39

Send Email to user on Successfull Booking and Successful Cancel by User Side.

## Prompt 40

got error in sending mail like:
Mail Delivery Subsystem <mailer-daemon@googlemail.com>
00:21 (3 minutes ago)
to me
Message blocked
Your message to user@eventbooking.com has been blocked. See technical details below for more information.
[LEARN MORE](https://aka.ms/EXOSmtpErrors)

## Prompt 41

- Provide Filters:
   - Date	Today, Tomorrow, This Weekend, Custom Range
   - Sort events by
     Date: Earliest First
     Date: Latest First
     Price: Low to High
     Price: High to Low
     Name: A to Z
     Recently Added(Default)

## Prompt 42

Replace @[client/assets/Backdrop.png] with Black background in @[d:\Resumes\Incubyte\Event Ticket Booking System\client\src\pages\LoginPage.tsx].

## Prompt 43

Replace @[d:\Resumes\Incubyte\Event Ticket Booking System\client\assets\Backdrop.png] with Black background in @[d:\Resumes\Incubyte\Event Ticket Booking System\client\src\pages\LoginPage.tsx].
And apply black layer on it.

## Prompt 44

commit modified file also

## Prompt 45

I want to know What I should include in cicd apart from deployement script as i am going to deploy on render and vercel.

## Prompt 46

@[d:\Resumes\Incubyte\Event Ticket Booking System\README.md] 
Put ScreenShot name, I will put image.

## Prompt 47

commit and push changes I have added screenshots

## Prompt 48

update readme and env.example for db(Using prisma postgres). also i have added direct link(without pooling in direct link and updated @[d:\Resumes\Incubyte\Event Ticket Booking System\server\prisma\schema.prisma]).

## Prompt 49

Add FrontEnd test report also.

## Prompt 50

write CICD Pipeline for:
1. Code Quality & Static Analysis (Fast Fail — ~30s)
TypeScript type-checking:
client/: npx tsc -b --noEmit
server/: npx tsc --noEmit (after ensuring tsconfig.json is aligned with your installed TS version)
Linting & Formatting checks: ESLint + Prettier (--check) to catch unused imports, React hook issues, and inconsistent formatting.
Prisma schema validation: npx prisma validate + npx prisma generate to guarantee migrations and schema.prisma stay in sync.
2. Automated Testing & Coverage Gates (Core for TDD)
Backend Unit Tests: Run jest tests/unit first (fast, zero DB dependency).
Backend Integration Tests against a real PostgreSQL service container:
Spin up a disposable postgres:16 service container right inside GitHub Actions (faster and isolated from your cloud DB!).
Run npx prisma migrate deploy against the container to verify every migration applies cleanly from scratch (catches broken SQL or ordering issues before Render sees them!).
Run npm run test:coverage with MAIL_MODE=test so Nodemailer uses jsonTransport without hitting Gmail.
Enforce a coverage threshold (e.g., ≥ 85% statements/functions) and upload the coverage report as a workflow artifact.
Frontend Component Tests: Run npm --prefix client test (Vitest + React Testing Library).
3. Production Build Verification
Frontend build check: npm --prefix client run build — catches Vite bundling errors, broken asset imports (like Backdrop.png / Logo.svg), and strict TypeScript issues before Vercel builds.
Backend build check: npm --prefix server run build — guarantees dist/ compiles cleanly for Render's start command.
4. Security & Dependency Checks
Dependency vulnerability scan: npm audit --audit-level=high on both server/ and client/ (or enable GitHub Dependabot).
Secret scanning: Run Gitleaks / TruffleHog (or enable GitHub Secret Scanning) to ensure .env, JWT_SECRET, DB URLs, or Gmail App Passwords are never accidentally committed.

## Prompt 51

[Uploaded GitHub Actions log screenshot: trufflehog: error: flag 'fail' cannot be repeated, try --help]

## Prompt 52

I am deploying backend server on render

## Prompt 53

And Client(FrontEnd on vercel

## Prompt 54

logo in navbar is not getting rendered in production

## Prompt 55

add Live project url: https://event-ticket-booking-system-gilt.vercel.app

## Prompt 56

export full conversation history.
