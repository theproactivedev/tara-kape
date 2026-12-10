import '@testing-library/jest-dom/vitest';
import { server } from '@/test/server';
import React from 'react';
import { ImageProps } from 'next/image';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));

afterEach(() => server.resetHandlers());

afterAll(() => server.close);

vi.mock('next/image', () => ({
  default: function MockImage({
    src,
    alt,
    // Next-only props that a plain <img> doesn't understand.
    // They're destructured so they don't leak onto the DOM element.
    /* eslint-disable @typescript-eslint/no-unused-vars */
    fill,
    placeholder,
    blurDataURL,
    loader,
    quality,
    unoptimized,
    overrideSrc,
    /* eslint-enable @typescript-eslint/no-unused-vars */
    ...rest
  }: ImageProps) {
    const resolvedSrc = typeof src === 'string' ? src : 'src' in src ? src.src : src.default.src;

    return React.createElement('img', { src: resolvedSrc, alt, ...rest });
  },
}));
