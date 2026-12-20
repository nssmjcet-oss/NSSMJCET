import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Content } from '@/lib/models';
import { toMediaUrl } from '@/lib/media-url';
import { mediaFieldExpr, publicCacheHeaders } from '@/lib/media-projection';

export const revalidate = 300;

const DEFAULT_HERO = {
    _id: 'hero',
    title: { en: 'National Service Scheme', te: 'నేషనల్ సర్వీస్ స్కీమ్', hi: 'राष्ट्रीय सेवा योजना' },
    subtitle: { en: 'NSS MJCET CHAPTER · STUDENT VOLUNTEER CORPS', te: 'NSS MJCET విభాగం · విద్యార్థి వాలంటీర్ కార్ప్స్', hi: 'एनएसएस एमजेसीईटी अध्याय · छात्र स्वयंसेवक कोर' },
    content: { en: 'Building responsible citizens through service, leadership, and meaningful community impact across society.', te: 'సేవ, నాయకత్వం మరియు సమాజంలో అర్థవంతమైన సామాజిక ప్రభావం ద్వారా బాధ్యతాయుతమైన పౌరులను నిర్మించడం.', hi: 'सेवा, नेतृत्व और समाज में सार्थक सामाजिक प्रभाव के माध्यम से जिम्मेदार नागरिकों का निर्माण करना।' },
    motto: { en: 'NOT ME BUT YOU', te: 'నేను కాదు మీరు', hi: 'मैं नहीं बल्कि आप' },
    image: '/uploads/nss-team-hero.jpg',
    volunteers: 500,
    events: 50,
    serviceHours: 10000,
};

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const pageId = searchParams.get('pageId');

        if (!pageId || typeof pageId !== 'string' || pageId.length > 64) {
            return NextResponse.json({ error: 'Valid Page ID is required' }, { status: 400 });
        }

        await connectToDatabase();

        // Evaluate Base64 image prefix inside MongoDB so 200KB+ blobs never cross the wire.
        const docs = await Content.aggregate([
            { $match: { _id: pageId } },
            { $limit: 1 },
            {
                $project: {
                    _id: 1,
                    title: 1,
                    subtitle: 1,
                    content: 1,
                    motto: 1,
                    sections: 1,
                    btnText: 1,
                    btnLink: 1,
                    isActive: 1,
                    volunteers: 1,
                    events: 1,
                    serviceHours: 1,
                    updatedAt: 1,
                    image: mediaFieldExpr('$image'),
                },
            },
        ]);

        let content = docs[0] || null;
        if (content) {
            content.image = toMediaUrl('content', content._id, content.image, '', content.updatedAt);
        } else if (pageId === 'hero') {
            content = DEFAULT_HERO;
        }

        return NextResponse.json({ content }, {
            headers: publicCacheHeaders(300, 3600),
        });
    } catch (error) {
        console.error('Public Content GET error:', error);
        return NextResponse.json({ error: 'Failed to fetch content' }, { status: 500 });
    }
}
