import { motion } from 'framer-motion';
import Image from 'next/image';

export const Greeting = () => {
  return (
    <motion.div
      key="overview"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="m-auto flex max-w-3xl flex-col items-center px-6 text-center"
    >
      <Image
        src="/favicon.ico"
        alt="3T Chat Logo"
        width={80}
        height={80}
        className="mb-6 size-20"
        priority
      />
      <h1 className="text-balance text-4xl font-semibold tracking-tight md:text-5xl">
        Welcome to 3T Chat!
      </h1>
      <p className="mt-4 text-balance text-lg font-medium text-primary md:text-xl">
        This is a play on Theo&apos;s T3&nbsp;Chat. Please don&apos;t sue me!
      </p>
    </motion.div>
  );
};
