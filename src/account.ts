/**
 * Sign-in for the prototype. There is no server yet (accounts come in phase 3, docs/05-tech.md): the
 * player name only keeps each person's characters apart on this device. Passwords are never stored.
 */
const KEY = 'upclass.account.v1';
export const GUEST = 'guest';

interface Stored {
  /** Last name typed, to fill the sign-in form. */
  lastName: string;
  /** Signed-in name kept across reloads when "remember me" was ticked, else null. */
  session: string | null;
}

function read(): Stored {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { lastName: '', session: null };
    const data = JSON.parse(raw) as Partial<Stored>;
    return {
      lastName: typeof data.lastName === 'string' ? data.lastName : '',
      session: typeof data.session === 'string' ? data.session : null,
    };
  } catch {
    return { lastName: '', session: null };
  }
}

function write(data: Stored): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Not remembering the sign-in is acceptable.
  }
}

let current: string | null = read().session;

export function currentAccount(): string | null {
  return current;
}

export function lastAccountName(): string {
  return read().lastName;
}

/** Letters (Thai or English), digits, dot and underscore; 3–16 characters. */
export function isValidAccountName(name: string): boolean {
  return /^[\p{L}\p{M}\p{N}._]{3,16}$/u.test(name);
}

export function signIn(name: string, remember: boolean): void {
  current = name;
  write({ lastName: name === GUEST ? read().lastName : name, session: remember ? name : null });
}

export function signOut(): void {
  current = null;
  write({ ...read(), session: null });
}
