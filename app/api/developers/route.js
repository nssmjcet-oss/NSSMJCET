import { toMediaUrl } from '@/lib/media-url';
import { mediaFieldExpr, publicCacheHeaders } from '@/lib/media-projection';
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Developer } from '@/lib/models';

export const revalidate = 86400;

export async function GET() {
    try {
        await connectToDatabase();
        const devsData = await Developer.aggregate([
            { $match: { is_active: true } },
            { $sort: { order_index: 1 } },
            { $limit: 30 },
            {
                $project: {
                    _id: 1,
                    name: 1,
                    role: 1,
                    is_active: 1,
                    order_index: 1,
                    github_url: 1,
                    github: 1,
                    linkedin_url: 1,
                    linkedin: 1,
                    updatedAt: 1,
                    image: mediaFieldExpr('$image'),
                },
            },
        ]);

        let developers = devsData.map(doc => ({
            ...doc,
            image: toMediaUrl('developers', doc._id, doc.image, '', doc.updatedAt),
            id: doc._id,
        }));

        // Enforce specific ordering: Mirza Zohair Ali Baig (2nd), Farnaaz Munawar (3rd)
        const mirza = developers.find(d => d.name?.toLowerCase().includes('zohair'));
        const farnaaz = developers.find(d => d.name?.toLowerCase().includes('farnaaz'));

        if (mirza && farnaaz) {
            developers = developers.filter(d => String(d.id) !== String(mirza.id) && String(d.id) !== String(farnaaz.id));
            developers.splice(1, 0, mirza);
            developers.splice(2, 0, farnaaz);
        }

        return NextResponse.json({ developers }, {
            status: 200,
            headers: publicCacheHeaders(3600, 86400),
        });
    } catch (error) {
        console.error('Public Developers GET error:', error);
        return NextResponse.json({ developers: [] }, { status: 200 });
    }
}
