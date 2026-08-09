import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider, createBrowserRouter, Navigate } from "react-router-dom";
import "./index.css";
import PhoneShell from "./components/PhoneShell";
import LoginZh from "./zh/LoginZh";
import HomeZh from "./zh/HomeZh";
import BookingFlow from "./zh/BookingFlow";
import LoginCtv from "./vi/LoginCtv";
import CtvLayout from "./vi/CtvLayout";
import HomeCtv from "./vi/HomeCtv";
import OrderDetailCtv from "./vi/OrderDetailCtv";
import ThuHoCtv from "./vi/ThuHoCtv";
import WalletCtv from "./vi/WalletCtv";
import NewOrderCtv from "./vi/NewOrderCtv";
import ProfileCtv from "./vi/ProfileCtv";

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
  {
    path: "/ctv",
    element: <PhoneShell badge="CTV · Tiếng Việt" fontClass="font-sans" />,
    children: [
      { index: true, element: <Navigate to="login" replace /> },
      { path: "login", element: <LoginCtv /> },
      {
        path: "app",
        element: <CtvLayout />,
        children: [
          { index: true, element: <Navigate to="orders" replace /> },
          { path: "orders", element: <HomeCtv /> },
          { path: "orders/:id", element: <OrderDetailCtv /> },
          { path: "orders/:id/thuho", element: <ThuHoCtv /> },
          { path: "new", element: <NewOrderCtv /> },
          { path: "wallet", element: <WalletCtv /> },
          { path: "profile", element: <ProfileCtv /> },
        ],
      },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
