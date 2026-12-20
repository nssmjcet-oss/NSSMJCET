import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Team, TeamSession } from '@/lib/models';
import { toTeamImageUrl } from '@/lib/media-url';
import { mediaFieldExpr, publicCacheHeaders } from '@/lib/media-projection';

export const revalidate = 3600;

export async function GET(request) {
    try {
        await connectToDatabase();
        const { searchParams } = new URL(request.url);
        const year = searchParams.get('year');

        // Case 1: Specific Year requested -> fetch members for that year without Base64 blobs
        if (year) {
            if (typeof year !== 'string' || year.length > 24) {
                return NextResponse.json({ error: 'Invalid academic year' }, { status: 400 });
            }
            const [teamData, sessionInfo] = await Promise.all([
                Team.aggregate([
                    { $match: { academicYear: year } },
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
                ]),
                TeamSession.findOne({ academicYear: year }).lean(),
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
                { year, session: sessionInfo || null, members },
                {
                    status: 200,
                    headers: publicCacheHeaders(3600, 86400),
                }
            );
        }

        // Case 2: No year requested -> return list of available academic years (metadata only, zero photos)
        const [currentSession, distinctYears, sessionDocs] = await Promise.all([
            TeamSession.findOne({ status: 'current' }).lean(),
            Team.distinct('academicYear'),
            TeamSession.find({}).lean(),
        ]);
        const currentYear = currentSession?.academicYear || '2025-2026';
        const sessionMap = new Map(sessionDocs.map(s => [s.academicYear, s]));

        // Include all years from team members and sessions
        const allYears = Array.from(new Set([...distinctYears, '2025-2026', ...sessionDocs.map(s => s.academicYear)])).filter(Boolean);
        allYears.sort((a, b) => b.localeCompare(a)); // Newest first

        // Mark which is current vs archived
        const archiveYears = allYears.map(yr => {
            const sess = sessionMap.get(yr);
            return {
                academicYear: yr,
                status: (yr === currentYear || sess?.status === 'current') ? 'current' : 'archived',
                title: sess?.title || { en: `Team ${yr}`, te: '', hi: '' },
                description: sess?.description || { en: `Historical team archive for session ${yr}`, te: '', hi: '' },
            };
        });

        return NextResponse.json(
            { currentYear, years: archiveYears },
            {
                status: 200,
                headers: publicCacheHeaders(3600, 86400),
            }
        );
    } catch (error) {
        console.error('Archive Team GET error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch team archive' },
            { status: 500 }
        );
    }
}
