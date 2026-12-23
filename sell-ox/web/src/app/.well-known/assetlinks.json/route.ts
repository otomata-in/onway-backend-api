import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const DEFAULT_ANDROID_PACKAGE_NAME = 'app.sellox.android';

/**
 * Default upload/signing SHA-256 certificate fingerprint placeholder used when
 * `ANDROID_APP_SHA256_CERT_FINGERPRINTS` is not configured in the environment,
 * ensuring `/.well-known/assetlinks.json` always emits a schema-valid Digital
 * Asset Links v1 document.
 */
const DEFAULT_UPLOAD_SHA256_FINGERPRINT =
  '50:75:30:4D:7A:7D:56:52:6D:0F:FE:19:78:33:16:CF:68:4A:7A:CD:EF:4D:71:9E:E9:2D:81:82:40:B1:F3:15';

export interface DigitalAssetLinkStatement {
  readonly relation: readonly ['delegate_permission/common.handle_all_urls'];
  readonly target: {
    readonly namespace: 'android_app';
    readonly package_name: string;
    readonly sha256_cert_fingerprints: readonly string[];
  };
}

function parseCertFingerprints(raw: string | undefined): readonly string[] {
  if (!raw) {
    return [DEFAULT_UPLOAD_SHA256_FINGERPRINT];
  }
  const unique = Array.from(
    new Set(
      raw
        .split(',')
        .map((entry) => entry.trim().toUpperCase())
        .filter((entry) => entry.length > 0),
    ),
  );
  return unique.length > 0 ? unique : [DEFAULT_UPLOAD_SHA256_FINGERPRINT];
}

export async function GET(): Promise<NextResponse<readonly DigitalAssetLinkStatement[]>> {
  const rawPackageName = process.env['ANDROID_APP_PACKAGE_NAME']?.trim();
  const packageName =
    rawPackageName && rawPackageName.length > 0
      ? rawPackageName
      : DEFAULT_ANDROID_PACKAGE_NAME;

  const fingerprints = parseCertFingerprints(
    process.env['ANDROID_APP_SHA256_CERT_FINGERPRINTS'],
  );

  const payload: readonly DigitalAssetLinkStatement[] = [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: packageName,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ];

  return NextResponse.json(payload, {
    status: 200,
    headers: {
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
