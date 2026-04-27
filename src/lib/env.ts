const requiredServerEnv = ["TAVUS_API_KEY", "TAVUS_PERSONA_ID"] as const;

export function getRequiredEnv(name: (typeof requiredServerEnv)[number]): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function getOptionalEnv(name: string, fallback = ""): string {
  return process.env[name] ?? fallback;
}

export function validateRealtimeInterviewEnv(): void {
  for (const key of requiredServerEnv) {
    if (!process.env[key]) {
      throw new Error(
        `Realtime interview setup is incomplete. Please set ${key} in your environment.`
      );
    }
  }
}
