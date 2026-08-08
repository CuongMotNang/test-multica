import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider, createBrowserRouter, Navigate } from "react-router-dom";
import "./index.css";
import PhoneShell from "./components/PhoneShell";
import LoginZh from "./zh/LoginZh";
import HomeZh from "./zh/HomeZh";
import BookingFlow from "./zh/BookingFlow";

const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/zh" replace /> },
  {
    path: "/zh",
    element: <PhoneShell />,
    children: [
      { index: true, element: <HomeZh /> },
      { path: "login", element: <LoginZh /> },
      { path: "booking", element: <BookingFlow /> },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
