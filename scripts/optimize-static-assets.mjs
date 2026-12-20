import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const ROOT = process.cwd();
const UPLOADS = path.join(ROOT, 'public', 'uploads');
const EVENTS_DIR = path.join(UPLOADS, 'events');

const toKB = (bytes) => (bytes / 1024).toFixed(1);

async function optimizeImage(filePath, opts) {
    const originalBuf = fs.readFileSync(filePath);
    const originalSize = originalBuf.length;
    const ext = path.extname(filePath).toLowerCase();

    let pipeline = sharp(originalBuf).rotate();
    if (opts.maxWidth || opts.maxHeight) {
        pipeline = pipeline.resize({
            width: opts.maxWidth,
            height: opts.maxHeight,
            fit: 'inside',
            withoutEnlargement: true,
        });
    }

    let outBuf;
    if (opts.format === 'webp') {
        outBuf = await pipeline.webp({ quality: opts.quality ?? 78, effort: 5 }).toBuffer();
    } else if (ext === '.png') {
        outBuf = await pipeline
            .png({
                compressionLevel: 9,
                palette: opts.palette ?? false,
                quality: opts.quality ?? 88,
                effort: 8,
            })
            .toBuffer();
    } else {
        outBuf = await pipeline
            .jpeg({
                quality: opts.quality ?? 76,
                progressive: true,
                mozjpeg: true,
            })
            .toBuffer();
    }

    const targetPath = opts.outputPath || filePath;
    if (targetPath !== filePath || outBuf.length < originalSize) {
        fs.writeFileSync(targetPath, outBuf);
        return {
            file: path.relative(ROOT, targetPath).replace(/\\/g, '/'),
            beforeKB: Number(toKB(originalSize)),
            afterKB: Number(toKB(outBuf.length)),
            savedPct: Number((((originalSize - outBuf.length) / originalSize) * 100).toFixed(1)),
            applied: true,
        };
    }

    return {
        file: path.relative(ROOT, filePath).replace(/\\/g, '/'),
        beforeKB: Number(toKB(originalSize)),
        afterKB: Number(toKB(originalSize)),
        savedPct: 0,
        applied: false,
    };
}

async function run() {
    const results = [];

    // 1. Convert global tricolor wallpaper PNG -> WebP (keep original nss-bg.png untouched)
    const bgPng = path.join(UPLOADS, 'nss-bg.png');
    if (fs.existsSync(bgPng)) {
        results.push(
            await optimizeImage(bgPng, {
                outputPath: path.join(UPLOADS, 'nss-bg.webp'),
                format: 'webp',
                quality: 78,
            })
        );
    }

    // 2. Lossless/palette-optimized NSS emblem PNG (preserves crisp alpha & pixel sampling colors)
    const logoPng = path.join(UPLOADS, 'nss-logo.png');
    if (fs.existsSync(logoPng)) {
        results.push(
            await optimizeImage(logoPng, {
                palette: true,
                quality: 90,
            })
        );
    }

    // 3. Optimize hero/portrait static assets
    const singleTargets = [
        { name: 'nss-team-hero.jpg', maxWidth: 1200, quality: 74 },
        { name: 'mirza zohair ali baig.jpeg', maxWidth: 640, quality: 76 },
        { name: 'Shaik Adnan Hyder.jpeg', maxWidth: 600, quality: 76 },
        { name: 'sues-logo.png', palette: true, quality: 88 },
    ];
    for (const t of singleTargets) {
        const p = path.join(UPLOADS, t.name);
        if (fs.existsSync(p)) {
            results.push(await optimizeImage(p, t));
        }
    }

    // 4. Optimize bundled event photographs (floating hero, splash opening, gallery intro)
    if (fs.existsSync(EVENTS_DIR)) {
        const eventFiles = fs
            .readdirSync(EVENTS_DIR)
            .filter((f) => /\.(jpe?g|png)$/i.test(f));
        for (const f of eventFiles) {
            const p = path.join(EVENTS_DIR, f);
            results.push(
                await optimizeImage(p, {
                    maxWidth: 960,
                    maxHeight: 960,
                    quality: 72,
                })
            );
        }
    }

    const totalBefore = results.reduce((acc, r) => acc + r.beforeKB, 0);
    const totalAfter = results.reduce((acc, r) => acc + r.afterKB, 0);
    console.table(results);
    console.log(
        `\nTOTAL: ${totalBefore.toFixed(1)} KB -> ${totalAfter.toFixed(1)} KB (saved ${(
            totalBefore - totalAfter
        ).toFixed(1)} KB / ${(((totalBefore - totalAfter) / totalBefore) * 100).toFixed(1)}%)`
    );
}

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
