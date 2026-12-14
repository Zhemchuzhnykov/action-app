/**
 * Password hashing with Node's built-in scrypt (a memory-hard KDF), so there is
 * no native dependency to compile. Argon2id is a fine alternative later.
 *
 * A small focused provider like this is easy to replace in tests:
 *   Test.createTestingModule({ providers: [{ provide: PasswordHasher, useValue: fake }] })
 */
import { Injectable } from '@nestjs/common';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keyLength: number,
) => Promise<Buffer>;

const KEY_LENGTH = 64;

@Injectable()
export class PasswordHasher {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(16);
    const key = await scryptAsync(password, salt, KEY_LENGTH);
    return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
  }

  async verify(password: string, stored: string): Promise<boolean> {
    const [algorithm, saltHex, keyHex] = stored.split('$');
    if (algorithm !== 'scrypt' || !saltHex || !keyHex) {
      return false;
    }
    const expected = Buffer.from(keyHex, 'hex');
    const actual = await scryptAsync(password, Buffer.from(saltHex, 'hex'), expected.length);
    // timingSafeEqual: comparison time does not leak how many bytes matched.
    return timingSafeEqual(expected, actual);
  }
}
