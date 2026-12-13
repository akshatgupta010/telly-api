import type { Account } from '../models/accounts.model.ts';

declare global {
  namespace Express {
    interface Locals {
      account: Account;
      showId: number;
      token: string;
    }
  }
}
