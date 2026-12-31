import "dotenv/config";
import { connectDatabases, disconnectDatabases } from "./src/db";
import { Mentor } from "./src/models/Mentor";

const timezone = "Asia/Kolkata";

const mentors = [
  // Early morning in India: afternoon and evening in the US
  { name: "Rahul Sharma", email: "rahul.codeyoung@yopmail.com", timezone, shift_start: "00:30", shift_end: "09:30" },
  { name: "Meena Iyer", email: "meena.codeyoung@yopmail.com", timezone, shift_start: "00:30", shift_end: "09:30" },
  { name: "Arjun Nair", email: "arjun.codeyoung@yopmail.com", timezone, shift_start: "00:30", shift_end: "09:30" },
  { name: "Kavya Reddy", email: "kavya.codeyoung@yopmail.com", timezone, shift_start: "00:30", shift_end: "09:30" },
  { name: "Vikram Singh", email: "vikram.codeyoung@yopmail.com", timezone, shift_start: "00:30", shift_end: "09:30" },
  // Evening in India: daytime in the UK, morning in the US
  { name: "Neha Gupta", email: "neha.codeyoung@yopmail.com", timezone, shift_start: "16:30", shift_end: "23:30" },
  { name: "Rohan Das", email: "rohan.codeyoung@yopmail.com", timezone, shift_start: "16:30", shift_end: "23:30" },
  { name: "Ananya Rao", email: "ananya.codeyoung@yopmail.com", timezone, shift_start: "16:30", shift_end: "23:30" },
  { name: "Imran Khan", email: "imran.codeyoung@yopmail.com", timezone, shift_start: "16:30", shift_end: "21:30" },
  { name: "Pooja Patel", email: "pooja.codeyoung@yopmail.com", timezone, shift_start: "16:30", shift_end: "22:30" },
];

await connectDatabases();
for (const mentor of mentors) {
  const exists = await Mentor.exists({ email: mentor.email });
  if (!exists) await Mentor.create(mentor);
}
console.log("Mentors in database:", await Mentor.countDocuments());
await disconnectDatabases();
