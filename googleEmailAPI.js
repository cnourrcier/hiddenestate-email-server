const nodemailer = require('nodemailer');

const isDev = process.env.NODE_ENV === 'development';

const emailAccount = isDev 
    ? process.env.DEVRISE_GOOGLE_EMAIL_ACCOUNT 
    : process.env.GOOGLE_EMAIL_ACCOUNT;
const emailPassword = isDev 
    ? process.env.DEVRISE_GOOGLE_APP_PASSWORD 
    : process.env.GOOGLE_APP_PASSWORD;
console.log(`Using email account: ${emailAccount}`);

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: emailAccount, // Your Gmail address
        pass: emailPassword // Your Gmail app-specific password
    }
});

// Text typed into the website forms goes into an HTML email, so escape it:
// otherwise someone could slip in markup or links.
const escapeHtml = (value) =>
    String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const sendEmail = async (req, res) => {
    try {
        // `phone` and `referral` are optional: not every website sending to
        // this server has those fields (e.g. only some forms collect them).
        const { name, email, phone, referral, message, website } = req.body;
        const hasPhone = Boolean(phone && String(phone).trim());
        const hasReferral = Boolean(referral && String(referral).trim());

        // Email options
        const mailOptions = {
            from: emailAccount,
            to: emailAccount, // Receiving at the same address
            // line breaks removed so a crafted value can't add email headers
            subject: `Inquiries- ${String(website || 'Unknown source').replace(/[\r\n]+/g, ' ')}`,
            text: `
                Name: ${name}
                Email: ${email}${hasPhone ? `
                Phone: ${phone}` : ''}${hasReferral ? `
                How they heard about us: ${referral}` : ''}
                Message: ${message}
            `,
            html: `
                <h3>New Inquiry from ${escapeHtml(website)}</h3>
                <p><strong>Name:</strong> ${escapeHtml(name)}</p>
                <p><strong>Email:</strong> ${escapeHtml(email)}</p>
                ${hasPhone ? `<p><strong>Phone:</strong> ${escapeHtml(phone)}</p>` : ''}
                ${hasReferral ? `<p><strong>How they heard about us:</strong> ${escapeHtml(referral)}</p>` : ''}
                <p><strong>Message:</strong><br>${escapeHtml(message).replace(/\r?\n/g, '<br>')}</p>
            `
        };

        // Send email
        await transporter.sendMail(mailOptions);
        res.status(200).json({ message: 'Email sent successfully' });
        console.log("EMAIL SENT SUCCESSFULLY")
    } catch (error) {
        console.error('Error sending email:', error);
        res.status(500).json({ error: 'Failed to send email' });
    }
};

module.exports = { sendEmail };