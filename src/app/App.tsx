import { lazy, Suspense, useEffect } from "react";
import { Link, Route, Routes } from "react-router-dom";
const Editorial = lazy(() => import("../features/editorial/Editorial"));
const Lab = import.meta.env.DEV
  ? lazy(() => import("../features/lab/Lab"))
  : () => null;
export default function App() {
  useEffect(() => {
    const path = location.pathname;
    if (path === "/lab" || (path !== "/" && path !== "/lab/editorial")) {
      document.getElementById("mg-cinematic-loader")?.remove();
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    }
  }, []);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Routes>
        <Route
          path="/"
          element={
            <Suspense
              fallback={
                <main id="main" role="status">
                  Preparing My Gayography…
                </main>
              }
            >
              <Editorial />
            </Suspense>
          }
        />
        {import.meta.env.DEV && (
          <Route
            path="/lab"
            element={
              <Suspense
                fallback={
                  <main id="main" className="foundation" role="status">
                    Preparing material study…
                  </main>
                }
              >
                <Lab />
              </Suspense>
            }
          />
        )}
        {import.meta.env.DEV && (
          <Route
            path="/lab/editorial"
            element={
              <Suspense
                fallback={
                  <main id="main" className="foundation" role="status">
                    Preparing the editorial study…
                  </main>
                }
              >
                <Editorial />
              </Suspense>
            }
          />
        )}
        <Route
          path="*"
          element={
            <main id="main" className="foundation">
              <h1>Uncharted territory.</h1>
              <Link to="/">Return home</Link>
            </main>
          }
        />
      </Routes>
    </>
  );
}
