import { PanelSession, StaffAccount } from '../types';
import { normalizeStaffUsername } from './storage';

const ADMIN_SESSION_KEY = 'faro_adm_auth_v1';
const PANEL_SESSION_KEY = 'faro_panel_session_v2';

const EXPECTED_ADMIN_HASH = (import.meta.env.VITE_ADMIN_PASSWORD_HASH ?? '')
  .trim()
  .toLowerCase();

export function hasConfiguredAdminPassword(): boolean {
  return /^[a-f0-9]{64}$/.test(EXPECTED_ADMIN_HASH);
}

function sha256Fallback(asciiInput: string): string {
  const bytes = new TextEncoder().encode(asciiInput);
  const words: number[] = [];
  for (let i = 0; i < bytes.length; i++) {
    words[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
  }
  const bitLen = bytes.length * 8;
  words[bitLen >> 5] |= 0x80 << (24 - (bitLen % 32));
  words[(((bitLen + 64) >> 9) << 4) + 15] = bitLen;

  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const h = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];

  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));
  const w = new Array<number>(64);

  for (let i = 0; i < words.length; i += 16) {
    let [a, b, c, d, e, f, g, hh] = h;
    for (let j = 0; j < 64; j++) {
      if (j < 16) {
        w[j] = words[i + j] | 0;
      } else {
        const s0 = rotr(7, w[j - 15]) ^ rotr(18, w[j - 15]) ^ (w[j - 15] >>> 3);
        const s1 = rotr(17, w[j - 2]) ^ rotr(19, w[j - 2]) ^ (w[j - 2] >>> 10);
        w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
      }
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + k[j] + w[j]) | 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }
    h[0] = (h[0] + a) | 0;
    h[1] = (h[1] + b) | 0;
    h[2] = (h[2] + c) | 0;
    h[3] = (h[3] + d) | 0;
    h[4] = (h[4] + e) | 0;
    h[5] = (h[5] + f) | 0;
    h[6] = (h[6] + g) | 0;
    h[7] = (h[7] + hh) | 0;
  }

  return h.map((val) => (val >>> 0).toString(16).padStart(8, '0')).join('');
}

async function sha256Hex(value: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(value);
    const buffer = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return sha256Fallback(value);
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  if (!hasConfiguredAdminPassword() || !password) {
    return false;
  }
  const digest = await sha256Hex(password);
  return constantTimeEqual(digest, EXPECTED_ADMIN_HASH);
}

function generateSalt(): string {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(12);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
}

export async function hashStaffPassword(
  password: string,
  existingSalt?: string
): Promise<{ salt: string; hash: string }> {
  const salt = existingSalt ?? generateSalt();
  const hash = await sha256Hex(`${salt}:${password}`);
  return { salt, hash };
}

export type StaffVerifyResult =
  | { status: 'ok'; account: StaffAccount }
  | { status: 'blocked' }
  | { status: 'invalid' };

export async function verifyStaffCredentials(
  accounts: StaffAccount[],
  username: string,
  password: string
): Promise<StaffVerifyResult> {
  const targetUser = normalizeStaffUsername(username);
  if (!targetUser || !password) {
    return { status: 'invalid' };
  }
  const account = accounts.find((a) => normalizeStaffUsername(a.username) === targetUser);
  if (!account) {
    return { status: 'invalid' };
  }
  const digest = await sha256Hex(`${account.passwordSalt}:${password}`);
  if (!constantTimeEqual(digest, account.passwordHash)) {
    return { status: 'invalid' };
  }
  if (!account.active) {
    return { status: 'blocked' };
  }
  return { status: 'ok', account };
}

export function loadPanelSession(staffAccounts: StaffAccount[]): PanelSession | null {
  try {
    const raw = window.sessionStorage.getItem(PANEL_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        role?: string;
        displayName?: string;
        staffId?: string;
        token?: string;
      };
      if (
        parsed?.role === 'admin' &&
        hasConfiguredAdminPassword() &&
        parsed.token === EXPECTED_ADMIN_HASH.slice(0, 12)
      ) {
        return { role: 'admin', displayName: 'Administrador' };
      }
      if (parsed?.role === 'staff' && typeof parsed.staffId === 'string') {
        const match = staffAccounts.find((a) => a.id === parsed.staffId);
        if (match && match.active && parsed.token === match.passwordHash.slice(0, 12)) {
          return {
            role: 'staff',
            displayName: match.name,
            staffId: match.id
          };
        }
      }
    }

    if (
      hasConfiguredAdminPassword() &&
      window.sessionStorage.getItem(ADMIN_SESSION_KEY) === EXPECTED_ADMIN_HASH.slice(0, 12)
    ) {
      return { role: 'admin', displayName: 'Administrador' };
    }
  } catch {
    return null;
  }
  return null;
}

export function savePanelSession(
  session: PanelSession | null,
  staffAccounts: StaffAccount[] = []
): void {
  try {
    if (!session) {
      window.sessionStorage.removeItem(PANEL_SESSION_KEY);
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
      return;
    }
    if (session.role === 'admin' && hasConfiguredAdminPassword()) {
      const token = EXPECTED_ADMIN_HASH.slice(0, 12);
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, token);
      window.sessionStorage.setItem(
        PANEL_SESSION_KEY,
        JSON.stringify({ role: 'admin', displayName: session.displayName, token })
      );
      return;
    }
    if (session.role === 'staff' && session.staffId) {
      const match = staffAccounts.find((a) => a.id === session.staffId);
      if (match && match.active) {
        window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
        window.sessionStorage.setItem(
          PANEL_SESSION_KEY,
          JSON.stringify({
            role: 'staff',
            displayName: match.name,
            staffId: match.id,
            token: match.passwordHash.slice(0, 12)
          })
        );
      }
    }
  } catch {
    // Ignora falhas de acesso ao sessionStorage
  }
}

export function loadAdminSession(): boolean {
  if (!hasConfiguredAdminPassword()) return false;
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === EXPECTED_ADMIN_HASH.slice(0, 12);
  } catch {
    return false;
  }
}

export function saveAdminSession(authenticated: boolean): void {
  try {
    if (authenticated && hasConfiguredAdminPassword()) {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, EXPECTED_ADMIN_HASH.slice(0, 12));
    } else {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // Ignora falhas de acesso ao sessionStorage
  }
}
