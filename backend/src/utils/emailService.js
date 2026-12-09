// src/utils/emailService.js
const nodemailer = require("nodemailer");
const sgMail = require("@sendgrid/mail");

const SMTP_TIMEOUT_MS = 10_000;

function buildTransportOptions() {
  const auth = {
    user: process.env.TRANSPORT_USER,
    pass: process.env.TRANSPORT_PASSWORD,
  };

  const timeouts = {
    connectionTimeout: SMTP_TIMEOUT_MS,
    greetingTimeout: SMTP_TIMEOUT_MS,
    socketTimeout: SMTP_TIMEOUT_MS,
  };

  const rawService = process.env.TRANSPORT_SERVICE?.trim();
  const host = process.env.TRANSPORT_HOST?.trim();
  const port = process.env.TRANSPORT_PORT ? Number(process.env.TRANSPORT_PORT) : undefined;

  if (host) {
    const resolvedPort = port ?? 587;
    return {
      host,
      port: resolvedPort,
      secure: resolvedPort === 465,
      auth,
      ...timeouts,
    };
  }

  const service = rawService === "smtp/gmail" ? "gmail" : rawService;
  if (service) {
    return { service, auth, ...timeouts };
  }

  return {
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth,
    ...timeouts,
  };
}

const transporter = nodemailer.createTransport(buildTransportOptions());

// Initialize SendGrid if API key present
const SENDGRID_KEY = process.env.SENDGRID_API_KEY?.trim() || process.env.SENDGRID_KEY?.trim();
if (SENDGRID_KEY) {
  sgMail.setApiKey(SENDGRID_KEY);
}

function fromAddress() {
  return (
    process.env.EMAIL_FROM?.trim() ||
    process.env.FROM_EMAIL?.trim() ||
    process.env.TRANSPORT_USER?.trim() ||
    "no-reply@everbond.app"
  );
}

async function sendViaSendGrid({ to, subject, html, trackingSettings }) {
  if (!SENDGRID_KEY) throw new Error("SendGrid API key not configured");
  const msg = {
    to,
    from: fromAddress(),
    subject,
    html,
    trackingSettings: trackingSettings || {
      clickTracking: {
        enable: false,
        enableText: false,
      },
      openTracking: {
        enable: false,
      },
    },
  };
  return sgMail.send(msg);
}

async function validateSendGridKey() {
  if (!SENDGRID_KEY) {
    throw new Error("SendGrid API key not configured");
  }

  const testEmail = fromAddress();
  const msg = {
    to: testEmail,
    from: testEmail,
    subject: "SendGrid API Key Validation",
    html: "<p>This is a validation email confirming your SendGrid API key is valid.</p>",
  };

  return sgMail.send(msg);
}

async function sendViaSmtp({ from, to, subject, html }) {
  const mailOptions = {
    from: `<${from}>`,
    to,
    subject,
    html,
  };
  return transporter.sendMail(mailOptions);
}

const sendPasswordResetEmail = async (user, token) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

  const html = `
      <h2>Hello ${user.fullName}!</h2>
      <p>You requested to reset your password. Click the link below to proceed:</p>
      <a href="${resetUrl}" style="padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px;">
        Reset Password
      </a>
      <p>This link will expire in 1 hour.</p>
      <p>If you didn't request this, please ignore this email.</p>
    `;

  const subject = "Reset Your Password";
  const to = user.email;

  try {
    if (SENDGRID_KEY) {
      await sendViaSendGrid({ to, subject, html });
    } else {
      await sendViaSmtp({ from: fromAddress(), to, subject, html });
    }
    console.log(`Password reset email sent to ${user.email}`);
  } catch (error) {
    console.error("Error sending password reset email:", error);
    throw new Error("Failed to send password reset email");
  }
};

const sendOTPEmail = async (email, otp, expiresIn, type = "login") => {
  const capitalizedType = type.charAt(0).toUpperCase() + type.slice(1);
  const purpose = type === "register" ? "registering a new account" : "logging in";
  const senderEmail = fromAddress();

  const html = `
      <h2>Hello!</h2>
      <p>This is your One-Time Password (OTP) for ${purpose}:</p>
      <h1 style="color: #007bff;">${otp}</h1>
      <p>Please enter this code to continue. It will expire in <strong>${expiresIn} minutes</strong>.</p>
      <p>If you did not request this OTP, please ignore this email.</p>
    `;

  const subject = `Your OTP for ${capitalizedType}`;

  try {
    if (SENDGRID_KEY) {
      // Use SendGrid exclusively when configured. Do not fallback to SMTP.
      await sendViaSendGrid({ to: email, subject, html });
      console.log(`OTP email for ${type} sent to ${email} via SendGrid`);
    } else {
      await sendViaSmtp({ from: senderEmail, to: email, subject, html });
      console.log(`OTP email for ${type} sent to ${email} via SMTP`);
    }
  } catch (error) {
    const sendgridBody = error?.response?.body;
    console.error(`Error sending OTP email for ${type}:`, error);
    const errorDetails = sendgridBody?.errors
      ? sendgridBody.errors
      : sendgridBody || undefined;
    const combinedMessage = [error?.message || String(error), JSON.stringify(errorDetails)]
      .filter(Boolean)
      .join(" | ");
    const err = new Error(`Failed to send OTP email: ${combinedMessage}`);
    err.details = errorDetails;
    throw err;
  }
};

const sendSupportReplyEmail = async ({
  to,
  toName,
  subject,
  replyMessage,
  originalTopic,
  originalSubject,
  originalMessage,
}) => {
  const mailSubject =
    subject?.trim() ||
    `Re: [Duple Match Support] ${originalTopic || "Support Request"}`;
  const senderEmail = fromAddress();

  const formattedReply = (replyMessage || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br/>");
  const formattedOriginal = (originalMessage || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br/>");

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 12px; background: #ffffff; }
        .header { border-bottom: 2px solid #FF5C7A; padding-bottom: 14px; margin-bottom: 20px; }
        .header h1 { font-size: 22px; color: #111; margin: 0; }
        .header span { color: #FF5C7A; font-weight: bold; }
        .content { font-size: 15px; margin-bottom: 24px; color: #222; }
        .reply-box { background: #fff5f7; border-left: 4px solid #FF5C7A; padding: 16px; margin: 18px 0; border-radius: 6px; font-size: 15px; color: #1f2937; }
        .original-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; margin-top: 24px; font-size: 13px; color: #64748b; }
        .footer { margin-top: 30px; font-size: 12px; color: #94a3b8; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 16px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1><span>Duple Match</span> Support</h1>
        </div>
        <div class="content">
          <p>Hi ${toName || "there"},</p>
          <p>Our support team has reviewed your query and provided the following response:</p>
          <div class="reply-box">
            ${formattedReply}
          </div>
          
          <div class="original-box">
            <strong>Original Query Details:</strong><br/>
            <strong>Topic:</strong> ${originalTopic || "General"}<br/>
            ${originalSubject ? `<strong>Subject:</strong> ${originalSubject}<br/>` : ""}
            <strong>Message:</strong><br/>
            ${formattedOriginal}
          </div>
        </div>
        <div class="footer">
          <p>This message was sent from Duple Match Support.<br/>&copy; ${new Date().getFullYear()} Duple Match. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    if (SENDGRID_KEY) {
      await sendViaSendGrid({ to, subject: mailSubject, html });
      console.log(`Support reply email sent to ${to} via SendGrid`);
    } else {
      await sendViaSmtp({ from: senderEmail, to, subject: mailSubject, html });
      console.log(`Support reply email sent to ${to} via SMTP`);
    }
  } catch (error) {
    const sendgridBody = error?.response?.body;
    console.error("Error sending support reply email:", error);
    const errorDetails = sendgridBody?.errors
      ? sendgridBody.errors
      : sendgridBody || undefined;
    const combinedMessage = [
      error?.message || String(error),
      JSON.stringify(errorDetails),
    ]
      .filter(Boolean)
      .join(" | ");
    const err = new Error(
      `Failed to send support reply email: ${combinedMessage}`
    );
    err.details = errorDetails;
    throw err;
  }
};

const sendAdminWelcomeEmail = async ({
  to,
  fullName,
  password,
  loginUrl,
}) => {
  const subject = "Duple Match Admin Console Access";
  const senderEmail = fromAddress();
  let directLoginUrl =
    loginUrl ||
    process.env.ADMIN_URL ||
    process.env.ADMIN_FRONTEND_URL ||
    (process.env.FRONTEND_URL ? `${process.env.FRONTEND_URL.replace(/\/$/, "")}/signin` : "http://localhost:3000/signin");

  if (directLoginUrl && !directLoginUrl.includes("/signin") && !directLoginUrl.includes("?")) {
    directLoginUrl = `${directLoginUrl.replace(/\/$/, "")}/signin`;
  }

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Duple Match Admin Console Access</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333333; margin: 0; padding: 0; background-color: #f8fafc; }
        .container { max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff; }
        .header { border-bottom: 2px solid #FF5C7A; padding-bottom: 14px; margin-bottom: 20px; }
        .header h1 { font-size: 22px; color: #111827; margin: 0; }
        .header span { color: #FF5C7A; font-weight: bold; }
        .content { font-size: 15px; margin-bottom: 24px; color: #374151; }
        .credentials-box { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 18px 0; font-size: 14px; color: #1e293b; }
        .btn { display: inline-block; padding: 12px 24px; background-color: #FF5C7A; color: #ffffff !important; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 15px; }
        .footer { margin-top: 30px; font-size: 12px; color: #94a3b8; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 16px; }
      </style>
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333333; margin: 0; padding: 20px 10px; background-color: #f8fafc;">
      <div class="container" style="max-width: 600px; margin: 0 auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
        <div class="header" style="border-bottom: 2px solid #FF5C7A; padding-bottom: 16px; margin-bottom: 20px;">
          <h1 style="font-size: 22px; color: #111827; margin: 0;"><span style="color: #FF5C7A; font-weight: bold;">Duple Match</span> Admin Portal</h1>
        </div>
        <div class="content" style="font-size: 15px; line-height: 1.6; margin-bottom: 24px; color: #374151;">
          <p style="margin: 0 0 12px 0;">Hello <strong>${fullName || "Admin"}</strong>,</p>
          <p style="margin: 0 0 16px 0;">You have been granted Administrator access to the Duple Match Admin Console.</p>
          <div class="credentials-box" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px 20px; margin: 18px 0; font-size: 14px; color: #1e293b;">
            <p style="margin: 0 0 8px 0; font-size: 14px; line-height: 1.5;"><strong style="color: #475569;">Login Email:</strong> <span style="color: #0f172a; font-weight: 600;">${to}</span></p>
            ${password ? `<p style="margin: 0 0 8px 0; font-size: 14px; line-height: 1.5;"><strong style="color: #475569;">Initial Password:</strong> <code style="background-color: #e2e8f0; color: #0f172a; padding: 3px 8px; border-radius: 4px; font-family: monospace; font-size: 13px; font-weight: 600;">${password}</code></p>` : ""}
            <p style="margin: 0; font-size: 14px; line-height: 1.5;"><strong style="color: #475569;">Role:</strong> <span style="background-color: #ecfdf5; color: #065f46; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 700; text-transform: uppercase;">Administrator</span></p>
          </div>
          <p style="margin: 0 0 16px 0;">Please log in using the button below. We recommend updating your password upon your first sign in.</p>
          
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin: 22px 0 18px 0;">
            <tr>
              <td align="center" style="border-radius: 8px; background-color: #FF5C7A;">
                <a href="${directLoginUrl}" target="_blank" class="btn" style="display: inline-block; padding: 13px 28px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; color: #ffffff !important; text-decoration: none; font-weight: 700; border-radius: 8px; background-color: #FF5C7A; border: 1px solid #FF5C7A;">
                  Sign In to Admin Console &rarr;
                </a>
              </td>
            </tr>
          </table>

          <p style="margin: 20px 0 0 0; font-size: 12px; color: #64748b; line-height: 1.5; word-break: break-all;">
            If the button doesn&apos;t work, copy and paste this link into your browser:<br/>
            <a href="${directLoginUrl}" target="_blank" style="color: #FF5C7A; text-decoration: underline;">${directLoginUrl}</a>
          </p>
        </div>
        <div class="footer" style="margin-top: 30px; font-size: 12px; color: #94a3b8; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 16px;">
          <p style="margin: 0;">&copy; ${new Date().getFullYear()} Duple Match. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    if (SENDGRID_KEY) {
      await sendViaSendGrid({ to, subject, html });
      console.log(`Admin welcome email sent to ${to} via SendGrid`);
    } else {
      await sendViaSmtp({ from: senderEmail, to, subject, html });
      console.log(`Admin welcome email sent to ${to} via SMTP`);
    }
  } catch (error) {
    console.error("Error sending admin welcome email:", error);
  }
};

const sendSubscriptionConfirmationEmail = async ({
  to,
  fullName,
  planName = "Premium",
  amount,
  currency = "EUR",
  currentPeriodEnd,
}) => {
  if (!to) {
    console.warn("sendSubscriptionConfirmationEmail: No recipient email provided");
    return;
  }

  const name = fullName ? fullName.split(" ")[0] : "Member";
  const formattedAmount =
    amount != null ? `${currency.toUpperCase()} ${amount}` : "Active";
  const renewalDate = currentPeriodEnd
    ? new Date(currentPeriodEnd).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "Next billing cycle";

  const subject = "Welcome to Duple Match Premium! 💖 Your Subscription Confirmation";
  const senderEmail = fromAddress();

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Duple Match Premium Confirmation</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #FAFAFA; margin: 0; padding: 0; }
        .container { max-width: 580px; margin: 30px auto; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 8px 30px rgba(0,0,0,0.06); }
        .header { background: linear-gradient(135deg, #FF5C7A 0%, #FF8A5B 100%); padding: 36px 30px; text-align: center; color: #ffffff; }
        .header h1 { margin: 0 0 6px; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
        .header p { margin: 0; font-size: 14px; opacity: 0.95; }
        .content { padding: 32px 30px; color: #27272A; }
        .greeting { font-size: 18px; font-weight: 700; margin-bottom: 12px; }
        .receipt-card { background-color: #FFF7F8; border: 1px solid #FFE4E8; border-radius: 16px; padding: 20px; margin: 24px 0; }
        .receipt-row { display: flex; justify-content: space-between; padding: 8px 0; font-size: 13px; border-bottom: 1px dashed #FFD4DC; }
        .receipt-row:last-child { border-bottom: none; font-weight: 700; font-size: 15px; padding-top: 12px; color: #FF5C7A; }
        .features { margin: 24px 0; }
        .feature-item { display: flex; align-items: center; margin-bottom: 10px; font-size: 13px; color: #52525B; }
        .check-icon { color: #FF5C7A; font-weight: bold; margin-right: 10px; }
        .btn { display: block; text-align: center; background: linear-gradient(135deg, #FF5C7A 0%, #FF8A5B 100%); color: #ffffff !important; text-decoration: none; padding: 14px 28px; border-radius: 50px; font-weight: 700; font-size: 14px; margin: 28px 0 16px; }
        .footer { background-color: #F4F4F5; padding: 20px 30px; text-align: center; font-size: 11px; color: #A1A1AA; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Duple Match Premium</h1>
          <p>Unlimited connections. Zero limits.</p>
        </div>
        <div class="content">
          <p class="greeting">Hi ${name},</p>
          <p style="font-size: 14px; line-height: 1.6; color: #52525B; margin: 0 0 16px;">
            Thank you for subscribing! Your upgrade to <strong>Duple Match ${planName}</strong> is confirmed. You now have full access to all exclusive Premium features.
          </p>

          <div class="receipt-card">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 6px 0; font-size: 13px; color: #71717A;">Plan</td>
                <td style="padding: 6px 0; font-size: 13px; font-weight: 700; text-align: right; color: #18181B;">Duple Match ${planName}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-size: 13px; color: #71717A;">Billed Amount</td>
                <td style="padding: 6px 0; font-size: 13px; font-weight: 700; text-align: right; color: #18181B;">${formattedAmount}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-size: 13px; color: #71717A;">Renews On</td>
                <td style="padding: 6px 0; font-size: 13px; font-weight: 700; text-align: right; color: #18181B;">${renewalDate}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0 0; font-size: 14px; font-weight: 800; color: #FF5C7A; border-top: 1px dashed #FFD4DC;">Status</td>
                <td style="padding: 10px 0 0; font-size: 14px; font-weight: 800; text-align: right; color: #FF5C7A; border-top: 1px dashed #FFD4DC;">Active ✓</td>
              </tr>
            </table>
          </div>

          <div class="features">
            <p style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #A1A1AA; margin-bottom: 12px;">Your Unlocked Privileges</p>
            <div class="feature-item"><span class="check-icon">✓</span> Unlimited Likes &amp; Crushes every day</div>
            <div class="feature-item"><span class="check-icon">✓</span> Unrestricted Direct Messaging</div>
            <div class="feature-item"><span class="check-icon">✓</span> High-Priority Profile Discovery Boost</div>
            <div class="feature-item"><span class="check-icon">✓</span> Full Access to Event Matches &amp; Attendee Connects</div>
          </div>

          <a href="https://everbond.live/discover" class="btn">Start Exploring with Premium</a>

          <p style="font-size: 11px; color: #A1A1AA; text-align: center; margin-top: 20px;">
            You can view or manage your subscription anytime in your Duple Match Account Settings.
          </p>
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} Duple Match Inc. All rights reserved.</p>
          <p>Questions? Reach out to support at enquiry@everbond.live</p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    if (SENDGRID_KEY) {
      await sendViaSendGrid({ to, subject, html });
      console.log(`[SUBSCRIPTION EMAIL] Confirmation sent to ${to} via SendGrid`);
    } else {
      await sendViaSmtp({ from: senderEmail, to, subject, html });
      console.log(`[SUBSCRIPTION EMAIL] Confirmation sent to ${to} via SMTP`);
    }
  } catch (error) {
    console.error("[SUBSCRIPTION EMAIL] Error sending confirmation email:", error.message);
  }
};

module.exports = {
  sendPasswordResetEmail,
  sendOTPEmail,
  sendSupportReplyEmail,
  sendAdminWelcomeEmail,
  sendSubscriptionConfirmationEmail,
  validateSendGridKey,
};
