
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    type: 'OAuth2',
    user: process.env.EMAIL_USER,
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    refreshToken: process.env.REFRESH_TOKEN,
  },
});

// Verify the connection configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('Error connecting to email server:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});

// Function to send email
const sendEmail = async (to, subject, text, html) => {
  try {
    const info = await transporter.sendMail({
      from: `"Bank project" <${process.env.EMAIL_USER}>`, // sender address
      to, // list of receivers
      subject, // Subject line
      text, // plain text body
      html, // html body
    });

    console.log('✅ Email sent successfully to:', to);
    console.log('Message ID: %s', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending email to', to, ':', error.message);
    throw error; // Re-throw to be handled by caller
  }
};

async function sendRegistraionEmail(userEmail, userName) {
    const subject = "Welcome to Bank project";
    const text = `Hi ${userName},\n\nThank you for registering with our bank. We are excited to have you on board!\n\nBest regards,\nBank project Team`;
    const html = `<p>Hi ${userName},</p><p>Thank you for registering with our bank. We are excited to have you on board!</p><p>Best regards,<br>Bank project Team</p>`;

    await sendEmail(userEmail, subject, text, html);
}

async function sendTransactionEmail(userEmail, name, amount, toAccount) {
    const subject = "Transaction Notification";
    const text = `Hi ${name},\n\nA transaction of $${amount} has been processed to account ${toAccount}.\n\nBest regards,\nBank project Team`;
    const html = `<p>Hi ${name},</p><p>A transaction of $${amount} has been processed to account ${toAccount}.</p><p>Best regards,<br>Bank project Team</p>`;

    await sendEmail(userEmail, subject, text, html);
}

async function sendTransactionFailureEmail(userEmail, name, amount, toAccount, type) {
    const subject = "Transaction Failed";
    const text = `Hi ${name},\n\nA transaction of $${amount} to account ${toAccount} has failed.\n\nBest regards,\nBank project Team`;
    const html = `<p>Hi ${name},</p><p>A transaction of $${amount} to account ${toAccount} has failed.</p><p>Best regards,<br>Bank project Team</p>`;

    await sendEmail(userEmail, subject, text, html);
}

module.exports = {
    sendRegistraionEmail,
    sendTransactionEmail,
    sendTransactionFailureEmail
};
