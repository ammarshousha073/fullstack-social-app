import { EventEmitter } from "node:events";
import { sendEmail } from "./send.email";
import { verifyEmailTemplate } from "./email.template";
import { EmailSubjectEnum } from "../../enum";

export const emailEvent = new EventEmitter();

emailEvent.on("sendEmail", async ({ recipient, subject, data }: { recipient: { to?: string[], cc?: string[], bcc?: string[] }, subject: EmailSubjectEnum, data: any }) => {
  try {
    const html = verifyEmailTemplate({
      ...data,
      subject: data.template,
    });

    await sendEmail({
      ...recipient,
      subject,
      html,
    });

  } catch (error: any) {
    console.error("Email sending failed:", error.code || "SMTP_ERROR");
  }
});
