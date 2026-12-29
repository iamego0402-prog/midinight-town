'use strict';
const {createHash} = require('node:crypto');

// Match a copy only. Never persist the normalized text or log rejected drafts.
function normalize(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\p{Cf}\p{M}]/gu, '');
}
function compact(value) {
  return normalize(value).replace(/[^\p{L}\p{N}]/gu, '');
}
function fingerprint(value) {
  // Keep distinct emoji-only replies distinct.
  return compact(value) || normalize(value).replace(/\s/gu, '');
}

const links = /https?:|www\.|[a-z0-9-]+\.(?:com|cn|net|org|top|xyz|vip|cc|info|shop|club|me|io|app|link|site|online|live|co|pro|fun|icu|ru|us|tv|tk|ly|gg)(?![a-z0-9])/iu;
const promotion = [
  /(?:加(?:我|我的)?|添加|联系我?|搜我?|私聊我?)(?:微[信訫]|威信|薇信|微芯|vx|wx|v信|qq|扣扣|企鹅号|群聊)/u,
  /(?:加我?|私聊我?)v(?:[a-z0-9]{3,}|领|咨询|详聊|有礼|$)/u,
  /(?:微信号?|vx|wx|qq|扣扣|群号|加群|进群)[a-z0-9]{5,}/u,
  /(?:扫码|扫描二维码)(?:领|加|进群|入群|关注)/u,
  /(?:加群|进群|入群|私聊|私信我?)(?:领|赚钱|返利|有奖|兼职|拿福利|免费)/u,
  /刷单(?:返利|赚钱|兼职|日结)|(?:兼职|日结)刷单|免费领(?:红包|现金|福利)|代开发票/u,
  /稳赚不赔|包赚不赔|保本高收益|(?:带你|带大家)(?:赚钱|发财|下注)/u,
  /(?:日赚|日入)(?:上百|上千|过万|[0-9]{3,})|(?:博彩|赌博|棋牌)(?:平台|网站|下注|充值)/u,
  /高价回收银行卡|出售(?:银行卡|身份证|公民信息)|(?:验证码|支付密码)(?:发给我|告诉我)/u,
  /(?:出售|售卖)(?:枪支|枪械|毒品|冰毒)|招嫖|裸聊付费|成人色情网/u
];
const harm = [
  /(?:我(?:现在|今晚|明天|一定|非|就|会|要|想|去)*|一起去|一起|给我)(?:杀死|杀了|杀|砍死|捅死|弄死|打死|炸死)(?:你|他|她|全家|所有人)/u,
  /(?:我要|我去|一起去|号召大家)(?:炸毁|炸掉|炸|血洗)(?:学校|校园|地铁站|商场)/u,
  /(?:大家一起|都去|一起去)(?:网暴|人肉搜索)/u,
  /你怎么不去死|你去死吧|你赶紧去死|你快去死|你去跳楼吧|^去死吧$/u
];

function inspect(value, personal = false) {
  const text = normalize(value);
  const tight = text.replace(/[^\p{L}\p{N}]/gu, '');
  if (!text.replace(/[\s\p{Cc}\u2800\u3164]/gu, '')) {
    return '请填写可见文字或表情';
  }
  const address = text.replace(/[\s_]/gu, '').replace(/[。｡·]|点(?=com|cn|net|org)/gu, '.');
  if (!personal && (/(?:^|\D)1[3-9]\d{9}(?!\d)/u.test(tight) || /[a-z0-9]+@[a-z0-9.-]+\.[a-z]{2,}/u.test(address))) {
    return '请勿公开联系方式';
  }
  if (/[\p{L}\p{N}]-*\.(?:中国|公司|网络|网址)(?!\p{L})/u.test(text) || links.test(address) || /hxxps?:|https?[:：]?\/\//u.test(address)) return '请移除网址后再发送';
  if (promotion.some(rule => rule.test(tight))) return '请勿发布广告或引流信息';
  if (harm.some(rule => rule.test(tight))) return '请修改威胁或伤害性内容';
  return null;
}

function checkFields(name, text, recipient) {
  const personal = recipient !== undefined;
  if (name) {
    const issue = inspect(name, personal);
    if (issue) return '署名需修改，' + issue;
  }
  if (personal) {
    const issue = inspect(recipient, true);
    if (issue) return '收信人需修改，' + issue;
  }
  return inspect(text, personal);
}

// The public feed keeps only 100 messages. Keep its rate window independent.
function remember(map, user, entries) {
  map.delete(user);
  if (map.size >= 10000) map.delete(map.keys().next().value);
  map.set(user, entries);
}

function createChatGuard() {
  const chats = new Map();
  return function check(user, now, text) {
    const recent = (chats.get(user) || []).filter(row => row.at > now - 60000);
    const key = createHash('sha256').update(fingerprint(text)).digest('hex');
    if (recent.some(row => row.key === key)) return {error:'请勿重复发送'};
    if (recent.length >= 8) return {error:'发言太快，请稍后再试'};
    if (recent.some(row => row.at > now - 1500)) return {error:'请稍后再发'};
    // Commit only after the existing database cooldown also accepts the write.
    return {sent() { remember(chats, user, [...recent, {at:now, key}]); }};
  };
}

// Bound both memory and repeated attempts, even when text is rejected.
// Read-only requests, flags, deletions and withdrawals never spend this budget.
function createLimiter() {
  const attempts = new Map();
  return function allow(user, now) {
    const recent = (attempts.get(user) || []).filter(at => at > now - 60000);
    if (recent.length >= 20) return false;
    recent.push(now);
    remember(attempts, user, recent);
    return true;
  };
}

module.exports = { checkFields, fingerprint, createLimiter, createChatGuard };
