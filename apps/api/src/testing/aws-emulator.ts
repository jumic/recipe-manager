import { readFileSync } from 'node:fs';
import { getCACertificates, setDefaultCACertificates } from 'node:tls';
import { fileURLToPath } from 'node:url';

/**
 * The AWS Emulator from compose.yaml (ADR-0004): `docker compose up -d --wait`.
 * It serves every AWS service on one HTTPS endpoint, with a certificate from a
 * CA it creates on each start, and checks no signatures (`--auth off`).
 */
const emulatorEndpoint = 'https://127.0.0.1:9297';

const caFile = fileURLToPath(new URL('../../../../.aws-emulator/9297/ca.pem', import.meta.url));

/**
 * Points the AWS SDK of this process at the emulator: endpoint, region and
 * placeholder credentials, and trust in the emulator's current CA.
 */
export function useAwsEmulator(): void {
  let ca: string;
  try {
    ca = readFileSync(caFile, 'utf8');
  } catch {
    throw new Error(
      `No AWS Emulator CA at ${caFile}. Start the emulator first: docker compose up -d --wait`,
    );
  }
  setDefaultCACertificates([...getCACertificates('default'), ca]);
  Object.assign(process.env, {
    AWS_ENDPOINT_URL: emulatorEndpoint,
    AWS_REGION: 'us-east-1',
    AWS_ACCESS_KEY_ID: 'emulator',
    AWS_SECRET_ACCESS_KEY: 'emulator',
    AWS_EC2_METADATA_DISABLED: 'true',
  });
  delete process.env['AWS_PROFILE'];
  delete process.env['AWS_SESSION_TOKEN'];
}
