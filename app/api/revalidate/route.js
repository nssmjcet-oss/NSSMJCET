export const dynamic = 'force-dynamic';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { getAuthUser, requireAdmin } from '@/lib/server-auth';

const MAX_PATHS = 10;

export async function POST(request) {
    try {
        // Protect cache invalidation against unauthenticated bot abuse
        const { user, error: authError, status: authStatus } = await getAuthUser(request);
        if (authError) {
            return NextResponse.json({ revalidated: false, error: authError }, { status: authStatus });
        }
        const rbacError = requireAdmin(user);
        if (rbacError) {
            return NextResponse.json({ revalidated: false, error: rbacError.error }, { status: rbacError.status });
        }

        const body = await request.json();
        const rawPaths = Array.isArray(body.paths) ? body.paths : [body.path || '/team'];
        const paths = rawPaths
            .filter((p) => typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') && p.length <= 128)
            .slice(0, MAX_PATHS);

        if (paths.length === 0) {
            return NextResponse.json({ revalidated: false, error: 'No valid paths provided' }, { status: 400 });
        }

        for (const p of paths) {
            revalidatePath(p);
        }

        return NextResponse.json({ revalidated: true, paths, now: Date.now() });
    } catch (err) {
        return NextResponse.json({ revalidated: false, error: 'Revalidation failed' }, { status: 500 });
    }
}
