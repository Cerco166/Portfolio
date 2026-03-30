# Email Notification Setup

To receive email notifications when someone submits the contact form, follow these steps:

## Option 1: Using Resend (Recommended - Free tier available)

1. **Install Resend:**
   ```bash
   npm install resend
   ```

2. **Get API Key:**
   - Go to https://resend.com
   - Sign up for a free account
   - Get your API key from the dashboard

3. **Add to Environment Variables:**
   Create a `.env.local` file in the root directory:
   ```
   RESEND_API_KEY=your_api_key_here
   ```

4. **Update the API route:**
   Uncomment the Resend code in `src/app/api/contact/route.ts` and add:
   ```typescript
   import { Resend } from 'resend';
   
   const resend = new Resend(process.env.RESEND_API_KEY);
   
   await resend.emails.send({
     from: 'onboarding@resend.dev',
     to: 'cercoclarence68@gmail.com',
     subject: `New Contact Form Submission from ${name}`,
     html: `
       <h2>New Contact Form Submission</h2>
       <p><strong>Name:</strong> ${name}</p>
       <p><strong>Email:</strong> ${email}</p>
       <p><strong>Message:</strong></p>
       <p>${message}</p>
     `
   });
   ```

## Option 2: Using Nodemailer with Gmail

1. **Install Nodemailer:**
   ```bash
   npm install nodemailer
   ```

2. **Setup Gmail App Password:**
   - Go to your Google Account settings
   - Enable 2-Step Verification
   - Generate an App Password for "Mail"

3. **Add to Environment Variables:**
   ```
   GMAIL_USER=cercoclarence68@gmail.com
   GMAIL_APP_PASSWORD=your_app_password_here
   ```

4. **Update the API route:**
   ```typescript
   import nodemailer from 'nodemailer';
   
   const transporter = nodemailer.createTransport({
     service: 'gmail',
     auth: {
       user: process.env.GMAIL_USER,
       pass: process.env.GMAIL_APP_PASSWORD
     }
   });
   
   await transporter.sendMail({
     from: process.env.GMAIL_USER,
     to: 'cercoclarence68@gmail.com',
     subject: `New Contact Form Submission from ${name}`,
     html: `
       <h2>New Contact Form Submission</h2>
       <p><strong>Name:</strong> ${name}</p>
       <p><strong>Email:</strong> ${email}</p>
       <p><strong>Message:</strong></p>
       <p>${message}</p>
     `
   });
   ```

## Option 3: Using FormSubmit (No code needed - Easiest)

1. **Update the form action:**
   Change the form in `page.tsx` to:
   ```tsx
   <form action="https://formsubmit.co/cercoclarence68@gmail.com" method="POST">
   ```

2. **Add hidden fields:**
   ```tsx
   <input type="hidden" name="_subject" value="New Contact Form Submission" />
   <input type="hidden" name="_captcha" value="false" />
   <input type="hidden" name="_template" value="table" />
   ```

## Testing

After setup, test the form by:
1. Fill in all fields
2. Click "Send Message"
3. Check your email (cercoclarence68@gmail.com)

## Current Status

The form is currently set up with:
- ✅ Form validation
- ✅ API route created
- ✅ Success/Error messages
- ⏳ Email service needs to be configured (choose one option above)
