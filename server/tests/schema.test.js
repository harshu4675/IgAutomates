import { test } from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";

const { default: mongoose } = await import("mongoose");
const { default: InstagramAccount } = await import(
  "../models/InstagramAccount.js"
);
const { default: Campaign } = await import("../models/Campaign.js");
const { default: User } = await import("../models/User.js");

const oid = () => new mongoose.Types.ObjectId();

test("InstagramAccount accepts cleared (empty) tokens — disconnect regression", () => {
  const doc = new InstagramAccount({
    user: oid(),
    igUserId: "17841400000000001",
    igUsername: "creator",
    pageId: "page-1",
    accessToken: "",
    pageAccessToken: "",
    instagramUserToken: "",
  });
  // Previously accessToken/pageAccessToken were `required: true`, and
  // Mongoose treats "" as missing, so disconnect failed validation.
  assert.equal(doc.validateSync(), undefined);
});

test("Campaign persists shareTrigger and followMessage (previously dropped by strict schema)", () => {
  const doc = new Campaign({
    user: oid(),
    instagramAccount: oid(),
    name: "Share test",
    igPostId: "post-1",
    dmMessage: "Thanks for commenting, here is your resource!!",
    followMessage: "Please follow us first!",
    shareTrigger: {
      enabled: true,
      triggerOnDMShare: true,
      triggerOnStoryMention: false,
      shareMessage: "Thanks for sharing!",
    },
    rateLimits: {
      enabled: true,
      maxPerHour: 20,
      maxPerDay: 100,
      userCooldownMinutes: 60,
      skipRepeatUsers: true,
      repeatUserHours: 48,
    },
  });
  const obj = doc.toObject();
  assert.equal(obj.followMessage, "Please follow us first!");
  assert.equal(obj.shareTrigger.enabled, true);
  assert.equal(obj.shareTrigger.triggerOnStoryMention, false);
  assert.equal(obj.shareTrigger.shareMessage, "Thanks for sharing!");
  assert.equal(obj.rateLimits.userCooldownMinutes, 60);
  assert.equal(obj.rateLimits.skipRepeatUsers, true);
  assert.equal(obj.rateLimits.repeatUserHours, 48);
  assert.equal(doc.validateSync(), undefined);
});

test("User defaults: free plan and notification preferences", () => {
  const doc = new User({
    name: "Ada",
    email: "ada@example.com",
    password: "password123",
  });
  const obj = doc.toObject();
  assert.equal(obj.plan, "free");
  assert.equal(obj.notificationPreferences.emailNotifications, true);
  assert.equal(obj.notificationPreferences.dmFailureAlerts, true);
  assert.equal(obj.notificationPreferences.weeklySummary, false);
});
