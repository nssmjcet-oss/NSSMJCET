export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { uploadBase64Image } from '@/lib/storage';
import { getAuthUser, requireAdmin } from '@/lib/server-auth';

const ALLOWED_IMAGE_MIME = /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i;
const MAX_UPLOAD_BYTES = 700 * 1024; // 700 KB cap protects MongoDB M0 512 MB limit

export async function POST(request) {
    try {
        const { user, error: authError, status: authStatus } = await getAuthUser(request);
        if (authError) return NextResponse.json({ error: authError }, { status: authStatus });

        const rbacError = requireAdmin(user);
        if (rbacError) return NextResponse.json({ error: rbacError.error }, { status: rbacError.status });

        const body = await request.json();
        const { base64, folder = 'uploads' } = body;

        if (!base64 || typeof base64 !== 'string') {
            return NextResponse.json({ error: 'No image data provided' }, { status: 400 });
        }

        if (!ALLOWED_IMAGE_MIME.test(base64)) {
            return NextResponse.json(
                { error: 'Unsupported image format. Please upload JPEG, PNG, WebP, or GIF.' },
                { status: 400 }
            );
        }

        const commaIdx = base64.indexOf(',');
        const b64Payload = commaIdx >= 0 ? base64.slice(commaIdx + 1) : base64;
        const approxBytes = Math.ceil((b64Payload.length * 3) / 4);
        if (approxBytes > MAX_UPLOAD_BYTES) {
            return NextResponse.json(
                { error: `Image exceeds ${Math.round(MAX_UPLOAD_BYTES / 1024)} KB limit. Please compress before uploading.` },
                { status: 413 }
            );
        }

        const url = await uploadBase64Image(base64, folder);
        return NextResponse.json({ url }, { status: 200 });
    } catch (error) {
        console.error('Upload Error:', error);
        return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
    }
}
