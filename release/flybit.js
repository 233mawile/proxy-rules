// subtrans/common.js
var DEFAULT_PROXY_NAME_BLACKLIST = [
  "\u9080\u8BF7",
  "\u8FD4\u73B0",
  "\u8FD4\u4F63",
  "\u7F51\u5740",
  "\u516C\u544A",
  "\u5173\u6CE8",
  "\u8BA2\u9605"
];
var OWN_RULES_BASE_URL = "https://raw.githubusercontent.com/233mawile/proxy-rules/main/rules";
var LOYALSOLDIER_BASE_URL = "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release";
var ADBLOCK_RULES_REJECT_URL = "https://gcore.jsdelivr.net/gh/217heidai/adblockfilters@main/rules/adblockmihomo.yaml";
var DEFAULT_DNS_CONFIG = {
  enable: true,
  listen: "0.0.0.0:53",
  "enhanced-mode": "fake-ip",
  "fake-ip-range": "198.18.0.1/16",
  "default-nameserver": ["119.29.29.29", "223.5.5.5", "223.6.6.6"],
  nameserver: ["https://doh.pub/dns-query", "https://dns.alidns.com/dns-query"],
  "fake-ip-filter": [
    "*.lan",
    "*.localdomain",
    "*.example",
    "*.invalid",
    "*.localhost",
    "*.test",
    "*.local",
    // OrbStack 本机容器域名（避免落入 Fake-IP 导致 Prometheus / VictoriaLogs 不可达）
    "+.orb.local",
    // Cloudflare Tunnel 边缘域名（避免开 TUN 时 Fake-IP 干扰家宽直连隧道）
    "*.argotunnel.com",
    "*.v2.argotunnel.com",
    "*.home.arpa",
    "time.*.com",
    "time.*.gov",
    "time.*.edu.cn",
    "time.*.apple.com",
    "time1.*.com",
    "time2.*.com",
    "time3.*.com",
    "time4.*.com",
    "time5.*.com",
    "time6.*.com",
    "time7.*.com",
    "ntp.*.com",
    "ntp1.*.com",
    "ntp2.*.com",
    "ntp3.*.com",
    "ntp4.*.com",
    "ntp5.*.com",
    "ntp6.*.com",
    "ntp7.*.com",
    "*.time.edu.cn",
    "*.ntp.org.cn",
    "+.pool.ntp.org",
    "time1.cloud.tencent.com",
    "music.163.com",
    "*.music.163.com",
    "*.126.net",
    "musicapi.taihe.com",
    "music.taihe.com",
    "songsearch.kugou.com",
    "trackercdn.kugou.com",
    "*.kuwo.cn",
    "api-jooxtt.sanook.com",
    "api.joox.com",
    "joox.com",
    "y.qq.com",
    "*.y.qq.com",
    "streamoc.music.tc.qq.com",
    "mobileoc.music.tc.qq.com",
    "isure.stream.qqmusic.qq.com",
    "dl.stream.qqmusic.qq.com",
    "aqqmusic.tc.qq.com",
    "amobile.music.tc.qq.com",
    "*.xiami.com",
    "*.music.migu.cn",
    "music.migu.cn",
    "*.msftconnecttest.com",
    "*.msftncsi.com",
    "msftconnecttest.com",
    "msftncsi.com",
    "localhost.ptlogin2.qq.com",
    "localhost.sec.qq.com",
    "+.srv.nintendo.net",
    "+.stun.playstation.net",
    "xbox.*.microsoft.com",
    "xnotify.xboxlive.com",
    "+.battlenet.com.cn",
    "+.wotgame.cn",
    "+.wggames.cn",
    "+.wowsgame.cn",
    "+.wargaming.net",
    "proxy.golang.org",
    "stun.*.*",
    "stun.*.*.*",
    "+.stun.*.*",
    "+.stun.*.*.*",
    "+.stun.*.*.*.*",
    "heartbeat.belkin.com",
    "*.linksys.com",
    "*.linksyssmartwifi.com",
    "*.router.asus.com",
    "mesu.apple.com",
    "swscan.apple.com",
    "swquery.apple.com",
    "swdownload.apple.com",
    "swcdn.apple.com",
    "swdist.apple.com",
    "lens.l.google.com",
    "stun.l.google.com",
    "+.nflxvideo.net",
    "*.square-enix.com",
    "*.finalfantasyxiv.com",
    "*.ffxiv.com"
  ]
};
function isNamedProxy(proxy) {
  return typeof proxy === "object" && proxy !== null && typeof proxy.name === "string" && proxy.name.length > 0;
}
function isNonEmptyString(keyword) {
  return typeof keyword === "string" && keyword.length > 0;
}
function isBlacklistedProxyName(proxyName, blacklist) {
  return blacklist.some((keyword) => proxyName.includes(keyword));
}
function extractProxyNames(config, options = {}) {
  const proxies = Array.isArray(config?.proxies) ? config.proxies : [];
  const blacklist = [
    ...DEFAULT_PROXY_NAME_BLACKLIST,
    ...Array.isArray(options.blacklist) ? options.blacklist : []
  ].filter(isNonEmptyString);
  return proxies.filter(isNamedProxy).map((proxy) => proxy.name).filter((proxyName) => !isBlacklistedProxyName(proxyName, blacklist));
}
function buildProxyGroups(proxyNames) {
  return [
    {
      name: "Proxy",
      type: "select",
      proxies: [...proxyNames]
    },
    {
      name: "AI",
      type: "select",
      proxies: ["Proxy", ...proxyNames]
    },
    {
      name: "CN",
      type: "select",
      proxies: ["DIRECT", "Proxy", ...proxyNames]
    },
    {
      name: "Others",
      type: "select",
      proxies: ["Proxy", "DIRECT", ...proxyNames]
    }
  ];
}
function buildRuleProviders() {
  return {
    AiDomain: {
      type: "http",
      behavior: "classical",
      format: "text",
      url: `${OWN_RULES_BASE_URL}/ai.list`,
      path: "./ruleset/AiDomain.list",
      interval: 86400
    },
    ExternalSteamCnDomain: {
      type: "http",
      behavior: "classical",
      format: "text",
      url: `${OWN_RULES_BASE_URL}/externalSteamCN.list`,
      path: "./ruleset/ExternalSteamCnDomain.list",
      interval: 86400
    },
    applications: {
      type: "http",
      behavior: "classical",
      url: `${LOYALSOLDIER_BASE_URL}/applications.txt`,
      path: "./ruleset/applications.yaml",
      interval: 86400
    },
    private: {
      type: "http",
      behavior: "domain",
      url: `${LOYALSOLDIER_BASE_URL}/private.txt`,
      path: "./ruleset/private.yaml",
      interval: 86400
    },
    reject: {
      type: "http",
      behavior: "domain",
      url: ADBLOCK_RULES_REJECT_URL,
      path: "./ruleset/reject.yaml",
      interval: 86400
    },
    icloud: {
      type: "http",
      behavior: "domain",
      url: `${LOYALSOLDIER_BASE_URL}/icloud.txt`,
      path: "./ruleset/icloud.yaml",
      interval: 86400
    },
    apple: {
      type: "http",
      behavior: "domain",
      url: `${LOYALSOLDIER_BASE_URL}/apple.txt`,
      path: "./ruleset/apple.yaml",
      interval: 86400
    },
    google: {
      type: "http",
      behavior: "domain",
      url: `${LOYALSOLDIER_BASE_URL}/google.txt`,
      path: "./ruleset/google.yaml",
      interval: 86400
    },
    proxy: {
      type: "http",
      behavior: "domain",
      url: `${LOYALSOLDIER_BASE_URL}/proxy.txt`,
      path: "./ruleset/proxy.yaml",
      interval: 86400
    },
    direct: {
      type: "http",
      behavior: "domain",
      url: `${LOYALSOLDIER_BASE_URL}/direct.txt`,
      path: "./ruleset/direct.yaml",
      interval: 86400
    },
    lancidr: {
      type: "http",
      behavior: "ipcidr",
      url: `${LOYALSOLDIER_BASE_URL}/lancidr.txt`,
      path: "./ruleset/lancidr.yaml",
      interval: 86400
    },
    cncidr: {
      type: "http",
      behavior: "ipcidr",
      url: `${LOYALSOLDIER_BASE_URL}/cncidr.txt`,
      path: "./ruleset/cncidr.yaml",
      interval: 86400
    },
    telegramcidr: {
      type: "http",
      behavior: "ipcidr",
      url: `${LOYALSOLDIER_BASE_URL}/telegramcidr.txt`,
      path: "./ruleset/telegramcidr.yaml",
      interval: 86400
    }
  };
}
function buildRules() {
  return [
    // Cloudflare Tunnel 优先走家宽直连，与 fake-ip-filter 配合避免开 TUN 时被劫持
    "DOMAIN-SUFFIX,argotunnel.com,DIRECT",
    "RULE-SET,AiDomain,AI",
    "RULE-SET,ExternalSteamCnDomain,DIRECT",
    "RULE-SET,applications,DIRECT",
    "DOMAIN,clash.razord.top,DIRECT",
    "DOMAIN,yacd.haishan.me,DIRECT",
    "RULE-SET,private,DIRECT",
    "RULE-SET,reject,REJECT",
    "RULE-SET,icloud,CN",
    "RULE-SET,apple,CN",
    "RULE-SET,google,Proxy",
    "RULE-SET,proxy,Proxy",
    "RULE-SET,direct,CN",
    "RULE-SET,lancidr,DIRECT",
    "RULE-SET,cncidr,CN",
    "RULE-SET,telegramcidr,Proxy",
    "GEOIP,LAN,DIRECT",
    "GEOIP,CN,CN",
    "MATCH,Others"
  ];
}

// subtrans/flybit.js
var AUTO_REGIONS = [
  { name: "HK-Auto", pattern: /香港|🇭🇰|hong[ -]?kong|\bHK(?=\b|\d)/i, tolerance: 40 },
  { name: "SG-Auto", pattern: /新加坡|狮城|獅城|🇸🇬|singapore|\bSG(?=\b|\d)/i, tolerance: 80 },
  { name: "TW-Auto", pattern: /台湾|台灣|🇹🇼|taiwan|\bTW(?=\b|\d)/i, tolerance: 80 },
  { name: "PH-Auto", pattern: /菲律宾|菲律賓|🇵🇭|philippines|\bPH(?=\b|\d)/i, tolerance: 80 },
  { name: "JP-Auto", pattern: /日本|🇯🇵|japan|\bJP(?=\b|\d)/i, tolerance: 80 }
];
var AUTO_HEALTH_CHECK = {
  url: "https://www.gstatic.com/generate_204",
  interval: 300,
  lazy: true
};
function buildFlybitProxyGroups(proxyNames) {
  const regionalGroups = AUTO_REGIONS.map(({ name, pattern, tolerance }) => ({
    name,
    type: (
      /** @type {const} */
      "url-test"
    ),
    proxies: proxyNames.filter((proxyName) => pattern.test(proxyName)),
    tolerance,
    ...AUTO_HEALTH_CHECK
  })).filter((group) => group.proxies.length > 0);
  const availableRegions = new Set(regionalGroups.map((group) => group.name));
  function available(names) {
    const matches = names.filter((name) => availableRegions.has(name));
    return matches.length > 0 ? matches : ["REJECT"];
  }
  const selectors = buildProxyGroups(proxyNames).map((group) => {
    if (group.name === "AI") {
      const aiRegions = ["PH-Auto", "SG-Auto", "JP-Auto", "HK-Auto", "TW-Auto"].filter((name) => availableRegions.has(name));
      return {
        ...group,
        proxies: ["AI-Auto", ...aiRegions, ...proxyNames]
      };
    }
    const regions = AUTO_REGIONS.map(({ name }) => name).filter((name) => availableRegions.has(name));
    const manual = group.proxies ?? [];
    if (group.name === "Proxy") {
      return {
        ...group,
        proxies: ["Auto", ...regions, ...manual]
      };
    }
    return {
      ...group,
      proxies: [...manual.slice(0, 2), "Auto", ...regions, ...manual.slice(2)]
    };
  });
  return [
    ...selectors,
    {
      name: "Auto",
      type: "url-test",
      proxies: available(["HK-Auto", "SG-Auto", "TW-Auto"]),
      tolerance: 120,
      ...AUTO_HEALTH_CHECK
    },
    {
      name: "AI-Auto",
      type: "fallback",
      proxies: available(["PH-Auto", "SG-Auto", "JP-Auto"]),
      ...AUTO_HEALTH_CHECK
    },
    ...regionalGroups
  ];
}
function process(config) {
  const proxyNames = extractProxyNames(config);
  if (proxyNames.length === 0) {
    return config;
  }
  return {
    ...config,
    "unified-delay": true,
    dns: DEFAULT_DNS_CONFIG,
    "proxy-groups": buildFlybitProxyGroups(proxyNames),
    "rule-providers": {
      ...config["rule-providers"] ?? {},
      ...buildRuleProviders()
    },
    rules: buildRules()
  };
}
export {
  process as default
};
