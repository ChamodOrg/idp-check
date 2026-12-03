import { useEffect, useRef, useState, type ReactElement } from "react";
import { Alert, Box, CircularProgress, Stack, Typography } from "@wso2/oxygen-ui";
import { handleCallback } from "../authz/session";
import { APP_NAME } from "../appName";

export function CallbackPage(): ReactElement {
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Once only: a code can be exchanged a single time (StrictMode runs effects twice).
    if (started.current) return;
    started.current = true;
    handleCallback()
      .then(() => window.location.replace(window.location.origin))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Sign-in failed"));
  }, []);

  return (
    <Box sx={{ p: 4 }}>
      <Stack spacing={2} alignItems="flex-start">
        <Typography variant="h5">{APP_NAME}</Typography>
        {error ? (
          <Alert severity="error">{error}</Alert>
        ) : (
          <Stack direction="row" spacing={2} alignItems="center">
            <CircularProgress size={20} />
            <Typography variant="body2" color="text.secondary">
              Signing you in…
            </Typography>
          </Stack>
        )}
      </Stack>
    </Box>
  );
}
