"use client";

import { ToastContainer } from "react-toastify";

export function NotificationToaster() {
  return (
    <ToastContainer
      position="top-right"
      autoClose={5000}
      newestOnTop
      closeOnClick
      pauseOnFocusLoss
      pauseOnHover
      draggable
      theme="light"
      limit={4}
    />
  );
}
