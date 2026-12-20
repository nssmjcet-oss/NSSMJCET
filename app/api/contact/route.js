export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Contact } from '@/lib/models';
import { validateForm } from '@/utils/validation';
import { checkRateLimit, clampString, getClientIp } from '@/lib/rate-limit';

// POST - Submit contact form (Public, rate-limited per warm instance)
export async function POST(request) {
    try {
        const ip = getClientIp(request);
        const rl = checkRateLimit(`contact:${ip}`, { max: 5, windowMs: 10 * 60 * 1000 });
        if (!rl.allowed) {
            return NextResponse.json(
                { error: 'Too many submissions. Please wait a few minutes and try again.' },
                { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
            );
        }

        const body = await request.json();
        const name = clampString(body?.name, 120);
        const email = clampString(body?.email, 160).toLowerCase();
        const subject = clampString(body?.subject, 200);
        const message = clampString(body?.message, 3000);

        // Validate required fields
        const validation = validateForm({ name, email, subject, message }, {
            name: { required: true, message: 'Name is required' },
            email: { required: true, email: true },
            subject: { required: true, message: 'Subject is required' },
            message: { required: true, message: 'Message is required' },
        });

        if (!validation.isValid) {
            return NextResponse.json(
                { error: 'Validation failed', errors: validation.errors },
                { status: 400 }
            );
        }

        await connectToDatabase();

        const newContact = await Contact.create({
            name,
            email,
            subject,
            message,
            status: 'new',
            submittedAt: new Date(),
            createdAt: new Date(),
        });

        return NextResponse.json(
            { message: 'Your message has been sent successfully! We will get back to you soon.', id: newContact._id },
            { status: 201 }
        );
    } catch (error) {
        console.error('Contact POST error:', error);
        return NextResponse.json(
            { error: 'Failed to send message. Please try again later.' },
            { status: 500 }
        );
    }
}
