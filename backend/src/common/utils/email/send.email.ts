import nodemailer from "nodemailer";
import { APP_EMAIL, APP_PASSWORD, APPLICATION_NAME } from "../../../config";
import { BadRequestException } from "../../exception";
import { EmailSubjectEnum } from "../../enum";
export const UserEmailKey = ({ email, subject }: { email: string, subject: EmailSubjectEnum }) => {
  return `User::${email}::${subject}::OTP`;
};
export const UserEmailTrailsKey = ({ email, subject }: { email: string, subject: EmailSubjectEnum }) => {
  return `${UserEmailKey({ email, subject })}::Trails`;
};

const transporter = nodemailer.createTransport({
  service: "gmail",
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 10000,
  auth: {
    user: APP_EMAIL,
    pass: APP_PASSWORD,
  },
});

export const sendEmail = async ({
  to,
  cc,
  bcc,
  subject,
  text,
  html,
  attachments = [],
}: {
  to?: string[],
  cc?: string[],
  bcc?: string[],
  subject: string,
  text?: string,
  html?: string,
  attachments?: any[]
}): Promise<void> => {
  if (!to?.length && !cc?.length && !bcc?.length) {
    throw new BadRequestException(
      "At least one recipient (to, cc, or bcc) must be provided.",
    );
  }
  if (!html?.length && !text?.length && !attachments?.length) {
    throw new BadRequestException("Invalid content")
  }

  try {
    const info = await transporter.sendMail({
      from: `${APPLICATION_NAME} <${APP_EMAIL}>`,
      to,
      cc,
      bcc,
      subject,
      text,
      html,
      attachments,
    } as any);

    console.log("Message sent:", info.messageId);
  } catch (err: any) {
    console.error("Email delivery failed:", err.code || "SMTP_ERROR");
    throw err;
  }
};
