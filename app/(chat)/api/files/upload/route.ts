import { put } from '@vercel/blob';
import { NextResponse } from 'next/server';

import { auth } from '@/app/(auth)/auth';
import { generateUUID } from '@/lib/utils';
import { CRAWLER_GUEST_EMAIL } from '@/lib/constants';
import {
  clientIp,
  isRateLimited,
  limits,
  rateLimitWindows,
} from '@/lib/security/rate-limit';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

// The browser's file.type and file name are whatever the client says, so the
// type is read from the file's own first bytes instead
function detectImageType(bytes: Uint8Array) {
  const isPng =
    bytes.length > 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;
  if (isPng) return { contentType: 'image/png', extension: 'png' } as const;

  const isJpeg =
    bytes.length > 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;
  if (isJpeg) return { contentType: 'image/jpeg', extension: 'jpg' } as const;

  return null;
}

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user || session.user.email === CRAWLER_GUEST_EMAIL) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (request.body === null) {
    return new Response('Request body is empty', { status: 400 });
  }

  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (declaredLength > MAX_FILE_SIZE + 64 * 1024) {
    return NextResponse.json(
      { error: 'File size should be less than 5MB' },
      { status: 413 },
    );
  }

  const limited = await isRateLimited({
    bucket: 'upload-ip-day',
    id: clientIp(request),
    limit: limits.uploadsPerDay(),
    windowSeconds: rateLimitWindows.DAY,
  });
  if (limited) {
    return NextResponse.json(
      { error: 'Too many uploads today. Please try again later.' },
      { status: 429 },
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File size should be less than 5MB' },
        { status: 400 },
      );
    }

    const fileBuffer = await file.arrayBuffer();
    const type = detectImageType(new Uint8Array(fileBuffer.slice(0, 16)));

    if (!type) {
      return NextResponse.json(
        { error: 'File type should be JPEG or PNG' },
        { status: 400 },
      );
    }

    try {
      // The stored name comes from the server, never from the upload, so a
      // file can't be saved as .html or .svg or overwrite another upload
      const data = await put(
        `uploads/${generateUUID()}.${type.extension}`,
        fileBuffer,
        {
          access: 'public',
          contentType: type.contentType,
          addRandomSuffix: true,
        },
      );

      return NextResponse.json(data);
    } catch (error) {
      return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
    }
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 },
    );
  }
}
