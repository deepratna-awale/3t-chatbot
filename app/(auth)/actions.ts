'use server';

import { headers } from 'next/headers';
import { z } from 'zod';

import { createUser, getUser } from '@/lib/db/queries';

import { signIn } from './auth';
import {
  clientIp,
  isRateLimited,
  limits,
  rateLimitWindows,
} from '@/lib/security/rate-limit';

// The User.email column is varchar(64), and bcrypt ignores bytes past 72
const loginFormSchema = z.object({
  email: z.string().email().max(64),
  password: z.string().min(1).max(72),
});

const authFormSchema = loginFormSchema.extend({
  password: z.string().min(8).max(72),
});

export interface LoginActionState {
  status:
    | 'idle'
    | 'in_progress'
    | 'success'
    | 'failed'
    | 'invalid_data'
    | 'rate_limited';
}

export const login = async (
  _: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> => {
  try {
    const validatedData = loginFormSchema.parse({
      email: formData.get('email'),
      password: formData.get('password'),
    });

    // Slows password guessing: per IP, and per account so a botnet can't
    // spread guesses for one email across many IPs
    const ip = clientIp(await headers());
    const [ipLimited, accountLimited] = await Promise.all([
      isRateLimited({
        bucket: 'login-ip',
        id: ip,
        limit: limits.loginsPer15Minutes(),
        windowSeconds: 15 * rateLimitWindows.MINUTE,
      }),
      isRateLimited({
        bucket: 'login-email',
        id: validatedData.email.toLowerCase(),
        limit: limits.loginsPer15Minutes(),
        windowSeconds: 15 * rateLimitWindows.MINUTE,
      }),
    ]);
    if (ipLimited || accountLimited) return { status: 'rate_limited' };

    await signIn('credentials', {
      email: validatedData.email,
      password: validatedData.password,
      redirect: false,
    });

    return { status: 'success' };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { status: 'invalid_data' };
    }

    return { status: 'failed' };
  }
};

export interface RegisterActionState {
  status:
    | 'idle'
    | 'in_progress'
    | 'success'
    | 'failed'
    | 'user_exists'
    | 'invalid_data'
    | 'rate_limited';
}

export const register = async (
  _: RegisterActionState,
  formData: FormData,
): Promise<RegisterActionState> => {
  try {
    const validatedData = authFormSchema.parse({
      email: formData.get('email'),
      password: formData.get('password'),
    });

    const registrationLimited = await isRateLimited({
      bucket: 'register-ip-day',
      id: clientIp(await headers()),
      limit: limits.registrationsPerDay(),
      windowSeconds: rateLimitWindows.DAY,
    });
    if (registrationLimited) return { status: 'rate_limited' };

    const [user] = await getUser(validatedData.email);

    if (user) {
      return { status: 'user_exists' } as RegisterActionState;
    }
    await createUser(validatedData.email, validatedData.password);
    await signIn('credentials', {
      email: validatedData.email,
      password: validatedData.password,
      redirect: false,
    });

    return { status: 'success' };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { status: 'invalid_data' };
    }

    return { status: 'failed' };
  }
};
