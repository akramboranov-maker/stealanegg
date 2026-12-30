import { useEffect, useRef } from 'react';
import { CharacterAppearance } from '../game/types';

interface Props {
  appearance?: Partial<CharacterAppearance>;
  skin?: string;
  hair?: string;
  shirt?: string;
  bg?: string;
  size?: number;
}

export function PixelPortrait({ appearance, skin, hair, shirt, bg = '#1e293b', size = 64 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const sColor = appearance?.skin || skin || '#d6a57c';
    const hColor = appearance?.hair || hair || '#0f172a';
    const tColor = appearance?.shirt || shirt || '#2563eb';
    const hairStyle = appearance?.hairStyle || 'short';
    const acc = appearance?.accessory || 'none';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 24, 24);

    // Subtle pixel backdrop horizon
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, 14, 24, 10);

    // Shoulders / jacket
    ctx.fillStyle = tColor;
    ctx.fillRect(4, 16, 16, 8);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(10, 16, 4, 8);

    // Chain accessory
    if (acc === 'chain') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(9, 17, 6, 1);
      ctx.fillRect(10, 18, 4, 1);
      ctx.fillRect(11, 19, 2, 2);
    }

    // Neck
    ctx.fillStyle = sColor;
    ctx.fillRect(10, 14, 4, 3);

    // Head
    ctx.fillStyle = sColor;
    ctx.fillRect(7, 5, 10, 10);

    // Hair
    ctx.fillStyle = hColor;
    if (hairStyle === 'afro') {
      ctx.fillRect(5, 2, 14, 6);
      ctx.fillRect(4, 4, 16, 5);
    } else if (hairStyle === 'mohawk') {
      ctx.fillRect(10, 1, 4, 5);
    } else if (hairStyle === 'long') {
      ctx.fillRect(6, 3, 12, 4);
      ctx.fillRect(5, 6, 2, 9);
      ctx.fillRect(17, 6, 2, 9);
    } else if (hairStyle === 'ponytail') {
      ctx.fillRect(7, 3, 10, 3);
      ctx.fillRect(17, 5, 3, 6);
    } else if (hairStyle === 'fade') {
      ctx.fillRect(7, 3, 10, 3);
      ctx.fillRect(7, 5, 1, 3);
      ctx.fillRect(16, 5, 1, 3);
    } else {
      ctx.fillRect(7, 3, 10, 3);
    }

    // Eyes
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(9, 9, 2, 2);
    ctx.fillRect(13, 9, 2, 2);

    // Mouth
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(10, 13, 4, 1);

    // Accessories
    if (acc === 'sunglasses') {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(8, 8, 4, 3);
      ctx.fillRect(12, 8, 4, 3);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(9, 9, 1, 1);
      ctx.fillRect(13, 9, 1, 1);
    } else if (acc === 'cap') {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(6, 2, 12, 4);
      ctx.fillRect(6, 5, 14, 2);
    } else if (acc === 'beanie') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(6, 2, 12, 5);
    } else if (acc === 'headphones') {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(5, 8, 2, 4);
      ctx.fillRect(17, 8, 2, 4);
      ctx.fillRect(6, 3, 12, 1);
    } else if (acc === 'bandana') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(7, 5, 10, 2);
    }
  }, [appearance, skin, hair, shirt, bg]);

  return (
    <canvas
      ref={ref}
      width={24}
      height={24}
      style={{ width: size, height: size }}
      className="pixel-crisp rounded border border-white/15 shrink-0"
    />
  );
}
