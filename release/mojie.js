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

// subtrans/mojie.js
var AUTO = "Auto";
var NO_HK_AUTO = "NoHK-Auto";
var GPT_AUTO = "GPT-Auto";
var HK_PATTERN = /香港|🇭🇰|hong[ -]?kong|\bHK(?=\b|\d)/i;
var GPT_PATTERN = /gpt/i;
var INFO_NODE_BLACKLIST = ["\u5269\u4F59\u6D41\u91CF", "\u5957\u9910\u5230\u671F", "\u8FC7\u6EE4\u6389"];
var TRAFFIC_INFO_PATTERN = /剩余流量/;
function extractTrafficInfoNames(config) {
  const proxies = Array.isArray(config?.proxies) ? config.proxies : [];
  return proxies.filter(
    (proxy) => typeof proxy === "object" && proxy !== null && typeof proxy.name === "string" && TRAFFIC_INFO_PATTERN.test(proxy.name)
  ).map((proxy) => proxy.name);
}
function buildAutoGroup(name, candidates) {
  return {
    name,
    type: "url-test",
    proxies: candidates.length > 0 ? candidates : ["REJECT"],
    url: "https://www.gstatic.com/generate_204",
    interval: 300,
    tolerance: 80,
    lazy: true
  };
}
var DEFAULT_SG_NAME = "\u4EE3\u7406\u5C0F\u9E21\u{1F424}";
var APAC_PATTERN = /香港|🇭🇰|hong[ -]?kong|\bHK(?=\b|\d)|新加坡|🇸🇬|singapore|\bSG(?=\b|\d)|台湾|🇹🇼|taiwan|\bTW(?=\b|\d)|日本|🇯🇵|japan|\bJP(?=\b|\d)/i;
function buildRelayConfig(vars, proxyNames) {
  const server = vars?.sg_host?.trim();
  const password = vars?.sg_pass?.trim();
  if (!server || !password) {
    return null;
  }
  const parsedPort = Number(vars?.sg_port);
  const port = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 443;
  const cipher = vars?.sg_cipher?.trim() || "2022-blake3-aes-128-gcm";
  const groupName = vars?.sg_name?.trim() || DEFAULT_SG_NAME;
  const apacProxies = proxyNames.filter((name) => APAC_PATTERN.test(name));
  const frontCandidates = apacProxies.length > 0 ? apacProxies : proxyNames;
  const proxies = frontCandidates.map((frontName) => ({
    name: `${groupName}-${frontName}`,
    type: "ss",
    server,
    port,
    cipher,
    password,
    udp: true,
    "dialer-proxy": frontName
  }));
  return { groupName, proxies };
}
function buildMojieProxyGroups(proxyNames, relayConfig = null, trafficInfoNames = []) {
  const noHkProxies = proxyNames.filter((name) => !HK_PATTERN.test(name));
  const gptProxies = noHkProxies.filter((name) => GPT_PATTERN.test(name));
  const relayGroupName = relayConfig?.groupName ?? null;
  const selectors = buildProxyGroups(proxyNames).map((group) => {
    const manual = group.proxies ?? [];
    if (group.name === "AI") {
      const aiProxies = [
        ...relayGroupName ? [relayGroupName] : [],
        GPT_AUTO,
        NO_HK_AUTO,
        ...noHkProxies
      ];
      return {
        ...group,
        proxies: aiProxies
      };
    }
    if (group.name === "Proxy") {
      return {
        ...group,
        proxies: [AUTO, ...trafficInfoNames, ...manual]
      };
    }
    return {
      ...group,
      proxies: [...manual.slice(0, 2), AUTO, ...manual.slice(2)]
    };
  });
  return [
    ...selectors,
    ...relayConfig ? [
      buildAutoGroup(
        relayConfig.groupName,
        relayConfig.proxies.map((proxy) => proxy.name)
      )
    ] : [],
    buildAutoGroup(AUTO, proxyNames),
    buildAutoGroup(NO_HK_AUTO, noHkProxies),
    buildAutoGroup(GPT_AUTO, gptProxies)
  ];
}
function process(config, context) {
  const proxyNames = extractProxyNames(config, { blacklist: INFO_NODE_BLACKLIST });
  if (proxyNames.length === 0) {
    return config;
  }
  const relayConfig = buildRelayConfig(context?.vars, proxyNames);
  const trafficInfoNames = extractTrafficInfoNames(config);
  return {
    ...config,
    ...relayConfig ? { proxies: [...relayConfig.proxies, ...config.proxies ?? []] } : {},
    "unified-delay": true,
    dns: DEFAULT_DNS_CONFIG,
    "proxy-groups": buildMojieProxyGroups(proxyNames, relayConfig, trafficInfoNames),
    "rule-providers": {
      ...config["rule-providers"] ?? {},
      ...buildRuleProviders()
    },
    rules: buildRules()
  };
}
export {
  AUTO,
  DEFAULT_SG_NAME,
  GPT_AUTO,
  NO_HK_AUTO,
  process as default
};
