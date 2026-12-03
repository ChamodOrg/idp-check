import { useEffect, useState, type ReactElement } from "react";
import { Card, CardContent, CardHeader, Chip, PageContent, PageTitle, Stack, Typography } from "@wso2/oxygen-ui";
import { useAuthz, useHeldRoles } from "../authz/gates";
import { currentUser } from "../authz/session";

export function AccountPage(): ReactElement {
  const { username } = useAuthz();
  const roles = useHeldRoles();
  const [email, setEmail] = useState("");

  useEffect(() => {
    void currentUser().then((user) => setEmail(user?.profile.email ?? ""));
  }, []);

  return (
    <PageContent>
      <PageTitle>
        <PageTitle.Header>Account</PageTitle.Header>
      </PageTitle>
      <Card variant="outlined">
        <CardHeader title="Signed in as" />
        <CardContent>
          <Stack spacing={2}>
            <Stack>
              <Typography variant="overline">Name</Typography>
              <Typography variant="body2">{username}</Typography>
            </Stack>
            {email ? (
              <Stack>
                <Typography variant="overline">Email</Typography>
                <Typography variant="body2">{email}</Typography>
              </Stack>
            ) : null}
            <Stack spacing={1}>
              <Typography variant="overline">Role</Typography>
              <Stack direction="row" spacing={1}>
                {roles.length > 0 ? (
                  roles.map((role) => <Chip key={role} label={role} size="small" />)
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    No role
                  </Typography>
                )}
              </Stack>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </PageContent>
  );
}
