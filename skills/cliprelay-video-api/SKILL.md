---
name: cliprelay-video-api
description: "Build resumable ClipRelay video generation. Use for Seedance 2.5, Kling 4.0 or Wan 3.0 in ClipRelay projects, including preview renders, polling and refunds."
---

# ClipRelay Video API

Submit once with `POST /v1/video/generations`. Save the response ID and original input privately before polling `GET /v1/tasks/{id}` with the same account. In production record the submission intent first and prevent concurrent duplicate submissions. On an ambiguous POST or storage failure reconcile with account history.

## Preview and final render

1. Check [current pricing](https://cliprelayai.com/pricing) before spending. The example lists USD per output second for text-only requests on 2026-12-07. Video inputs have separate billing rules.
2. Start with a five-second preview. Use 480p for Seedance or Wan. Kling starts at 720p. Show the preview and the additional price for a 1080p render. For example, five seconds on Wan costs $0.115 for the preview and $0.55 for the final.
3. After approval call `submit({...savedInput, resolution: "1080p"})` and store a second task ID. This is a separately billed regeneration. Motion and composition can change. Preserve the original preview.
4. For frame-based variants verify model limits in [Docs](https://cliprelayai.com/docs), set `mode: "frames"` and supply `first_frame_url` and optionally `last_frame_url`. Preserve approved references across renders.

Use this server-side Node.js 22+ example or port it to the project's language. Keep `CLIPRELAY_API_KEY` in the environment only. Never log credentials, prompts or signed URLs. Download results privately before links expire, without forwarding authorization. Use mocked responses for tests. Do not replay a paid POST after an ambiguous response.

```js
async function request(path, body) {
  const key = process.env.CLIPRELAY_API_KEY;
  if (!key) throw new Error("Missing CLIPRELAY_API_KEY");
  const res = await fetch("https://cliprelayai.com/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: {Authorization: "Bearer " + key, "Content-Type": "application/json"},
    body: body ? JSON.stringify(body) : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(body ? 600000 : 30000)
  });
  if (!res.ok) throw new Error("ClipRelay HTTP " + res.status);
  return res.json();
}

const rates = {
  "seedance-2.5": {
    "480p": 0.086,
    "720p": 0.18,
    "1080p": 0.47,
    "4k": 0.76
  },
  "kling-4.0": {
    "720p": 0.1256,
    "1080p": 0.188
  },
  "wan-3.0": {
    "480p": 0.023,
    "720p": 0.052,
    "1080p": 0.11
  }
};
const seconds = {
  "seedance-2.5": [4, 30], "kling-4.0": [3, 15], "wan-3.0": [2, 30]
};

async function submit({model, prompt, duration = 5, resolution, aspect_ratio = "16:9"}) {
  if (!Object.hasOwn(rates, model)) throw new Error("Unknown video model");
  resolution ??= Object.keys(rates[model])[0];
  const [min, max] = seconds[model];
  if (!Object.hasOwn(rates[model], resolution) || !Number.isInteger(duration)
      || duration < min || duration > max || !prompt?.trim())
    throw new Error("Invalid video request");
  const input = {model, prompt, duration, resolution, aspect_ratio, mode: "text"};
  const job = await request("video/generations", input);
  const id = job.task_id || job.id;
  if (!id) throw new Error("Missing ID. Check account history before retrying");
  return {id, input, estimate: job.estimated_cost_usd};
}

async function poll(id, sleep = ms => new Promise(r => setTimeout(r, ms))) {
  if (!id) throw new Error("Missing task ID");
  for (let i = 0; i < 90; i++) {
    let task;
    try {
      task = await request("tasks/" + encodeURIComponent(id));
    } catch {
      return {id, state: "check_later"};
    }
    if (task.status === "completed" && task.video_url)
      return {id, state: "completed", url: task.video_url};
    if (task.status === "failed")
      return {id, state: "failed", refund: task.refund_status || "unknown"};
    if (task.status !== "in_progress") return {id, state: "check_later"};
    await sleep(task.poll_state === "transient_error" ? 30000 : 10000);
  }
  return {id, state: "check_later"};
}
```

For `check_later` (including `query_failed`, timeout or missing URL), check authentication and resume GET with the saved ID. Keep the billing state unresolved. For `failed`, ClipRelay handles refunds automatically. Show a credit only for `refunded`. For `pending_review` or unknown, retain the ID and reconcile with billing history or support. Never issue a client-side credit or automatically resubmit.

With MCP, discover the current schema, use `generate_video` once and `get_task` with `task_id`. Apply the same persistence, approval and refund rules.
