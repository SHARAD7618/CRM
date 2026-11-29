import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const from = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';

export const sendEmail = async (to, subject, text, html) => {
    const { data, error } = await resend.emails.send({
        from,
        to: [to],
        subject,
        text,
        html
    });

    if (error) {
        console.error('Resend email error:', error.message);
        const sendError = new Error(error.message || 'Email delivery failed');
        sendError.statusCode = error.statusCode || 502;
        throw sendError;
    }

    console.log('Email sent:', data?.id);
    return data;
};
