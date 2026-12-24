import { config } from "../config/config";
import { transporter } from "../config/nodeMailerConfig";

export interface ContactMessage {
  name: string;
  email: string;
  phone: string;
  message: string;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The mail an admin gets for one website enquiry. "Reply" goes to the visitor. */
export const buildContactMail = ({ name, email, phone, message }: ContactMessage) => {
  const rows = [["Name", name], ["Email", email], ["Mobile", phone]]
    .map(([label, value]) =>
      `<tr><td style="padding:8px 16px 8px 0;color:#465b57">${label}</td><td style="padding:8px 0;font-weight:700">${escapeHtml(value)}</td></tr>`)
    .join("");
  return {
    from: { name: "CollabSkool Website", address: config.email.user as string },
    to: config.email.contactTo,
    replyTo: { name, address: email },
    subject: `New website enquiry from ${name}`,
    text: `Name: ${name}\nEmail: ${email}\nMobile: ${phone}\n\n${message}\n\nReply to this email to answer ${name}.`,
    html: `<div style="background:#f4fbf8;padding:28px 14px;font-family:Arial,sans-serif;color:#061412">
  <div style="max-width:560px;margin:auto;background:#fff;border:1px solid #cfe6df;border-radius:16px;overflow:hidden">
    <div style="background:#0b6b61;color:#fff;padding:20px 26px;font-size:20px;font-weight:700">New website enquiry</div>
    <div style="padding:20px 26px 26px">
      <table style="border-collapse:collapse;font-size:15px">${rows}</table>
      <div style="margin-top:16px;padding:16px;background:#f4fbf8;border-radius:12px;font-size:15px;line-height:1.55;white-space:pre-wrap">${escapeHtml(message)}</div>
      <p style="margin:18px 0 0;font-size:13px;color:#465b57">Reply to this email to answer ${escapeHtml(name)}. The message is also saved in the admin panel.</p>
    </div>
  </div>
</div>`,
  };
};

/** Never throws: the enquiry is already saved, so a mail problem must not fail the visitor's request. */
export const sendContactMail = async (contact: ContactMessage): Promise<boolean> => {
  if (!config.email.enabled || !config.email.contactTo) return false;
  try {
    const info = await transporter.sendMail(buildContactMail(contact));
    console.log("[Contact email] accepted by the mail server:", info.accepted.length > 0);
    return info.accepted.length > 0;
  } catch (error: any) {
    console.error("[Contact email] not sent:", error?.message || error);
    return false;
  }
};
