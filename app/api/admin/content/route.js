import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import fs from 'fs';
import path from 'path';
import connectToDatabase from '@/lib/mongodb';
import { Content, Stat } from '@/lib/models';
import { getAuthUser, requireAdmin } from '@/lib/server-auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
    try {
        const { user, error, status } = await getAuthUser(request);
        if (error) return NextResponse.json({ error }, { status });
        const rbacError = requireAdmin(user);
        if (rbacError) return NextResponse.json({ error: rbacError.error }, { status: rbacError.status });

        await connectToDatabase();
        const { searchParams } = new URL(request.url);
        const type = searchParams.get('type');

        if (type === 'settings') {
            const settingsDoc = await Stat.findOne({}).lean();
            if (settingsDoc) {
                return NextResponse.json({ settings: settingsDoc }, { status: 200 });
            } else {
                return NextResponse.json({ settings: { serviceHours: 0, peopleBenefited: 0 } }, { status: 200 });
            }
        }

        const pageId = searchParams.get('pageId');
        if (pageId) {
            // Using findOne({ _id: pageId }) instead of findById(pageId) to avoid CastError for custom string IDs
            const contentDoc = await Content.findOne({ _id: pageId }).lean();
            if (contentDoc) {
                return NextResponse.json({ content: { ...contentDoc, pageId: contentDoc._id } }, { status: 200 });
            } else {
                return NextResponse.json({ content: null }, { status: 200 });
            }
        }

        const allContent = await Content.find({}).lean();
        const contents = allContent.map(doc => ({
            pageId: doc._id,
            title: doc.title,
            updatedAt: doc.updatedAt
        }));

        return NextResponse.json({ contents }, { status: 200 });

    } catch (error) {
        console.error('Error fetching content:', error);
        return NextResponse.json({
            error: 'Failed to fetch content: ' + error.message
        }, { status: 500 });
    }
}

export async function PUT(request) {
    try {
        const { user, error, status: authStatus } = await getAuthUser(request);
        if (error) return NextResponse.json({ error }, { status: authStatus });
        const rbacError = requireAdmin(user);
        if (rbacError) return NextResponse.json({ error: rbacError.error }, { status: rbacError.status });

        await connectToDatabase();
        const body = await request.json();
        const { type } = body;

        if (type === 'settings') {
            const { serviceHours, peopleBenefited, volunteers, events } = body;
            await Stat.findOneAndUpdate(
                {},
                { serviceHours, peopleBenefited, volunteers, events, updatedAt: new Date() },
                { upsert: true, new: true }
            );
            revalidatePath('/');
            revalidatePath('/api/stats');
            return NextResponse.json({ message: 'Settings updated' }, { status: 200 });
        }

        const { pageId, title, content, sections, subtitle, motto, btnText, btnLink, image, isActive, volunteers, events, serviceHours } = body;
        if (!pageId) {
            return NextResponse.json({ error: 'Page ID is required' }, { status: 400 });
        }

        let savedImage = image;
        if (pageId === 'hero' && image && typeof image === 'string' && image.startsWith('data:image/')) {
            try {
                const matches = image.match(/^data:image\/([A-Za-z-+\/]+);base64,(.+)$/);
                if (matches && matches[2]) {
                    const buffer = Buffer.from(matches[2], 'base64');
                    const targetPath = path.join(process.cwd(), 'public', 'uploads', 'nss-team-hero.jpg');
                    fs.writeFileSync(targetPath, buffer);
                    savedImage = '/uploads/nss-team-hero.jpg';
                }
            } catch (fsErr) {
                console.error('Error writing hero image to disk:', fsErr);
            }
        }

        // Using findOneAndUpdate with _id: pageId to avoid CastError for custom string IDs like 'about'
        const updateData = {
            _id: pageId,
            title,
            content,
            sections,
            subtitle,
            motto,
            btnText,
            btnLink,
            image: savedImage,
            isActive,
            ...(volunteers !== undefined && { volunteers: Number(volunteers) }),
            ...(events !== undefined && { events: Number(events) }),
            ...(serviceHours !== undefined && { serviceHours: Number(serviceHours) }),
            updatedAt: new Date()
        };

        const updated = await Content.findOneAndUpdate(
            { _id: pageId },
            { $set: updateData },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        ).lean();

        // If updating hero or unit, also sync global Stats
        if (pageId === 'hero' && (volunteers !== undefined || events !== undefined || serviceHours !== undefined)) {
            const statUpdate = { updatedAt: new Date() };
            if (volunteers !== undefined) statUpdate.volunteers = Number(volunteers);
            if (events !== undefined) statUpdate.events = Number(events);
            if (serviceHours !== undefined) statUpdate.serviceHours = Number(serviceHours);
            await Stat.findOneAndUpdate({}, { $set: statUpdate }, { upsert: true });
        }
 
        revalidatePath('/');
        revalidatePath('/about');
        revalidatePath('/unit');
        revalidatePath('/volunteer');
        revalidatePath('/api/content');
        revalidatePath('/api/hero');
        revalidatePath('/api/stats');
 
        return NextResponse.json({ 
            message: 'Content updated', 
            content: { ...updated, pageId: updated._id } 
        }, { status: 200 });
    } catch (error) {
        console.error('Error updating content:', error);
        return NextResponse.json({
            error: 'Failed to update content: ' + error.message
        }, { status: 500 });
    }
}
