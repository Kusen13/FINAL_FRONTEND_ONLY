/**
 * BIOMETRIC STORAGE
 * Stores Arduino fingerprint enrollment data in localStorage.
 *
 * Arduino Protocol (Serial @ 115200):
 *   → Send:    "PING\n"
 *   ← Receive: "STATUS:OK|ENROLLED:5|FIRMWARE:2.0"
 *
 *   → Send:    "ENROLL:<employeeId>\n"
 *   ← Receive: "ENROLL:SUCCESS|ID:<employeeId>|SLOT:<slot>"
 *
 *   → Send:    "DELETE:<slot>\n"
 *   ← Receive: "DELETE:SUCCESS|SLOT:<slot>"
 */

// ✅ Web Serial API type declarations
declare global {
  interface Navigator {
    serial: {
      requestPort(): Promise<SerialPort>;
      getPorts(): Promise<SerialPort[]>;
    };
  }

  interface SerialPort {
    open(options: { baudRate: number }): Promise<void>;
    close(): Promise<void>;
    readable: ReadableStream<Uint8Array> | null;
    writable: WritableStream<Uint8Array> | null;
  }
}

export interface FingerprintRecord {
  employeeId: string;
  employeeName: string;
  slot: number;
  templateBase64?: string;
  enrolledAt: string;
  enrolledBy: string;
  fingerType: string;
}

export interface BiometricDeviceInfo {
  portName: string;
  baudRate: number;
  lastConnected: string | null;
  lastTested: string | null;
  status: 'connected' | 'disconnected' | 'error' | 'unknown';
  firmwareVersion: string | null;
  enrolledCount: number;
}

const FINGERPRINT_KEY = 'biometric_fingerprints';
const DEVICE_INFO_KEY = 'biometric_device_info';

const DEFAULT_DEVICE_INFO: BiometricDeviceInfo = {
  portName: '',
  baudRate: 115200,
  lastConnected: null,
  lastTested: null,
  status: 'unknown',
  firmwareVersion: null,
  enrolledCount: 0,
};

// ─── DEVICE INFO ──────────────────────────────────────────────────────────────

export const getDeviceInfo = (): BiometricDeviceInfo => {
  try {
    const stored = localStorage.getItem(DEVICE_INFO_KEY);
    return stored ? { ...DEFAULT_DEVICE_INFO, ...JSON.parse(stored) } : DEFAULT_DEVICE_INFO;
  } catch {
    return DEFAULT_DEVICE_INFO;
  }
};

export const saveDeviceInfo = (info: Partial<BiometricDeviceInfo>): void => {
  const current = getDeviceInfo();
  localStorage.setItem(DEVICE_INFO_KEY, JSON.stringify({ ...current, ...info }));
};

// ─── FINGERPRINT RECORDS ──────────────────────────────────────────────────────

export const getAllFingerprints = (): FingerprintRecord[] => {
  try {
    const stored = localStorage.getItem(FINGERPRINT_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

export const getFingerprintByEmployee = (employeeId: string): FingerprintRecord | null => {
  return getAllFingerprints().find(f => f.employeeId === employeeId) ?? null;
};

export const saveFingerprintRecord = (record: FingerprintRecord): void => {
  const all = getAllFingerprints().filter(f => f.employeeId !== record.employeeId);
  all.push(record);
  localStorage.setItem(FINGERPRINT_KEY, JSON.stringify(all));
  saveDeviceInfo({ enrolledCount: all.length });
};

export const deleteFingerprintRecord = (employeeId: string): boolean => {
  const all = getAllFingerprints();
  const filtered = all.filter(f => f.employeeId !== employeeId);
  if (filtered.length === all.length) return false;
  localStorage.setItem(FINGERPRINT_KEY, JSON.stringify(filtered));
  saveDeviceInfo({ enrolledCount: filtered.length });
  return true;
};

export const getNextAvailableSlot = (): number => {
  const usedSlots = new Set(getAllFingerprints().map(f => f.slot));
  for (let i = 0; i <= 127; i++) {
    if (!usedSlots.has(i)) return i;
  }
  throw new Error('All fingerprint slots are full (max 128)');
};

// ─── WEB SERIAL HELPERS ───────────────────────────────────────────────────────

export const isSerialSupported = (): boolean => 'serial' in navigator;

/**
 * Open a Web Serial port, send ONE command, and read until STATUS line or timeout.
 *
 * FIX: Previously used setInterval to repeatedly acquire writer locks while the
 * reader was also holding its lock — this caused "Failed to open serial port"
 * because the port's internal streams were deadlocked.
 *
 * Now: acquire writer lock ONCE, write ONCE, release, then read in a loop.
 */
// Replace the entire sendSerialCommand function with this:

export const sendSerialCommand = async (
  baudRate: number = 115200,
  command: string,
  timeoutMs: number = 30000,
  onProgress?: (line: string) => void,  // ← NEW: live feedback callback
): Promise<{ raw: string; port: SerialPort }> => {
  if (!isSerialSupported()) {
    throw new Error('Web Serial API is not supported. Use Chrome or Edge.');
  }

  const port = await navigator.serial.requestPort();

  try {
    await port.open({ baudRate });
  } catch (err: any) {
    const msg: string = err?.message ?? '';
    if (msg.includes('already') || msg.includes('Failed to open')) {
      throw new Error('Serial port is already in use. Close any other app using this COM port, then try again.');
    }
    throw err;
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  // Write command ONCE
  const writer = port.writable!.getWriter();
  try {
    await writer.write(encoder.encode(command));
  } finally {
    writer.releaseLock();
  }

  // Read lines until we get a FINAL response or timeout
  const reader = port.readable!.getReader();
  let buffer = '';
  const deadline = Date.now() + timeoutMs;

  // These are FINAL lines — stop reading when we see one
  const FINAL_PREFIXES = [
    'ENROLL:SUCCESS',
    'ENROLL:ERROR',
    'DELETE:SUCCESS',
    'DELETE:ERROR',
    'STATUS:OK',
    'STATUS:ERROR',
    'STATUS:READY',
  ];

  try {
    while (Date.now() < deadline) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;

      const result = await Promise.race([
        reader.read(),
        new Promise<{ value: undefined; done: true }>(resolve =>
          setTimeout(() => resolve({ value: undefined, done: true as const }), Math.min(remaining, 500))
        ),
      ]);

      if (!result.value) continue;

      buffer += decoder.decode(result.value);

      const lines = buffer.split('\n');
      // Keep last partial line in buffer
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        console.log('[Arduino]', trimmed); // Debug log

        // Send progress updates (PLACE_FINGER, REMOVE_FINGER, etc.)
        if (onProgress) onProgress(trimmed);

        // Check if this is a final response
        const isFinal = FINAL_PREFIXES.some(prefix => trimmed.startsWith(prefix));
        if (isFinal) {
          reader.releaseLock();
          return { raw: trimmed, port };
        }
      }
    }

    reader.releaseLock();
    throw new Error(`Timed out after ${timeoutMs / 1000}s. Check: (1) Correct COM port, (2) Arduino powered, (3) Baud rate ${baudRate}.`);

  } catch (err) {
    try { reader.releaseLock(); } catch { /* already released */ }
    await port.close().catch(() => {});
    throw err;
  }
};

/**
 * Parse: "STATUS:OK|ENROLLED:5|FIRMWARE:2.0"
 */
export const parseStatusResponse = (
  raw: string,
): { ok: boolean; enrolled: number; firmware: string } => {
  const parts: Record<string, string> = {};
  raw.split('|').forEach(segment => {
    const [key, val] = segment.split(':');
    if (key && val !== undefined) parts[key.trim()] = val.trim();
  });

  return {
    ok: parts['STATUS'] === 'OK',
    enrolled: parseInt(parts['ENROLLED'] ?? '0', 10),
    firmware: parts['FIRMWARE'] ?? 'unknown',
  };
};

// Add this function (missing from current file)
export const updateFingerprintEmployeeName = (employeeId: string, employeeName: string): void => {
  const all = getAllFingerprints();
  const updated = all.map(f => 
    f.employeeId === employeeId ? { ...f, employeeName } : f
  );
  localStorage.setItem(FINGERPRINT_KEY, JSON.stringify(updated));
};

// Add this for time-in lookup
export const getFingerprintBySlot = (slot: number): FingerprintRecord | null => {
  return getAllFingerprints().find(f => f.slot === slot) ?? null;
};

