"use client";

import { useEffect } from "react";
import { getDatabase } from "@/lib/database";

export default function DatabaseBootstrap() {
  useEffect(() => {
    getDatabase()
      .then(() => {
        console.info("SQLite database initialized successfully.");
      })
      .catch((error) => {
        console.error("SQLite initialization failed:", error);
      });
  }, []);

  return null;
}