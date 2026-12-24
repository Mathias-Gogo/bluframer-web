import React from "react";
import ReactDOM from "react-dom/client";
import Root from "./Root";
import "./styles/tokens.css";
import { initAnalytics } from "./lib/analytics";
import "./tracker";

initAnalytics();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
