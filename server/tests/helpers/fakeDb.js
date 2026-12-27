import bcrypt from "bcryptjs";
import mongoose from "mongoose";

/**
 * In-memory stand-ins for the Mongoose models.
 *
 * The sandbox used for development has no MongoDB server (and none can
 * be downloaded from the allowed hosts), so HTTP tests patch the model
 * statics with these fakes. The fakes implement the query surface the
 * controllers actually use (find/findOne/create/updateOne/deleteOne/
 * deleteMany/countDocuments + chainable select/populate/sort/skip/
 * limit/lean) and record calls, which lets tests assert cascade
 * behavior (e.g. disconnect deleting campaigns/analytics). Real
 * Mongoose schema validation is covered separately in schema.test.js.
 */

export class FakeQuery {
  constructor(value) {
    this.value = value;
  }
  select() {
    return this;
  }
  populate() {
    return this;
  }
  lean() {
    return this;
  }
  sort() {
    return this;
  }
  skip() {
    return this;
  }
  limit() {
    return this;
  }
  then(onFulfilled, onRejected) {
    return Promise.resolve(this.value).then(onFulfilled, onRejected);
  }
  catch(onRejected) {
    return Promise.resolve(this.value).catch(onRejected);
  }
}

const eq = (a, b) => String(a) === String(b);

export function matches(doc, query = {}) {
  for (const [key, value] of Object.entries(query)) {
    if (key === "$or") {
      if (!value.some((q) => matches(doc, q))) return false;
      continue;
    }
    if (value && typeof value === "object" && !Array.isArray(value)) {
      if ("$in" in value) {
        const docVal = doc[key];
        const hit = Array.isArray(docVal)
          ? docVal.some((v) => value.$in.some((x) => eq(x, v)))
          : value.$in.some((x) => eq(x, docVal));
        if (!hit) return false;
        continue;
      }
      if ("$ne" in value) {
        if (eq(doc[key], value.$ne)) return false;
        continue;
      }
      if ("$gt" in value && !(doc[key] > value.$gt)) return false;
      if ("$gte" in value && !(doc[key] >= value.$gte)) return false;
      continue;
    }
    if (!eq(doc[key], value)) return false;
  }
  return true;
}

const newId = () => new mongoose.Types.ObjectId().toString();

function hashIfPlain(password) {
  if (typeof password !== "string") return password;
  return /^\$2[aby]\$/.test(password)
    ? password
    : bcrypt.hashSync(password, 4);
}

export function makeUserDoc(data = {}) {
  const doc = {
    _id: data._id || newId(),
    name: data.name || "Test User",
    email: data.email || "test@example.com",
    password: hashIfPlain(data.password || "password123"),
    role: data.role || "user",
    avatar: data.avatar || "",
    isActive: data.isActive !== false,
    lastLogin: data.lastLogin || null,
    plan: data.plan || "free",
    notificationPreferences: {
      emailNotifications: true,
      dmFailureAlerts: true,
      weeklySummary: false,
      ...(data.notificationPreferences || {}),
    },
    instagramAccounts: data.instagramAccounts || [],
    createdAt: data.createdAt || new Date().toISOString(),
    updatedAt: data.updatedAt || new Date().toISOString(),
  };
  doc.save = async () => {
    doc.password = hashIfPlain(doc.password);
    return doc;
  };
  doc.comparePassword = async (candidate) =>
    bcrypt.compare(candidate, doc.password);
  doc.toSafeObject = () => {
    const { password, save, comparePassword, toSafeObject, ...safe } = doc;
    return safe;
  };
  return doc;
}

function makeDoc(data = {}) {
  const doc = { ...data, _id: data._id || newId() };
  doc.save = async () => doc;
  return doc;
}

/**
 * Patches model statics with in-memory implementations.
 * Returns the backing stores + a call log for assertions.
 */
export function installFakeModels({ User, InstagramAccount, Campaign, Analytics, DMHistory }) {
  const stores = {
    users: [],
    accounts: [],
    campaigns: [],
    analytics: [],
    dmHistory: [],
  };
  const calls = {
    userUpdateOne: [],
    accountDeleteMany: [],
    campaignDeleteMany: [],
    analyticsDeleteMany: [],
    dmHistoryDeleteMany: [],
    campaignCreate: [],
  };

  const byId = (store, id) => store.find((d) => eq(d._id, id)) || null;

  User.findOne = (query) =>
    new FakeQuery(stores.users.find((d) => matches(d, query)) || null);
  User.findById = (id) => new FakeQuery(byId(stores.users, id));
  User.create = async (data) => {
    const doc = makeUserDoc(data);
    stores.users.push(doc);
    return doc;
  };
  User.updateOne = async (filter, update) => {
    calls.userUpdateOne.push({ filter, update });
    const doc = stores.users.find((d) => matches(d, filter));
    if (doc && update?.$pull?.instagramAccounts) {
      doc.instagramAccounts = doc.instagramAccounts.filter(
        (id) => !eq(id, update.$pull.instagramAccounts),
      );
    }
    return { acknowledged: true, modifiedCount: doc ? 1 : 0 };
  };
  User.deleteOne = async (filter) => {
    const idx = stores.users.findIndex((d) => matches(d, filter));
    if (idx >= 0) stores.users.splice(idx, 1);
    return { acknowledged: true, deletedCount: idx >= 0 ? 1 : 0 };
  };

  InstagramAccount.findOne = (query) =>
    new FakeQuery(stores.accounts.find((d) => matches(d, query)) || null);
  InstagramAccount.findById = (id) =>
    new FakeQuery(byId(stores.accounts, id));
  InstagramAccount.find = (query = {}) =>
    new FakeQuery(stores.accounts.filter((d) => matches(d, query)));
  InstagramAccount.create = async (data) => {
    const doc = makeDoc(data);
    stores.accounts.push(doc);
    return doc;
  };
  InstagramAccount.deleteOne = async (filter) => {
    const idx = stores.accounts.findIndex((d) => matches(d, filter));
    if (idx >= 0) stores.accounts.splice(idx, 1);
    return { acknowledged: true, deletedCount: idx >= 0 ? 1 : 0 };
  };
  InstagramAccount.deleteMany = async (filter) => {
    calls.accountDeleteMany.push(filter);
    const before = stores.accounts.length;
    stores.accounts = stores.accounts.filter((d) => !matches(d, filter));
    return { acknowledged: true, deletedCount: before - stores.accounts.length };
  };

  Campaign.findOne = (query) =>
    new FakeQuery(stores.campaigns.find((d) => matches(d, query)) || null);
  Campaign.findById = (id) => new FakeQuery(byId(stores.campaigns, id));
  Campaign.find = (query = {}) =>
    new FakeQuery(stores.campaigns.filter((d) => matches(d, query)));
  Campaign.countDocuments = async (query = {}) =>
    stores.campaigns.filter((d) => matches(d, query)).length;
  Campaign.create = async (data) => {
    calls.campaignCreate.push(data);
    const doc = makeDoc({
      stats: {
        totalComments: 0,
        keywordMatches: 0,
        dmsSent: 0,
        dmsFailed: 0,
        ...(data.stats || {}),
      },
      isActive: data.isActive !== undefined ? data.isActive : true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...data,
    });
    stores.campaigns.push(doc);
    return doc;
  };
  Campaign.findOneAndUpdate = async (query, updates) => {
    const doc = stores.campaigns.find((d) => matches(d, query));
    if (!doc) return null;
    Object.assign(doc, updates);
    return doc;
  };
  Campaign.findOneAndDelete = async (query) => {
    const idx = stores.campaigns.findIndex((d) => matches(d, query));
    if (idx < 0) return null;
    return stores.campaigns.splice(idx, 1)[0];
  };
  Campaign.deleteMany = async (filter) => {
    calls.campaignDeleteMany.push(filter);
    const before = stores.campaigns.length;
    stores.campaigns = stores.campaigns.filter((d) => !matches(d, filter));
    return { acknowledged: true, deletedCount: before - stores.campaigns.length };
  };

  Analytics.deleteMany = async (filter) => {
    calls.analyticsDeleteMany.push(filter);
    const before = stores.analytics.length;
    stores.analytics = stores.analytics.filter((d) => !matches(d, filter));
    return { acknowledged: true, deletedCount: before - stores.analytics.length };
  };
  Analytics.find = (query = {}) =>
    new FakeQuery(stores.analytics.filter((d) => matches(d, query)));

  DMHistory.deleteMany = async (filter) => {
    calls.dmHistoryDeleteMany.push(filter);
    const before = stores.dmHistory.length;
    stores.dmHistory = stores.dmHistory.filter((d) => !matches(d, filter));
    return { acknowledged: true, deletedCount: before - stores.dmHistory.length };
  };

  return { stores, calls, makeUserDoc, makeDoc, byId };
}
