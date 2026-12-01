import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { Role } from '../../src/common/enums';

export interface CreatedAccount {
  id: number;
  email: string;
  token: string;
}

export async function registerAndLogin(
  app: INestApplication,
  email: string,
  password = 'Demo1234',
  fullName = 'Test User',
): Promise<CreatedAccount> {
  const server = app.getHttpServer();

  const reg = await request(server).post('/api/auth/register').send({ fullName, email, password });
  if (reg.status !== 201) {
    throw new Error(`register failed: ${reg.status} ${JSON.stringify(reg.body)}`);
  }

  const login = await request(server).post('/api/auth/login').send({ email, password });
  if (login.status !== 200) {
    throw new Error(`login failed: ${login.status} ${JSON.stringify(login.body)}`);
  }

  return {
    id: reg.body.data.id,
    email,
    token: login.body.data.accessToken,
  };
}

export function authHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

export const demoAccounts = {
  requester: { email: 'alice@campus.edu', password: 'Demo1234' },
  requester2: { email: 'bob@campus.edu', password: 'Demo1234' },
  technician: { email: 'carol@campus.edu', password: 'Demo1234' },
  technician2: { email: 'david@campus.edu', password: 'Demo1234' },
  technician3: { email: 'eva@campus.edu', password: 'Demo1234' },
  dispatcher: { email: 'frank@campus.edu', password: 'Demo1234' },
};

export async function loginDemo(
  app: INestApplication,
  email: string,
  password = 'Demo1234',
): Promise<string> {
  const res = await request(app.getHttpServer()).post('/api/auth/login').send({ email, password });
  if (res.status !== 200) {
    throw new Error(`login failed for ${email}: ${res.status}`);
  }
  return res.body.data.accessToken;
}

export const roleOf: Record<string, Role> = {
  [demoAccounts.requester.email]: Role.REQUESTER,
  [demoAccounts.technician.email]: Role.TECHNICIAN,
  [demoAccounts.dispatcher.email]: Role.DISPATCHER,
};
