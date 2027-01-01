import QRCode from 'qrcode';

export function getPublicBaseUrl(configuredBaseUrl) {
  if (configuredBaseUrl && configuredBaseUrl.trim()) {
    return configuredBaseUrl.trim().replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://rvs-dental-nav.example';
}

export function buildQrUrl(locationId, configuredBaseUrl = '') {
  const base = getPublicBaseUrl(configuredBaseUrl);
  return `${base}/navigate?from=${encodeURIComponent(locationId)}`;
}

export function buildFloorQrUrl(floorId, configuredBaseUrl = '') {
  const base = getPublicBaseUrl(configuredBaseUrl);
  return `${base}/navigate?floor=${encodeURIComponent(floorId)}`;
}

/**
 * Parse a scanned QR code into either a floor-level QR ({ type: 'floor', floorId })
 * or a specific node QR ({ type: 'node', nodeId }). Rejects unknown/external URLs.
 */
export function parseQrTarget(rawText, validNodeIds = [], validFloorIds = ['GF', 'FF', 'SF', 'TF']) {
  if (!rawText || typeof rawText !== 'string') return null;
  const trimmed = rawText.trim();
  const validNodes = new Set(validNodeIds);
  const validFloors = new Set(validFloorIds);

  if (validFloors.has(trimmed)) {
    return { type: 'floor', floorId: trimmed };
  }
  if (validNodes.has(trimmed)) {
    return { type: 'node', nodeId: trimmed };
  }

  try {
    const url = new URL(trimmed, 'http://localhost');
    const floorParam = url.searchParams.get('floor');
    if (floorParam && validFloors.has(floorParam)) {
      return { type: 'floor', floorId: floorParam };
    }
    const fromParam = url.searchParams.get('from');
    if (fromParam && validNodes.has(fromParam)) {
      return { type: 'node', nodeId: fromParam };
    }
    if (url.hash) {
      const hashQuery = url.hash.split('?')[1] || '';
      const params = new URLSearchParams(hashQuery);
      const hf = params.get('floor');
      if (hf && validFloors.has(hf)) return { type: 'floor', floorId: hf };
      const hFrom = params.get('from');
      if (hFrom && validNodes.has(hFrom)) return { type: 'node', nodeId: hFrom };
    }
  } catch {
    const fMatch = trimmed.match(/[?&]floor=([A-Za-z0-9_-]+)/);
    if (fMatch && validFloors.has(fMatch[1])) {
      return { type: 'floor', floorId: fMatch[1] };
    }
    const nMatch = trimmed.match(/[?&]from=([A-Za-z0-9_-]+)/);
    if (nMatch && validNodes.has(nMatch[1])) {
      return { type: 'node', nodeId: nMatch[1] };
    }
  }

  return null;
}

/**
 * Safely parse a scanned QR code string and validate it against known node IDs.
 * Never returns or redirects to arbitrary external URLs.
 */
export function parseQrLocationId(rawText, validNodeIds = []) {
  const target = parseQrTarget(rawText, validNodeIds, []);
  return target?.type === 'node' ? target.nodeId : null;
}

export async function generateQrPngDataUrl(text, size = 320) {
  return QRCode.toDataURL(text, {
    width: size,
    margin: 2,
    color: {
      dark: '#064E2B',
      light: '#FFFFFF',
    },
  });
}

export async function generateQrSvgString(text) {
  return QRCode.toString(text, {
    type: 'svg',
    margin: 2,
    color: {
      dark: '#064E2B',
      light: '#FFFFFF',
    },
  });
}
