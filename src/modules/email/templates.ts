/**
 * Email template for verification code.
 */
export const verificationCodeTemplate = (
  name: string,
  code: string,
): string => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
    <h2>Welcome to TempMail!</h2>
    <p>Hi ${name},</p>
    <p>Your verification code is:</p>
    <div style="background-color: #f4f4f4; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
      ${code}
    </div>
    <p>This code expires in 10 minutes.</p>
    <p>If you didn't request this, please ignore this email.</p>
  </div>
`;

/**
 * Email template for password reset.
 */
export const passwordResetTemplate = (
  name: string,
  resetLink: string,
): string => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
    <h2>Password Reset Request</h2>
    <p>Hi ${name},</p>
    <p>Click the button below to reset your password:</p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="${resetLink}" style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px;">Reset Password</a>
    </div>
    <p>This link expires in 1 hour.</p>
    <p>If you didn't request this, please ignore this email.</p>
  </div>
`;

/**
 * Email template for payment success confirmation.
 */
export const paymentSuccessTemplate = (
  name: string,
  planName: string,
  amount: string,
  billingCycle: string,
  startDate: string,
  expiresAt: string,
  paymentId: string,
): string => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
    <div style="background: linear-gradient(135deg, #007bff, #00c853); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
      <h1 style="color: white; margin: 0; font-size: 24px;">Payment Successful! 🎉</h1>
    </div>
    <div style="padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 8px 8px;">
      <p style="font-size: 16px;">Hi ${name},</p>
      <p style="font-size: 16px;">Thank you for your purchase! Your subscription has been activated.</p>

      <div style="background-color: #f8f9fa; border-radius: 8px; padding: 20px; margin: 25px 0;">
        <h3 style="margin-top: 0; color: #007bff;">Subscription Details</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; color: #666; width: 40%;">Plan</td>
            <td style="padding: 8px 0; font-weight: bold;">${planName}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666;">Amount Paid</td>
            <td style="padding: 8px 0; font-weight: bold;">${amount}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666;">Billing Cycle</td>
            <td style="padding: 8px 0; font-weight: bold;">${billingCycle}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666;">Start Date</td>
            <td style="padding: 8px 0;">${startDate}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666;">Valid Until</td>
            <td style="padding: 8px 0;">${expiresAt}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666;">Payment ID</td>
            <td style="padding: 8px 0; font-family: monospace; font-size: 13px;">${paymentId}</td>
          </tr>
        </table>
      </div>

      <p style="font-size: 14px; color: #666;">If you have any questions about your subscription, feel free to contact our support team.</p>
      <p style="font-size: 14px; color: #666;">Thank you for choosing TempMail!</p>
    </div>
  </div>
`;

