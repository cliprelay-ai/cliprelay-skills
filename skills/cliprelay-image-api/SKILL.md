---
name: cliprelay-image-api
description: "Build ClipRelay image generation and editing. Use for Seedream 5.5 and Nano Banana Pro product imagery, reference edits and 2K or 4K restoration in ClipRelay projects."
---

# ClipRelay Image API

Use `POST /v1/images/generations` for a new image or a prompt-directed edit. Read the synchronous `data` array. For restoration use `POST /v1/cliprelay-tools/upscale` with a reference and target resolution. The server selects the restoration model.

1. Establish usage rights and what must stay unchanged. For a product edit specify the packaging, label, silhouette and lighting. Example prompt: "Preserve the bottle shape, cap and label. Replace the background with a warm studio backdrop and a soft contact shadow."
2. Choose Seedream for 1K/2K or Nano Banana Pro for 1K/2K/4K. For edits pass an authorized, reachable HTTPS image and match its aspect ratio. Validate input URLs against trusted asset hosts in your application.
3. Check [live prices](https://cliprelayai.com/pricing). The example lists base USD per output image on 2026-12-07. Seedream adds $0.004 per reference for a single output. Restoration is separately billed. Get approval before any additional paid operation.
4. Review the output for altered labels, shapes or invented claims before commercial use. Keep originals. Restoration can change details.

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
  "seedream-5.5": {
    "1k": 0.009,
    "2k": 0.017
  },
  "nano-banana-pro": {
    "1k": 0.026,
    "2k": 0.03,
    "4k": 0.034
  }
};

function reference(url) {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.username || parsed.password)
    throw new Error("Invalid reference URL");
  return [url];
}

function result(response) {
  const item = response.data?.[0];
  if (item?.url) return {url: item.url};
  if (item?.b64_json) return {bytes: Buffer.from(item.b64_json, "base64")};
  throw new Error("Missing image. Check account history before retrying");
}

async function generate({model, prompt, resolution = "2k", aspect_ratio = "1:1", source}) {
  if (!Object.hasOwn(rates, model) || !Object.hasOwn(rates[model], resolution)
      || !prompt?.trim()) throw new Error("Invalid image request");
  return result(await request("images/generations", {
    model, prompt, resolution, aspect_ratio, n: 1,
    ...(source === undefined ? {} : {image_urls: reference(source)})
  }));
}

async function restore(source, resolution, aspect_ratio) {
  if (!["2k", "4k"].includes(resolution) || !aspect_ratio)
    throw new Error("Choose 2k or 4k and the source aspect ratio");
  return result(await request("cliprelay-tools/upscale", {
    image_urls: reference(source), resolution, aspect_ratio, n: 1
  }));
}
```

For a 4K creative edit call `generate({model: "nano-banana-pro", prompt, source, resolution: "4k", aspect_ratio: "1:1"})` for square input. To restore a square photo call `restore(source, "2k", "1:1")` instead. With MCP discover `generate_image` and use its published fields for generation or reference edits. Use REST for restoration if no equivalent tool is listed.
