export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Volunteer } from '@/lib/models';
import { validateForm } from '@/utils/validation';
import { checkRateLimit, clampString, getClientIp } from '@/lib/rate-limit';

// POST - Submit volunteer registration (Public, rate-limited per warm instance)
export async function POST(request) {
    try {
        const ip = getClientIp(request);
        const rl = checkRateLimit(`volunteer:${ip}`, { max: 5, windowMs: 10 * 60 * 1000 });
        if (!rl.allowed) {
            return NextResponse.json(
                { error: 'Too many registration attempts. Please wait a few minutes and try again.' },
                { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
            );
        }

        const body = await request.json();
        const name = clampString(body?.name, 120);
        const email = clampString(body?.email, 160).toLowerCase();
        const phone = clampString(body?.phone, 24);
        const rollNumber = clampString(body?.rollNumber, 40);
        const department = clampString(body?.department, 120);
        const year = clampString(body?.year, 40);
        const message = clampString(body?.message, 1500);
        const interests = Array.isArray(body?.interests)
            ? body.interests.slice(0, 12).map((item) => clampString(String(item), 60)).filter(Boolean)
            : [];

        // Validate required fields
        const validation = validateForm({ name, email, phone, rollNumber, department, year }, {
            name: { required: true, message: 'Name is required' },
            email: { required: true, email: true },
            phone: { required: true, phone: true },
            rollNumber: { required: true, message: 'Roll number is required' },
            department: { required: true, message: 'Department is required' },
            year: { required: true, message: 'Year is required' },
        });

        if (!validation.isValid) {
            return NextResponse.json(
                { error: 'Validation failed', errors: validation.errors },
                { status: 400 }
            );
        }

        await connectToDatabase();

        // Check if already registered
        const existing = await Volunteer.findOne({ email }, { _id: 1 }).lean();
        if (existing) {
            return NextResponse.json(
                { error: 'You have already registered with this email' },
                { status: 400 }
            );
        }

        const newVolunteer = await Volunteer.create({
            name,
            email,
            phone,
            rollNumber,
            department,
            year,
            interests,
            message,
            status: 'pending',
            submittedAt: new Date(),
            createdAt: new Date(),
        });

        return NextResponse.json(
            { message: 'Registration submitted successfully! We will contact you soon.', id: newVolunteer._id },
            { status: 201 }
        );
    } catch (error) {
        console.error('Volunteer Registration POST error:', error);
        return NextResponse.json(
            { error: 'Failed to submit registration. Please try again later.' },
            { status: 500 }
        );
    }
}
