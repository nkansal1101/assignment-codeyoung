import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

export async function sendOtp(to: string, otp: string, message: string) {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject: "Your Codeyoung OTP",
      text: `${message}\n\nYour OTP is ${otp}`,
    });
  } catch (error) {
    console.error("Could not send OTP:", error);
    throw error;
  }
}

export async function sendClassLink(to: string, classLink: string, time: string, name: string) {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject: "Your trial class is booked",
      text: `Your trial class is booked.\n\nTime: ${time}\nWith: ${name}\nClass link: ${classLink}`,
    });
  } catch (error) {
    console.error("Could not send class link:", error);
  }
}
