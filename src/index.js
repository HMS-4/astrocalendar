import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

// App already wraps everything in <Auth>, so it isn't wrapped again here.
const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(<App />);
