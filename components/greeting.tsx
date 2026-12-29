import Image from 'next/image';
import { SuggestedActions } from './suggested-actions';

export const Greeting = () => {
  return (
    <div className="m-auto w-full max-w-3xl px-4">
      <Image
        src="/favicon.ico"
        alt="3T Chat Logo"
        width={56}
        height={56}
        className="mb-5 size-14"
        priority
      />
      <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
        Welcome to 3T Chat!
      </h1>
      <p className="mt-2 text-balance text-lg text-link md:text-xl">
        This is a play on Theo&apos;s T3&nbsp;Chat. Please don&apos;t sue me!
      </p>
      <div className="mt-8 md:max-w-sm">
        <SuggestedActions />
      </div>
    </div>
  );
};
