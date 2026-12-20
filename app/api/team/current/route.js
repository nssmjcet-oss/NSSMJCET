import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Team, TeamSession } from '@/lib/models';
import { toTeamImageUrl } from '@/lib/media-url';
import { mediaFieldExpr, publicCacheHeaders } from '@/lib/media-projection';

export const revalidate = 3600;

export async function GET() {
    try {
        await connectToDatabase();

        // 1. Identify current active session
        const currentSession = await TeamSession.findOne({ status: 'current' }).lean();
        const currentYear = currentSession?.academicYear || '2025-2026';

        // 2. Fetch current team members without transferring Base64 image blobs from Atlas
        const teamData = await Team.aggregate([
            { $match: { academicYear: currentYear } },
            { $sort: { order: 1 } },
            { $limit: 200 },
            {
                $project: {
                    _id: 1,
                    name: 1,
                    role: 1,
                    position: 1,
                    linkedin: 1,
                    github: 1,
                    order: 1,
                    academicYear: 1,
                    quote: 1,
                    updatedAt: 1,
                    image: mediaFieldExpr('$image', true),
                },
            },
        ]);

        const members = teamData.map(doc => {
            const id = doc._id?.toString() || doc._id;
            return {
                ...doc,
                image: toTeamImageUrl(id, doc.image, doc.updatedAt),
                id,
            };
        });

        return NextResponse.json(
            { currentYear, session: currentSession || null, members },
            {
                status: 200,
                headers: publicCacheHeaders(3600, 86400),
            }
        );
    } catch (error) {
        console.error('Current Team GET error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch current team' },
            { status: 500 }
        );
    }
}
