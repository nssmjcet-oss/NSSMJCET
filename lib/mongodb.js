import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
    throw new Error(
        'Please define the MONGODB_URI environment variable inside .env.local'
    );
}

// Global is used here to maintain a cached connection across hot reloads in development.
// This prevents connections from growing exponentially during API Route usage.
let cached = global.mongoose;

if (!cached) {
    cached = global.mongoose = { conn: null, promise: null };
}

async function connectToDatabase() {
    // Reuse existing live connection
    if (cached.conn) {
        const readyState = cached.conn.connection?.readyState;
        if (readyState === 1 /* connected */) {
            return cached.conn;
        }
        if (readyState === 2 /* connecting */ && cached.promise) {
            cached.conn = await cached.promise;
            return cached.conn;
        }
        // Connection is disconnected/disconnecting — reset and reconnect
        cached.conn = null;
        cached.promise = null;
    }

    if (!cached.promise) {
        const opts = {
            bufferCommands: false,
            // M0 free tier has a 500-connection cap shared across all clients.
            // In serverless (Vercel), each function execution is single-threaded.
            // Keep maxPoolSize at 2 and minPoolSize at 0 so concurrent lambdas don't exhaust the cap.
            maxPoolSize: 2,
            minPoolSize: 0,
            // Close idle connections quickly (5s) to free slots for other instances.
            maxIdleTimeMS: 5000,
            // Don't wait forever if the pool is saturated.
            waitQueueTimeoutMS: 5000,
            // TCP keepalive to detect stale connections early.
            socketTimeoutMS: 30000,
            serverSelectionTimeoutMS: 5000,
        };

        cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
            console.log('[MongoDB] Connected successfully.');
            return mongoose;
        });
    }

    try {
        cached.conn = await cached.promise;
    } catch (e) {
        cached.promise = null;
        throw e;
    }

    return cached.conn;
}

export default connectToDatabase;
