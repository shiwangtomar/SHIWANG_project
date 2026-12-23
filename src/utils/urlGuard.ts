const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata',
  'instance-data',
  '0.0.0.0',
]);

function isNumericOrObfuscatedIp(hostname: string): boolean {
  // Block single-integer decimal IPs (e.g. 2130706433) and hex/octal notation (e.g. 0x7f000001)
  if (/^\d+$/.test(hostname) || /^0x[0-9a-f]+$/i.test(hostname)) {
    return true;
  }
  const parts = hostname.split('.');
  if (parts.length >= 2 && parts.length <= 4) {
    const allNumeric = parts.every(
      (p) => /^0x[0-9a-f]+$/i.test(p) || /^\d+$/.test(p)
    );
    if (allNumeric) {
      // Any octal leading-zero or hex octet in dotted IP notation is rejected
      if (parts.some((p) => /^0x/i.test(p) || (p.length > 1 && p.startsWith('0')))) {
        return true;
      }
      if (parts.length !== 4) {
        return true;
      }
    }
  }
  return false;
}

function isPrivateIpv4(hostname: string): boolean {
  const parts = hostname.split('.');
  if (parts.length !== 4 || !parts.every((p) => /^\d+$/.test(p))) {
    return false;
  }
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => n < 0 || n > 255)) return true;

  const [a, b] = nums;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateIpv6(hostname: string): boolean {
  const clean = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!clean.includes(':')) return false;
  if (
    clean === '::1' ||
    clean === '::' ||
    clean.startsWith('fe80:') ||
    clean.startsWith('fc') ||
    clean.startsWith('fd')
  ) {
    return true;
  }
  if (clean.startsWith('::ffff:')) {
    const tail = clean.slice('::ffff:'.length);
    if (tail.includes('.')) {
      return isPrivateIpv4(tail);
    }
    // Hex-encoded IPv4-mapped IPv6 (e.g. ::ffff:7f00:1 or ::ffff:a9fe:a9fe)
    const hexParts = tail.split(':');
    if (hexParts.length === 2) {
      const hi = Number.parseInt(hexParts[0], 16);
      const lo = Number.parseInt(hexParts[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
        return isPrivateIpv4(ipv4);
      }
    }
    return true;
  }
  return false;
}

export function isSafeExternalUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (trimmed.length > 2048) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return false;
  }

  // Reject embedded credentials in URLs
  if (parsed.username || parsed.password) {
    return false;
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (
    !host ||
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return false;
  }

  if (isNumericOrObfuscatedIp(host) || isPrivateIpv4(host) || isPrivateIpv6(host)) {
    return false;
  }

  return true;
}

export function resolveSafeRedirectUrl(baseUrl: string, locationHeader: string): string | null {
  if (!locationHeader || typeof locationHeader !== 'string') return null;
  try {
    const resolved = new URL(locationHeader.trim(), baseUrl).toString();
    return isSafeExternalUrl(resolved) ? resolved : null;
  } catch {
    return null;
  }
}
