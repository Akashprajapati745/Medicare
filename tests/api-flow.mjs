/*
 * End-to-end API flow test.  Run against a RUNNING server:
 *
 *     npm run server            (terminal 1)
 *     node tests/api-flow.mjs   (terminal 2)
 *
 * It exercises the real HTTP API (sessions, passport, middleware, controllers,
 * Mongoose, MongoDB). Cloudinary-dependent steps (the actual image upload) are
 * not performed; prescriptions are inserted directly with the project's own
 * models so everything AFTER the upload can be tested.
 *
 * It creates and then deletes its own test accounts (emails @flow.test).
 * Reads .env (read-only) for ADMIN_USERNAME / ADMIN_PASSWORD / ATLASDB_URL.
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("dotenv").config({ quiet: true });

const mongoose = require("mongoose");
const MedicalShop = require("../models/medicalShop");
const User = require("../models/user");
const Prescription = require("../models/prescription");
const PrescriptionResponse = require("../models/prescriptionResponse");

const BASE = process.env.API_BASE || "http://localhost:8080/api";
const run = Date.now().toString().slice(-7);

// ---- tiny HTTP client with a cookie jar (one per "browser") ----
function client() {
  let cookie = "";
  const call = async (method, path, body, isForm) => {
    const headers = { cookie };
    let payload;
    if (body && !isForm) { headers["content-type"] = "application/json"; payload = JSON.stringify(body); }
    if (isForm) payload = body;
    const res = await fetch(BASE + path, { method, headers, body: payload });
    const set = res.headers.getSetCookie?.() || [];
    if (set.length) cookie = set.map((c) => c.split(";")[0]).join("; ");
    let data = null; try { data = await res.json(); } catch {}
    return { status: res.status, data };
  };
  return { get: (p) => call("GET", p), post: (p, b) => call("POST", p, b), form: (p, f) => call("POST", p, f, true) };
}

let passed = 0;
const ok = (name) => { passed++; console.log("  ✓", name); };
const section = (t) => console.log("\n" + t);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const shopBody = (n, over = {}) => ({
  medicalShop: {
    shopName: `Flow Test Pharmacy ${n}`, ownerName: "Flow Owner", phone: "9876543210",
    email: `shop${n}@flow.test`, address: "12 Test Street, Test Nagar", city: "Flowcity",
    licenseNumber: `FLOW-${n}`, password: "secret123", ...over
  }
});

async function main() {
  await mongoose.connect(process.env.ATLASDB_URL);
  const created = { shops: [], users: [] };

  try {
    // ------------------------------------------------------------------
    section("Public medicine API");
    const anon = client();
    let r = await anon.get("/auth/me");
    assert.equal(r.status, 200); assert.equal(r.data.user, null); assert.equal(r.data.shop, null); assert.equal(r.data.isAdmin, false);
    ok("GET /auth/me while logged out");

    r = await anon.get("/medicines/suggestions?q=aug");
    assert.ok(Array.isArray(r.data) && r.data.length > 0 && r.data.length <= 8);
    const names = r.data.map((m) => m.name.toLowerCase().replace(/\s+/g, " "));
    assert.equal(new Set(names).size, names.length);
    ok("suggestions: max 8, de-duplicated");

    r = await anon.get("/medicines/suggestions?q=");
    assert.deepEqual(r.data, []); ok("suggestions: empty query -> []");

    r = await anon.get("/medicines/search?q=" + encodeURIComponent(r.data?.[0]?.name || "Augmentin 625 Duo Tablet"));
    r = await anon.get("/medicines/search?q=" + encodeURIComponent("Augmentin 625 Duo Tablet"));
    assert.ok(r.data.original && r.data.alternatives.length === 0);
    ok("search type=original: exact match, no alternatives");

    r = await anon.get("/medicines/search?q=" + encodeURIComponent("augmentin 625 duo tablet") + "&type=alternative");
    assert.equal(r.data.original, null); assert.ok(r.data.alternatives.length > 0);
    const prices = r.data.alternatives.map((a) => a.price);
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
    assert.ok(r.data.alternatives.every((a) => a.is_discontinued !== "TRUE"));
    ok("search type=alternative: same composition, cheapest first, no discontinued");

    r = await anon.get("/medicines/search?q=augmentin");
    assert.equal(r.data.original, null); assert.ok(r.data.medicines.length > 1 && r.data.medicines.length <= 15);
    ok("search: partial name returns list of matches (<=15)");

    r = await anon.get("/medicines/search?q=zzqxnotamedicine");
    assert.equal(r.data.medicines.length, 0); assert.equal(r.data.original, null); ok("search: no results");

    r = await anon.get("/medicines/search?q=" + encodeURIComponent("(((["));
    assert.equal(r.status, 200); ok("search: regex special characters are escaped");

    r = await anon.get("/medicines/" + encodeURIComponent("Augmentin 625 Duo Tablet") + "?type=alternative");
    assert.equal(r.status, 200); assert.equal(r.data.type, "alternative"); assert.ok(r.data.original.medicine_desc);
    ok("medicine details (case-insensitive exact lookup)");

    r = await anon.get("/medicines/does-not-exist-123");
    assert.equal(r.status, 404); ok("medicine details: 404 when unknown");

    r = await anon.get("/location/nearby");
    assert.equal(r.status, 400); ok("nearby: 400 without coordinates");

    // ------------------------------------------------------------------
    section("User signup / login / logout");
    const u1 = client();
    r = await u1.post("/user/signup", { user: { username: `ann${run}`, email: "bad-email", password: "secret123" } });
    assert.equal(r.status, 400); assert.match(r.data.message, /valid email/i); ok("signup: invalid email rejected");

    r = await u1.post("/user/signup", { user: { username: `ann${run}`, email: `Ann${run}@Flow.Test`, password: "secret123" } });
    assert.equal(r.status, 201); created.users.push(`ann${run}@flow.test`); ok("signup: success (email normalised)");

    r = await u1.post("/user/signup", { user: { username: `ann2${run}`, email: `ann${run}@flow.test`, password: "secret123" } });
    assert.equal(r.status, 409); assert.match(r.data.message, /already exists/i); ok("signup: duplicate email -> 409");

    r = await u1.post("/user/signup", { user: { username: `ann${run}`, email: `other${run}@flow.test`, password: "secret123" } });
    assert.equal(r.status, 400); assert.match(r.data.message, /already registered/i); ok("signup: duplicate username -> friendly 400");

    r = await u1.post("/user/login", { username: `ann${run}`, password: "wrong" });
    assert.equal(r.status, 401); ok("login: wrong password -> 401 with message: " + r.data.message);

    r = await u1.get("/user/dashboard");
    assert.equal(r.status, 401); assert.equal(r.data.code, "AUTH_REQUIRED"); ok("dashboard: blocked when logged out");

    r = await u1.post("/user/login", { username: `ann${run}`, password: "secret123" });
    assert.equal(r.status, 200); assert.equal(r.data.redirect, "/medicare/user/dashboard"); ok("login: success");

    r = await u1.get("/auth/me");
    assert.equal(r.data.user.username, `ann${run}`); assert.ok(!("hash" in r.data.user) && !("salt" in r.data.user));
    ok("auth/me: returns user, never hash/salt");

    r = await u1.get("/user/dashboard");
    assert.equal(r.status, 200); assert.deepEqual(r.data.responses, []); ok("dashboard: loads");

    r = await u1.get("/medical-shop/dashboard");
    assert.equal(r.status, 403); assert.equal(r.data.code, "WRONG_ROLE"); ok("role check: user cannot open shop dashboard");

    r = await u1.post("/user/prescription/upload", new FormData());
    assert.equal(r.status, 400); assert.match(r.data.message, /upload a prescription image/i); ok("upload: missing image -> 400");

    const bad = new FormData(); bad.append("city", "Flowcity");
    bad.append("prescription", new Blob(["hello"], { type: "text/plain" }), "x.txt");
    r = await u1.form("/user/prescription/upload", bad);
    assert.equal(r.status, 400); assert.match(r.data.message, /JPG, JPEG and PNG/); ok("upload: non-image rejected (type filter)");

    r = await u1.get("/user/prescriptions/not-an-id");
    assert.equal(r.status, 404); assert.ok(!/Cast|ObjectId/.test(r.data.message)); ok("bad ObjectId -> clean 404 (no internals leaked)");

    // ------------------------------------------------------------------
    section("Medical shop registration + validation");
    const s1 = client();
    r = await s1.post("/medical-shop/register", shopBody(run, { phone: "123" }));
    assert.equal(r.status, 400); assert.match(r.data.message, /10 digits/); ok("register: Joi validation (phone)");

    r = await s1.post("/medical-shop/register", shopBody(run, { shopName: "ab", city: "X1" }));
    assert.equal(r.status, 400); assert.match(r.data.message, /,/); ok("register: multiple Joi errors joined with ', '");

    r = await s1.post("/medical-shop/register", shopBody(run));
    assert.equal(r.status, 201); assert.equal(r.data.redirect, "/medicare/medical-shop/dashboard");
    created.shops.push(`shop${run}@flow.test`); ok("register: success, auto-logged-in");

    r = await client().post("/medical-shop/register", shopBody(run, { licenseNumber: `FLOW-X${run}` }));
    assert.equal(r.status, 409); assert.match(r.data.message, /already registered/); ok("register: duplicate email -> 409");
    r = await client().post("/medical-shop/register", shopBody(run + "9", { licenseNumber: `FLOW-${run}` }));
    assert.equal(r.status, 409); assert.match(r.data.message, /License/); ok("register: duplicate license -> 409");

    r = await s1.get("/medical-shop/dashboard");
    assert.equal(r.status, 200); assert.equal(r.data.isPending, true);
    assert.ok(!("hash" in r.data.shop) && !("salt" in r.data.shop));
    ok("shop dashboard: pending, hash/salt not exposed");

    r = await s1.get("/medical-shop/prescriptions");
    assert.equal(r.status, 403); assert.equal(r.data.code, "SHOP_PENDING"); ok("feature gate: pending shop blocked");

    r = await s1.get("/medical-shop/verification-status");
    assert.equal(r.data.status, "pending"); ok("verification-status: pending");

    // ------------------------------------------------------------------
    section("Admin verification");
    const adm = client();
    r = await adm.post("/admin/login", { username: "nope", password: "nope" });
    assert.equal(r.status, 401); ok("admin login: wrong credentials -> 401");
    r = await adm.get("/admin/dashboard");
    assert.equal(r.status, 401); ok("admin dashboard: blocked without session");
    r = await adm.post("/admin/login", { username: process.env.ADMIN_USERNAME, password: process.env.ADMIN_PASSWORD });
    assert.equal(r.status, 200); ok("admin login: success (.env credentials, server-side check)");

    r = await adm.get("/admin/dashboard");
    const pending = r.data.pendingShops.find((s) => s.email === `shop${run}@flow.test`);
    assert.ok(pending); assert.ok(!("hash" in pending) && !("salt" in pending));
    assert.ok(pending.createAt, "registration date is stored in `createAt`"); ok("admin dashboard: pending shop listed, no hash/salt");

    r = await adm.post("/admin/login", { username: process.env.ADMIN_USERNAME, password: process.env.ADMIN_PASSWORD });
    assert.equal(r.status, 409); ok("admin login: already-logged-in redirect");

    r = await adm.post(`/admin/shops/${pending._id}/approve`);
    assert.equal(r.status, 200); assert.match(r.data.message, /approved/); ok("admin: approve shop");

    r = await s1.get("/medical-shop/prescriptions");
    assert.equal(r.status, 403); assert.equal(r.data.code, "SHOP_WAITING"); ok("feature gate: 10-second waiting period enforced");
    r = await s1.get("/medical-shop/verification-status");
    assert.equal(r.data.status, "approved"); assert.ok(r.data.featuresAvailableAt); ok("verification-status: approved + featuresAvailableAt");
    console.log("    …waiting 11s for features to unlock");
    await sleep(11000);
    r = await s1.get("/medical-shop/prescriptions");
    assert.equal(r.status, 200); ok("feature gate: unlocked after 10s");

    // ------------------------------------------------------------------
    section("Prescription → shop response → user view (data inserted via models)");
    const userDoc = await User.findOne({ email: `ann${run}@flow.test` });
    const shopDoc = await MedicalShop.findOne({ email: `shop${run}@flow.test` });
    const presc = await Prescription.create({
      user: userDoc._id, prescriptionImage: "https://example.test/rx.png",
      location: { city: "Flowcity" }, medicalShops: [shopDoc._id]
    });

    r = await s1.get("/medical-shop/prescriptions");
    assert.equal(r.data.prescriptions.length, 1); assert.equal(r.data.prescriptions[0].hasResponded, false);
    assert.equal(r.data.prescriptions[0].user.username, `ann${run}`); ok("shop sees the request (hasResponded=false)");

    r = await s1.get("/medical-shop/dashboard");
    assert.equal(r.data.pendingPrescriptions.length, 1); ok("shop dashboard: 1 pending request");

    r = await s1.post(`/medical-shop/prescriptions/${presc._id}/respond`, { medicines: [{ name: "  ", available: "true" }] });
    assert.equal(r.status, 400); ok("respond: needs at least one medicine");

    r = await s1.post(`/medical-shop/prescriptions/${presc._id}/respond`, {
      medicines: [{ name: " Dolo 650 ", available: "true" }, { name: "Augmentin", available: "false" }], note: " call first "
    });
    assert.equal(r.status, 201); ok("respond: submitted");

    r = await s1.post(`/medical-shop/prescriptions/${presc._id}/respond`, { medicines: [{ name: "x", available: "true" }] });
    assert.equal(r.status, 409); ok("respond: second response blocked");

    r = await s1.get(`/medical-shop/prescriptions/${presc._id}`);
    assert.equal(r.data.existingResponse.medicines[0].name, "Dolo 650");
    assert.equal(r.data.existingResponse.medicines[0].available, true);
    assert.equal(r.data.existingResponse.medicines[1].available, false);
    assert.equal(r.data.existingResponse.note, "call first"); ok("response stored (trimmed, booleans correct)");

    r = await s1.get("/medical-shop/responses");
    assert.equal(r.data.responses.length, 1); assert.equal(r.data.responses[0].prescription.user.username, `ann${run}`); ok("shop response history");

    r = await u1.get("/user/prescriptions");
    const p0 = r.data.prescriptions[0];
    assert.equal(p0.totalShops, 1); assert.equal(p0.responseCount, 1); assert.equal(p0.respondedShopIds.length, 1);
    ok("user prescriptions: totalShops / responseCount");

    r = await u1.get(`/user/prescriptions/${presc._id}`);
    assert.equal(r.data.responses.length, 1); assert.equal(r.data.responses[0].medicalShop.shopName, `Flow Test Pharmacy ${run}`);
    assert.ok(!("hash" in r.data.responses[0].medicalShop)); ok("user prescription details with shop responses");

    r = await u1.get("/user/dashboard");
    assert.equal(r.data.responses.length, 1); ok("user dashboard lists responses");

    // another user cannot see it
    const u2 = client();
    await u2.post("/user/signup", { user: { username: `bob${run}`, email: `bob${run}@flow.test`, password: "secret123" } });
    created.users.push(`bob${run}@flow.test`);
    await u2.post("/user/login", { username: `bob${run}`, password: "secret123" });
    r = await u2.get(`/user/prescriptions/${presc._id}`);
    assert.equal(r.status, 404); ok("authorization: other users cannot read a prescription");
    r = await u2.post(`/user/prescriptions/${presc._id}/delete`);
    assert.equal(r.status, 404); ok("authorization: other users cannot delete a prescription");

    // ------------------------------------------------------------------
    section("Reporting & automatic suspension (5 reports)");
    const target = await Prescription.create({
      user: (await User.findOne({ email: `bob${run}@flow.test` }))._id, prescriptionImage: "https://example.test/rx2.png",
      location: { city: "Flowcity" }, medicalShops: []
    });
    const reporters = [s1];
    for (let i = 1; i < 5; i++) {
      const email = `rep${i}${run}@flow.test`;
      const shop = new MedicalShop({ shopName: `Reporter Pharmacy ${i}`, ownerName: "Rep Owner", phone: "9876543210", email, address: "1 Reporter Road Town", city: "Flowcity", licenseNumber: `REP${i}-${run}`, status: "approved", featuresAvailableAt: null });
      await MedicalShop.register(shop, "secret123");
      created.shops.push(email);
      const c = client();
      r = await c.post("/medical-shop/login", { username: email, password: "secret123" });
      assert.equal(r.status, 200);
      reporters.push(c);
    }
    for (let i = 0; i < 5; i++) {
      r = await reporters[i].post(`/medical-shop/prescriptions/${target._id}/report-user`);
      assert.equal(r.status, 200);
      if (i < 4) { assert.equal(r.data.suspended, false); assert.match(r.data.message, new RegExp(`${i + 1}/5`)); }
      else { assert.equal(r.data.suspended, true); }
      if (i === 0) {
        const again = await reporters[0].post(`/medical-shop/prescriptions/${target._id}/report-user`);
        assert.equal(again.status, 409); ok("report: same shop cannot report twice");
      }
    }
    ok("report: counts 1/5 … 4/5, 5th report suspends the user");

    r = await u2.get("/user/dashboard");
    assert.equal(r.status, 403); assert.equal(r.data.code, "SUSPENDED"); ok("suspended user is blocked from normal pages");
    r = await u2.get("/user/suspended");
    assert.equal(r.status, 200); ok("suspended user can open the suspended page");
    r = await u2.post("/user/complete-suspension");
    assert.equal(r.data.redirect, "/medicare");
    assert.equal(await User.countDocuments({ email: `bob${run}@flow.test` }), 0);
    assert.equal(await Prescription.countDocuments({ _id: target._id }), 0); ok("complete-suspension: user + prescriptions deleted, logged out");
    created.users = created.users.filter((e) => !e.startsWith("bob"));

    // ------------------------------------------------------------------
    section("User deletes own prescription");
    r = await u1.post(`/user/prescriptions/${presc._id}/delete`);
    assert.equal(r.status, 200);
    assert.equal(await PrescriptionResponse.countDocuments({ prescription: presc._id }), 0); ok("delete prescription also deletes shop responses");

    // ------------------------------------------------------------------
    section("Rejection flow");
    const s2 = client();
    r = await s2.post("/medical-shop/register", shopBody(run + "r"));
    created.shops.push(`shop${run}r@flow.test`);
    r = await adm.get("/admin/dashboard");
    const toReject = r.data.pendingShops.find((s) => s.email === `shop${run}r@flow.test`);
    r = await adm.post(`/admin/shops/${toReject._id}/reject`);
    assert.equal(r.status, 200); ok("admin: reject shop");
    r = await s2.get("/medical-shop/verification-status");
    assert.equal(r.data.status, "rejected"); assert.ok(r.data.rejectedAt); ok("verification-status: rejected");
    r = await s2.get("/medical-shop/prescriptions");
    assert.equal(r.status, 403); assert.equal(r.data.code, "SHOP_REJECTED"); ok("rejected shop blocked from features");
    r = await s2.post("/medical-shop/complete-rejection");
    assert.equal(r.data.redirect, "/medicare?shopRejected=1");
    assert.equal(await MedicalShop.countDocuments({ email: `shop${run}r@flow.test` }), 0); ok("complete-rejection: shop deleted + logged out");
    r = await s2.get("/auth/me"); assert.equal(r.data.shop, null);
    created.shops = created.shops.filter((e) => !e.endsWith(`${run}r@flow.test`));

    r = await adm.get("/admin/logout");
    assert.equal(r.status, 200);
    r = await adm.get("/admin/dashboard"); assert.equal(r.status, 401); ok("admin logout");

    r = await u1.get("/user/logout");
    r = await u1.get("/user/dashboard"); assert.equal(r.status, 401); ok("user logout");

    console.log(`\nALL ${passed} CHECKS PASSED ✅`);
  } finally {
    // clean up everything this test created
    const shops = await MedicalShop.find({ email: { $regex: `${run}.*@flow\\.test$` } }).select("_id");
    await Prescription.deleteMany({ medicalShops: { $in: shops.map((s) => s._id) } });
    await PrescriptionResponse.deleteMany({ medicalShop: { $in: shops.map((s) => s._id) } });
    await MedicalShop.deleteMany({ email: { $regex: `${run}.*@flow\\.test$` } });
    await User.deleteMany({ email: { $regex: `${run}@flow\\.test$` } });
    await mongoose.disconnect();
  }
}

main().catch((e) => { console.error("\n❌ FAILED:", e.message || e); process.exit(1); });
