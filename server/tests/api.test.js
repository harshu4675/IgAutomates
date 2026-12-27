import { test, before, after } from "node:test";
import assert from "node:assert/strict";

// Must be set before importing the app / env config.
process.env.NODE_ENV = "test";
process.env.PORT = "0";
process.env.JWT_SECRET = "test-jwt-secret";
process.env.JWT_EXPIRE = "7d";
process.env.IG_VERIFY_TOKEN = "test-verify-token";
process.env.CLIENT_URL = "http://localhost:3000";

const { default: app } = await import("../server.js");
const { default: User } = await import("../models/User.js");
const { default: InstagramAccount } = await import(
  "../models/InstagramAccount.js"
);
const { default: Campaign } = await import("../models/Campaign.js");
const { default: Analytics } = await import("../models/Analytics.js");
const { default: DMHistory } = await import("../models/DMHistory.js");
const { installFakeModels, makeUserDoc } = await import(
  "./helpers/fakeDb.js"
);

const { stores, calls } = installFakeModels({
  User,
  InstagramAccount,
  Campaign,
  Analytics,
  DMHistory,
});

let server;
let base;
let authToken;
let meUser;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

async function req(method, path, { token, body, headers = {} } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, json, headers: res.headers };
}

test("health endpoint reports ok without a database", async () => {
  const { status, json } = await req("GET", "/api/health");
  assert.equal(status, 200);
  assert.equal(json.success, true);
});

test("unknown API route returns JSON 404", async () => {
  const { status, json } = await req("GET", "/api/does-not-exist");
  assert.equal(status, 404);
  assert.equal(json.success, false);
});

test("webhook verification accepts the configured token and rejects others", async () => {
  const ok = await req(
    "GET",
    "/api/webhook?hub.mode=subscribe&hub.verify_token=test-verify-token&hub.challenge=challenge42",
  );
  assert.equal(ok.status, 200);
  assert.equal(ok.json, "challenge42");

  const bad = await req(
    "GET",
    "/api/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=challenge42",
  );
  assert.equal(bad.status, 403);
});

test("register validation reports every missing field (not just the first)", async () => {
  const { status, json } = await req("POST", "/api/auth/register", {
    body: {},
  });
  assert.equal(status, 400);
  assert.equal(json.success, false);
  const fields = (json.errors || []).map((e) => e.field);
  assert.ok(fields.includes("name"), `expected name error, got ${fields}`);
  assert.ok(fields.includes("email"), `expected email error, got ${fields}`);
  assert.ok(
    fields.includes("password"),
    `expected password error, got ${fields}`,
  );
});

test("register, duplicate guard, login and /me flow", async () => {
  const created = await req("POST", "/api/auth/register", {
    body: {
      name: "Ada Lovelace",
      email: "ada@example.com",
      password: "password123",
    },
  });
  assert.equal(created.status, 201, JSON.stringify(created.json));
  assert.ok(created.json.data.token);
  meUser = stores.users.find((u) => u.email === "ada@example.com");
  assert.ok(meUser);

  const dup = await req("POST", "/api/auth/register", {
    body: {
      name: "Ada Again",
      email: "ada@example.com",
      password: "password123",
    },
  });
  assert.equal(dup.status, 400);

  const wrongPw = await req("POST", "/api/auth/login", {
    body: { email: "ada@example.com", password: "wrongpassword" },
  });
  assert.equal(wrongPw.status, 401);

  const login = await req("POST", "/api/auth/login", {
    body: { email: "ada@example.com", password: "password123" },
  });
  assert.equal(login.status, 200, JSON.stringify(login.json));
  authToken = login.json.data.token;

  const me = await req("GET", "/api/auth/me", { token: authToken });
  assert.equal(me.status, 200);
  assert.equal(me.json.data.user.email, "ada@example.com");
  assert.equal(me.json.data.user.plan, "free");
  assert.equal(me.json.data.user.notificationPreferences.emailNotifications, true);
  // No password/token leakage in the safe user object.
  assert.equal(me.json.data.user.password, undefined);

  const unauthenticated = await req("GET", "/api/auth/me");
  assert.equal(unauthenticated.status, 401);
});

test("profile update persists name + notification preferences and guards duplicate emails", async () => {
  const res = await req("PUT", "/api/auth/profile", {
    token: authToken,
    body: {
      name: "Ada L.",
      notificationPreferences: { weeklySummary: true, dmFailureAlerts: false },
    },
  });
  assert.equal(res.status, 200, JSON.stringify(res.json));
  assert.equal(meUser.name, "Ada L.");
  assert.equal(meUser.notificationPreferences.weeklySummary, true);
  assert.equal(meUser.notificationPreferences.dmFailureAlerts, false);
  // Untouched preference keeps its previous value.
  assert.equal(meUser.notificationPreferences.emailNotifications, true);

  stores.users.push(
    makeUserDoc({ email: "taken@example.com", password: "password123" }),
  );
  const dup = await req("PUT", "/api/auth/profile", {
    token: authToken,
    body: { email: "taken@example.com" },
  });
  assert.equal(dup.status, 400);
});

test("change password validates input and rotates credentials", async () => {
  const short = await req("PUT", "/api/auth/password", {
    token: authToken,
    body: { currentPassword: "password123", newPassword: "short" },
  });
  assert.equal(short.status, 400);

  const wrongCurrent = await req("PUT", "/api/auth/password", {
    token: authToken,
    body: { currentPassword: "nope-nope", newPassword: "newpassword456" },
  });
  assert.equal(wrongCurrent.status, 400);

  const ok = await req("PUT", "/api/auth/password", {
    token: authToken,
    body: { currentPassword: "password123", newPassword: "newpassword456" },
  });
  assert.equal(ok.status, 200, JSON.stringify(ok.json));
  assert.ok(ok.json.data.token);
  authToken = ok.json.data.token;

  const relogin = await req("POST", "/api/auth/login", {
    body: { email: "ada@example.com", password: "newpassword456" },
  });
  assert.equal(relogin.status, 200);
});

test("seeded accounts/campaigns: list endpoints work and require auth", async () => {
  const account = {
    _id: "ig-account-1",
    user: meUser._id,
    igUserId: "17841400000000001",
    igUsername: "ada.creator",
    igName: "Ada Creator",
    profilePicture: "",
    followersCount: 1200,
    mediaCount: 42,
    isConnected: true,
    pageId: "page-1",
  };
  stores.accounts.push(account);
  meUser.instagramAccounts = ["ig-account-1"];

  stores.campaigns.push({
    _id: "camp-1",
    user: meUser._id,
    instagramAccount: "ig-account-1",
    name: "Launch DM",
    igPostId: "post-1",
    keywords: ["launch"],
    keyword: "launch",
    matchType: "contains",
    dmMessage: "Thanks for commenting! Here is your launch resource link.",
    isActive: true,
    stats: { dmsSent: 3, keywordMatches: 5, dmsFailed: 0 },
    createdAt: new Date().toISOString(),
    save: async function () {
      return this;
    },
  });

  const noAuth = await req("GET", "/api/instagram/accounts");
  assert.equal(noAuth.status, 401);

  const accounts = await req("GET", "/api/instagram/accounts", {
    token: authToken,
  });
  assert.equal(accounts.status, 200);
  assert.equal(accounts.json.data.length, 1);
  assert.equal(accounts.json.data[0].igUsername, "ada.creator");

  const campaigns = await req("GET", "/api/campaigns", { token: authToken });
  assert.equal(campaigns.status, 200, JSON.stringify(campaigns.json));
  assert.ok(Array.isArray(campaigns.json.data));
  assert.equal(campaigns.json.data[0].verifiedFollowersCount, 0);
});

test("disconnecting an Instagram account cascades to campaigns, analytics and the user link", async () => {
  stores.campaigns.push({
    _id: "camp-2",
    user: meUser._id,
    instagramAccount: "ig-account-1",
    name: "Second DM",
    igPostId: "post-2",
    keywords: ["second"],
    keyword: "second",
    matchType: "contains",
    dmMessage: "Second campaign message that is long enough.",
    isActive: true,
    stats: {},
    createdAt: new Date().toISOString(),
    save: async function () {
      return this;
    },
  });
  stores.analytics.push(
    { _id: "evt-1", campaign: "camp-1", user: meUser._id, event: "dm_sent" },
    { _id: "evt-2", campaign: "camp-2", user: meUser._id, event: "dm_sent" },
  );

  const res = await req("DELETE", "/api/instagram/accounts/ig-account-1", {
    token: authToken,
  });
  assert.equal(res.status, 200, JSON.stringify(res.json));
  assert.equal(res.json.data.deletedCampaigns, 2);

  // Account, its campaigns and their analytics are gone.
  assert.equal(stores.accounts.length, 0);
  assert.equal(stores.campaigns.length, 0);
  assert.equal(stores.analytics.length, 0);
  assert.ok(calls.analyticsDeleteMany.length >= 1);
  assert.ok(calls.campaignDeleteMany.length >= 1);
  // User link pulled.
  assert.ok(calls.userUpdateOne.length >= 1);
  assert.deepEqual(meUser.instagramAccounts, []);
});

test("disconnecting a missing account returns 404", async () => {
  const res = await req("DELETE", "/api/instagram/accounts/nope", {
    token: authToken,
  });
  assert.equal(res.status, 404);
});

test("campaign create requires a connected account and persists normalized automation fields", async () => {
  stores.accounts.push({
    _id: "665f1a2b3c4d5e6f7a8b9c01",
    user: meUser._id,
    igUserId: "17841400000000002",
    igUsername: "ada.creator2",
    isConnected: true,
  });

  const missingAccount = await req("POST", "/api/campaigns", {
    token: authToken,
    body: {
      instagramAccount: "665f1a2b3c4d5e6f7a8b9c02",
      name: "Nope",
      igPostId: "post-x",
      keywords: ["hi"],
      dmMessage: "This message is definitely long enough to send.",
    },
  });
  assert.equal(missingAccount.status, 404);

  const before = calls.campaignCreate.length;
  const created = await req("POST", "/api/campaigns", {
    token: authToken,
    body: {
      instagramAccount: "665f1a2b3c4d5e6f7a8b9c01",
      name: "Share Launch",
      igPostId: "post-9",
      igPostType: "VIDEO",
      keywords: ["Launch", " GUIDE "],
      matchType: "contains",
      dmMessage: "Thanks for commenting! Here is your guide link below.",
      shareTrigger: {
        enabled: true,
        triggerOnDMShare: true,
        triggerOnStoryMention: false,
        shareMessage: "Thanks for sharing! Here is your bonus:",
      },
      followFlow: {
        enabled: true,
        profileUrl: "https://instagram.com/ada.creator2",
      },
    },
  });
  assert.equal(created.status, 201, JSON.stringify(created.json));
  const payload = calls.campaignCreate[before];
  assert.deepEqual(payload.keywords, ["launch", "guide"]);
  assert.equal(payload.keyword, "launch");
  assert.equal(payload.shareTrigger.enabled, true);
  assert.equal(payload.shareTrigger.triggerOnStoryMention, false);
  assert.equal(
    payload.followFlow.profileUrl,
    "https://instagram.com/ada.creator2",
  );

  const duplicateKeyword = await req("POST", "/api/campaigns", {
    token: authToken,
    body: {
      instagramAccount: "665f1a2b3c4d5e6f7a8b9c01",
      name: "Dup",
      igPostId: "post-9",
      keywords: ["launch"],
      dmMessage: "This message is definitely long enough to send.",
    },
  });
  assert.equal(duplicateKeyword.status, 400);
});

test("campaign toggle flips isActive; delete removes the campaign and its analytics", async () => {
  const campaign = stores.campaigns.find((c) => c.igPostId === "post-9");
  assert.ok(campaign);
  campaign.isActive = false;

  const toggled = await req("PATCH", `/api/campaigns/${campaign._id}/toggle`, {
    token: authToken,
  });
  assert.equal(toggled.status, 200, JSON.stringify(toggled.json));
  assert.equal(toggled.json.data.isActive, true);

  const analyticsBefore = calls.analyticsDeleteMany.length;
  const deleted = await req("DELETE", `/api/campaigns/${campaign._id}`, {
    token: authToken,
  });
  assert.equal(deleted.status, 200);
  assert.equal(
    stores.campaigns.some((c) => c._id === campaign._id),
    false,
  );
  assert.ok(calls.analyticsDeleteMany.length > analyticsBefore);
});

test("CORS allows the preview origin", async () => {
  const res = await fetch(`${base}/api/campaigns`, {
    method: "OPTIONS",
    headers: {
      Origin: "https://3000-test-sandbox.e2b.app",
      "Access-Control-Request-Method": "GET",
      "Access-Control-Request-Headers": "authorization,content-type",
    },
  });
  assert.equal(
    res.headers.get("access-control-allow-origin"),
    "https://3000-test-sandbox.e2b.app",
  );
});

test("deleting your own account cascades and invalidates the session", async () => {
  const res = await req("DELETE", "/api/auth/me", { token: authToken });
  assert.equal(res.status, 200, JSON.stringify(res.json));
  assert.equal(
    stores.users.some((u) => u._id === meUser._id),
    false,
  );
  assert.equal(stores.accounts.length, 0);

  const meAfter = await req("GET", "/api/auth/me", { token: authToken });
  assert.equal(meAfter.status, 401);
});
