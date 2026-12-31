import { type ReactNode, useEffect, useState } from "react";
import GlobalStyles from "@mui/material/GlobalStyles";
import GraphicEqRounded from "@mui/icons-material/GraphicEqRounded";
import { Link } from "react-router-dom";
import { useAuth } from "../storefront/auth/AuthContext";
import { foundationStyles } from "../storefront/foundation.styles";
import { paths, withReturn } from "../storefront/routes";
import { LoadingBar, PageLoading } from "../storefront/ui/Loading";
import loadingStyles from "../storefront/ui/loading.styles";
import statusStyles from "../storefront/ui/status.styles";
import systemStyles from "../storefront/ui/system.styles";
import { adminStyles } from "./admin.styles";
import Overview from "./Overview";

interface Auth {
  user: { id: number; email: string; role: "customer" | "admin" } | null | undefined;
  signOut: () => Promise<void>;
}

const sharedStyles = [...foundationStyles, ...systemStyles, ...statusStyles, ...loadingStyles];

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="ad-notice">
      <h1>{title}</h1>
      {children}
    </main>
  );
}

// The admin interface, apart from the storefront: its own frame and no bag or
// catalogue. What is hidden here is only a courtesy; the API decides what an
// account may see and do.
export default function AdminApp() {
  const { user, signOut } = useAuth() as Auth;
  const [message, setMessage] = useState("");
  useEffect(() => {
    const previous = document.title;
    document.title = "Admin — RESONANCE";
    return () => {
      document.title = previous;
    };
  }, []);

  const signOutButton = (
    <button
      type="button"
      className="ad-button"
      onClick={() => {
        setMessage("");
        signOut().catch((error: Error) => setMessage(error.message));
      }}
    >
      Sign out
    </button>
  );
  const problem = message && (
    <p className="ad-problem" role="alert">
      {message}
    </p>
  );

  return (
    <div className="ad">
      <GlobalStyles styles={sharedStyles} />
      <GlobalStyles styles={adminStyles} />
      <LoadingBar />
      {user === undefined ? (
        <PageLoading />
      ) : user === null ? (
        <Notice title="Sign in to manage the store.">
          <p>This part of RESONANCE is for the people who run it.</p>
          <div className="ad-actions">
            <Link className="ad-button ad-button--primary" to={withReturn(paths.signIn, paths.admin)}>
              Sign in
            </Link>
            <Link className="ad-button" to={paths.home}>
              Go to the store
            </Link>
          </div>
        </Notice>
      ) : user.role !== "admin" ? (
        <Notice title="This account cannot manage the store.">
          <p>You are signed in as {user.email}.</p>
          <div className="ad-actions">
            <Link className="ad-button ad-button--primary" to={paths.home}>
              Go to the store
            </Link>
            {signOutButton}
          </div>
          {problem}
        </Notice>
      ) : (
        <>
          <header className="ad-header">
            <div className="ad-wrap">
              <Link className="ad-brand" to={paths.admin}>
                <GraphicEqRounded aria-hidden="true" />
                RESONANCE <span>Admin</span>
              </Link>
              <div className="ad-actions">
                <Link className="ad-button" to={paths.home}>
                  View store
                </Link>
                {signOutButton}
              </div>
            </div>
          </header>
          <main className="ad-wrap ad-main">
            {problem}
            <Overview />
          </main>
        </>
      )}
    </div>
  );
}
