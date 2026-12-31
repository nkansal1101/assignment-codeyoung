# Codeyoung: Trial Class Booking

A web app where parents in the US and UK book a free trial class with a mentor in India. Everyone sees the class in their own local time.

**Stack:** React, Vite and Tailwind CSS for the frontend. Node.js, Express and TypeScript for the backend. MongoDB for data, Redis for OTPs and booking locks.

## Booking flow

1. The parent picks a date and a time. The next 7 days are shown in the time zone detected from the browser.
2. The parent enters an email. The slot is held for 15 minutes and an OTP is sent to that email.
3. The parent enters the OTP. A new parent also fills in a name and, if they like, an age and time zone.
4. The booking is confirmed on screen with the local time, the mentor's name and the class link.
5. The parent and the mentor both get an email with the class link, each in their own local time.

## How the requirements are handled

| Requirement | How it works |
| --- | --- |
| 10 mentors, about 20 parents a day | `npm run seed` adds 10 mentors. With 2 classes each, that is 20 classes a day. |
| Local times | Classes are stored in UTC and converted only for display. The page and the emails name the time zone. |
| Daylight Saving Time | Zones are saved as names such as `America/New_York`, never as fixed offsets. Luxon applies the right offset for each date. |
| Mentor assignment | The system picks a random mentor from those who are free for that hour. |
| Class link | A Daily.co room is created for each booking. If Daily.co fails, a Jitsi link is used, so the booking still succeeds. |
| 2 classes per mentor per day | Counted by the mentor's own calendar day in India, not by the UTC day. |
| No mentor available | The parent sees a clear message with the other free slots of that date. If the date is full, they are sent back to the calendar. |

### Edge cases

- **Two parents book at the same time.** Redis locks the mentor for that day while a booking is made. After getting the lock, the server checks again that the mentor is free. A parent who cannot get one mentor is given the next free one.
- **A parent leaves without entering the OTP.** The slot becomes free again after about 15 minutes. If the OTP email cannot be sent, it becomes free at once.
- **Clocks go forward or back.** Mentors keep the same hours in India, so the parent's slots move by one hour. When clocks go back, 1:00 AM comes twice, so only the first one is offered.
- **Different clock-change dates.** The US and the UK/Ireland change on different days, and Arizona does not change at all. All of these are covered by tests.

## Run it locally

You need **Node.js 22.12 or newer** and an internet connection.

### 1. Install

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Configure

```bash
cd ../backend
cp .env.example .env
```

`.env.example` already has working values, so copying it is enough. To use your own accounts, change these:

| Variable | What it is |
| --- | --- |
| `PORT` | Backend port. Keep `4000`, because the frontend sends its API calls there. |
| `MONGO_URI` | MongoDB connection string |
| `REDIS_URL` | Redis connection string |
| `SMTP_HOST`, `SMTP_PORT` | Email server, for example `smtp.gmail.com` and `587` |
| `SMTP_USER`, `SMTP_PASS` | Email login. Gmail needs an app password. |
| `EMAIL_FROM` | Sender shown in the emails |
| `DAILY_API_KEY` | Daily.co API key for class links. Without a valid key, Jitsi links are used. |

### 3. Add the mentors

```bash
npm run seed
```

This is safe to run more than once: mentors who already exist are not added again.

### 4. Start

Use two terminals:

```bash
# Terminal 1
cd backend
npm run dev
```

```bash
# Terminal 2
cd frontend
npm run dev
```

Open **http://localhost:5173**.

### 5. Try a booking

- Use an email you can open, because the OTP is sent there. A free [yopmail.com](https://yopmail.com) address works and needs no sign-up.
- The seeded mentors also use yopmail, for example `pooja.codeyoung@yopmail.com`, so you can open their inbox and see the mentor's email in India time.
- To book as a parent in another country, open Chrome DevTools, run **Show Sensors** from the command menu, choose a location such as London, and reload the page.

## Tests

```bash
cd backend
npm test
```

The tests need no `.env` file and never touch the real database, Redis or email. They use a temporary MongoDB, which is downloaded the first time you run them.

They cover both clock changes in the US and UK/Ireland, the daily limit, parents booking at the same moment, full slots, OTP errors, released slots, validation and server errors.

To check types, run `npm run typecheck` in `backend` or `frontend`.

## API

The base URL is `http://localhost:4000/api`. Requests and responses are JSON.

| Endpoint | What it does |
| --- | --- |
| `GET /slots` | Lists the free slots for the next 7 days |
| `POST /orders` | Holds a slot and emails an OTP |
| `POST /orders/verify` | Checks the OTP and confirms the booking for a known parent |
| `POST /users` | Saves a new parent and confirms the booking |

### `GET /slots?timezone=America/New_York`

```json
{
  "days": [
    { "date": "2027-01-05", "slots": ["6:00 AM - 7:00 AM", "7:00 AM - 8:00 AM"] },
    { "date": "2027-01-06", "slots": [] }
  ]
}
```

### `POST /orders`

Send `slot` exactly as `GET /slots` returned it.

```json
{
  "email": "parent@example.com",
  "timezone": "America/New_York",
  "date": "2027-01-05",
  "slot": "6:00 AM - 7:00 AM"
}
```

Response: `{ "success": true }`

### `POST /orders/verify`

```json
{ "email": "parent@example.com", "otp": "123456" }
```

Response for a new parent, whose details are needed next: `{ "success": true, "new_user": true }`

Response for a known parent, whose booking is now confirmed:

```json
{
  "success": true,
  "new_user": false,
  "class_link": "https://...",
  "mentor": "Pooja Patel",
  "user": "Alice"
}
```

### `POST /users`

`age` is optional. The response is the same confirmed booking as above.

```json
{
  "email": "parent@example.com",
  "otp": "123456",
  "name": "Alice",
  "age": 10,
  "timezone": "America/New_York"
}
```

### Errors

Every error has a `message` that can be shown to the parent.

| Status | Meaning | What the app does |
| --- | --- | --- |
| `400` | Invalid input or wrong OTP | Shows the message on the same page |
| `409` | The slot is no longer available | Offers other slots |
| `410` | The OTP has expired | Goes back to the calendar |
| `500` | Something failed on the server | Asks the parent to try again |

## Architecture

```
backend/
  seed.ts            the 10 mentors
  src/
    router.ts        the 4 endpoints
    schemas/         input rules, one file per endpoint
    middleware/      validation and error handling
    services/        booking logic: slots, orders, users
    models/          Mentor, Order, User
    utils/           emails, class links, order statuses
  tests/
frontend/src/
  api.ts             all calls to the backend
  pages/             the booking flow
  components/        one component per step, plus shared parts
  hooks/             loading slots, submitting forms
```

- **Free slots are calculated, not stored.** They come from each mentor's working hours minus the booked classes, so there is no second copy that can go out of date.
- **An order has three statuses.** It is `pending` while the slot is held, `success` once confirmed and `cancel` if the parent did not finish.
- **There is no background job.** Old pending orders are cancelled whenever slots are read, so the calendar is always correct when someone looks at it.

## Assumptions

- A trial class lasts 1 hour and can be booked up to 7 days ahead.
- A mentor works the same hours every day, and those hours do not cross midnight in India.
- Parents do not choose the mentor.
- The OTP proves that the email belongs to the parent, so there is no password or login.

## Trade-offs and limits

- **The lock covers a mentor's whole day, not one slot.** This keeps the 2-class limit safe. It lasts only until the order is saved. If only one mentor is free at that moment, a second parent may be told the slot is not available and has to try again.
- **Night slots are shown.** If a mentor is free, the slot is offered, even at 2:00 AM for the parent.
- **On the night clocks change,** the end time is always written as one hour after the start. For a class during the change, the clock on the wall will differ by an hour when it ends. The start time is always right.
- **Emails use the time zone saved with the parent.** A parent who later books from another country sees that country's time on screen, but the email uses the saved zone.
- **Not included:** cancelling or rescheduling, a mentor dashboard, a limit on trial classes per parent, and rate limiting on OTP emails.
- **A page left open for a long time** can still submit a slot whose start time has already passed.

## AI usage

This project was built with an AI assistant. The full conversation is in [TRANSCRIPT.md](TRANSCRIPT.md).
