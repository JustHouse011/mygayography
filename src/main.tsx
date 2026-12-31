import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./app/App";
import "@fontsource/bodoni-moda/400.css";
import "@fontsource/bodoni-moda/400-italic.css";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/manrope/400.css";
import "@fontsource/inter/latin-900.css";
import "@fontsource/great-vibes/latin-400.css";
import "./styles/global.css";
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
