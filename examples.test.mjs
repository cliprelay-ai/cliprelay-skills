import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

function fixture(kind, replies, env = {CLIPRELAY_API_KEY: "mock"}) {
  const calls = [];
  const doc = readFileSync(new URL("./skills/cliprelay-" + kind + "-api/SKILL.md", import.meta.url), "utf8");
  const code = doc.split("```js")[1].split("```")[0];
  const ctx = {process:{env}, URL, Buffer, AbortSignal, calls, fetch: async (url, options) => {
    calls.push({url, ...options, body: options.body && JSON.parse(options.body)});
    const reply = replies.shift();
    if (!reply) throw new Error("offline");
    return {ok:true, json: async () => reply};
  }};
  runInNewContext(code, ctx);
  return ctx;
}
const prompt = "A ceramic cup on a table";
const source = "https://example.org/cup.png";
for (const [model, tier] of Object.entries({"wan-3.0":"480p","seedance-2.5":"480p","kling-4.0":"720p"})) {
  test(model + " preview, poll and separate final", async () => {
    const api = fixture("video", [{task_id:"a/b"}, {status:"in_progress",poll_state:"transient_error"},
      {status:"completed",video_url:source}, {id:"final"}]);
    const job = await api.submit({model,prompt});
    assert.equal(api.calls[0].url,"https://cliprelayai.com/v1/video/generations");
    assert.equal(api.calls[0].body.resolution,tier);
    assert.equal((await api.poll(job.id, ms => assert.equal(ms,30000))).url,source);
    assert.equal(api.calls[1].url,"https://cliprelayai.com/v1/tasks/a%2Fb");
    assert.equal(api.calls[1].headers.Authorization,"Bearer mock");
    assert.equal((await api.submit({...job.input,resolution:"1080p"})).id,"final");
    assert.equal(api.calls[3].body.resolution,"1080p");
  });
}
test("refund and query states never trigger another POST", async () => {
  const api = fixture("video", [{status:"failed",refund_status:"refunded"},
    {status:"failed",refund_status:"pending_review"}, {status:"query_failed"}]);
  for (const refund of ["refunded","pending_review"]) assert.equal((await api.poll("a")).refund,refund);
  for (let i=0;i<2;i++) assert.equal((await api.poll("a")).state,"check_later");
  assert(api.calls.every(c => c.method === "GET"));
});
test("image generation, reference edit and restoration", async () => {
  const response = {data:[{url:source}]};
  const api = fixture("image",[response,response,{data:[{b64_json:"YQ=="}]}]);
  assert.equal((await api.generate({model:"seedream-5.5",prompt})).url,source);
  assert.equal(api.calls[0].url,"https://cliprelayai.com/v1/images/generations");
  await api.generate({model:"nano-banana-pro",prompt,source,resolution:"4k"});
  assert.deepEqual(api.calls[1].body.image_urls,[source]);
  assert.equal((await api.restore(source,"2k","1:1")).bytes.toString(),"a");
  assert.equal(api.calls[2].url,"https://cliprelayai.com/v1/cliprelay-tools/upscale");
});
test("unsupported tiers and missing key fail before submission", async () => {
  const v = fixture("video",[]);
  const i = fixture("image",[],{});
  await assert.rejects(v.submit({model:"kling-4.0",prompt,resolution:"480p"}), /Invalid/);
  await assert.rejects(i.generate({model:"seedream-5.5",prompt,resolution:"4k"}), /Invalid/);
  await assert.rejects(i.restore(source,"4k","1:1"), /Missing/);
  assert.equal(i.calls.length + v.calls.length,0);
});
