import { useEffect, useState, type JSX } from "react";
import { Link as NavigateLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AppShell,
  ColorSchemeToggle,
  Footer,
  Header,
  Sidebar,
  UserMenu,
  Divider,
} from "@wso2/oxygen-ui";
import { LogOut, Notebook, User as UserIcon, Users } from "@wso2/oxygen-ui-icons-react";
import { Can, useAuthz, useHeldRoles } from "../authz/gates";
import { currentUser, signOut } from "../authz/session";
import { APP_NAME } from "../appName";

// The rail: one entry per screen the app builds, each wrapped in <Can> on the
// operation that screen loads.
export default function AppLayout(): JSX.Element {
  const location = useLocation();
  const navigate = useNavigate();
  const { username } = useAuthz();
  const roles = useHeldRoles();
  const [email, setEmail] = useState("");

  useEffect(() => {
    void currentUser().then((user) => setEmail(user?.profile.email ?? ""));
  }, []);

  const activeItem = location.pathname.startsWith("/account")
    ? "account"
    : location.pathname.startsWith("/my-notes")
      ? "my-notes"
      : location.pathname.startsWith("/all-notes")
        ? "all-notes"
        : "";

  return (
    <AppShell initialCollapsed={false} collapseOnSelectOnMobile={true}>
      <AppShell.Navbar>
        <Header>
          <Header.Toggle />
          <Header.Brand>
            <Header.BrandLogo>
              <Notebook size={24} />
            </Header.BrandLogo>
            <Header.BrandTitle>{APP_NAME}</Header.BrandTitle>
          </Header.Brand>
          <Header.Spacer />
          <Header.Actions>
            <ColorSchemeToggle />
            <Divider orientation="vertical" flexItem sx={{ mx: 2 }} />
            <UserMenu>
              <UserMenu.Trigger name={username} />
              <UserMenu.Header name={username} email={email} role={roles.join(", ") || undefined} />
              <UserMenu.Item
                icon={<UserIcon />}
                label="Account"
                onClick={() => navigate("/account")}
              />
              <UserMenu.Divider />
              <UserMenu.Logout icon={<LogOut />} onClick={() => void signOut()} />
            </UserMenu>
          </Header.Actions>
        </Header>
      </AppShell.Navbar>

      <AppShell.Sidebar>
        <Sidebar activeItem={activeItem}>
          <Sidebar.Nav>
            <Sidebar.Category>
              <Can op="GET /me/notes">
                <Sidebar.Item id="my-notes" link={<NavigateLink to="/my-notes" />}>
                  <Sidebar.ItemIcon>
                    <Notebook />
                  </Sidebar.ItemIcon>
                  <Sidebar.ItemLabel>My notes</Sidebar.ItemLabel>
                </Sidebar.Item>
              </Can>
              <Can op="GET /notes">
                <Sidebar.Item id="all-notes" link={<NavigateLink to="/all-notes" />}>
                  <Sidebar.ItemIcon>
                    <Users />
                  </Sidebar.ItemIcon>
                  <Sidebar.ItemLabel>All notes</Sidebar.ItemLabel>
                </Sidebar.Item>
              </Can>
              <Sidebar.Item id="account" link={<NavigateLink to="/account" />}>
                <Sidebar.ItemIcon>
                  <UserIcon />
                </Sidebar.ItemIcon>
                <Sidebar.ItemLabel>Account</Sidebar.ItemLabel>
              </Sidebar.Item>
            </Sidebar.Category>
          </Sidebar.Nav>
        </Sidebar>
      </AppShell.Sidebar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>

      <AppShell.Footer>
        <Footer>
          <Footer.Copyright>© {new Date().getFullYear()} WSO2 LLC.</Footer.Copyright>
        </Footer>
      </AppShell.Footer>
    </AppShell>
  );
}
