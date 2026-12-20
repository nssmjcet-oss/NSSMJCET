import { toMediaUrl } from '@/lib/media-url';
import { mediaFieldExpr, publicCacheHeaders } from '@/lib/media-projection';
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { ProgramOfficer } from '@/lib/models';

export const revalidate = 3600;

export async function GET() {
    try {
        await connectToDatabase();
        const docs = await ProgramOfficer.aggregate([
            { $limit: 1 },
            {
                $project: {
                    _id: 1,
                    name: 1,
                    designation: 1,
                    qualification: 1,
                    quote: 1,
                    message: 1,
                    updatedAt: 1,
                    photo: mediaFieldExpr('$photo'),
                },
            },
        ]);
        const doc = docs[0];

        const officer = doc
            ? { ...doc, photo: toMediaUrl('program-officer', doc._id, doc.photo, '', doc.updatedAt), id: doc._id }
            : {
                name: { en: '', te: '', hi: '' },
                designation: { en: '', te: '', hi: '' },
                qualification: { en: '', te: '', hi: '' },
                quote: { en: '', te: '', hi: '' },
                photo: ''
            };

        return NextResponse.json({ officer }, {
            status: 200,
            headers: publicCacheHeaders(3600, 86400),
        });
    } catch (error) {
        console.error('ProgramOfficer public GET error:', error);
        return NextResponse.json({ officer: null }, { status: 200 });
    }
}
