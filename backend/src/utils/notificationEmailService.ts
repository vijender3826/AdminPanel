import { config } from "../config/config";
import nodemailer, { Transporter, SendMailOptions } from "nodemailer";

interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
  from?: { name: string; email: string };
}

export async function sendEmail({
  to,
  subject,
  text,
  html,
  from,
}: EmailPayload) {
  if (!to || !subject || !text) {
    console.log("❌ Email Validation Error: Missing 'to', 'subject' or 'text'");
    return;
  }

  const sender = from || {
    name: "Notification Service",
    email: config.email.user,
  };

  let transporter: Transporter;

  try {
    transporter = nodemailer.createTransport({
      host: config.email.host,
      port: Number(config.email.port),
      secure: config.email.secure === true,
      auth: {
        user: config.email.user,
        pass: config.email.pass,
      },
    });

    const mailOptions: SendMailOptions = {
      from: `"${sender.name}" <${sender.email}>`,
      to,
      subject,
      text,
      html: html || `<p>${text}</p>`,
    };

    const info = await transporter.sendMail(mailOptions);

    if (!info?.messageId) {
      console.log("❌ Email Send Failed: No message ID returned.");
      return;
    }

    if (config.env !== "production") {
      console.log("📧 Email sent successfully:", {
        to,
        subject,
        accepted: info.accepted,
        rejected: info.rejected,
        messageId: info.messageId,
      });
    }

    return info;
  } catch (error: any) {
    console.log("❌ Email Send Error", {
      to,
      subject,
      error: error?.message || error,
    });
  }
}
