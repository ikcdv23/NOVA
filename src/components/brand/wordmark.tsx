import Image from 'next/image';
import { store } from '@/config/store';

export function Wordmark({ emblem = false }: { emblem?: boolean }) {
  return emblem ? (
    <Image src="/brand/emblem.webp" alt={store.name} width={814} height={411} unoptimized />
  ) : (
    <Image
      src="/brand/wordmark.webp"
      alt={store.name}
      width={827}
      height={176}
      loading="eager"
      unoptimized
    />
  );
}
