import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const dbState = vi.hoisted(() => ({ users: [] as { id: string }[], inserts: 0 }));
vi.mock('@/lib/db', async () => {
  const schema = await import('@/lib/db/schema');
  const result = () => Object.assign(Promise.resolve(dbState.users), { limit: async () => dbState.users });
  return {
    schema,
    db: {
      select: () => ({ from: () => Object.assign(result(), { where: async () => [] }) }),
      insert: () => {
        dbState.inserts++;
        return { values: () => Object.assign(Promise.resolve(), { returning: async () => [{ id: 'new', email: 'a@example.com', name: 'A' }] }) };
      },
    },
  };
});
vi.mock('@/lib/audit', () => ({ logAudit: vi.fn(), getClientIpAddress: () => '192.0.2.1' }));

import { proxy } from '@/proxy';
import { executeCode } from '@/lib/engine/steps/code';
import { POST as authRoute } from '@/app/api/auth/route';
import { GET as scheduler } from '@/app/api/cron/scheduler/route';

const url = (path: string) => `http://localhost:3000${path}`;

beforeEach(() => {
  vi.stubEnv('JWT_SECRET', 'test-secret-0123456789012345678901');
  dbState.users = [];
  dbState.inserts = 0;
});
afterEach(() => vi.unstubAllEnvs());

describe('proxy', () => {
  const redirects = async (path: string) => (await proxy(new NextRequest(url(path)))).headers.has('location');

  it.each(['/api/cron/scheduler', '/api/interfaces/abc/submit', '/api/chatbots/abc/chat', '/forms/abc', '/api/webhooks/tok'])(
    'lets %s through without a session',
    async (path) => expect(await redirects(path)).toBe(false)
  );

  it.each(['/workflows', '/api/interfaces/abc', '/api/interfaces/abc/submit/x', '/api/chatbots/abc', '/api/mcp', '/api/cronjobs'])(
    'sends %s to the login page without a session',
    async (path) => expect(await redirects(path)).toBe(true)
  );
});

describe('scheduler', () => {
  const call = (authorization: string) =>
    scheduler(new NextRequest(url('/api/cron/scheduler'), { headers: { authorization } }));

  it('refuses a wrong secret, and every caller when no secret is set', async () => {
    vi.stubEnv('CRON_SECRET', 'right');
    expect((await call('Bearer wrong')).status).toBe(401);
    vi.stubEnv('CRON_SECRET', undefined);
    expect((await call('Bearer undefined')).status).toBe(401);
    vi.stubEnv('CRON_SECRET', '');
    expect((await call('Bearer ')).status).toBe(401);
  });
});

describe('registration', () => {
  const register = () =>
    authRoute(
      new NextRequest(url('/api/auth'), {
        method: 'POST',
        body: JSON.stringify({ action: 'register', email: 'a@example.com', name: 'A', password: 'long-enough' }),
      })
    );

  it('is open for the first account', async () => expect((await register()).status).toBe(201));

  it('closes after it', async () => {
    dbState.users = [{ id: 'owner' }];
    expect((await register()).status).toBe(403);
    expect(dbState.inserts).toBe(0);
  });

  it('can be opened by the owner', async () => {
    dbState.users = [{ id: 'owner' }];
    vi.stubEnv('ALLOW_REGISTRATION', 'true');
    expect((await register()).status).toBe(201);
  });
});

describe('code step', () => {
  const config = { type: 'code', language: 'javascript', source: 'return { sum: inputData.a + 1 }', timeout: 1000 } as const;

  it('is off unless it is turned on', async () => {
    await expect(executeCode(config, { a: 1 })).rejects.toThrow('ENABLE_CODE_STEP');
  });

  it('runs when it is turned on', async () => {
    vi.stubEnv('ENABLE_CODE_STEP', 'true');
    expect((await executeCode(config, { a: 1 })).output).toEqual({ sum: 2 });
  });
});
