import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Portal } from '@/lib/models';
import { publicCacheHeaders } from '@/lib/media-projection';

export const revalidate = 3600;

export async function GET() {
    try {
        await connectToDatabase();
        const portalsData = await Portal.find({}).sort({ createdAt: 1 }).limit(50).lean();
        const portals = portalsData.map(doc => ({ ...doc, id: doc._id }));
        return NextResponse.json({ portals }, {
            status: 200,
            headers: publicCacheHeaders(3600, 86400),
        });
    } catch (error) {
        console.error('Portals GET error:', error);
        return NextResponse.json(
            { portals: [], error: 'Failed to fetch portals' },
            { status: 200 }
        );
    }
}
