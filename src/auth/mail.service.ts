import sgMail from '@sendgrid/mail';

export class MailService {
  private readonly fromEmail: string;

  constructor() {
    if (!process.env.SENDGRID_API_KEY) {
      throw new Error('SENDGRID_API_KEY is not defined');
    }

    if (!process.env.EMAIL_FROM) {
      throw new Error('EMAIL_FROM is not defined');
    }

    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    this.fromEmail = process.env.EMAIL_FROM;
  }

  async sendVerificationEmail(email: string, token: string) {
    const link = `${process.env.APP_URL}/api/v1/auth/verify-email?token=${token}`;

    try {
      await sgMail.send({
        to: email,
        from: this.fromEmail,
        subject: 'Verify your email',
        html: `
          <h3>Email Verification</h3>
          <p>Click the link below to verify your email:</p>
          <a href="${link}">${link}</a>
        `,
      });
    } catch (error) {
      // Do NOT throw – email failure should not block signup
      console.error('SendGrid email error:', error);
    }
  }
}
