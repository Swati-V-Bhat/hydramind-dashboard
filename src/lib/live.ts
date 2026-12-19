import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { awsCredentialsProvider } from "@vercel/functions/oidc";

export type Reading = {
  ts: number; // server receive time (ms), set by the IoT rule
  ph?: number;
  turbidity?: number;
  tds?: number;
  orp?: number;
  conductivity?: number;
  do?: number;
};

const HISTORY_TABLE = process.env.HISTORY_TABLE ?? "HydraMindTelemetryHistory";
const REGION = process.env.HYDRAMIND_AWS_REGION ?? "ap-south-1";
export const HISTORY_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * LIVE_KEYS maps secret link keys to device ids:
 *   LIVE_KEYS="<random-key>:NITK_STP_01,<another-key>:OTHER_DEVICE"
 */
function liveKeys(): Array<[Buffer, string]> {
  return (process.env.LIVE_KEYS ?? "")
    .split(",")
    .map((pair) => pair.trim())
    .filter(Boolean)
    .map((pair) => {
      const i = pair.lastIndexOf(":");
      return [digest(pair.slice(0, i)), pair.slice(i + 1)] as [Buffer, string];
    })
    .filter(([, device]) => device.length > 0);
}

function digest(s: string) {
  return createHash("sha256").update(s).digest();
}

/** Returns the device id for a secret key, or null. Constant-time comparison. */
export function deviceForKey(key: string): string | null {
  if (!key || key.length < 16) return null;
  const k = digest(key);
  let found: string | null = null;
  for (const [stored, device] of liveKeys()) {
    if (timingSafeEqual(k, stored)) found = device;
  }
  return found;
}

let client: DynamoDBDocumentClient | undefined;
function db() {
  if (!client) {
    const roleArn = process.env.AWS_ROLE_ARN;
    client = DynamoDBDocumentClient.from(
      new DynamoDBClient({
        region: REGION,
        // On Vercel: short-lived credentials via OIDC (no stored AWS keys).
        // Locally: the default chain, e.g. AWS_PROFILE=hydramind.
        credentials: roleArn ? awsCredentialsProvider({ roleArn }) : undefined,
      }),
    );
  }
  return client;
}

const FIELDS = {
  ProjectionExpression: "ts, ph, turbidity, tds, orp, conductivity, #do",
  ExpressionAttributeNames: { "#do": "do" },
};

function clean(item: Record<string, unknown>): Reading {
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
  return {
    ts: Number(item.ts),
    ph: num(item.ph),
    turbidity: num(item.turbidity),
    tds: num(item.tds),
    orp: num(item.orp),
    conductivity: num(item.conductivity),
    do: num(item.do),
  };
}

/** Readings for a device received after `since` (ms), oldest first. */
export async function readingsSince(device: string, since: number): Promise<Reading[]> {
  const rows: Reading[] = [];
  let startKey: Record<string, unknown> | undefined;
  for (let page = 0; page < 10; page++) {
    const out = await db().send(
      new QueryCommand({
        TableName: HISTORY_TABLE,
        KeyConditionExpression: "device_id = :d AND ts > :s",
        ExpressionAttributeValues: { ":d": device, ":s": since },
        ScanIndexForward: true,
        ExclusiveStartKey: startKey,
        ...FIELDS,
      }),
    );
    rows.push(...(out.Items ?? []).map(clean));
    startKey = out.LastEvaluatedKey;
    if (!startKey) break;
  }
  return rows;
}

/** The most recent reading for a device, however old. */
export async function latestReading(device: string): Promise<Reading | null> {
  const out = await db().send(
    new QueryCommand({
      TableName: HISTORY_TABLE,
      KeyConditionExpression: "device_id = :d",
      ExpressionAttributeValues: { ":d": device },
      ScanIndexForward: false,
      Limit: 1,
      ...FIELDS,
    }),
  );
  const item = out.Items?.[0];
  return item ? clean(item) : null;
}
