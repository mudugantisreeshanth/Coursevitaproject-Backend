import cron from "node-cron";
import config from "../config.js";

// ✅ Use node's built-in fetch (Node 18+) or uncomment below if <18
// import fetch from "node-fetch";

export function startSheetsPoller() {
  const seconds = Number(process.env.SHEETS_POLL_SECONDS || 15);
  const expr = `*/${seconds} * * * * *`; // every N seconds
  const secret = process.env.SHEETS_SYNC_SECRET || "";

  cron.schedule(expr, async () => {
    try {
      const url = `http://localhost:${config.port}/api/sheets/sync`;
      console.log(`🗓️  Triggering Sheets sync at ${new Date().toISOString()} -> ${url}`);

      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(secret ? { "x-sync-secret": secret } : {}),
        },
      });

      if (!resp.ok) {
        console.error(`🧲 SheetsSync HTTP error: ${resp.status} ${resp.statusText}`);
        return;
      }

      let data;
      try {
        data = await resp.json();
      } catch (parseErr) {
        console.error("🧲 SheetsSync: Failed to parse JSON:", parseErr.message);
        return;
      }

      if (data?.success) {
        console.log(
          `🧲 SheetsSync: processed=${data.processed}, skipped=${data.skipped}`
        );
      } else {
        console.warn("🧲 SheetsSync: no changes or error:", data?.error || data);
      }
    } catch (e) {
      console.error("🧲 SheetsSync exception:", e.message);
    }
  });

  console.log(`🗓️  Sheets poller running every ${seconds}s`);
}
